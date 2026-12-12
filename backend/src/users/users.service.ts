import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { N8nNotifier } from '../automations/n8n-notifier.service';
import { NO_VISITOR, type Visitor } from '../automations/visitor';
import { NO_ACTOR, type Actor } from '../common/request-actor';
import type { GoogleSignInDto } from './dto/google-sign-in.dto';
import type { PasswordCredentialsDto } from './dto/password-credentials.dto';
import { DUMMY_HASH, hashPassword, verifyPassword } from './password-hash';
import { UsersRepository, type UserRecord } from './users.repository';

@Injectable()
export class UsersService {
  constructor(
    private readonly logger: PinoLogger,
    private readonly users: UsersRepository,
    private readonly activity: ActivityLogService,
    private readonly n8n: N8nNotifier,
  ) {
    this.logger.setContext(UsersService.name);
  }

  async signInWithGoogle(
    dto: GoogleSignInDto,
    actor: Actor = NO_ACTOR,
    visitor: Visitor = NO_VISITOR,
  ): Promise<UserRecord> {
    const { isNew, ...user } = await this.users.upsertByGoogleId(dto);
    // Only the internal ID is logged, never email, name or username
    this.logger.info({ userId: user.id }, 'user_signed_in');
    await this.activity.record({
      action: 'user_signed_in',
      result: 'success',
      actor,
      userId: user.id,
      details: { method: 'google' },
    });
    // The first Google sign-in counts as a new user (Milestone 15)
    if (isNew) await this.notifyNewUser(user, 'google', visitor);
    return user;
  }

  async register(
    { username, password }: PasswordCredentialsDto,
    actor: Actor = NO_ACTOR,
    visitor: Visitor = NO_VISITOR,
  ): Promise<UserRecord> {
    const user = await this.users.createWithPassword(username, await hashPassword(password));
    if (!user) {
      throw new ConflictException({
        error: 'USERNAME_TAKEN',
        message: 'This username is already taken.',
      });
    }
    this.logger.info({ userId: user.id }, 'user_registered');
    await this.activity.record({
      action: 'user_registered',
      result: 'success',
      actor,
      userId: user.id,
      details: { method: 'password' },
    });
    await this.notifyNewUser(user, 'password', visitor);
    return user;
  }

  // Personal details go to the project's own inbox only, never to logs (ARCHITECTURE 16.7)
  private async notifyNewUser(
    user: UserRecord,
    method: 'password' | 'google',
    visitor: Visitor,
  ): Promise<void> {
    await this.n8n.notify('new-user', {
      userId: user.id,
      displayName: user.username ?? user.name ?? user.email,
      email: user.email,
      userNumber: await this.users.count().catch(() => null),
      method,
      device: visitor.device,
      location: visitor.location,
      registeredAt: new Date().toISOString(),
    });
  }

  async signInWithPassword(
    { username, password }: PasswordCredentialsDto,
    actor: Actor = NO_ACTOR,
  ): Promise<UserRecord> {
    const found = await this.users.findByUsername(username);
    // A missing user still runs a hash check, so both failures take about the same time
    const valid = await verifyPassword(password, found?.passwordHash ?? DUMMY_HASH);
    if (!found || !valid) {
      this.logger.info('password_sign_in_failed');
      // The account owner when the username exists; the username itself is never stored
      await this.activity.record({
        action: 'password_sign_in_failed',
        result: 'failure',
        actor,
        userId: found?.id ?? null,
        details: { method: 'password' },
      });
      throw new UnauthorizedException({
        error: 'INVALID_CREDENTIALS',
        message: 'Wrong username or password.',
      });
    }
    this.logger.info({ userId: found.id }, 'user_signed_in');
    await this.activity.record({
      action: 'user_signed_in',
      result: 'success',
      actor,
      userId: found.id,
      details: { method: 'password' },
    });
    return { id: found.id, email: found.email, name: found.name, username: found.username };
  }
}
