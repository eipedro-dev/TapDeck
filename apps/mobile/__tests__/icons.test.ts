import { ICON_KEYS } from '@tapdeck/shared';
import { ICONS } from '../src/components/icons';

it.each([...ICON_KEYS])('has a component for the "%s" icon', (key) => {
  expect(ICONS[key]).toBeDefined();
});
