import {
  CanActivate,
  Injectable,
  UnauthorizedException,
  type ExecutionContext,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import type { Env } from '../common/config/env.schema';
import { apiKeyMatches } from '../common/guards/api-key.guard';
import { AUTOMATIONS_KEY_HEADER } from './n8n-notifier.service';

// Lets n8n read the weekly data with its own key only; BACKEND_API_KEY is not accepted here
@Injectable()
export class AutomationsKeyGuard implements CanActivate {
  constructor(private readonly config: ConfigService<Env, true>) {}

  canActivate(context: ExecutionContext): boolean {
    const secret = this.config.get('N8N_SHARED_SECRET', { infer: true });
    const provided = context.switchToHttp().getRequest<Request>().header(AUTOMATIONS_KEY_HEADER);
    if (!secret || !apiKeyMatches(provided, secret)) {
      throw new UnauthorizedException('Invalid or missing automations key.');
    }
    return true;
  }
}
