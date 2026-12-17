import type { KeyName, MediaCommand } from '@tapdeck/shared';

/** Bit que marca tecla estendida (setas, Win...): vira a flag KEYEVENTF_EXTENDEDKEY. */
const EXTENDED = 0x100;

const NAMED_KEYS: Partial<Record<KeyName, number>> = {
  Ctrl: 0x11,
  Shift: 0x10,
  Alt: 0x12,
  Win: 0x5b | EXTENDED,
  Esc: 0x1b,
  Tab: 0x09,
  Enter: 0x0d,
  Space: 0x20,
  Backspace: 0x08,
  Delete: 0x2e | EXTENDED,
  Insert: 0x2d | EXTENDED,
  Home: 0x24 | EXTENDED,
  End: 0x23 | EXTENDED,
  PageUp: 0x21 | EXTENDED,
  PageDown: 0x22 | EXTENDED,
  Up: 0x26 | EXTENDED,
  Down: 0x28 | EXTENDED,
  Left: 0x25 | EXTENDED,
  Right: 0x27 | EXTENDED,
  PrintScreen: 0x2c | EXTENDED,
  Period: 0xbe,
};

export const MEDIA_KEYS: Record<MediaCommand, number> = {
  mute: 0xad,
  volume_down: 0xae,
  volume_up: 0xaf,
  next: 0xb0,
  previous: 0xb1,
  stop: 0xb2,
  play_pause: 0xb3,
};

/** Código virtual da tecla no Windows (VK_*). */
export function virtualKey(key: KeyName): number {
  const named = NAMED_KEYS[key];
  if (named !== undefined) return named;
  // VK_0..VK_9 e VK_A..VK_Z são iguais ao código ASCII.
  if (/^[0-9A-Z]$/.test(key)) return key.charCodeAt(0);
  const functionKey = /^F(\d+)$/.exec(key)?.[1];
  if (functionKey) return 0x70 + Number(functionKey) - 1;
  throw new Error(`Unmapped key: ${key}`);
}
