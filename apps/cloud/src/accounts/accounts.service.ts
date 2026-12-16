import { Inject, Injectable } from '@nestjs/common';
import { ApiException, matchesHash, hashSecret } from '@tapdeck/server-common';
import type {
  Account,
  ChangePasswordInput,
  LoginInput,
  SignupInput,
} from '@tapdeck/shared';
import { randomUUID } from 'node:crypto';
import type { SessionInfo } from '../common/access';
import { KeyedQueue } from '../common/keyed-queue';
import { APP_CONFIG, type AppConfig } from '../config/config';
import {
  type AppDatabase,
  DATABASE,
  type Statement,
  writeAll,
} from '../database/database';
import { InvitesService } from '../invites/invites.service';
import { LayoutService } from '../layout/layout.service';
import { AuthLimits } from './auth-limits';
import { hashPassword, matchesPassword, pretendToMatch } from './password';
import { SessionsService } from './sessions.service';
import { type StoredUser, UserRepository } from './user.repository';

const toAccount = ({ id, name, email, role }: StoredUser): Account => ({
  id,
  name,
  email,
  role,
});

@Injectable()
export class AccountsService {
  private readonly signups = new KeyedQueue();

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    @Inject(DATABASE) private readonly db: AppDatabase,
    private readonly users: UserRepository,
    private readonly invites: InvitesService,
    private readonly layout: LayoutService,
    private readonly sessions: SessionsService,
    private readonly limits: AuthLimits,
  ) {}

  /** Antes da primeira conta, só o código da configuração cria uma. */
  async needsFirstAccount(): Promise<boolean> {
    return (await this.users.count()) === 0;
  }

  /**
   * Cria a conta com o deck inicial e gasta o convite, tudo junto. Convite inválido e e-mail já
   * cadastrado dão o mesmo erro: a resposta não revela quem tem conta.
   */
  signup(ip: string, { invite, password, ...person }: SignupInput) {
    this.limits.beforeSignup(ip);
    // Um por vez: dois cadastros juntos não podem usar o mesmo convite.
    return this.signups.run('signup', async (): Promise<Account> => {
      const id = randomUUID();
      const grant = await this.checkInvite(invite, id);
      if (!grant || (await this.users.findByEmail(person.email))) {
        throw new ApiException('SIGNUP_REFUSED', 'Signup refused');
      }
      const user: StoredUser = {
        ...person,
        id,
        role: grant.role,
        passwordHash: await hashPassword(password),
        layoutRevision: 1,
        createdAt: Date.now(),
      };
      await writeAll(this.db, [
        this.users.insert(user),
        ...this.layout.defaultDeck(id),
        ...grant.statements,
      ]);
      return toAccount(user);
    });
  }

  /** E-mail ou senha errados dão o mesmo erro, no mesmo tempo. */
  async verify(ip: string, input: LoginInput): Promise<Account> {
    const user = await this.match(ip, input);
    if (!user) {
      throw new ApiException('UNAUTHORIZED', 'Wrong e-mail or password');
    }
    return toAccount(user);
  }

  async get(userId: string): Promise<Account> {
    return toAccount(await this.require(userId));
  }

  /** Encerra todas as outras sessões, no navegador e no celular. */
  async changePassword(
    ip: string,
    { userId, sessionId }: SessionInfo,
    { currentPassword, newPassword }: ChangePasswordInput,
  ): Promise<void> {
    const { email } = await this.require(userId);
    if (!(await this.match(ip, { email, password: currentPassword }))) {
      throw new ApiException('FORBIDDEN', 'Wrong current password');
    }
    await this.users.setPassword(userId, await hashPassword(newPassword));
    await this.sessions.endOthers(userId, sessionId);
  }

  private async match(
    ip: string,
    { email, password }: LoginInput,
  ): Promise<StoredUser | undefined> {
    this.limits.beforeLogin(ip, email);
    const user = await this.users.findByEmail(email);
    const matches = user
      ? await matchesPassword(password, user.passwordHash)
      : await pretendToMatch(password);
    if (!matches) return undefined;
    this.limits.loggedIn(ip, email);
    return user;
  }

  private async checkInvite(
    code: string,
    newUserId: string,
  ): Promise<{ role: Account['role']; statements: Statement[] } | null> {
    if (await this.needsFirstAccount()) {
      return matchesHash(code, hashSecret(this.config.setupInvite))
        ? { role: 'admin', statements: [] }
        : null;
    }
    const invite = await this.invites.findOpen(code);
    return invite
      ? {
          role: 'member',
          statements: [this.invites.markUsed(invite.id, newUserId)],
        }
      : null;
  }

  private async require(userId: string): Promise<StoredUser> {
    const user = await this.users.find(userId);
    if (!user) throw new ApiException('UNAUTHORIZED', 'Account not found');
    return user;
  }
}
