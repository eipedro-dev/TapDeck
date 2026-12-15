import type { Action, ActionType } from '@tapdeck/shared';
import type { PlatformAdapter } from '../platform/platform-adapter';

type Executors = {
  [T in ActionType]: (
    action: Extract<Action, { type: T }>,
    adapter: PlatformAdapter,
  ) => Promise<void>;
};

/** Um executor por tipo de ação. Tipo novo no contrato não compila sem o seu executor. */
export const EXECUTORS: Executors = {
  media: ({ command }, adapter) => adapter.mediaKey(command),
  system: ({ command }, adapter) =>
    command === 'lock' ? adapter.lock() : adapter.sleep(),
  hotkey: ({ keys }, adapter) => adapter.pressKeys(keys),
  open_app: ({ target }, adapter) => adapter.openApp(target),
  open_url: ({ url }, adapter) => adapter.openUrl(url),
};
