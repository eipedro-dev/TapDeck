import type { Page } from '@tapdeck/shared';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { DeckPage, type DeckPageProps } from './deck-page';

interface DeckPagerProps extends Pick<
  DeckPageProps,
  'disabled' | 'activeToggles' | 'getImageSource' | 'onPressButton'
> {
  pages: Page[];
  onPageChange: (index: number) => void;
}

/** Uma página por vez, com deslize horizontal nativo. Mede o espaço antes de desenhar a grade. */
export function DeckPager({ pages, onPageChange, ...pageProps }: DeckPagerProps) {
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });

  return (
    <View
      testID="deck-pager"
      style={styles.pager}
      onLayout={({ nativeEvent: { layout } }) =>
        setSize({ width: layout.width, height: layout.height })
      }
    >
      {width > 0 && (
        <FlatList
          testID="deck-pages"
          data={pages}
          extraData={pageProps}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          keyExtractor={(page) => page.id}
          initialNumToRender={1}
          windowSize={3}
          getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
          onMomentumScrollEnd={({ nativeEvent }) =>
            onPageChange(Math.round(nativeEvent.contentOffset.x / width))
          }
          renderItem={({ item }) => (
            <DeckPage page={item} width={width} height={height} {...pageProps} />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({ pager: { flex: 1 } });
