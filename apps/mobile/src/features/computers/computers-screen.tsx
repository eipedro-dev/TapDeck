import { colors } from '@tapdeck/design-tokens';
import type { Pc } from '@tapdeck/shared';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import ChevronLeft from 'reicon-react-native/icons/ChevronLeft';
import Exit from 'reicon-react-native/icons/Exit';
import { AppButton } from '../../components/app-button';
import { Card, CardRow } from '../../components/card';
import { ErrorMessage } from '../../components/error-message';
import { FooterLink } from '../../components/footer-link';
import { Screen } from '../../components/screen';
import { ServerSummary } from '../../components/server-summary';
import { Steps } from '../../components/steps';
import { confirmLogout } from '../../core/confirm-logout';
import {
  useAccount,
  useChosenPc,
  useConnectionIssue,
  useConnectionStatus,
  useDeckService,
} from '../../core/deck-provider';
import { strings } from '../../i18n/pt-br';
import { typography } from '../../theme';
import { PcRow } from './pc-row';
import { usePcs } from './use-pcs';

const text = strings.connection;

export function ComputersScreen() {
  const router = useRouter();
  const service = useDeckService();
  const account = useAccount();
  const chosen = useChosenPc();
  const connected = useConnectionStatus() === 'connected';
  const { state, reload } = usePcs(chosen === null);

  const pcs = state.status === 'ready' ? state.pcs : [];
  const onlyPc = pcs.length === 1 ? pcs[0] : undefined;

  const choose = (pc: Pc) => {
    service.choosePc(pc);
    router.dismissTo('/panel');
  };

  // Primeira vez e um PC só: não há o que perguntar.
  useEffect(() => {
    if (!onlyPc || onlyPc.host === null || service.getPc() !== null) return;
    service.choosePc(onlyPc);
    router.dismissTo('/panel');
  }, [onlyPc, router, service]);

  return (
    <Screen
      title={text.title}
      footer={
        <>
          {chosen ? (
            <FooterLink
              icon={ChevronLeft}
              label={strings.common.backToPanel}
              onPress={() => router.dismissTo('/panel')}
            />
          ) : (
            <FooterLink
              icon={Exit}
              label={strings.logout.action}
              onPress={() => confirmLogout(service)}
            />
          )}
          {account && <Text style={styles.note}>{account.email}</Text>}
        </>
      }
    >
      <CardRow>
        {chosen ? <CurrentPc name={chosen.name} /> : <HowToLink />}
        <Card title={text.listTitle}>
          {state.status === 'loading' && <Text style={styles.text}>{text.loading}</Text>}
          {state.status === 'error' && <ErrorMessage>{state.message}</ErrorMessage>}
          {state.status === 'ready' && pcs.length === 0 && (
            <Text style={styles.text}>{text.empty}</Text>
          )}
          {pcs.map((pc) => {
            const current = pc.id === chosen?.id;
            return (
              <PcRow
                key={pc.id}
                pc={pc}
                // Conectado a este celular, ele está ligado, mesmo que a nuvem ainda não saiba.
                online={pc.online || (current && connected)}
                chosen={current}
                onPress={() => choose(pc)}
              />
            );
          })}
          <AppButton
            variant="secondary"
            label={text.refresh}
            disabled={state.status === 'loading'}
            onPress={reload}
          />
        </Card>
      </CardRow>
    </Screen>
  );
}

function HowToLink() {
  return (
    <Card title={text.howTo.title}>
      <Steps steps={text.howTo.steps} />
    </Card>
  );
}

function CurrentPc({ name }: { name: string }) {
  const service = useDeckService();
  const status = useConnectionStatus();
  const issue = useConnectionIssue();
  const disconnected = status === 'idle' || status === 'offline';

  return (
    <Card title={text.stateTitle}>
      <ServerSummary serverName={name} status={status} />
      {disconnected && issue && <ErrorMessage>{text.issues[issue]}</ErrorMessage>}
      {disconnected && <AppButton label={text.reconnect} onPress={service.connect} />}
      {__DEV__ && status === 'connected' && (
        <AppButton variant="secondary" label={text.simulateDrop} onPress={service.disconnect} />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  text: { ...typography.body, color: colors.gray100 },
  note: { ...typography.caption, color: colors.gray100 },
});
