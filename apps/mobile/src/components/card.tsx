import { colors, radius, space } from '@tapdeck/design-tokens';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { typography } from '../theme';

/** Cartões lado a lado; rola se a altura não der (tela baixa ou teclado aberto). */
export function CardRow({ children }: { children: ReactNode }) {
  return (
    <ScrollView contentContainerStyle={styles.row} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

export function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexGrow: 1, gap: space[3] },
  card: {
    flex: 1,
    gap: space[3],
    padding: space[4],
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceRaised,
  },
  title: { ...typography.sectionTitle, color: colors.white },
});
