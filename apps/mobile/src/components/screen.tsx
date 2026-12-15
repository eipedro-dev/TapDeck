import { colors, space } from '@tapdeck/design-tokens';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { strings } from '../i18n/pt-br';
import { MIN_TOUCH_SIZE, typography } from '../theme';

/** Moldura comum das telas: cabeçalho com a marca, conteúdo e rodapé. */
export function Screen({
  title,
  headerRight,
  footer,
  children,
}: {
  title: string;
  headerRight?: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}) {
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.mark}>
          {[0, 1, 2, 3].map((square) => (
            <View key={square} style={styles.markSquare} />
          ))}
        </View>
        <Text style={styles.brand}>{strings.appName}</Text>
        <View style={styles.divider} />
        <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>
          {title}
        </Text>
        {headerRight}
      </View>
      <View style={styles.content}>{children}</View>
      <View style={styles.footer}>{footer}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: space[5] },
  header: { flexDirection: 'row', alignItems: 'center', gap: space[3], height: 56 },
  mark: { flexDirection: 'row', flexWrap: 'wrap', width: 14, gap: 2 },
  markSquare: { width: 6, height: 6, borderRadius: 1.5, backgroundColor: colors.brand },
  brand: { ...typography.sectionTitle, color: colors.white },
  divider: { width: 1, height: 18, backgroundColor: colors.gray700 },
  title: { ...typography.body, flex: 1, color: colors.gray100 },
  content: { flex: 1 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: MIN_TOUCH_SIZE,
    marginTop: space[2],
    borderTopWidth: 1,
    borderTopColor: colors.gray700,
  },
});
