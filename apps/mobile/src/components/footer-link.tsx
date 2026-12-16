import { colors, space } from '@tapdeck/design-tokens';
import { Pressable, StyleSheet, Text } from 'react-native';
import type { IconComponent } from 'reicon-react-native/createIcon';
import { MIN_TOUCH_SIZE, typography } from '../theme';

export function FooterLink({
  icon: Icon,
  label,
  onPress,
}: {
  icon: IconComponent;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.link}>
      <Icon size={18} color={colors.gray100} />
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: { flexDirection: 'row', alignItems: 'center', gap: space[2], minHeight: MIN_TOUCH_SIZE },
  label: { ...typography.body, color: colors.gray100 },
});
