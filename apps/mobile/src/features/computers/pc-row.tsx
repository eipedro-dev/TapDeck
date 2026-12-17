import { colors, radius, space } from '@tapdeck/design-tokens';
import type { Pc } from '@tapdeck/shared';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusDot } from '../../components/status-pill';
import { strings } from '../../i18n/pt-br';
import { MIN_TOUCH_SIZE, typography } from '../../theme';

const text = strings.connection;

/** Um PC da conta. Só dá para escolher depois que ele informou o endereço. */
export function PcRow({
  pc,
  online,
  chosen,
  onPress,
}: {
  pc: Pc;
  online: boolean;
  chosen: boolean;
  onPress: () => void;
}) {
  const reachable = pc.host !== null;
  const state = !reachable ? text.neverOpened : online ? text.pcOnline : text.pcOffline;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: chosen, disabled: !reachable }}
      disabled={!reachable}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        chosen && styles.chosen,
        (pressed || !reachable) && styles.dimmed,
      ]}
    >
      <StatusDot status={online ? 'connected' : 'offline'} />
      <View style={styles.text}>
        <Text numberOfLines={1} style={styles.name}>
          {pc.name}
        </Text>
        <Text style={styles.state}>{state}</Text>
      </View>
      {chosen && <Text style={styles.inUse}>{text.inUse}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    minHeight: MIN_TOUCH_SIZE,
    paddingHorizontal: space[3],
    paddingVertical: space[2],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.gray700,
  },
  chosen: { borderColor: colors.brand },
  dimmed: { opacity: 0.6 },
  text: { flex: 1 },
  name: { ...typography.mono, color: colors.white },
  state: { ...typography.caption, color: colors.gray100 },
  inUse: { ...typography.caption, color: colors.white },
});
