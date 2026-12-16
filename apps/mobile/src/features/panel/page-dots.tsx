import { colors, gradientBrand, space } from '@tapdeck/design-tokens';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import { strings } from '../../i18n/pt-br';

export function PageDots({ count, current }: { count: number; current: number }) {
  if (count < 2) return null;
  return (
    <View
      accessible
      accessibilityLabel={strings.panel.page(current + 1, count)}
      style={styles.dots}
    >
      {Array.from({ length: count }, (_, index) =>
        index === current ? (
          <LinearGradient
            key={index}
            colors={gradientBrand}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.active}
          />
        ) : (
          <View key={index} style={styles.dot} />
        ),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  dots: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  dot: { width: 6, height: 4, borderRadius: 2, backgroundColor: colors.gray500 },
  active: { width: 24, height: 4, borderRadius: 2 },
});
