// Gera os logotipos do celular a partir dos originais da web (apps/web/public/assets/icons).
// Os originais têm mais de 1000 px, e o React Native não desenha SVG: cada um vira um WebP de
// 192 px. Trocou ou incluiu um ícone na web? Rode `pnpm build:brand-icons`.
import { mkdir, readdir, rm } from 'node:fs/promises';
import { join, parse, resolve } from 'node:path';
import sharp from 'sharp';

const SIZE = 192;
const root = resolve(import.meta.dirname, '..');
const source = join(root, 'apps/web/public/assets/icons');
const target = join(root, 'apps/mobile/assets/brand-icons');

const files = (await readdir(source, { recursive: true })).filter((file) =>
  /\.(svg|webp|png)$/.test(file),
);

await rm(target, { recursive: true, force: true });
await mkdir(target, { recursive: true });
for (const file of files) {
  const { name } = parse(file);
  const { size } = await sharp(join(source, file))
    .resize(SIZE, SIZE, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 90, alphaQuality: 100 })
    .toFile(join(target, `${name}.webp`));
  console.log(`${name}.webp`.padEnd(28), `${(size / 1024).toFixed(1)} KB`);
}
console.log(`\n${files.length} logotipos em apps/mobile/assets/brand-icons`);
