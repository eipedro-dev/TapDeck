import type { Button, IconRef } from '@tapdeck/shared';

type Appearance = Pick<Button, 'icon' | 'color' | 'gradient' | 'labelColor'>;

interface AppearanceRow {
  iconKind: IconRef['kind'];
  iconRef: string;
  color: string;
  gradient: boolean;
  labelColor: NonNullable<Appearance['labelColor']> | null;
}

/** Colunas do ícone. */
export const toIconRow = (icon: IconRef) => ({
  iconKind: icon.kind,
  iconRef: icon.kind === 'builtin' ? icon.key : icon.assetId,
});

export function fromAppearanceRow(row: AppearanceRow): Appearance {
  return {
    icon:
      row.iconKind === 'builtin'
        ? { kind: 'builtin', key: row.iconRef }
        : { kind: 'image', assetId: row.iconRef },
    color: row.color,
    gradient: row.gradient,
    ...(row.labelColor && { labelColor: row.labelColor }),
  };
}
