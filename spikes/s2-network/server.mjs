// Spike S2 — servidor trivial na rede local.
//   cd spikes/s2-network && npm install && npm run server
// Mostra os IPs e um QR de teste (tapdeck://pair?...) para o spike S3.
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { networkInterfaces } from 'node:os';
import process from 'node:process';
import qrcode from 'qrcode-terminal';
import { Server } from 'socket.io';

const PORT = Number(process.env.PORT ?? 3737);

const http = createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true, at: Date.now() }));
    return;
  }
  res.writeHead(404).end();
});

const io = new Server(http);
io.on('connection', (socket) => {
  console.log(`conectou: ${socket.id} de ${socket.handshake.address}`);
  socket.on('ping:test', (n, ack) => ack?.(n)); // eco: o cliente mede a ida e volta
  socket.on('button:press', (payload, ack) => {
    console.log('press', payload);
    ack?.({ ok: true, durationMs: 0 });
  });
  socket.on('disconnect', (reason) => console.log(`desconectou: ${socket.id} (${reason})`));
});

http.listen(PORT, '0.0.0.0', () => {
  console.log(`Servidor na porta ${PORT}. Use um destes endereços no celular:`);
  const hosts = [];
  for (const [name, addrs] of Object.entries(networkInterfaces())) {
    for (const addr of addrs ?? []) {
      if (addr.family === 'IPv4' && !addr.internal) {
        hosts.push(addr.address);
        console.log(`  http://${addr.address}:${PORT}   (${name})`);
      }
    }
  }
  const host = hosts[0];
  if (host) {
    const code = randomBytes(16).toString('base64url');
    const url = `tapdeck://pair?host=${host}&port=${PORT}&code=${code}&v=1`;
    console.log(`\nQR de teste para o spike S3 (${url}):\n`);
    qrcode.generate(url, { small: true });
  }
});
