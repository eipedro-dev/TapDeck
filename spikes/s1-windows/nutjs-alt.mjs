// Spike S1 (alternativa): teclas com uma biblioteca nativa, para comparar com run.mjs.
//   cd spikes/s1-windows && npm install @nut-tree-fork/nut-js && node nutjs-alt.mjs
// ATENÇÃO: confira os nomes do enum `Key` na versão instalada (a API pode variar entre forks/versões).
import { keyboard, Key } from '@nut-tree-fork/nut-js';
import { performance } from 'node:perf_hooks';

async function combo(...keys) {
  await keyboard.pressKey(...keys);
  await keyboard.releaseKey(...keys);
}

const samples = [];
for (let i = 0; i < 30; i += 1) {
  const t = performance.now();
  await combo(i % 2 === 0 ? Key.AudioVolUp : Key.AudioVolDown);
  samples.push(performance.now() - t);
}
samples.sort((a, b) => a - b);
console.log(`nut.js: p50=${samples[15].toFixed(0)}ms p95=${samples[28].toFixed(0)}ms`);

// Win+D (mostrar área de trabalho). O nome da tecla Windows pode ser Key.LeftWin ou Key.LeftSuper.
// await combo(Key.LeftWin, Key.D);
