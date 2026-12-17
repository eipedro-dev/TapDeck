import { colors } from '@tapdeck/design-tokens';
import { toggleOf, type Page } from '@tapdeck/shared';
import { memo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { DeckButton } from '../../components/deck-button';
import type { DeckService } from '../../core/deck-service';
import { strings } from '../../i18n/pt-br';
import { typography } from '../../theme';
import { gridMetrics } from './grid';

export interface DeckPageProps {
  page: Page;
  width: number;
  height: number;
  disabled: boolean;
  activeToggles: readonly string[];
  getImageSource: DeckService['getImageSource'];
  onPressButton: (buttonId: string) => void;
}

export const DeckPage = memo(function DeckPage({
  page,
  width,
  height,
  disabled,
  activeToggles,
  getImageSource,
  onPressButton,
}: DeckPageProps) {
  if (page.buttons.length === 0) {
    return (
      <View style={[styles.empty, { width, height }]}>
        <Text style={styles.emptyText}>{strings.panel.emptyPage}</Text>
      </View>
    );
  }

  const { gap, cellWidth, cellHeight, iconSize, contentHeight } = gridMetrics(page, width, height);
  return (
    <ScrollView
      style={{ width, height }}
      contentContainerStyle={{ height: contentHeight }}
      scrollEnabled={contentHeight > height + 1}
    >
      {/* Opacidade uma vez, na grade inteira, em vez de em cada botão. */}
      <View testID={`page-${page.id}`} style={[styles.grid, disabled && styles.disabled]}>
        {page.buttons.map((button) => (
          <DeckButton
            key={button.id}
            button={button}
            number={button.row * page.cols + button.col + 1}
            left={button.col * (cellWidth + gap)}
            top={button.row * (cellHeight + gap)}
            width={cellWidth}
            height={cellHeight}
            iconSize={iconSize}
            disabled={disabled}
            active={activeToggles.includes(toggleOf(button) ?? '')}
            imageSource={
              button.icon.kind === 'image' ? getImageSource(button.icon.assetId) : undefined
            }
            onPress={onPressButton}
          />
        ))}
      </View>
    </ScrollView>
  );
});

const styles = StyleSheet.create({
  grid: { flex: 1 },
  disabled: { opacity: 0.4 },
  empty: { alignItems: 'center', justifyContent: 'center' },
  emptyText: { ...typography.body, color: colors.gray100 },
});
