import type { ConfigService } from '@nestjs/config';
import type { PinoLogger } from 'nestjs-pino';
import type { Env } from '../common/config/env.schema';
import { N8nNotifier } from './n8n-notifier.service';

const SECRET = 's'.repeat(40);

function setup(env: Partial<Env>) {
  const logger = { setContext: jest.fn(), info: jest.fn(), warn: jest.fn(), debug: jest.fn() };
  const values: Partial<Env> = { N8N_TIMEOUT_MS: 3000, ...env };
  const config = { get: (key: keyof Env) => values[key] } as unknown as ConfigService<Env, true>;
  return { notifier: new N8nNotifier(logger as unknown as PinoLogger, config), logger };
}

describe('N8nNotifier', () => {
  const fetchMock = jest.fn();
  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock;
  });

  it('sends nothing when the webhook URL is not set', async () => {
    const { notifier } = setup({});
    await notifier.notify('new-user', { userId: 'u1' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('posts the event with the shared secret header', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200 });
    const { notifier, logger } = setup({
      N8N_WEBHOOK_BASE_URL: 'https://n8n.example.com/',
      N8N_SHARED_SECRET: SECRET,
    });
    await notifier.notify('new-client', { clientId: 'c1' });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://n8n.example.com/webhook/new-client');
    expect(init.method).toBe('POST');
    expect(init.headers).toMatchObject({ 'X-Automations-Key': SECRET });
    expect(JSON.parse(init.body as string)).toEqual({ clientId: 'c1' });
    expect(init.signal).toBeInstanceOf(AbortSignal);
    expect(logger.info).toHaveBeenCalledWith(
      expect.objectContaining({ event: 'n8n_notified' }),
      'n8n_notified',
    );
  });

  it.each([
    [
      'an error response',
      () => fetchMock.mockResolvedValue({ ok: false, status: 500 }),
      'http_500',
    ],
    [
      'a network error',
      () => fetchMock.mockRejectedValue(new TypeError('fetch failed')),
      'network_error',
    ],
    [
      'a timeout',
      () => fetchMock.mockRejectedValue(Object.assign(new Error('t'), { name: 'TimeoutError' })),
      'timeout',
    ],
  ])('does not throw on %s and logs it without the key or payload', async (_, arrange, reason) => {
    arrange();
    const { notifier, logger } = setup({
      N8N_WEBHOOK_BASE_URL: 'https://n8n.example.com',
      N8N_SHARED_SECRET: SECRET,
    });
    await expect(notifier.notify('new-user', { userId: 'secret-user' })).resolves.toBeUndefined();
    expect(logger.warn).toHaveBeenCalledWith(
      { event: 'n8n_notify_failed', n8nEvent: 'new-user', reason },
      'n8n_notify_failed',
    );
    expect(JSON.stringify(logger.warn.mock.calls)).not.toContain(SECRET);
    expect(JSON.stringify(logger.warn.mock.calls)).not.toContain('secret-user');
  });
});
