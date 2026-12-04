// Mede a latência do eco Socket.IO a partir do próprio PC (referência "sem Wi-Fi").
//   node client-node.mjs [host] [porta]
import { performance } from 'node:perf_hooks';
import process from 'node:process';
import { io } from 'socket.io-client';

const host = process.argv[2] ?? '127.0.0.1';
const port = process.argv[3] ?? '3737';
const socket = io(`http://${host}:${port}`, { transports: ['websocket'] });

socket.on('connect_error', (error) => {
  console.error('erro de conexão:', error.message);
  process.exit(1);
});

socket.on('connect', async () => {
  const samples = [];
  for (let i = 0; i < 50; i += 1) {
    const t = performance.now();
    await new Promise((done) => socket.emit('ping:test', i, done));
    samples.push(performance.now() - t);
  }
  samples.sort((a, b) => a - b);
  console.log(
    `eco: p50=${samples[25].toFixed(1)}ms p95=${samples[47].toFixed(1)}ms max=${samples.at(-1).toFixed(1)}ms`,
  );
  socket.close();
});
