import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  type Action,
  ActionSchema,
  type ButtonPressResult,
} from '@tapdeck/shared';
import {
  PLATFORM_ADAPTER,
  type PlatformAdapter,
} from '../platform/platform-adapter';
import { EXECUTORS } from './executors';

/** Único caminho até o sistema operacional. Revalida a ação antes de executar. */
@Injectable()
export class ActionDispatcher {
  private readonly logger = new Logger(ActionDispatcher.name);

  constructor(
    @Inject(PLATFORM_ADAPTER) private readonly adapter: PlatformAdapter,
  ) {}

  async dispatch(input: unknown): Promise<ButtonPressResult> {
    const startedAt = performance.now();
    const durationMs = () => Math.round(performance.now() - startedAt);
    try {
      const action = ActionSchema.parse(input);
      const execute = EXECUTORS[action.type] as (
        action: Action,
        adapter: PlatformAdapter,
      ) => Promise<void>;
      await execute(action, this.adapter);
      return { ok: true, durationMs: durationMs() };
    } catch (error) {
      this.logger.warn(`Ação falhou: ${(error as Error).message}`);
      return {
        ok: false,
        errorCode: 'ACTION_FAILED',
        durationMs: durationMs(),
      };
    }
  }
}
