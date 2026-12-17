import { Alert } from 'react-native';
import { strings } from '../i18n/pt-br';
import type { DeckService } from './deck-service';

const text = strings.logout;

/** Pergunta antes de sair: entrar de novo exige o QR ou a senha. */
export function confirmLogout(service: DeckService): void {
  Alert.alert(text.title, text.message, [
    { text: strings.common.cancel, style: 'cancel' },
    { text: text.confirm, style: 'destructive', onPress: service.logout },
  ]);
}
