import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  ApiException,
  createSecret,
  hashSecret,
  loggable,
} from '@tapdeck/server-common';
import {
  buildCloudLink,
  PASSWORD_RESET_TTL_MS,
  type ResetPasswordInput,
} from '@tapdeck/shared';
import { and, eq, gt } from 'drizzle-orm';
import { APP_CONFIG, type AppConfig } from '../config/config';
import { type AppDatabase, DATABASE } from '../database/database';
import { passwordResets } from '../database/schema';
import { MAILER, type Mailer } from '../mail/mailer';
import { AuthLimits } from './auth-limits';
import { hashPassword } from './password';
import { SessionsService } from './sessions.service';
import { type StoredUser, UserRepository } from './user.repository';

const TOKEN_BYTES = 32;

@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    @Inject(DATABASE) private readonly db: AppDatabase,
    @Inject(MAILER) private readonly mailer: Mailer,
    private readonly users: UserRepository,
    private readonly sessions: SessionsService,
    private readonly limits: AuthLimits,
  ) {}

  /**
   * Não espera o envio nem diz se a conta existe: a resposta é a mesma, no mesmo tempo. Devolve o
   * trabalho em andamento só para os testes.
   */
  request(ip: string, email: string): { sending: Promise<void> } {
    if (!this.limits.beforeResetMail(ip, email)) {
      return { sending: Promise.resolve() };
    }
    const sending = this.sendLink(email).catch((error: unknown) =>
      this.logger.error(loggable(error)),
    );
    return { sending };
  }

  /** Troca a senha e encerra todas as sessões. O link vale uma vez. */
  async reset(ip: string, { token, password }: ResetPasswordInput) {
    this.limits.beforeCode(ip);
    const [used] = await this.db
      .delete(passwordResets)
      .where(
        and(
          eq(passwordResets.tokenHash, hashSecret(token)),
          gt(passwordResets.expiresAt, Date.now()),
        ),
      )
      .returning({ userId: passwordResets.userId });
    if (!used) {
      throw new ApiException('RESET_LINK_INVALID', 'Invalid or expired link');
    }
    await this.users.setPassword(used.userId, await hashPassword(password));
    await this.sessions.endOthers(used.userId);
  }

  private async sendLink(email: string): Promise<void> {
    const user = await this.users.findByEmail(email);
    if (!user) return;

    const token = createSecret(TOKEN_BYTES);
    const set = {
      tokenHash: hashSecret(token),
      expiresAt: Date.now() + PASSWORD_RESET_TTL_MS,
    };
    await this.db
      .insert(passwordResets)
      .values({ userId: user.id, ...set })
      .onConflictDoUpdate({ target: passwordResets.userId, set });
    await this.mailer.send({
      to: user.email,
      subject: 'Tapdeck: criar uma senha nova',
      text: resetText(
        user,
        buildCloudLink(this.config.origin, 'passwordReset', token),
      ),
    });
  }
}

const resetText = ({ name }: StoredUser, link: string) =>
  [
    `Olá, ${name}.`,
    '',
    'Alguém pediu uma senha nova para a sua conta do Tapdeck. Para criar, abra:',
    link,
    '',
    `O link vale por ${PASSWORD_RESET_TTL_MS / 60_000} minutos e uma vez só.`,
    'Se não foi você, ignore este e-mail: a sua senha continua a mesma.',
  ].join('\n');
