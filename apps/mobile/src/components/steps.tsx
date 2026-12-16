import { colors } from '@tapdeck/design-tokens';
import { StyleSheet, Text } from 'react-native';
import { typography } from '../theme';

/** Passo a passo numerado. */
export function Steps({ steps }: { steps: readonly string[] }) {
  return steps.map((step, index) => (
    <Text key={step} style={styles.step}>
      {index + 1}. {step}
    </Text>
  ));
}

const styles = StyleSheet.create({
  step: { ...typography.body, color: colors.gray100 },
});
