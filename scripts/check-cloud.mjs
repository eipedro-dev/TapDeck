// Confere a nuvem depois de publicar: `pnpm check:cloud https://seu-tapdeck.onrender.com`.
// Só faz pedidos sem conta, e nada do que ele envia altera dados.
const origin = new URL(process.argv[2] ?? 'http://localhost:3800').origin;
const WAKE_UP_MS = 100_000;
/** Endereço reservado para exemplos: ninguém tem este IP. */
const FORGED_IP = '203.0.113.1';

let failures = 0;
function report(ok, name, help = '') {
  if (!ok) failures += 1;
  console.log(ok ? `  ok     ${name}` : `  FALHA  ${name}\n         ${help}`);
}
const get = (path, options) =>
  fetch(origin + path, { redirect: 'manual', signal: AbortSignal.timeout(WAKE_UP_MS), ...options });

console.log(`\nConferindo ${origin} (parada, ela leva até um minuto para acordar)\n`);

const health = await get('/api/health').catch((error) => error);
if (!health.ok) {
  report(false, 'está no ar', `Veja os "Logs" no painel da hospedagem. ${health.cause ?? ''}`);
  process.exit(1);
}
report(true, 'está no ar');

report(origin.startsWith('https://'), 'usa HTTPS', 'Em produção, o endereço começa com https://.');
const insecure = await fetch(origin.replace(/^https/, 'http'), { redirect: 'manual' });
report(
  insecure.headers.get('location')?.startsWith('https://'),
  'leva quem digita http:// para https://',
  'Ligue o redirecionamento na hospedagem.',
);
report(
  health.headers.has('strict-transport-security') && health.headers.has('content-security-policy'),
  'envia os cabeçalhos de segurança',
  'Confira se NODE_ENV é "production" e se o endereço da web está certo.',
);

const page = await get('/entrar');
report((await page.text()).includes('<div id="root"'), 'entrega a web', 'A web não foi compilada.');
report(
  (await get('/api/layout')).status === 401,
  'recusa quem não tem conta',
  'Não use até corrigir.',
);
const stranger = await get('/api/auth/logout', {
  method: 'POST',
  headers: { Origin: 'https://example.com' },
});
report(stranger.status === 403, 'recusa pedidos de outros sites', 'Não use até corrigir.');

// Os limites de tentativas contam por IP. Quantos intermediários a hospedagem tem na frente decide
// se a nuvem lê o IP da pessoa, o de um intermediário ou um inventado.
const { ip } = await (
  await get('/api/health', { headers: { 'X-Forwarded-For': FORGED_IP } })
).json();
// O próprio intermediário (Cloudflare) conta de que IP o pedido saiu.
const trace = await get('/cdn-cgi/trace').then((response) => response.text());
const mine = /^ip=(.+)$/m.exec(trace)?.[1];
if (ip === FORGED_IP) {
  report(false, 'lê o IP certo', 'Aceita IP inventado: diminua TAPDECK_CLOUD_PROXY_HOPS em 1.');
} else if (mine) {
  const help = `Viu ${ip}, e o seu é ${mine}: aumente TAPDECK_CLOUD_PROXY_HOPS em 1.`;
  report(ip === mine, 'lê o IP certo', help);
} else {
  console.log(`  ?      vê você como ${ip}: compare com o que aparece em https://ifconfig.me`);
}

console.log(failures ? `\n${failures} ponto(s) para corrigir.\n` : '\nTudo certo.\n');
process.exitCode = failures ? 1 : 0;
