import AsyncStorage from '@react-native-async-storage/async-storage';
import { LayoutSchema, type Layout } from '@tapdeck/shared';

const KEY = 'tapdeck.deck';

/** Último deck recebido do PC. Não tem segredo: fica fora do cofre, que só aceita textos curtos. */
export async function loadCachedDeck(): Promise<Layout | null> {
  try {
    const saved = await AsyncStorage.getItem(KEY);
    return saved === null ? null : LayoutSchema.parse(JSON.parse(saved));
  } catch {
    // Salvo por outra versão do app: o PC manda o deck de novo.
    return null;
  }
}

// Sem espaço no celular, o app continua funcionando: só não há o que mostrar sem conexão.
export function cacheDeck(deck: Layout): void {
  AsyncStorage.setItem(KEY, JSON.stringify(deck)).catch(() => {});
}

export function clearCachedDeck(): void {
  AsyncStorage.removeItem(KEY).catch(() => {});
}
