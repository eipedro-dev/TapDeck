import { z } from 'zod';
import { KEY_NAMES } from './keys';

export const MediaCommand = z.enum([
  'volume_up',
  'volume_down',
  'mute',
  'play_pause',
  'next',
  'previous',
  'stop',
]);
export type MediaCommand = z.infer<typeof MediaCommand>;

export const SystemCommand = z.enum(['lock', 'sleep']);
export type SystemCommand = z.infer<typeof SystemCommand>;

export const KeyName = z.enum(KEY_NAMES);
export type KeyName = z.infer<typeof KeyName>;

/** Protocolos permitidos no MVP. Protocolos arbitrários podem ser perigosos. */
export const ALLOWED_PROTOCOLS = ['ms-settings:'] as const;

export const AppTarget = z.discriminatedUnion('kind', [
  z
    .object({
      kind: z.literal('path'),
      // Só .exe/.lnk; sem scripts (.bat/.cmd/.ps1) e sem caracteres de controle ou de shell.
      value: z
        .string()
        .min(5)
        .max(260)
        // eslint-disable-next-line no-control-regex -- bloqueia caracteres de controle de propósito
        .regex(/^[^\x00-\x1f"<>|]+$/)
        // Só neste PC: um caminho de rede (`\\outro-pc\x.exe`) ou um endereço (`file://...`)
        // abriria um programa que está em outra máquina.
        .regex(/^(?![\\/]{2})([A-Za-z]:)?[^:]+$/)
        .regex(/\.(exe|lnk)$/i),
    })
    .strict(),
  z
    .object({
      kind: z.literal('uwp'),
      // AUMID, ex.: Microsoft.WindowsCalculator_8wekyb3d8bbwe!App
      value: z
        .string()
        .min(3)
        .max(256)
        .regex(/^[A-Za-z0-9._-]+![A-Za-z0-9._-]+$/),
    })
    .strict(),
  z
    .object({
      kind: z.literal('protocol'),
      value: z.enum(ALLOWED_PROTOCOLS),
    })
    .strict(),
]);
export type AppTarget = z.infer<typeof AppTarget>;

/** Somente http(s). Sem `new URL` de propósito: o Hermes (React Native) tem suporte parcial. */
export const HttpUrl = z
  .string()
  .max(2048)
  .regex(/^https?:\/\/[^\s/$.?#][^\s]*$/i);

export const ActionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('media'), command: MediaCommand }).strict(),
  z.object({ type: z.literal('system'), command: SystemCommand }).strict(),
  z
    .object({
      type: z.literal('hotkey'),
      keys: z
        .array(KeyName)
        .min(1)
        .max(5)
        .refine((keys) => new Set(keys).size === keys.length, 'duplicate keys'),
    })
    .strict(),
  // Sem argumentos no MVP: evita virar "executar comando" disfarçado.
  z.object({ type: z.literal('open_app'), target: AppTarget }).strict(),
  z.object({ type: z.literal('open_url'), url: HttpUrl }).strict(),
]);
export type Action = z.infer<typeof ActionSchema>;
export type ActionType = Action['type'];
