// Substitui `react-native-reanimated/mock` (ver package.json), que depende de código nativo.
// Assim o jest.setup.js e o expo-router/testing-library usam o mesmo mock. Só o que o app usa.
const { useRef } = require('react');
const { View } = require('react-native');

module.exports = {
  __esModule: true,
  default: { View },
  useReducedMotion: () => false,
  useSharedValue: (value) => useRef({ value }).current,
  useAnimatedStyle: (style) => style(),
  withTiming: (value) => value,
};
