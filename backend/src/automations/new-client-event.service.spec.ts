import type { PinoLogger } from 'nestjs-pino';
import type { ClientFields } from '../clients/client.types';
import type { ClientsRepository } from '../clients/clients.repository';
import type { N8nNotifier } from './n8n-notifier.service';
import { NewClientEvent } from './new-client-event.service';

const fields: ClientFields = {
  companyName: 'Acme Trading Ltd',
  address: null,
  phone: '+972 3 555 1234',
  email: 'info@acme.com',
  shipperName: 'Ningbo Star Co',
  originPort: 'Shanghai',
  originCountry: 'China',
  destinationPort: 'Haifa',
};

function setup(claim: () => Promise<boolean>) {
  const logger = { setContext: jest.fn(), warn: jest.fn() };
  const clients = { claimNewClientEvent: jest.fn(claim) };
  const n8n = { notify: jest.fn().mockResolvedValue(undefined) };
  const event = new NewClientEvent(
    logger as unknown as PinoLogger,
    clients as unknown as ClientsRepository,
    n8n as unknown as N8nNotifier,
  );
  return { event, logger, clients, n8n };
}

describe('NewClientEvent', () => {
  it('sends new-client when the client was not sent before', async () => {
    const { event, clients, n8n } = setup(() => Promise.resolve(true));
    await event.send('client-1', fields);
    expect(clients.claimNewClientEvent).toHaveBeenCalledWith('client-1');
    expect(n8n.notify).toHaveBeenCalledWith('new-client', {
      clientId: 'client-1',
      ...fields,
      dateAdded: expect.any(String),
    });
  });

  it('sends nothing when the client was already sent', async () => {
    const { event, n8n } = setup(() => Promise.resolve(false));
    await event.send('client-1', fields);
    expect(n8n.notify).not.toHaveBeenCalled();
  });

  it('never throws when marking the client fails, and sends nothing', async () => {
    const { event, n8n, logger } = setup(() => Promise.reject(new Error('db down')));
    await expect(event.send('client-1', fields)).resolves.toBeUndefined();
    expect(n8n.notify).not.toHaveBeenCalled();
    expect(logger.warn).toHaveBeenCalledWith(
      { event: 'n8n_claim_failed', clientId: 'client-1' },
      'n8n_claim_failed',
    );
  });
});
