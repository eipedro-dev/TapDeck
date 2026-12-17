import type { NextFunction, Request, Response } from 'express';
import type { IncomingMessage } from 'node:http';
import { BlockList, isIPv4 } from 'node:net';
import type { ApiErrorBody } from '@tapdeck/shared';

// Loopback e faixas privadas (ARCHITECTURE §8.1). O servidor escuta só em IPv4.
const loopback = new BlockList();
loopback.addSubnet('127.0.0.0', 8);
const local = new BlockList();
local.addSubnet('10.0.0.0', 8);
local.addSubnet('172.16.0.0', 12);
local.addSubnet('192.168.0.0', 16);

function isIn(lists: BlockList[], address = ''): boolean {
  // Em socket de pilha dupla, o IPv4 chega como `::ffff:192.168.0.2`.
  const ipv4 = address.replace(/^::ffff:/i, '');
  return isIPv4(ipv4) && lists.some((list) => list.check(ipv4, 'ipv4'));
}

export const isLoopback = (address: string | undefined): boolean =>
  isIn([loopback], address);

export const isPrivateAddress = (address: string | undefined): boolean =>
  isIn([loopback, local], address);

/**
 * Aceita só a rede local e só páginas do próprio Tapdeck.
 * - O IP vem do socket: cabeçalhos podem ser forjados.
 * - `Host` precisa ser este PC. Barra o DNS rebinding: um site que aponta o próprio domínio para
 *   127.0.0.1 e tenta falar com o servidor pelo seu navegador.
 * - `Origin`, quando vem, precisa ser o mesmo endereço. Barra pedidos de outros sites (CSRF).
 */
export function isTrustedRequest({ socket, headers }: IncomingMessage) {
  const { host, origin } = headers;
  const hostname = host?.replace(/:\d+$/, '');
  return (
    isPrivateAddress(socket.remoteAddress) &&
    (hostname === 'localhost' || isPrivateAddress(hostname)) &&
    (origin === undefined || origin === `http://${host}`)
  );
}

export function trustedRequestsOnly(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (isTrustedRequest(req)) return next();
  const body: ApiErrorBody = {
    code: 'FORBIDDEN',
    message: 'Local network only',
  };
  res.status(403).json(body);
}
