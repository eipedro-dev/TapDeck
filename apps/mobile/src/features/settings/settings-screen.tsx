import { colors, space } from '@tapdeck/design-tokens';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { StyleSheet, Switch, Text, View } from 'react-native';
import ChevronLeft from 'reicon-react-native/icons/ChevronLeft';
import { AppButton } from '../../components/app-button';
import { Card, CardRow } from '../../components/card';
import { FooterLink } from '../../components/footer-link';
import { Screen } from '../../components/screen';
import { ServerSummary } from '../../components/server-summary';
import { confirmLogout } from '../../core/confirm-logout';
import {
  useAccount,
  useChosenPc,
  useConnectionStatus,
  useDeckService,
} from '../../core/deck-provider';
import { useSettings } from '../../core/settings-provider';
import { strings } from '../../i18n/pt-br';
import { MIN_TOUCH_SIZE, typography } from '../../theme';

const text = strings.settings;

export function SettingsScreen() {
  const router = useRouter();
  const service = useDeckService();
  const status = useConnectionStatus();
  const account = useAccount();
  const pc = useChosenPc();
  const { settings, updateSettings } = useSettings();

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
            {text.version(Constants.expoConfig?.version ?? '0.0.0', service.demo)}
          </Text>
        </>
      }
    >
      <CardRow>
        <Card title={text.connection}>
          <ServerSummary serverName={pc?.name ?? null} status={status} />
          <View style={styles.spacer} />
          {account && (
            <Text numberOfLines={1} style={styles.help}>
              {text.account(account.name, account.email)}
            </Text>
          )}
          <View style={styles.actions}>
            <View style={styles.action}>
              <AppButton
                variant="secondary"
                label={text.changePc}
                onPress={() => router.push('/computers')}
              />
            </View>
            <View style={styles.action}>
              <AppButton
                variant="destructive"
                label={strings.logout.action}
                onPress={() => confirmLogout(service)}
              />
            </View>
          </View>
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
  actions: { flexDirection: 'row', gap: space[2] },
  action: { flex: 1 },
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
