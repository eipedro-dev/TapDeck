/**
 * Spikes S2 (rede), S3 (QR) e S4 (grade/performance) — tela descartável para o app Expo.
 *
 * Como usar (depois de criar apps/mobile, veja docs/F0-GUIA.md):
 *   1. pnpm --filter @tapdeck/mobile add socket.io-client
 *   2. cd apps/mobile && npx expo install expo-camera react-native-reanimated
 *      (Reanimated pode pedir o pacote react-native-worklets e/ou o plugin do Babel: siga a doc da versão instalada)
 *   3. copie este arquivo para apps/mobile/SpikeScreen.tsx e renderize <SpikeScreen /> no App.tsx
 *   4. troque o `Icon` abaixo pelo componente do Reicon (reicon-react-native) para medir o custo real
 *
 * Esta tela não faz parte do produto: apague depois dos spikes.
 */
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { io } from 'socket.io-client';
import { colors, motion } from '@tapdeck/design-tokens';
import { parsePairingUrl } from '@tapdeck/shared';

type Tab = 'rede' | 'qr' | 'grade';

// ---------- S4: troque por <Home /> etc. do reicon-react-native ----------
function Icon({ label }: { label: string }) {
  return <Text style={styles.iconStub}>{label.slice(0, 1)}</Text>;
}

function Cell({ label }: { label: string }) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Pressable
      style={styles.cellSlot}
      onPressIn={() => {
        scale.value = withTiming(0.95, { duration: motion.pressIn });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 15, stiffness: 300 });
      }}
    >
      <Animated.View style={[styles.cell, animated]}>
        <Icon label={label} />
        <Text style={styles.cellLabel}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

function GridSpike() {
  const cells = Array.from({ length: 24 }, (_, i) => `Botão ${i + 1}`);
  return (
    <View>
      <Text style={styles.hint}>
        Grade 4×6. Toque e arraste rápido por vários botões por ~30 s e meça com adb (veja o guia).
      </Text>
      <View style={styles.grid}>
        {cells.map((label) => (
          <Cell key={label} label={label} />
        ))}
      </View>
    </View>
  );
}

// ---------- S3: leitura de QR ----------
function QrSpike() {
  const [permission, requestPermission] = useCameraPermissions();
  const startedAt = useRef(Date.now());
  const [result, setResult] = useState<string | null>(null);

  if (!permission) return <Text style={styles.text}>Carregando permissão…</Text>;
  if (!permission.granted) {
    return (
      <Pressable style={styles.button} onPress={requestPermission}>
        <Text style={styles.buttonText}>Permitir câmera</Text>
      </Pressable>
    );
  }
  return (
    <View>
      <CameraView
        style={styles.camera}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={
          result
            ? undefined
            : ({ data }) => {
                const ms = Date.now() - startedAt.current;
                const parsed = parsePairingUrl(data);
                setResult(
                  `${ms} ms até a 1ª leitura\n` +
                    (parsed
                      ? `pareamento válido: ${parsed.host}:${parsed.port}`
                      : `conteúdo: ${data.slice(0, 80)}`),
                );
              }
        }
      />
      <Text style={styles.text}>
        {result ?? 'Aponte para o QR exibido pelo server.mjs (spike S2).'}
      </Text>
      {result ? (
        <Pressable
          style={styles.button}
          onPress={() => {
            startedAt.current = Date.now();
            setResult(null);
          }}
        >
          <Text style={styles.buttonText}>Ler de novo</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

// ---------- S2: rede ----------
function percentile(sorted: number[], p: number) {
  return sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))] ?? 0;
}

function NetworkSpike() {
  const [host, setHost] = useState('192.168.0.10');
  const [log, setLog] = useState<string[]>([]);
  const push = (line: string) => setLog((previous) => [...previous, line]);

  async function run() {
    setLog([]);
    const base = `http://${host}:3737`;
    try {
      const response = await fetch(`${base}/health`);
      push(`HTTP /health: ${response.status} (HTTP sem TLS funcionou)`);
    } catch (error) {
      push(`HTTP falhou: ${String(error)}  <- provável bloqueio de cleartext ou rede`);
    }
    const socket = io(base, { transports: ['websocket'], timeout: 5000 });
    try {
      await new Promise<void>((resolve, reject) => {
        socket.once('connect', () => resolve());
        socket.once('connect_error', (error) => reject(error));
      });
      push('WebSocket conectado');
      const samples: number[] = [];
      for (let i = 0; i < 50; i += 1) {
        const t = performance.now();
        await new Promise<void>((done) => socket.emit('ping:test', i, () => done()));
        samples.push(performance.now() - t);
      }
      samples.sort((a, b) => a - b);
      push(
        `eco: p50=${percentile(samples, 50).toFixed(0)} ms  p95=${percentile(samples, 95).toFixed(0)} ms  max=${samples.at(-1)?.toFixed(0)} ms`,
      );
    } catch (error) {
      push(`WebSocket falhou: ${String(error)}`);
    } finally {
      socket.close();
    }
  }

  return (
    <View>
      <Text style={styles.text}>IP do PC (mostrado pelo server.mjs):</Text>
      <TextInput
        style={styles.input}
        value={host}
        onChangeText={setHost}
        autoCapitalize="none"
        keyboardType="numbers-and-punctuation"
      />
      <Pressable style={styles.button} onPress={run}>
        <Text style={styles.buttonText}>Medir (HTTP + 50 pings)</Text>
      </Pressable>
      {log.map((line) => (
        <Text key={line} style={styles.mono}>
          {line}
        </Text>
      ))}
    </View>
  );
}

export function SpikeScreen() {
  const [tab, setTab] = useState<Tab>('rede');
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.tabs}>
        {(['rede', 'qr', 'grade'] as const).map((name) => (
          <Pressable
            key={name}
            onPress={() => setTab(name)}
            style={[styles.tab, tab === name && styles.tabActive]}
          >
            <Text style={styles.tabText}>
              {name === 'rede' ? 'S2 rede' : name === 'qr' ? 'S3 QR' : 'S4 grade'}
            </Text>
          </Pressable>
        ))}
      </View>
      {tab === 'rede' ? <NetworkSpike /> : tab === 'qr' ? <QrSpike /> : <GridSpike />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingTop: 48 },
  tabs: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  tab: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: colors.gray700,
  },
  tabActive: { backgroundColor: colors.brand },
  tabText: { color: colors.white, fontSize: 13 },
  text: { color: colors.white, fontSize: 14, marginVertical: 8 },
  hint: { color: colors.gray100, fontSize: 13, marginBottom: 12 },
  mono: { color: colors.gray100, fontSize: 12, fontFamily: 'monospace', marginTop: 6 },
  input: {
    backgroundColor: colors.surface,
    color: colors.white,
    borderColor: colors.gray700,
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  button: {
    backgroundColor: colors.brand,
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginVertical: 8,
  },
  buttonText: { color: colors.bg, fontSize: 14, fontWeight: '600' },
  camera: { height: 320, borderRadius: 12, overflow: 'hidden' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6 },
  cellSlot: { width: '25%', padding: 6 },
  cell: {
    aspectRatio: 1,
    borderRadius: 12,
    backgroundColor: colors.gray700,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
  cellLabel: { color: colors.white, fontSize: 12, marginTop: 4 },
  iconStub: { color: colors.white, fontSize: 22 },
});
