import { colors, radius, space } from '@tapdeck/design-tokens';
import { Pressable, StyleSheet, Text } from 'react-native';
import { MIN_TOUCH_SIZE, typography } from '../theme';

type Variant = 'primary' | 'secondary' | 'destructive';

/** Botão de interface (DESIGN §7.4). Os botões da grade são `DeckButton`. */
export function AppButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        styles[variant],
        (pressed || disabled) && styles.dimmed,
      ]}
    >
      <Text style={[styles.label, variant === 'primary' && styles.labelOnBrand]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: MIN_TOUCH_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[4],
    borderRadius: radius.md,
    borderWidth: 1,
  },
  primary: { backgroundColor: colors.brand, borderColor: colors.brand },
  secondary: { borderColor: colors.gray500 },
  // Só a borda é vermelha: `error` como texto não tem contraste sobre o fundo escuro.
  destructive: { borderColor: colors.error },
  dimmed: { opacity: 0.6 },
  label: { ...typography.bodyStrong, color: colors.white },
  labelOnBrand: { color: colors.bg },
});
