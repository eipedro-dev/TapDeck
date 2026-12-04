import { writeFile } from 'node:fs/promises';
import { cssVariables, tailwindTheme } from '../dist/index.js';

await writeFile(new URL('../dist/tokens.css', import.meta.url), cssVariables());
await writeFile(new URL('../dist/tailwind.css', import.meta.url), tailwindTheme());
console.log('design-tokens: tokens.css e tailwind.css gerados');
