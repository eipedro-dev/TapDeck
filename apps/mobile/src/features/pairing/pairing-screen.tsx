import { colors, space } from '@tapdeck/design-tokens';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import ChevronLeft from 'reicon-react-native/icons/ChevronLeft';
import { AppButton } from '../../components/app-button';
import { Card, CardRow } from '../../components/card';
import { FooterLink } from '../../components/footer-link';
import { Screen } from '../../components/screen';
import { ServerSummary } from '../../components/server-summary';
import { useConnectionStatus, useDeckService } from '../../core/deck-provider';
import { PairingError } from '../../core/deck-service';
import { strings } from '../../i18n/pt-br';
import { typography } from '../../theme';
import { PairingCodeForm } from './pairing-code-form';

const text = strings.pairing;

export function PairingScreen() {
  const router = useRouter();
  const service = useDeckService();
  const status = useConnectionStatus();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const paired = service.getServerName() !== null;

  const pair = async (getCode: () => Promise<string>) => {
    setBusy(true);
    setError(null);
    try {
      await service.pair(await getCode());
      router.dismissTo('/panel');
    } catch (cause) {
      setError(cause instanceof PairingError ? text.errors[cause.code] : text.errors.unknown);
    } finally {
      setBusy(false);
    }
  };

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
          <Text style={styles.note}>{text.demo}</Text>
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
            onPress={() => void pair(service.scanPairingCode)}
          />
        </Card>
        <Card title={text.codeTitle}>
          <PairingCodeForm
            busy={busy}
            error={error}
            onError={setError}
            onSubmit={(code) => void pair(async () => code)}
          />
        </Card>
      </CardRow>
    </Screen>
  );
}

const styles = StyleSheet.create({
  help: { ...typography.secondary, color: colors.gray100, marginTop: space[1] },
  note: { ...typography.caption, color: colors.gray100 },
});
