import {
  createParamDecorator,
  type ExecutionContext,
  SetMetadata,
} from '@nestjs/common';
import type { Request } from 'express';

/**
 * Quem pode chamar a rota. Sem `@Access`, vale `web`: esquecer o decorador fecha a rota, nunca abre.
 * - `public`: qualquer um. Precisa de um motivo escrito ao lado.
 * - `web`: conta com a sessão aberta no navegador.
 * - `admin`: como `web`, e administrador.
 * - `account`: sessão do navegador ou do celular.
 * - `pc`: um PC vinculado.
 */
export type AccessLevel = 'public' | 'web' | 'admin' | 'account' | 'pc';

export const ACCESS_KEY = 'tapdeck:access';
export const Access = (level: AccessLevel) => SetMetadata(ACCESS_KEY, level);

export interface SessionInfo {
  userId: string;
  sessionId: string;
  kind: 'web' | 'mobile';
}
/** Quem fez o pedido, já conferido pelo `AccessGuard`. */
export type Caller = SessionInfo | { kind: 'pc'; userId: string; pcId: string };
export type CallerRequest = Request & { caller?: Caller };

const callerOf = (context: ExecutionContext): Caller => {
  const { caller } = context.switchToHttp().getRequest<CallerRequest>();
  if (!caller) throw new Error('This route has no caller: check its @Access');
  return caller;
};

/** A conta dona do pedido. Sai da sessão, nunca do que o cliente envia. */
export const UserId = createParamDecorator(
  (_: unknown, context: ExecutionContext) => callerOf(context).userId,
);

export const Session = createParamDecorator(
  (_: unknown, context: ExecutionContext): SessionInfo => {
    const caller = callerOf(context);
    if (caller.kind === 'pc') throw new Error('A PC has no session');
    return caller;
  },
);

export const PcId = createParamDecorator(
  (_: unknown, context: ExecutionContext): string => {
    const caller = callerOf(context);
    if (caller.kind !== 'pc') throw new Error('Only a PC has this id');
    return caller.pcId;
  },
);
