import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { NewClientEvent } from '../automations/new-client-event.service';
import { NO_ACTOR, type Actor } from '../common/request-actor';
import { isEnglishText, isValidEmail, isValidPhone } from '../common/validation/contact';
import { toClient, toClientFields, toClientListItem, toClientWrite } from './client.mapper';
import { ClientStatusService } from './client-status.service';
import type { Client, ClientFields, ClientListResponse, ClientRow } from './client.types';
import { ClientsRepository, isUniqueViolation } from './clients.repository';
import { DuplicateDetectionService } from './duplicate-detection.service';
import { PAGE_SIZE, type ListClientsQuery } from './dto/list-clients.query';
import type { UpdateClientDto } from './dto/update-client.dto';

function duplicateClient(): ConflictException {
  return new ConflictException({
    error: 'DUPLICATE_CLIENT',
    message: 'A client with this company name and email already exists.',
  });
}

// Names the other client, so the user knows which one to delete (ADR-49)
function sameCompanyClient(companyName: string | null): ConflictException {
  return new ConflictException({
    error: 'DUPLICATE_CLIENT',
    message: `Another client with this company name already exists: ${companyName ?? 'unnamed client'}. Delete one of them first.`,
  });
}

// Free-text fields and their database columns, for the English-only check (ADR-36)
const TEXT_FIELDS = [
  ['companyName', 'company_name'],
  ['address', 'address'],
  ['phone', 'phone'],
  ['email', 'email'],
  ['shipperName', 'shipper_name'],
  ['originPort', 'origin_port'],
  ['originCountry', 'origin_country'],
  ['destinationPort', 'destination_port'],
] as const;

// Only a changed value is checked, so an old or extracted value that does not fit the format
// never blocks fixing another field (ARCHITECTURE ADR-27). Empty is allowed.
function assertValidContactFields(changes: UpdateClientDto, current: ClientRow): void {
  const invalid: string[] = [];
  for (const [field, column] of TEXT_FIELDS) {
    const value = changes[field];
    if (value && value !== current[column] && !isEnglishText(value)) invalid.push(field);
  }
  if (changes.email && changes.email !== current.email && !isValidEmail(changes.email)) {
    invalid.push('email');
  }
  if (changes.phone && changes.phone !== current.phone && !isValidPhone(changes.phone)) {
    invalid.push('phone');
  }
  if (invalid.length) {
    const fields = [...new Set(invalid)].join(', ');
    throw new BadRequestException(`Invalid value for: ${fields}.`);
  }
}

// Names of the fields whose value really changed. Only names are logged, never values.
export function changedFieldNames(changes: UpdateClientDto, current: ClientFields): string[] {
  return (Object.keys(changes) as (keyof ClientFields)[]).filter(
    (key) => changes[key] !== current[key],
  );
}

@Injectable()
export class ClientsService {
  constructor(
    private readonly logger: PinoLogger,
    private readonly clients: ClientsRepository,
    private readonly status: ClientStatusService,
    private readonly duplicates: DuplicateDetectionService,
    private readonly activity: ActivityLogService,
    private readonly newClientEvent: NewClientEvent,
  ) {
    this.logger.setContext(ClientsService.name);
  }

  async list(query: ListClientsQuery): Promise<ClientListResponse> {
    const rows = await this.clients.list(query);
    return {
      items: rows.slice(0, PAGE_SIZE).map(toClientListItem),
      page: query.page,
      limit: PAGE_SIZE,
      hasNextPage: rows.length > PAGE_SIZE,
    };
  }

  async getById(id: string): Promise<Client> {
    const row = await this.clients.findById(id);
    if (!row) throw new NotFoundException('Client not found.');
    return toClient(row);
  }

  async update(id: string, changes: UpdateClientDto, actor: Actor = NO_ACTOR): Promise<Client> {
    const current = await this.clients.findById(id);
    if (!current) throw new NotFoundException('Client not found.');
    assertValidContactFields(changes, current);

    const before = toClientFields(current);
    const fields: ClientFields = { ...before, ...changes };
    const write = toClientWrite(fields, this.status.compute(fields));

    // Checked on every save, not only when the name changes: saving a probable duplicate from an
    // upload would otherwise turn it into a second Success client of the same company (ADR-49)
    const sameCompany = await this.duplicates.findSameCompany(fields, id);
    if (sameCompany) throw sameCompanyClient(sameCompany.companyName);

    // Otherwise only an edit of the name or email can create a duplicate (PRD 4.6, ADR-26)
    const identityChanged =
      write.companyNameNormalized !== current.company_name_normalized ||
      write.emailNormalized !== current.email_normalized;
    if (identityChanged && (await this.duplicates.findDuplicate(fields, id))) {
      throw duplicateClient();
    }

    let updated: ClientRow | null;
    try {
      updated = await this.clients.update(id, write);
    } catch (error) {
      // Two simultaneous saves can both pass the check above; the unique index decides (11.5)
      if (isUniqueViolation(error)) throw duplicateClient();
      throw error;
    }
    if (!updated) throw new NotFoundException('Client not found.');

    const details = {
      changedFields: changedFieldNames(changes, before),
      processingStatus: updated.processing_status,
    };
    this.logger.info({ event: 'client_updated', clientId: id, ...details }, 'client_updated');
    await this.activity.record({
      action: 'client_updated',
      result: 'success',
      actor,
      clientId: id,
      details,
    });
    // A client fixed by hand gets the intro email and hot lead check too, once only (ADR-54)
    if (updated.processing_status === 'Success') {
      await this.newClientEvent.send(id, toClientFields(updated));
    }
    return toClient(updated);
  }

  async delete(id: string, actor: Actor = NO_ACTOR): Promise<void> {
    const deleted = await this.clients.delete(id);
    if (!deleted) throw new NotFoundException('Client not found.');
    this.logger.info({ event: 'client_deleted', clientId: id }, 'client_deleted');
    // The company name keeps the row understandable after the client is gone (ADR-45)
    await this.activity.record({
      action: 'client_deleted',
      result: 'success',
      actor,
      clientId: id,
      details: { companyName: deleted.companyName },
    });
  }
}
