// Gera o ícone do app a partir do símbolo da web (apps/web/public/favicon.svg), como pede o
// DESIGN §6.1. Só é preciso rodar de novo se o símbolo mudar: `node scripts/build-app-icon.mjs`.
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import sharp from 'sharp';

const CANVAS = 1024;
const BACKGROUND = '#0A0A0A';
const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 };
const root = resolve(import.meta.dirname, '..');
const target = join(root, 'apps/mobile/assets');
const symbol = await readFile(join(root, 'apps/web/public/favicon.svg'), 'utf8');

/** O símbolo no centro. `share` é quanto ele ocupa da largura. */
async function icon(file, { share, background = TRANSPARENT, svg = symbol }) {
  const size = Math.round(CANVAS * share);
  const drawing = await sharp(Buffer.from(svg), { density: 1200 }).resize(size, size).toBuffer();
  await sharp({ create: { width: CANVAS, height: CANVAS, channels: 4, background } })
    .composite([{ input: drawing, gravity: 'centre' }])
    .png({ compressionLevel: 9 })
    .toFile(join(target, file));
  console.log(file);
}

// O Android corta o ícone em círculo ou quadrado. Com 40%, os cantos do símbolo ficam dentro da
// área que nunca é cortada (um círculo com 2/3 da largura, menos uma folga).
await icon('android-icon-foreground.png', { share: 0.4 });
// A versão de uma cor só: o Android troca o branco pela cor do tema de quem usa.
const white = symbol.replace(/fill="#[0-9A-F]+"/gi, 'fill="#FFFFFF"');
await icon('android-icon-monochrome.png', { share: 0.4, svg: white });
await icon('icon.png', { share: 0.56, background: BACKGROUND });
await icon('splash-icon.png', { share: 1 });
