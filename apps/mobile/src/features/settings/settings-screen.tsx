import { colors, space } from '@tapdeck/design-tokens';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { Alert, StyleSheet, Switch, Text, View } from 'react-native';
import ChevronLeft from 'reicon-react-native/icons/ChevronLeft';
import { AppButton } from '../../components/app-button';
import { Card, CardRow } from '../../components/card';
import { FooterLink } from '../../components/footer-link';
import { Screen } from '../../components/screen';
import { ServerSummary } from '../../components/server-summary';
import { useConnectionStatus, useDeckService } from '../../core/deck-provider';
import { useSettings } from '../../core/settings-provider';
import { strings } from '../../i18n/pt-br';
import { MIN_TOUCH_SIZE, typography } from '../../theme';

const text = strings.settings;

export function SettingsScreen() {
  const router = useRouter();
  const service = useDeckService();
  const status = useConnectionStatus();
  const { settings, updateSettings } = useSettings();

  const forget = () => {
    service.forget();
    // Fecha o painel antes, para "voltar" não levar a um PC já esquecido.
    if (router.canDismiss()) router.dismissAll();
    router.replace('/pair');
  };

  const confirmForget = () =>
    Alert.alert(text.forgetTitle, text.forgetMessage, [
      { text: strings.common.cancel, style: 'cancel' },
      { text: text.forget, style: 'destructive', onPress: forget },
    ]);

  return (
    <Screen
      title={text.title}
      footer={
        <>
          <FooterLink
            icon={ChevronLeft}
            label={strings.common.backToPanel}
            onPress={() => router.dismissTo('/panel')}
          />
          <Text style={styles.version}>
            {text.version(Constants.expoConfig?.version ?? '0.0.0')}
          </Text>
        </>
      }
    >
      <CardRow>
        <Card title={text.connection}>
          <ServerSummary serverName={service.getServerName()} status={status} />
          <View style={styles.spacer} />
          <AppButton variant="destructive" label={text.forget} onPress={confirmForget} />
        </Card>
        <Card title={text.preferences}>
          <SettingSwitch
            label={text.vibration}
            help={text.vibrationHelp}
            value={settings.vibration}
            onChange={(vibration) => updateSettings({ vibration })}
          />
          <SettingSwitch
            label={text.showStatus}
            help={text.showStatusHelp}
            value={settings.showStatus}
            onChange={(showStatus) => updateSettings({ showStatus })}
          />
        </Card>
      </CardRow>
    </Screen>
  );
}

function SettingSwitch({
  label,
  help,
  value,
  onChange,
}: {
  label: string;
  help: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <View style={styles.setting}>
      <View style={styles.settingText}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.help}>{help}</Text>
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        hitSlop={space[3]}
        thumbColor={colors.white}
        trackColor={{ false: colors.gray500, true: colors.brand }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  spacer: { flex: 1 },
  setting: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    minHeight: MIN_TOUCH_SIZE,
    paddingBottom: space[3],
    borderBottomWidth: 1,
    borderBottomColor: colors.gray700,
  },
  settingText: { flex: 1 },
  label: { ...typography.bodyStrong, color: colors.white },
  help: { ...typography.secondary, color: colors.gray100 },
  version: { ...typography.caption, color: colors.gray100 },
});
