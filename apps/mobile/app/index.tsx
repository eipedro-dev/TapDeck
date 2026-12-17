import { Redirect } from 'expo-router';

/** Sem conta ou sem PC escolhido, o `_layout` desvia do painel para a tela certa. */
export default function Index() {
  return <Redirect href="/panel" />;
}
