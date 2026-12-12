import { Global, Module } from '@nestjs/common';
import { ClientsModule } from '../clients/clients.module';
import { AutomationsKeyGuard } from './automations-key.guard';
import { AutomationsController } from './automations.controller';
import { AutomationsRepository } from './automations.repository';
import { N8nNotifier } from './n8n-notifier.service';

// n8n automations (Milestone 15). Global so the upload and sign-up flows can notify n8n.
@Global()
@Module({
  imports: [ClientsModule],
  controllers: [AutomationsController],
  providers: [N8nNotifier, AutomationsRepository, AutomationsKeyGuard],
  exports: [N8nNotifier],
})
export class AutomationsModule {}
