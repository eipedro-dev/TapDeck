import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ApiException } from '@tapdeck/server-common';
import type { Request } from 'express';
import { AccountsService } from '../accounts/accounts.service';
import { readAccessCookie } from '../accounts/session-cookies';
import { SessionsService } from '../accounts/sessions.service';
import {
  ACCESS_KEY,
  type AccessLevel,
  type CallerRequest,
  type SessionInfo,
} from '../common/access';
import type { PcSocket } from '../pcs/pc-socket';
import { PcsService } from '../pcs/pcs.service';

const bearerOf = ({ headers }: Request) =>
  /^Bearer (\S+)$/.exec(headers.authorization ?? '')?.[1];

/** O token do PC é conferido ao conectar (`PcGateway`), antes de qualquer evento ser ouvido. */
const isLinkedPc = (context: ExecutionContext) =>
  Boolean(context.switchToWs().getClient<PcSocket>().data.pc);

/**
 * Vale para todas as rotas e para os eventos que os canais recebem. Uma rota sem `@Access` exige a sessão do navegador: esquecer o
 * decorador fecha a porta, nunca abre.
 */
@Injectable()
export class AccessGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly sessions: SessionsService,
    private readonly accounts: AccountsService,
    private readonly pcs: PcsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const level =
      this.reflector.getAllAndOverride<AccessLevel | undefined>(ACCESS_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? 'web';
    if (level === 'public') return true;
    if (context.getType() === 'ws')
      return level === 'pc' && isLinkedPc(context);

    const request = context.switchToHttp().getRequest<CallerRequest>();
    if (level === 'pc') {
      const pc = await this.pcs.authenticate(bearerOf(request));
      if (!pc) throw new ApiException('UNAUTHORIZED', 'Unknown PC');
      request.caller = { kind: 'pc', userId: pc.userId, pcId: pc.id };
      return true;
    }

    const session = await this.sessionOf(request);
    // A sessão do celular só abre o que é dele: quem a copiar não mexe no deck nem nos convites.
    if (!session || (level !== 'account' && session.kind !== 'web')) {
      throw new ApiException('UNAUTHORIZED', 'Sign in first');
    }
    if (level === 'admin') await this.requireAdmin(session);
    request.caller = session;
    return true;
  }

  private async sessionOf(request: Request): Promise<SessionInfo | undefined> {
    const token = bearerOf(request) ?? readAccessCookie(request.headers.cookie);
    return token ? this.sessions.authenticate(token) : undefined;
  }

  private async requireAdmin({ userId }: SessionInfo): Promise<void> {
    const { role } = await this.accounts.get(userId);
    if (role !== 'admin') throw new ApiException('FORBIDDEN', 'Admins only');
  }
}
