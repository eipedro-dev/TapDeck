import { BRAND_ICON_KEYS, GLYPH_ICON_KEYS } from '@tapdeck/shared';
import { BRAND_ICONS } from '../src/components/brand-icons';
import { ICONS } from '../src/components/icons';

it.each([...GLYPH_ICON_KEYS])('has a component for the "%s" icon', (key) => {
  expect(ICONS[key]).toBeDefined();
});

// Faltou algum? Rode `pnpm build:brand-icons` e inclua o arquivo em `brand-icons.ts`.
it.each(BRAND_ICON_KEYS)('has an image for the "%s" logo', (key) => {
  expect(BRAND_ICONS[key]).toBeDefined();
});
