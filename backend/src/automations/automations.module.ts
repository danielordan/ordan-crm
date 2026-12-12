import { Global, Module } from '@nestjs/common';
import { ClientsModule } from '../clients/clients.module';
import { AutomationsKeyGuard } from './automations-key.guard';
import { AutomationsController } from './automations.controller';
import { AutomationsRepository } from './automations.repository';
import { N8nNotifier } from './n8n-notifier.service';
import { NewClientEvent } from './new-client-event.service';

// n8n automations (Milestone 15). Global so the upload, edit and sign-up flows can notify n8n.
@Global()
@Module({
  imports: [ClientsModule],
  controllers: [AutomationsController],
  providers: [N8nNotifier, NewClientEvent, AutomationsRepository, AutomationsKeyGuard],
  exports: [N8nNotifier, NewClientEvent],
})
export class AutomationsModule {}
