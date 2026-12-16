/**
 * O texto de um erro para o log. O Drizzle põe na mensagem os valores da consulta, e eles podem ser
 * um e-mail ou o hash de uma senha: daqui saem só o comando e a causa.
 */
export function loggable(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  const cause = error.cause === undefined ? '' : `\nCausa: ${loggable(error.cause)}`;
  if ('query' in error && 'params' in error) return `Failed query: ${String(error.query)}${cause}`;
  return (error.stack ?? error.message) + cause;
}
