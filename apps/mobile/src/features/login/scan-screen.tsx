import { colors, radius, space } from '@tapdeck/design-tokens';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import { Linking, StyleSheet, Text, View } from 'react-native';
import ChevronLeft from 'reicon-react-native/icons/ChevronLeft';
import { AppButton } from '../../components/app-button';
import { ErrorMessage } from '../../components/error-message';
import { FooterLink } from '../../components/footer-link';
import { Screen } from '../../components/screen';
import { strings } from '../../i18n/pt-br';
import { typography } from '../../theme';
import { useLogin } from './use-login';

const text = strings.scan;

export function ScanScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions({ request: true });
  const { busy, error, clearError, loginWithQr } = useLogin();

  return (
    <Screen
      title={text.title}
      footer={
        <FooterLink icon={ChevronLeft} label={strings.common.back} onPress={() => router.back()} />
      }
    >
      <View style={styles.row}>
        <View style={styles.viewfinder}>
          {permission?.granted && (
            <CameraView
              testID="camera"
              style={styles.camera}
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              // Com um erro na tela, espera a pessoa decidir tentar de novo.
              onBarcodeScanned={
                busy || error !== null ? undefined : ({ data }) => void loginWithQr(data)
              }
            />
          )}
        </View>
        <View style={styles.side}>
          {permission?.granted === false ? (
            <>
              <Text style={styles.text}>{text.permission}</Text>
              <AppButton
                label={permission.canAskAgain ? text.allow : text.openSettings}
                onPress={() =>
                  void (permission.canAskAgain ? requestPermission() : Linking.openSettings())
                }
              />
            </>
          ) : error !== null ? (
            <>
              <ErrorMessage>{error}</ErrorMessage>
              <AppButton label={text.again} onPress={clearError} />
            </>
          ) : (
            <Text accessibilityLiveRegion="polite" style={styles.text}>
              {busy ? text.entering : text.instructions}
            </Text>
          )}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row', gap: space[5] },
  viewfinder: {
    flex: 1,
    overflow: 'hidden',
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.brand,
    backgroundColor: colors.surface,
  },
  camera: { flex: 1 },
  side: { flex: 1, justifyContent: 'center', gap: space[4] },
  text: { ...typography.body, color: colors.gray100 },
});
