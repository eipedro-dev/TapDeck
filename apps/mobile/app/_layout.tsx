import { JetBrainsMono_400Regular } from '@expo-google-fonts/jetbrains-mono/400Regular';
import { Jost_400Regular } from '@expo-google-fonts/jost/400Regular';
import { Jost_600SemiBold } from '@expo-google-fonts/jost/600SemiBold';
import { colors } from '@tapdeck/design-tokens';
import { useFonts } from 'expo-font';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Appearance } from 'react-native';
import { cloudUrl } from '../src/core/cloud-url';
import { DeckProvider, useAccount, useChosenPc } from '../src/core/deck-provider';
import { SettingsProvider } from '../src/core/settings-provider';
import { createSocketDeckService } from '../src/core/socket-deck-service';
import { createMockDeckService } from '../src/mocks/mock-deck-service';

// Único ponto que escolhe o serviço. Com EXPO_PUBLIC_TAPDECK_MOCK=1, o app roda sem internet e
// sem PC.
const deckService =
  process.env.EXPO_PUBLIC_TAPDECK_MOCK === '1'
    ? createMockDeckService()
    : createSocketDeckService(cloudUrl());

void SplashScreen.preventAutoHideAsync();
// Os avisos do Android, como o de sair da conta, seguem o tema do app, e não o do celular.
Appearance.setColorScheme('dark');

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Jost_400Regular,
    Jost_600SemiBold,
    JetBrainsMono_400Regular,
  });
  // Se a fonte falhar, o app abre com a do sistema.
  const ready = fontsLoaded || fontError !== null;

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  if (!ready) return null;
  return (
    <DeckProvider service={deckService}>
      <SettingsProvider>
        <StatusBar hidden />
        <AppStack />
      </SettingsProvider>
    </DeckProvider>
  );
}

/** O painel exige conta e PC escolhido. Quando um deles some, a tela troca sozinha. */
function AppStack() {
  const loggedIn = useAccount() !== null;
  const pcChosen = useChosenPc() !== null;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      <Stack.Protected guard={loggedIn} redirectTo="login">
        <Stack.Protected guard={pcChosen} redirectTo="computers">
          <Stack.Screen name="panel" />
          <Stack.Screen name="settings" />
        </Stack.Protected>
        <Stack.Screen name="computers" />
      </Stack.Protected>
      <Stack.Protected guard={!loggedIn} redirectTo="computers">
        <Stack.Screen name="login" />
        <Stack.Screen name="scan" />
      </Stack.Protected>
    </Stack>
  );
}
