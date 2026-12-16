import { Inject, Injectable } from '@nestjs/common';
import {
  ApiErrorBody,
  type ErrorCode,
  type PcActivity,
  PcLinkResult,
  PcState,
  StartedPcLink,
} from '@tapdeck/shared';
import { z } from 'zod';
import { APP_CONFIG, type AppConfig } from '../config/config';

/** Na hospedagem grátis, a nuvem dorme e leva cerca de um minuto para acordar. */
const TIMEOUT_MS = 90_000;

/**
 * - `OFFLINE`: não houve resposta da nuvem, ou não foi dela.
 * - `UNKNOWN_ANSWER`: ela respondeu algo que esta versão não entende.
 */
export type CloudErrorCode = ErrorCode | 'OFFLINE' | 'UNKNOWN_ANSWER';

export class CloudError extends Error {
  constructor(readonly code: CloudErrorCode) {
    super(code);
  }
}

export const cloudErrorCode = (error: unknown): CloudErrorCode =>
  error instanceof CloudError ? error.code : 'INTERNAL_ERROR';

interface CloudRequest {
  token?: string;
  body?: object;
}

/** Os pedidos deste PC para a nuvem. Só saída: ela não tem como chamar o PC. */
@Injectable()
export class CloudClient {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  startLink(name: string): Promise<StartedPcLink> {
    return this.request(StartedPcLink, '/pcs/link', { body: { name } });
  }

  claimLink(secret: string): Promise<PcLinkResult> {
    return this.request(PcLinkResult, '/pcs/link/claim', { body: { secret } });
  }

  getState(token: string): Promise<PcState> {
    return this.request(PcState, '/pc/state', { token });
  }

  async sendActivity(token: string, entries: PcActivity[]): Promise<void> {
    await this.request(z.null(), '/pc/activity', { token, body: { entries } });
  }

  private async request<T>(
    schema: z.ZodType<T>,
    path: string,
    { token, body }: CloudRequest,
  ): Promise<T> {
    const { ok, content } = await this.send(path, { token, body });
    if (!ok) {
      const error = ApiErrorBody.safeParse(content);
      throw new CloudError(error.success ? error.data.code : 'OFFLINE');
    }
    const answer = schema.safeParse(content);
    if (!answer.success) throw new CloudError('UNKNOWN_ANSWER');
    return answer.data;
  }

  private async send(path: string, { token, body }: CloudRequest) {
    try {
      const response = await fetch(`${this.config.cloudOrigin}/api${path}`, {
        method: body ? 'POST' : 'GET',
        headers: {
          ...(body && { 'Content-Type': 'application/json' }),
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: body && JSON.stringify(body),
        // O token só vai para o endereço configurado.
        redirect: 'error',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      const text = await response.text();
      const content: unknown = text === '' ? null : JSON.parse(text);
      return { ok: response.ok, content };
    } catch {
      // Sem rede, ou uma página no lugar da API: um portal de Wi-Fi, a hospedagem reiniciando.
      throw new CloudError('OFFLINE');
    }
  }
}
