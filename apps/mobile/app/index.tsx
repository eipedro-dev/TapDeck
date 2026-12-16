import { Redirect } from 'expo-router';
import { useDeckService } from '../src/core/deck-provider';

export default function Index() {
  const paired = useDeckService().getServerName() !== null;
  return <Redirect href={paired ? '/panel' : '/pair'} />;
}
