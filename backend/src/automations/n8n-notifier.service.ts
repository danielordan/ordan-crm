import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PinoLogger } from 'nestjs-pino';
import type { Env } from '../common/config/env.schema';

export const AUTOMATIONS_KEY_HEADER = 'X-Automations-Key';

export type N8nEvent = 'new-client' | 'new-user';

// Sends events to the n8n webhooks (Milestone 15). Never throws: n8n being down or slow must not
// break an upload or a sign-up. Awaited by callers, so the request ends before Vercel may stop
// the function; the webhooks answer at once and do their work afterwards.
@Injectable()
export class N8nNotifier {
  constructor(
    private readonly logger: PinoLogger,
    private readonly config: ConfigService<Env, true>,
  ) {
    this.logger.setContext(N8nNotifier.name);
  }

  async notify(event: N8nEvent, payload: Record<string, unknown>): Promise<void> {
    const baseUrl = this.config.get('N8N_WEBHOOK_BASE_URL', { infer: true });
    const secret = this.config.get('N8N_SHARED_SECRET', { infer: true });
    if (!baseUrl || !secret) {
      this.logger.debug({ event: 'n8n_not_configured', n8nEvent: event }, 'n8n_not_configured');
      return;
    }
    // Only the event name and the kind of failure are logged, never the payload or the key
    try {
      const response = await fetch(`${baseUrl.replace(/\/+$/, '')}/webhook/${event}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', [AUTOMATIONS_KEY_HEADER]: secret },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(this.config.get('N8N_TIMEOUT_MS', { infer: true })),
      });
      if (!response.ok) {
        this.failed(event, `http_${response.status}`);
        return;
      }
      this.logger.info({ event: 'n8n_notified', n8nEvent: event }, 'n8n_notified');
    } catch (error) {
      const name = (error as { name?: unknown } | null)?.name;
      this.failed(event, name === 'TimeoutError' ? 'timeout' : 'network_error');
    }
  }

  private failed(event: N8nEvent, reason: string): void {
    this.logger.warn({ event: 'n8n_notify_failed', n8nEvent: event, reason }, 'n8n_notify_failed');
  }
}
