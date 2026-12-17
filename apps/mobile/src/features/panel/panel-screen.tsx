import { colors, space } from '@tapdeck/design-tokens';
import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, Vibration, View } from 'react-native';
import Settings2 from 'reicon-react-native/icons/Settings2';
import { AppButton } from '../../components/app-button';
import { FooterLink } from '../../components/footer-link';
import { Screen } from '../../components/screen';
import { StatusPill } from '../../components/status-pill';
import {
  useActiveToggles,
  useChosenPc,
  useConnectionStatus,
  useDeck,
  useDeckService,
} from '../../core/deck-provider';
import { useSettings } from '../../core/settings-provider';
import { strings } from '../../i18n/pt-br';
import { typography } from '../../theme';
import { DeckPager } from './deck-pager';
import { PageDots } from './page-dots';

const VIBRATION_MS = 20;

const PLACEHOLDER_TEXT = {
  loading: strings.panel.loading,
  error: strings.panel.loadError,
  ready: strings.panel.noPages,
} as const;

export function PanelScreen() {
  const router = useRouter();
  const service = useDeckService();
  const status = useConnectionStatus();
  const pc = useChosenPc();
  const activeToggles = useActiveToggles();
  const { state, reload } = useDeck();
  const { vibration, showStatus } = useSettings().settings;
  const [pageIndex, setPageIndex] = useState(0);
  const [pressFailed, setPressFailed] = useState(false);

  const connected = status === 'connected';
  const pages = state.status === 'ready' ? state.deck.pages : [];
  const currentIndex = Math.min(pageIndex, Math.max(0, pages.length - 1));

  // Estável entre renders: é o que permite aos botões memoizados não re-renderizar.
  const handlePress = useCallback(
    (buttonId: string) => {
      if (vibration) Vibration.vibrate(VIBRATION_MS);
      service.press(buttonId).then(
        // Toque rápido demais é ignorado pelo servidor: não é uma falha.
        (result) => setPressFailed(!result.ok && result.errorCode !== 'RATE_LIMITED'),
        () => setPressFailed(true),
      );
    },
    [service, vibration],
  );

  const message = pressFailed ? strings.panel.pressError : strings.panel.ready;

  return (
    <Screen
      title={pages[currentIndex]?.name ?? strings.panel.title}
      headerRight={
        // Desligado nas configurações, some só quando está conectado (DESIGN §1: estado visível).
        (showStatus || !connected) && (
          <StatusPill
            status={status}
            serverName={pc?.name ?? null}
            onPress={() => router.push('/computers')}
          />
        )
      }
      footer={
        <>
          <Text numberOfLines={1} accessibilityLiveRegion="polite" style={styles.message}>
            {connected ? message : strings.panel.offline}
          </Text>
          <PageDots count={pages.length} current={currentIndex} />
          <View style={styles.footerEnd}>
            <FooterLink
              icon={Settings2}
              label={strings.panel.settings}
              onPress={() => router.push('/settings')}
            />
          </View>
        </>
      }
    >
      {pages.length > 0 ? (
        <DeckPager
          pages={pages}
          disabled={!connected}
          activeToggles={activeToggles}
          getImageSource={service.getImageSource}
          onPressButton={handlePress}
          onPageChange={setPageIndex}
        />
      ) : (
        <View style={styles.center}>
          <Text style={styles.centerText}>{PLACEHOLDER_TEXT[state.status]}</Text>
          {state.status === 'error' && (
            <AppButton variant="secondary" label={strings.common.retry} onPress={reload} />
          )}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  message: { ...typography.caption, flex: 1, color: colors.gray100 },
  footerEnd: { flex: 1, alignItems: 'flex-end' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space[4] },
  centerText: { ...typography.body, color: colors.gray100 },
});
