import type { NextFunction, Request, Response } from 'express';
import { BlockList } from 'node:net';
import type { ApiErrorBody } from '@tapdeck/shared';

// Loopback e faixas privadas (ARCHITECTURE §8.1). O servidor escuta só em IPv4.
const allowed = new BlockList();
allowed.addSubnet('127.0.0.0', 8);
allowed.addSubnet('10.0.0.0', 8);
allowed.addSubnet('172.16.0.0', 12);
allowed.addSubnet('192.168.0.0', 16);

export function isPrivateAddress(address: string | undefined): boolean {
  if (!address) return false;
  // Em socket de pilha dupla, o IPv4 chega como `::ffff:192.168.0.2`.
  return allowed.check(address.replace(/^::ffff:/i, ''), 'ipv4');
}

/** Recusa quem não está na rede local. Usa o IP do socket: cabeçalhos podem ser forjados. */
export function privateNetworkOnly(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (isPrivateAddress(req.socket.remoteAddress)) return next();
  const body: ApiErrorBody = {
    code: 'FORBIDDEN',
    message: 'Local network only',
  };
  res.status(403).json(body);
}
