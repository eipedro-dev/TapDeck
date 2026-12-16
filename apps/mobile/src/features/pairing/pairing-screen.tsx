import { colors, space } from '@tapdeck/design-tokens';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import ChevronLeft from 'reicon-react-native/icons/ChevronLeft';
import { AppButton } from '../../components/app-button';
import { Card, CardRow } from '../../components/card';
import { FooterLink } from '../../components/footer-link';
import { Screen } from '../../components/screen';
import { ServerSummary } from '../../components/server-summary';
import { useConnectionStatus, useDeckService } from '../../core/deck-provider';
import { strings } from '../../i18n/pt-br';
import { typography } from '../../theme';
import { PairingCodeForm } from './pairing-code-form';
import { usePairing } from './use-pairing';

const text = strings.pairing;

export function PairingScreen() {
  const router = useRouter();
  const service = useDeckService();
  const status = useConnectionStatus();
  const { busy, error, setError, pair } = usePairing();

  const paired = service.getServerName() !== null;

  return (
    <Screen
      title={text.title}
      footer={
        <>
          {paired ? (
            <FooterLink
              icon={ChevronLeft}
              label={strings.common.backToPanel}
              onPress={() => router.dismissTo('/panel')}
            />
          ) : (
            <View />
          )}
          {service.demo && <Text style={styles.note}>{text.demo}</Text>}
        </>
      }
    >
      <CardRow>
        <Card title={text.stateTitle}>
          <ServerSummary serverName={service.getServerName()} status={status} />
          {paired && (status === 'idle' || status === 'offline') && (
            <AppButton label={text.reconnect} onPress={service.connect} />
          )}
          {__DEV__ && status === 'connected' && (
            <AppButton variant="secondary" label={text.simulateDrop} onPress={service.disconnect} />
          )}
          {!paired && <Text style={styles.help}>{text.instructions}</Text>}
          <AppButton
            label={text.scan}
            variant={paired ? 'secondary' : 'primary'}
            disabled={busy}
            // O mock dispensa a câmera: qualquer conteúdo serve.
            onPress={() => (service.demo ? void pair('demo') : router.push('/scan'))}
          />
        </Card>
        {service.demo ? (
          <Card title={text.codeTitle}>
            <PairingCodeForm
              busy={busy}
              error={error}
              onError={setError}
              onSubmit={(code) => void pair(code)}
            />
          </Card>
        ) : (
          <Card title={text.howTo.title}>
            {text.howTo.steps.map((step, index) => (
              <Text key={step} style={styles.step}>
                {index + 1}. {step}
              </Text>
            ))}
          </Card>
        )}
      </CardRow>
    </Screen>
  );
}

const styles = StyleSheet.create({
  help: { ...typography.secondary, color: colors.gray100, marginTop: space[1] },
  step: { ...typography.body, color: colors.gray100 },
  note: { ...typography.caption, color: colors.gray100 },
});
