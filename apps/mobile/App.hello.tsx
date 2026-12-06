import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@tapdeck/design-tokens';
import { LIBRARY } from '@tapdeck/shared';

export default function App() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Tapdeck</Text>
      <Text style={styles.subtitle}>{LIBRARY.length} botões na biblioteca</Text>
      <StatusBar style="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  title: { color: colors.brand, fontSize: 24, fontWeight: '600' },
  subtitle: { color: colors.gray100, fontSize: 14 },
});