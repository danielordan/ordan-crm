import { Controller, Get, UseGuards } from '@nestjs/common';
import { ClientStatusService } from '../clients/client-status.service';
import { Public } from '../common/guards/public.decorator';
import { AutomationsKeyGuard } from './automations-key.guard';
import { AutomationsRepository, type WeeklyCounts } from './automations.repository';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export interface WeeklySummary extends WeeklyCounts {
  from: string;
  to: string;
}

export interface FailedClient {
  id: string;
  companyName: string | null;
  dateAdded: string;
  missingFields: string[];
  errorDetails: string | null;
}

// Data for the weekly n8n workflows (Milestone 15). @Public() skips the X-API-Key guard; the
// AutomationsKeyGuard accepts only N8N_SHARED_SECRET.
@Public()
@UseGuards(AutomationsKeyGuard)
@Controller('automations')
export class AutomationsController {
  constructor(
    private readonly repository: AutomationsRepository,
    private readonly status: ClientStatusService,
  ) {}

  @Get('weekly-summary')
  async weeklySummary(): Promise<WeeklySummary> {
    const to = new Date();
    const from = new Date(to.getTime() - WEEK_MS);
    const counts = await this.repository.weeklyCounts(from);
    return { ...counts, from: from.toISOString(), to: to.toISOString() };
  }

  @Get('failed-clients')
  async failedClients(): Promise<{ items: FailedClient[] }> {
    const rows = await this.repository.failedClients();
    return {
      items: rows.map(({ id, dateAdded, errorDetails, ...fields }) => ({
        id,
        companyName: fields.companyName,
        dateAdded: dateAdded.toISOString(),
        missingFields: this.status.missingFields(fields),
        errorDetails,
      })),
    };
  }
}
