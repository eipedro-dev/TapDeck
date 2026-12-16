import { colors, space } from '@tapdeck/design-tokens';
import type { ConnectionStatus } from '@tapdeck/shared';
import { StyleSheet, Text, View } from 'react-native';
import { strings } from '../i18n/pt-br';
import { typography } from '../theme';
import { StatusDot } from './status-pill';

/** Nome do PC pareado e estado atual da conexão. */
export function ServerSummary({
  serverName,
  status,
}: {
  serverName: string | null;
  status: ConnectionStatus;
}) {
  return (
    <View>
      {serverName === null ? (
        <Text style={styles.text}>{strings.pairing.noComputer}</Text>
      ) : (
        <Text style={styles.server}>{serverName}</Text>
      )}
      <View accessibilityLiveRegion="polite" style={styles.status}>
        <StatusDot status={status} />
        <Text style={styles.text}>{strings.status[status]}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  server: { ...typography.monoLarge, color: colors.white },
  status: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  text: { ...typography.body, color: colors.gray100 },
});
