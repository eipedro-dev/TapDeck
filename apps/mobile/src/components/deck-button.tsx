import { colors, gradientBrand, motion, radius, space } from '@tapdeck/design-tokens';
import { DEFAULT_ICON_KEY, isBrandIconKey, isGlyphIconKey, type Button } from '@tapdeck/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { memo } from 'react';
import { Image, Pressable, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { typography } from '../theme';
import { BRAND_ICONS } from './brand-icons';
import { ICONS } from './icons';
import { LABEL_COLORS, labelColorFor } from './label-color';

const PRESSED_SCALE = 0.95;
const TWO_LINE_LABEL_MIN_HEIGHT = 64;

// Do preto ao bege. O laranja vai até 92% para o bege ficar só no canto: assim até um nome
// da largura da célula mantém o contraste mínimo de 3:1 com o branco.
const [beige, orange, red, black] = gradientBrand;
const GRADIENT_COLORS = [black, red, orange, beige] as const;
const GRADIENT_STOPS = [0, 0.45, 0.92, 1] as const;

export interface DeckButtonProps {
  button: Button;
  /** Posição na página, a partir de 1. */
  number: number;
  left: number;
  top: number;
  width: number;
  height: number;
  iconSize: number;
  disabled: boolean;
  /** Ligado no PC: som mudo, microfone mutado, gravando... */
  active: boolean;
  imageSource?: ImageSourcePropType | undefined;
  onPress: (buttonId: string) => void;
}

/** Célula da grade. Memoizada e com props simples: só re-renderiza se algo dela mudar. */
export const DeckButton = memo(function DeckButton({
  button,
  number,
  left,
  top,
  width,
  height,
  iconSize,
  disabled,
  active,
  imageSource,
  onPress,
}: DeckButtonProps) {
  const reduceMotion = useReducedMotion();
  const pressed = useSharedValue(0);
  const scaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: reduceMotion ? 1 : 1 - (1 - PRESSED_SCALE) * pressed.value }],
  }));
  const borderStyle = useAnimatedStyle(() => ({ opacity: pressed.value }));

  const hasImage = imageSource !== undefined;
  const foreground = button.gradient || hasImage ? colors.white : labelColorFor(button.color);
  const labelColor = button.labelColor ? LABEL_COLORS[button.labelColor] : foreground;

  return (
    <Animated.View style={[styles.cell, { left, top, width, height }, scaleStyle]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={button.label}
        accessibilityState={{ selected: active }}
        disabled={disabled}
        onPressIn={() => {
          pressed.value = withTiming(1, { duration: motion.pressIn });
        }}
        onPressOut={() => {
          pressed.value = withTiming(0, { duration: motion.pressOut });
        }}
        onPress={() => onPress(button.id)}
        style={styles.pressable}
      >
        <Background button={button} imageSource={imageSource} />
        <Text style={styles.number} maxFontSizeMultiplier={1}>
          {String(number).padStart(2, '0')}
        </Text>
        {!hasImage && <ButtonIcon button={button} size={iconSize} color={foreground} />}
        <Text
          numberOfLines={hasImage || height < TWO_LINE_LABEL_MIN_HEIGHT ? 1 : 2}
          maxFontSizeMultiplier={1.2}
          style={[styles.label, hasImage && styles.labelOnImage, { color: labelColor }]}
        >
          {button.label}
        </Text>
        {active && (
          <View testID="active-ring" style={styles.activeRing}>
            <View style={styles.activeRingGap} />
          </View>
        )}
        <Animated.View style={[styles.pressedBorder, borderStyle]} />
      </Pressable>
    </Animated.View>
  );
});

function Background({ button, imageSource }: Pick<DeckButtonProps, 'button' | 'imageSource'>) {
  if (imageSource !== undefined) {
    return (
      <>
        <Image source={imageSource} resizeMode="cover" style={styles.image} />
        <View style={[styles.fill, styles.imageShade]} />
      </>
    );
  }
  if (button.gradient) {
    return (
      <LinearGradient
        testID="button-gradient"
        colors={GRADIENT_COLORS}
        locations={GRADIENT_STOPS}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.fill, styles.outlined]}
      />
    );
  }
  return <View style={[styles.fill, { backgroundColor: button.color }]} />;
}

function ButtonIcon({ button, size, color }: { button: Button; size: number; color: string }) {
  const key = button.icon.kind === 'builtin' ? button.icon.key : DEFAULT_ICON_KEY;
  if (isBrandIconKey(key)) {
    return (
      <Image
        testID={`icon-${key}`}
        source={BRAND_ICONS[key]}
        resizeMode="contain"
        // No Android, a imagem apareceria aos poucos a cada troca de página.
        fadeDuration={0}
        style={{ width: size, height: size }}
      />
    );
  }
  const iconKey = isGlyphIconKey(key) ? key : DEFAULT_ICON_KEY;
  const Icon = ICONS[iconKey];
  return <Icon testID={`icon-${iconKey}`} size={size} color={color} />;
}

// O raio fica em cada camada, sem `overflow: hidden`: recortar custa GPU no A10.
const styles = StyleSheet.create({
  cell: { position: 'absolute' },
  pressable: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[1],
    paddingHorizontal: space[3],
  },
  fill: { ...StyleSheet.absoluteFill, borderRadius: radius.md },
  outlined: { borderWidth: 1, borderColor: colors.gray700 },
  image: { ...StyleSheet.absoluteFill, width: '100%', height: '100%', borderRadius: radius.md },
  imageShade: { backgroundColor: colors.bg, opacity: 0.35 },
  number: {
    ...typography.cellNumber,
    position: 'absolute',
    top: space[1],
    left: space[2],
    color: colors.gray100,
  },
  label: { ...typography.buttonLabel, textAlign: 'center' },
  labelOnImage: { position: 'absolute', bottom: space[2] },
  activeRing: {
    ...StyleSheet.absoluteFill,
    borderRadius: radius.md,
    borderWidth: 3,
    borderColor: colors.brand,
    pointerEvents: 'none',
  },
  // Separa o contorno do fundo: sem isso, o laranja sumiria nos botões com gradiente.
  activeRingGap: {
    flex: 1,
    borderRadius: radius.md - 3,
    borderWidth: 2,
    borderColor: colors.bg,
  },
  pressedBorder: {
    ...StyleSheet.absoluteFill,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.brand,
    pointerEvents: 'none',
  },
});
