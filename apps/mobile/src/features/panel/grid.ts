import { space } from '@tapdeck/design-tokens';
import type { Page } from '@tapdeck/shared';
import { MIN_TOUCH_SIZE } from '../../theme';

const MIN_ICON_SIZE = 20;
const MAX_ICON_SIZE = 40;
const ICON_RATIO = 0.4;

export interface GridMetrics {
  gap: number;
  cellWidth: number;
  cellHeight: number;
  iconSize: number;
  /** Passa da altura disponível quando as linhas não cabem; aí a página rola. */
  contentHeight: number;
}

/** Divide o espaço medido pela grade da página, sem deixar a célula menor que o alvo de toque. */
export function gridMetrics(
  { rows, cols }: Pick<Page, 'rows' | 'cols'>,
  width: number,
  height: number,
): GridMetrics {
  const gap = cols >= 5 ? space[2] : space[3];
  const cellWidth = (width - gap * (cols - 1)) / cols;
  const cellHeight = Math.max(MIN_TOUCH_SIZE, (height - gap * (rows - 1)) / rows);
  const idealIcon = Math.round(Math.min(cellWidth, cellHeight) * ICON_RATIO);
  return {
    gap,
    cellWidth,
    cellHeight,
    iconSize: Math.min(MAX_ICON_SIZE, Math.max(MIN_ICON_SIZE, idealIcon)),
    contentHeight: cellHeight * rows + gap * (rows - 1),
  };
}
