import { colors, space } from '@tapdeck/design-tokens';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View, type TextInputInstance } from 'react-native';
import { AppButton } from '../../components/app-button';
import { Card, CardRow } from '../../components/card';
import { ErrorMessage } from '../../components/error-message';
import { Screen } from '../../components/screen';
import { Steps } from '../../components/steps';
import { TextField } from '../../components/text-field';
import { useDeckService } from '../../core/deck-provider';
import { strings } from '../../i18n/pt-br';
import { typography } from '../../theme';
import { useLogin } from './use-login';

const text = strings.login;

export function LoginScreen() {
  const router = useRouter();
  const { demo } = useDeckService();
  const { busy, error, clearError, login, loginWithQr } = useLogin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const passwordField = useRef<TextInputInstance>(null);

  const submit = () => login(email, password);

  return (
    <Screen
      title={text.title}
      footer={
        <>
          <Text style={styles.note}>{text.noAccount}</Text>
          {demo && <Text style={styles.note}>{strings.common.demo}</Text>}
        </>
      }
    >
      <CardRow>
        <Card title={text.qrTitle}>
          <Steps steps={text.qrSteps} />
          <View style={styles.spacer} />
          <AppButton
            label={text.scan}
            disabled={busy}
            // A demonstração dispensa a câmera.
            onPress={() => (demo ? void loginWithQr('demo') : router.push('/scan'))}
          />
        </Card>
        <Card title={text.formTitle}>
          <View style={styles.form}>
            <TextField
              label={text.email}
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                clearError();
              }}
              invalid={error !== null}
              editable={!busy}
              keyboardType="email-address"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => passwordField.current?.focus()}
            />
            <TextField
              ref={passwordField}
              label={text.password}
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                clearError();
              }}
              invalid={error !== null}
              editable={!busy}
              secureTextEntry
              autoComplete="current-password"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="go"
              onSubmitEditing={submit}
            />
            {error !== null && <ErrorMessage>{error}</ErrorMessage>}
            <AppButton
              variant="secondary"
              label={busy ? text.submitting : text.submit}
              disabled={busy}
              onPress={submit}
            />
            {busy && (
              <Text accessibilityLiveRegion="polite" style={styles.note}>
                {text.wait}
              </Text>
            )}
          </View>
        </Card>
      </CardRow>
    </Screen>
  );
}

const styles = StyleSheet.create({
  spacer: { flex: 1 },
  // Mais junto que o cartão: com a mensagem de erro, o botão ainda cabe na altura do A10.
  form: { gap: space[2] },
  note: { ...typography.caption, color: colors.gray100 },
});
