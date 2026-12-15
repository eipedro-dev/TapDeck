import { colors, radius, space } from '@tapdeck/design-tokens';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import AlertCircle from 'reicon-react-native/icons/AlertCircle';
import { AppButton } from '../../components/app-button';
import { strings } from '../../i18n/pt-br';
import { MIN_TOUCH_SIZE, typography } from '../../theme';

const CODE_LENGTH = 6;
const text = strings.pairing;

export function PairingCodeForm({
  busy,
  error,
  onError,
  onSubmit,
}: {
  busy: boolean;
  error: string | null;
  onError: (error: string | null) => void;
  onSubmit: (code: string) => void;
}) {
  const [code, setCode] = useState('');

  const submit = () => {
    if (code.length === CODE_LENGTH) onSubmit(code);
    else onError(text.errors.format);
  };

  return (
    <>
      <Text style={styles.help}>{text.codeHelp}</Text>
      <TextInput
        accessibilityLabel={text.codeTitle}
        value={code}
        onChangeText={(value) => {
          setCode(value.replace(/\D/g, ''));
          onError(null);
        }}
        onSubmitEditing={submit}
        editable={!busy}
        keyboardType="number-pad"
        maxLength={CODE_LENGTH}
        style={[styles.input, error !== null && styles.inputError]}
      />
      {error !== null && (
        <View accessibilityRole="alert" style={styles.error}>
          <AlertCircle size={16} color={colors.white} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}
      <AppButton variant="secondary" label={text.submit} disabled={busy} onPress={submit} />
    </>
  );
}

const styles = StyleSheet.create({
  help: { ...typography.secondary, color: colors.gray100 },
  input: {
    ...typography.monoLarge,
    minHeight: MIN_TOUCH_SIZE,
    letterSpacing: 6,
    paddingHorizontal: space[3],
    color: colors.white,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.gray700,
    borderRadius: radius.md,
  },
  inputError: { borderColor: colors.error },
  error: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  errorText: { ...typography.secondary, flex: 1, color: colors.white },
});
