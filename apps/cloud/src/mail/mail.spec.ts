import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { AppsScriptMailer } from './apps-script-mailer';
import { ConsoleMailer } from './console-mailer';

const MAIL = { to: 'ana@example.com', subject: 'Senha', text: 'Um link' };

afterEach(() => jest.restoreAllMocks());

describe('AppsScriptMailer', () => {
  let server: Server;
  let received: { url?: string; body: unknown };
  let answer: { status: number; text: string };
  let mailer: AppsScriptMailer;

  beforeEach(async () => {
    answer = { status: 200, text: 'ok' };
    server = createServer((request, response) => {
      let body = '';
      request.on('data', (chunk: Buffer) => (body += chunk.toString()));
      request.on('end', () => {
        received = { url: request.url, body: JSON.parse(body) };
        response.writeHead(answer.status).end(answer.text);
      });
    });
    await new Promise<void>((resolve) =>
      server.listen(0, '127.0.0.1', resolve),
    );
    const { port } = server.address() as AddressInfo;
    const url = `http://127.0.0.1:${port}/exec`;
    mailer = new AppsScriptMailer({ url, secret: 'the-mail-secret' });
  });
  afterEach(() => new Promise((resolve) => server.close(resolve)));

  it('sends the secret in the body, never in the address', async () => {
    await mailer.send(MAIL);

    expect(received).toEqual({
      url: '/exec',
      body: { secret: 'the-mail-secret', ...MAIL },
    });
  });

  it.each([
    { status: 200, text: '<html>Entre na sua conta</html>' },
    { status: 500, text: 'ok' },
  ])('fails when the script answers %j', async (refusal) => {
    answer = refusal;
    await expect(mailer.send(MAIL)).rejects.toThrow('Apps Script');
  });
});

it('shows the mail in the terminal during development', async () => {
  const log = jest.spyOn(console, 'log').mockImplementation();

  await new ConsoleMailer().send(MAIL);

  expect(log).toHaveBeenCalledWith(expect.stringContaining(MAIL.text));
});
