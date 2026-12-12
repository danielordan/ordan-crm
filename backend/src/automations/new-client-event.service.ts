import { Injectable } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import type { ClientFields } from '../clients/client.types';
import { ClientsRepository } from '../clients/clients.repository';
import { N8nNotifier } from './n8n-notifier.service';

// Sends the new-client event to n8n (intro email + hot lead check) once per client: after an
// upload that saves it as Success, or after the edit that first turns it into Success (ADR-54).
// Never throws, like N8nNotifier: the upload or the edit must succeed anyway.
@Injectable()
export class NewClientEvent {
  constructor(
    private readonly logger: PinoLogger,
    private readonly clients: ClientsRepository,
    private readonly n8n: N8nNotifier,
  ) {
    this.logger.setContext(NewClientEvent.name);
  }

  async send(clientId: string, fields: ClientFields): Promise<void> {
    let claimed: boolean;
    try {
      claimed = await this.clients.claimNewClientEvent(clientId);
    } catch {
      this.logger.warn({ event: 'n8n_claim_failed', clientId }, 'n8n_claim_failed');
      return;
    }
    // Already sent before, or the client is not Success
    if (!claimed) return;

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
  }
}
