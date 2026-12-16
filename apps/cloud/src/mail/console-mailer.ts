import type { Mail, Mailer } from './mailer';

/** No desenvolvimento, o e-mail aparece no terminal. Em produção, nunca é usado. */
export class ConsoleMailer implements Mailer {
  send({ to, subject, text }: Mail): Promise<void> {
    console.log(`\n--- E-mail para ${to}: ${subject}\n${text}\n---\n`);
    return Promise.resolve();
  }
}
