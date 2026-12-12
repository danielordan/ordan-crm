import type { PinoLogger } from 'nestjs-pino';
import type { ActivityLogService } from '../activity-log/activity-log.service';
import type { N8nNotifier } from '../automations/n8n-notifier.service';
import type { UsersRepository } from './users.repository';
import { UsersService } from './users.service';

const user = { id: 'u1', email: 'dana@example.com', name: 'Dana', username: null };

function setup() {
  const n8n = { notify: jest.fn().mockResolvedValue(undefined) };
  const users = {
    upsertByGoogleId: jest.fn(),
    createWithPassword: jest.fn().mockResolvedValue({ ...user, username: 'dana', email: null }),
    findByUsername: jest.fn(),
    count: jest.fn().mockResolvedValue(7),
  };
  const service = new UsersService(
    { setContext: jest.fn(), info: jest.fn() } as unknown as PinoLogger,
    users as unknown as UsersRepository,
    { record: jest.fn().mockResolvedValue(undefined) } as unknown as ActivityLogService,
    n8n as unknown as N8nNotifier,
  );
  return { service, n8n, users };
}

describe('UsersService → n8n', () => {
  it('sends new-user on registration', async () => {
    const { service, n8n } = setup();
    await service.register({ username: 'dana', password: 'Ordan#Cargo26' }, undefined, {
      device: 'Chrome on Mac',
      location: 'ישראל',
    });
    expect(n8n.notify).toHaveBeenCalledWith('new-user', {
      userId: 'u1',
      displayName: 'dana',
      email: null,
      userNumber: 7,
      method: 'password',
      device: 'Chrome on Mac',
      location: 'ישראל',
      registeredAt: expect.any(String),
    });
  });

  it('sends new-user on the first Google sign-in only, and keeps isNew internal', async () => {
    const { service, n8n, users } = setup();
    users.upsertByGoogleId.mockResolvedValueOnce({ ...user, isNew: true });
    const first = await service.signInWithGoogle({
      googleId: 'g',
      email: user.email,
      name: 'Dana',
    });
    expect(first).toEqual(user);
    expect(n8n.notify).toHaveBeenCalledWith(
      'new-user',
      expect.objectContaining({
        userId: 'u1',
        displayName: 'Dana',
        email: 'dana@example.com',
        method: 'google',
        device: null,
        location: null,
      }),
    );

    n8n.notify.mockClear();
    users.upsertByGoogleId.mockResolvedValueOnce({ ...user, isNew: false });
    await service.signInWithGoogle({ googleId: 'g', email: user.email, name: 'Dana' });
    expect(n8n.notify).not.toHaveBeenCalled();
  });

  it('still registers when counting users fails', async () => {
    const { service, n8n, users } = setup();
    users.count.mockRejectedValue(new Error('db'));
    await service.register({ username: 'dana', password: 'Ordan#Cargo26' });
    expect(n8n.notify).toHaveBeenCalledWith(
      'new-user',
      expect.objectContaining({ userNumber: null }),
    );
  });

  it('does not send on a password sign-in', async () => {
    const { service, n8n, users } = setup();
    users.findByUsername.mockResolvedValue(null);
    await expect(
      service.signInWithPassword({ username: 'x', password: 'Ordan#Cargo26' }),
    ).rejects.toThrow();
    expect(n8n.notify).not.toHaveBeenCalled();
  });
});
