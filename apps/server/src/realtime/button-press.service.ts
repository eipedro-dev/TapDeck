import { Injectable } from '@nestjs/common';
import {
  BUTTON_COOLDOWN_MS,
  ButtonPressPayload,
  type ButtonPressResult,
  type ErrorCode,
  REQUEST_ID_TTL_MS,
} from '@tapdeck/shared';
import { ActionDispatcher } from '../actions/action-dispatcher';
import { RateLimiter } from '../common/rate-limiter';
import { LayoutService } from '../layout/layout.service';

const DEVICE_LIMIT = 10;
const DEVICE_WINDOW_MS = 1000;

const refuse = (errorCode: ErrorCode): ButtonPressResult => ({
  ok: false,
  errorCode,
  durationMs: 0,
});

/** Regras do toque: o cliente só diz qual botão; a ação sai do layout do servidor. */
@Injectable()
export class ButtonPressService {
  private readonly deviceLimiter = new RateLimiter(
    DEVICE_LIMIT,
    DEVICE_WINDOW_MS,
  );
  private readonly cooldown = new RateLimiter(1, BUTTON_COOLDOWN_MS);
  private readonly recent = new Map<
    string,
    { result: Promise<ButtonPressResult>; expiresAt: number }
  >();

  constructor(
    private readonly layout: LayoutService,
    private readonly dispatcher: ActionDispatcher,
  ) {}

  press(deviceId: string, payload: unknown): Promise<ButtonPressResult> {
    const parsed = ButtonPressPayload.safeParse(payload);
    if (!parsed.success) return Promise.resolve(refuse('VALIDATION_ERROR'));
    const { requestId, buttonId } = parsed.data;

    // Pedido repetido não executa de novo: recebe a mesma resposta.
    const key = `${deviceId}:${requestId}`;
    this.forgetExpired();
    const previous = this.recent.get(key);
    if (previous) return previous.result;

    if (!this.deviceLimiter.allow(deviceId)) {
      return Promise.resolve(refuse('RATE_LIMITED'));
    }
    const result = this.execute(buttonId);
    this.recent.set(key, { result, expiresAt: Date.now() + REQUEST_ID_TTL_MS });
    return result;
  }

  private execute(buttonId: string): Promise<ButtonPressResult> {
    const button = this.layout.findButton(buttonId);
    if (!button) return Promise.resolve(refuse('NOT_FOUND'));
    if (!this.cooldown.allow(buttonId)) {
      return Promise.resolve(refuse('RATE_LIMITED'));
    }
    return this.dispatcher.dispatch(button.action);
  }

  private forgetExpired(): void {
    const now = Date.now();
    for (const [key, { expiresAt }] of this.recent) {
      if (expiresAt <= now) this.recent.delete(key);
    }
  }
}
