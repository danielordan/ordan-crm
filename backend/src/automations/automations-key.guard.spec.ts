import { UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Env } from '../common/config/env.schema';
import { AutomationsKeyGuard } from './automations-key.guard';

const SECRET = 'k'.repeat(40);

function contextWith(headers: Record<string, string>): ExecutionContext {
  const request = { header: (name: string) => headers[name.toLowerCase()] };
  return { switchToHttp: () => ({ getRequest: () => request }) } as unknown as ExecutionContext;
}

const guard = (secret?: string) =>
  new AutomationsKeyGuard({ get: () => secret } as unknown as ConfigService<Env, true>);

describe('AutomationsKeyGuard', () => {
  it('allows the correct key', () => {
    expect(guard(SECRET).canActivate(contextWith({ 'x-automations-key': SECRET }))).toBe(true);
  });

  it.each([
    ['a wrong key', SECRET, { 'x-automations-key': 'wrong' }],
    ['a missing key', SECRET, {}],
    ['the regular API key header', SECRET, { 'x-api-key': SECRET }],
    ['no secret configured', undefined, { 'x-automations-key': SECRET }],
  ])('rejects %s', (_, secret, headers) => {
    expect(() => guard(secret).canActivate(contextWith(headers))).toThrow(UnauthorizedException);
  });
});
