import { colors, radius, space } from '@tapdeck/design-tokens';
import type { Ref } from 'react';
import { StyleSheet, TextInput, type TextInputInstance, type TextInputProps } from 'react-native';
import { MIN_TOUCH_SIZE, typography } from '../theme';

/** Campo de texto (DESIGN §7.5). O nome fica dentro dele: em paisagem falta altura. */
export function TextField({
  label,
  invalid = false,
  ...input
}: {
  label: string;
  invalid?: boolean;
  ref?: Ref<TextInputInstance>;
} & Omit<TextInputProps, 'accessibilityLabel' | 'placeholder' | 'style'>) {
  return (
    <TextInput
      accessibilityLabel={label}
      placeholder={label}
      placeholderTextColor={colors.gray100}
      cursorColor={colors.brand}
      style={[styles.input, invalid && styles.invalid]}
      {...input}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    ...typography.body,
    minHeight: MIN_TOUCH_SIZE,
    paddingHorizontal: space[3],
    color: colors.white,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.gray700,
    borderRadius: radius.md,
  },
  invalid: { borderColor: colors.error },
});
