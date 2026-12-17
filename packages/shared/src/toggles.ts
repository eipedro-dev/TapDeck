import { z } from 'zod';
import type { Button } from './layout';

/** Atalhos da biblioteca que ligam e desligam algo. Cada um é também o nome do seu estado. */
const TOGGLE_SHORTCUTS = [
  'record_screen',
  'obs_stream',
  'obs_record',
  'obs_mute_mic',
  'obs_mute_desktop',
  'discord_mute',
  'discord_deafen',
] as const;

export type ToggleId = 'sound' | (typeof TOGGLE_SHORTCUTS)[number];

/**
 * O que o botão liga e desliga, ou `null` se ele não fica ligado. Botões iguais, em qualquer
 * página, mostram o mesmo estado.
 */
export function toggleOf({ action, libraryKey }: Pick<Button, 'action' | 'libraryKey'>) {
  if (action.type === 'media') return action.command === 'mute' ? 'sound' : null;
  // A pessoa pode trocar as teclas na web: continua sendo o mesmo botão da biblioteca.
  if (action.type !== 'hotkey') return null;
  return TOGGLE_SHORTCUTS.find((key) => key === libraryKey) ?? null;
}

/** PC → celular: tudo que está ligado agora. Texto livre, para um app antigo aceitar um PC novo. */
export const TogglesChanged = z.object({ active: z.array(z.string().max(64)).max(64) });
export type TogglesChanged = z.infer<typeof TogglesChanged>;
