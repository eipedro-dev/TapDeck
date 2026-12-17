import { colors, radius, space } from '@tapdeck/design-tokens';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Wifi from 'reicon-react-native/icons/Wifi';
import WifiOff from 'reicon-react-native/icons/WifiOff';
import type { ConnectionStatus } from '../core/deck-service';
import { strings } from '../i18n/pt-br';
import { typography } from '../theme';

const DOT_COLORS: Record<ConnectionStatus, string> = {
  idle: colors.gray500,
  offline: colors.gray500,
  connecting: colors.brand,
  reconnecting: colors.brand,
  connected: colors.success,
};

export function StatusDot({ status }: { status: ConnectionStatus }) {
  return <View style={[styles.dot, { backgroundColor: DOT_COLORS[status] }]} />;
}

export function StatusPill({
  status,
  serverName,
  onPress,
}: {
  status: ConnectionStatus;
  serverName: string | null;
  onPress: () => void;
}) {
  const disconnected = status === 'idle' || status === 'offline';
  const Icon = disconnected ? WifiOff : Wifi;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={strings.status[status]}
      accessibilityHint={strings.panel.openConnection}
      accessibilityLiveRegion="polite"
      onPress={onPress}
      hitSlop={space[2]}
      style={styles.pill}
    >
      <StatusDot status={status} />
      <Text style={styles.label}>{strings.status[status]}</Text>
      {serverName !== null && !disconnected && <Text style={styles.server}>{serverName}</Text>}
      <Icon size={16} color={colors.gray100} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    height: 32, // + hitSlop de 8 em cima e embaixo = 48
    paddingHorizontal: space[3],
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.gray700,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  label: { ...typography.secondary, color: colors.white },
  server: { ...typography.mono, color: colors.gray100 },
});
