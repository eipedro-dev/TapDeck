import { CloudError } from '../core/cloud-client';
import { strings } from './pt-br';

/** Mensagem para uma falha da nuvem. `fallback`: o que dizer quando não há nada mais preciso. */
export function cloudErrorMessage(error: unknown, fallback: string): string {
  const messages: Partial<Record<CloudError['code'], string>> = strings.cloudErrors;
  return (error instanceof CloudError && messages[error.code]) || fallback;
}
