import { colors, space } from '@tapdeck/design-tokens';
import { StyleSheet, Text, View } from 'react-native';
import AlertCircle from 'reicon-react-native/icons/AlertCircle';
import { typography } from '../theme';

export function ErrorMessage({ children }: { children: string }) {
  return (
    <View accessibilityRole="alert" style={styles.error}>
      <AlertCircle size={16} color={colors.white} />
      <Text style={styles.text}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  error: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  text: { ...typography.secondary, flex: 1, color: colors.white },
});
