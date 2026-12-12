import type { PinoLogger } from 'nestjs-pino';
import type { ActivityLogService } from '../activity-log/activity-log.service';
import type { N8nNotifier } from '../automations/n8n-notifier.service';
import { NewClientEvent } from '../automations/new-client-event.service';
import { ClientStatusService } from '../clients/client-status.service';
import type { ClientFields } from '../clients/client.types';
import type { ClientsRepository } from '../clients/clients.repository';
import type { DuplicateDetectionService } from '../clients/duplicate-detection.service';
import { ExtractionError } from '../extraction/extraction.errors';
import { ProcessingService } from './processing.service';

const complete: ClientFields = {
  companyName: 'Acme Trading Ltd',
  address: null,
  phone: '+972 3 555 1234',
  email: 'info@acme.com',
  shipperName: 'Ningbo Star Co',
  originPort: 'Shanghai',
  originCountry: 'China',
  destinationPort: 'Haifa',
};

function setup(fields: ClientFields | ExtractionError) {
  const n8n = { notify: jest.fn().mockResolvedValue(undefined) };
  const duplicates = {
    findDuplicate: jest.fn().mockResolvedValue(null),
    findPossibleDuplicate: jest.fn().mockResolvedValue(null),
  };
  const normalizer = {
    normalize: jest.fn(() => {
      if (fields instanceof ExtractionError) throw fields;
      return fields;
    }),
  };
  const logger = {
    setContext: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
  } as unknown as PinoLogger;
  const clients = {
    create: jest.fn().mockResolvedValue('client-1'),
    claimNewClientEvent: jest.fn().mockResolvedValue(true),
  };
  const service = new ProcessingService(
    logger,
    { extract: jest.fn().mockResolvedValue('text') },
    { extract: jest.fn().mockResolvedValue({}) },
    normalizer,
    duplicates as unknown as DuplicateDetectionService,
    new ClientStatusService(),
    clients as unknown as ClientsRepository,
    { record: jest.fn().mockResolvedValue(undefined) } as unknown as ActivityLogService,
    new NewClientEvent(
      logger,
      clients as unknown as ClientsRepository,
      n8n as unknown as N8nNotifier,
    ),
  );
  return { service, n8n, duplicates };
}

const PDF = Buffer.from('%PDF');

describe('ProcessingService → n8n', () => {
  it('sends new-client for a new Success client', async () => {
    const { service, n8n } = setup(complete);
    await expect(service.process(PDF)).resolves.toEqual({
      result: 'created',
      processingStatus: 'Success',
      clientId: 'client-1',
    });
    expect(n8n.notify).toHaveBeenCalledWith('new-client', {
      clientId: 'client-1',
      ...complete,
      dateAdded: expect.any(String),
    });
  });

  it('does not send for a client with missing fields', async () => {
    const { service, n8n } = setup({ ...complete, email: null });
    await service.process(PDF);
    expect(n8n.notify).not.toHaveBeenCalled();
  });

  it('does not send for a possible duplicate', async () => {
    const { service, n8n, duplicates } = setup(complete);
    duplicates.findPossibleDuplicate.mockResolvedValue({ id: 'x', companyName: 'Acme' });
    await service.process(PDF);
    expect(n8n.notify).not.toHaveBeenCalled();
  });

  it('does not send for a duplicate', async () => {
    const { service, n8n, duplicates } = setup(complete);
    duplicates.findDuplicate.mockResolvedValue('existing');
    await expect(service.process(PDF)).resolves.toEqual({ result: 'duplicate' });
    expect(n8n.notify).not.toHaveBeenCalled();
  });

  it('does not send when extraction fails', async () => {
    const { service, n8n } = setup(new ExtractionError('NO_DATA_EXTRACTED'));
    await expect(service.process(PDF)).resolves.toEqual({ result: 'extraction_failed' });
    expect(n8n.notify).not.toHaveBeenCalled();
  });
});
