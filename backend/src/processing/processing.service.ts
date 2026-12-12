import { Injectable } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import { ActivityLogService, type ActivityEntry } from '../activity-log/activity-log.service';
import { N8nNotifier } from '../automations/n8n-notifier.service';
import { NO_ACTOR, type Actor } from '../common/request-actor';
import { toClientWrite } from '../clients/client.mapper';
import { ClientStatusService } from '../clients/client-status.service';
import type { ClientFields, ClientStatus } from '../clients/client.types';
import { ClientsRepository, isUniqueViolation } from '../clients/clients.repository';
import { DuplicateDetectionService } from '../clients/duplicate-detection.service';
import { ShipmentDataExtractor } from '../extraction/ai-extraction.service';
import { ExtractionNormalizerService } from '../extraction/extraction-normalizer.service';
import { ExtractionError } from '../extraction/extraction.errors';
import { DocumentTextExtractor } from '../extraction/pdf-text.service';

// Response of POST /documents/process (ARCHITECTURE 12.2)
export type ProcessingResult =
  | { result: 'created'; processingStatus: 'Success'; clientId: string }
  | { result: 'created'; processingStatus: 'Failed'; clientId: string; errorDetails: string | null }
  | { result: 'duplicate' }
  | { result: 'extraction_failed' };

type Outcome =
  | 'AUTO_SUCCESS'
  | 'DUPLICATE_SKIPPED'
  | 'MANUAL_REVIEW'
  | 'EXTRACTION_FAILED'
  | 'TECHNICAL_FAILURE';

// Coordinates the workflow (ARCHITECTURE 6.3). Logs carry categories and IDs only, never the
// document text or the extracted values (ARCHITECTURE 16.7).
// A probable duplicate is saved as Failed so the user reviews it (ADR-48). Saving it again in
// Client Details recomputes the status from the fields only, which clears the note.
export function withPossibleDuplicate(
  status: ClientStatus,
  possible: { companyName: string | null } | null,
): ClientStatus {
  if (!possible) return status;
  const note = `Possible duplicate of: ${possible.companyName ?? 'another client'}.`;
  return {
    processingStatus: 'Failed',
    errorDetails: status.errorDetails ? `${status.errorDetails} ${note}` : note,
  };
}

@Injectable()
export class ProcessingService {
  constructor(
    private readonly logger: PinoLogger,
    private readonly textExtractor: DocumentTextExtractor,
    private readonly dataExtractor: ShipmentDataExtractor,
    private readonly normalizer: ExtractionNormalizerService,
    private readonly duplicates: DuplicateDetectionService,
    private readonly status: ClientStatusService,
    private readonly clients: ClientsRepository,
    private readonly activity: ActivityLogService,
    private readonly n8n: N8nNotifier,
  ) {
    this.logger.setContext(ProcessingService.name);
  }

  // Every upload ends with exactly one activity_logs row that holds its outcome (ADR-45)
  async process(pdf: Buffer, actor: Actor = NO_ACTOR): Promise<ProcessingResult> {
    this.logEvent('document_received');
    const record = (entry: Omit<ActivityEntry, 'actor'>) =>
      this.activity.record({ ...entry, actor });
    try {
      const extracted = await this.extract(pdf);
      if (extracted instanceof ExtractionError) {
        this.logger.warn(
          { event: 'extraction_failed', reason: extracted.category, status: extracted.status },
          'extraction_failed',
        );
        this.logOutcome('EXTRACTION_FAILED');
        await record({
          action: 'extraction_failed',
          result: 'failure',
          details: { outcome: 'EXTRACTION_FAILED', reason: extracted.category },
        });
        return { result: 'extraction_failed' };
      }
      return await this.save(extracted, record);
    } catch (error) {
      this.logOutcome('TECHNICAL_FAILURE');
      await record({
        action: 'processing_failed',
        result: 'failure',
        details: { outcome: 'TECHNICAL_FAILURE' },
      });
      throw error;
    }
  }

  private async extract(pdf: Buffer): Promise<ClientFields | ExtractionError> {
    try {
      const text = await this.textExtractor.extract(pdf);
      this.logEvent('pdf_text_extracted');
      const data = await this.dataExtractor.extract(text);
      this.logEvent('ai_extraction_completed');
      const fields = this.normalizer.normalize(data);
      // Nothing was found, so there is nothing to save or to complete (ADR-31)
      if (Object.values(fields).every((value) => value === null)) {
        return new ExtractionError('NO_DATA_EXTRACTED');
      }
      return fields;
    } catch (error) {
      if (error instanceof ExtractionError) return error;
      throw error;
    }
  }

  private async save(
    fields: ClientFields,
    record: (entry: Omit<ActivityEntry, 'actor'>) => Promise<void>,
  ): Promise<ProcessingResult> {
    const existingId = await this.duplicates.findDuplicate(fields);
    if (existingId) return this.duplicate(record, existingId);

    const possible = await this.duplicates.findPossibleDuplicate(fields);
    const clientStatus = withPossibleDuplicate(this.status.compute(fields), possible);
    let clientId: string;
    try {
      clientId = await this.clients.create(toClientWrite(fields, clientStatus));
    } catch (error) {
      // Two simultaneous uploads can both pass the check above; the unique index decides (11.5)
      if (isUniqueViolation(error)) return this.duplicate(record, null);
      throw error;
    }

    this.logEvent('client_created', { clientId });
    const outcome: Outcome =
      clientStatus.processingStatus === 'Success' ? 'AUTO_SUCCESS' : 'MANUAL_REVIEW';
    this.logOutcome(outcome);
    await record({
      action: 'client_created',
      result: 'success',
      clientId,
      details: {
        outcome,
        processingStatus: clientStatus.processingStatus,
        ...(possible ? { possibleDuplicateOf: possible.id } : {}),
      },
    });
    if (clientStatus.processingStatus === 'Success') {
      // Starts the new-client email and the hot lead check in n8n (Milestone 15)
      await this.n8n.notify('new-client', {
        clientId,
        companyName: fields.companyName,
        email: fields.email,
        phone: fields.phone,
        address: fields.address,
        shipperName: fields.shipperName,
        originCountry: fields.originCountry,
        originPort: fields.originPort,
        destinationPort: fields.destinationPort,
        dateAdded: new Date().toISOString(),
      });
      return { result: 'created', processingStatus: 'Success', clientId };
    }
    return {
      result: 'created',
      processingStatus: 'Failed',
      clientId,
      errorDetails: clientStatus.errorDetails,
    };
  }

  // existingId is null when a simultaneous upload won the race and its ID is not known here
  private async duplicate(
    record: (entry: Omit<ActivityEntry, 'actor'>) => Promise<void>,
    existingId: string | null,
  ): Promise<ProcessingResult> {
    this.logEvent('duplicate_detected');
    this.logOutcome('DUPLICATE_SKIPPED');
    await record({
      action: 'duplicate_detected',
      result: 'success',
      clientId: existingId,
      details: { outcome: 'DUPLICATE_SKIPPED' },
    });
    return { result: 'duplicate' };
  }

  private logOutcome(outcome: Outcome): void {
    this.logEvent('processing_outcome', { outcome });
  }

  // The event name is also the message, so it can be found by searching the Vercel logs
  private logEvent(event: string, fields: Record<string, string> = {}): void {
    this.logger.info({ event, ...fields }, event);
  }
}
