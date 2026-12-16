export interface Mail {
  to: string;
  subject: string;
  text: string;
}

export const MAILER = Symbol('MAILER');

export interface Mailer {
  send(mail: Mail): Promise<void>;
}
