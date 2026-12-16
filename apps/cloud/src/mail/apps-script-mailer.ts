import type { Mail, Mailer } from './mailer';

const TIMEOUT_MS = 30_000;

/**
 * Envia pelo Gmail do projeto: um Google Apps Script recebe o pedido por HTTPS e manda o e-mail. A
 * hospedagem grátis bloqueia SMTP. O script e o passo a passo estão em `docs/PUBLICAR.md`.
 */
export class AppsScriptMailer implements Mailer {
  constructor(private readonly config: { url: string; secret: string }) {}

  async send(mail: Mail): Promise<void> {
    // O segredo vai no corpo, nunca na URL: endereços costumam ficar em logs.
    const response = await fetch(this.config.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: this.config.secret, ...mail }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    // O Apps Script responde 200 até quando falha: o que vale é o texto.
    const answer = await response.text();
    if (!response.ok || answer.trim() !== 'ok') {
      throw new Error(`Apps Script refused the mail (${response.status})`);
    }
  }
}
