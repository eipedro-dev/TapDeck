// Mapa único chave → ícone do Reicon. Importar sempre por `icons/<Nome>`: o índice do pacote
// carregaria os 2.700 ícones, porque o Metro não remove os que não são usados.
import type { IconKey } from '@tapdeck/shared';
import type { IconComponent } from 'reicon-react-native/createIcon';
import Activity from 'reicon-react-native/icons/Activity';
import Calculator from 'reicon-react-native/icons/Calculator';
import Camera from 'reicon-react-native/icons/Camera';
import Chrome from 'reicon-react-native/icons/Chrome';
import Clipboard from 'reicon-react-native/icons/Clipboard';
import Code from 'reicon-react-native/icons/Code';
import Copy from 'reicon-react-native/icons/Copy';
import Crop from 'reicon-react-native/icons/Crop';
import Desktop from 'reicon-react-native/icons/Desktop';
import Discord from 'reicon-react-native/icons/Discord';
import Docker from 'reicon-react-native/icons/Docker';
import Download from 'reicon-react-native/icons/Download';
import Envelope from 'reicon-react-native/icons/Envelope';
import Figma from 'reicon-react-native/icons/Figma';
import Folder from 'reicon-react-native/icons/Folder';
import Gamepad2 from 'reicon-react-native/icons/Gamepad2';
import Globe2 from 'reicon-react-native/icons/Globe2';
import Headphones from 'reicon-react-native/icons/Headphones';
import Heart from 'reicon-react-native/icons/Heart';
import Home from 'reicon-react-native/icons/Home';
import Keyboard from 'reicon-react-native/icons/Keyboard';
import Layers from 'reicon-react-native/icons/Layers';
import Link from 'reicon-react-native/icons/Link';
import Lock from 'reicon-react-native/icons/Lock';
import Messages from 'reicon-react-native/icons/Messages';
import Mic from 'reicon-react-native/icons/Mic';
import MicOff from 'reicon-react-native/icons/MicOff';
import Monitor from 'reicon-react-native/icons/Monitor';
import Moon from 'reicon-react-native/icons/Moon';
import Music from 'reicon-react-native/icons/Music';
import Play from 'reicon-react-native/icons/Play';
import Playlist from 'reicon-react-native/icons/Playlist';
import Power from 'reicon-react-native/icons/Power';
import RecordIcon from 'reicon-react-native/icons/Record';
import Refresh from 'reicon-react-native/icons/Refresh';
import Repeat from 'reicon-react-native/icons/Repeat';
import Search from 'reicon-react-native/icons/Search';
import Settings2 from 'reicon-react-native/icons/Settings2';
import Shuffle from 'reicon-react-native/icons/Shuffle';
import SkipNext from 'reicon-react-native/icons/SkipNext';
import SkipPrev from 'reicon-react-native/icons/SkipPrev';
import Spotify from 'reicon-react-native/icons/Spotify';
import Star from 'reicon-react-native/icons/Star';
import Stop from 'reicon-react-native/icons/Stop';
import TerminalSquare from 'reicon-react-native/icons/TerminalSquare';
import Undo from 'reicon-react-native/icons/Undo';
import Video from 'reicon-react-native/icons/Video';
import VolumeHigh from 'reicon-react-native/icons/VolumeHigh';
import VolumeLow from 'reicon-react-native/icons/VolumeLow';
import VolumeSlash from 'reicon-react-native/icons/VolumeSlash';
import Window from 'reicon-react-native/icons/Window';

export const ICONS: Record<IconKey, IconComponent> = {
  'volume-up': VolumeHigh,
  'volume-down': VolumeLow,
  'volume-mute': VolumeSlash,
  'play-pause': Play,
  'skip-next': SkipNext,
  'skip-previous': SkipPrev,
  stop: Stop,
  shuffle: Shuffle,
  repeat: Repeat,
  playlist: Playlist,
  screenshot: Camera,
  crop: Crop,
  record: RecordIcon,
  gamepad: Gamepad2,
  lock: Lock,
  moon: Moon,
  desktop: Desktop,
  'switch-window': Layers,
  'task-manager': Activity,
  settings: Settings2,
  power: Power,
  refresh: Refresh,
  copy: Copy,
  paste: Clipboard,
  undo: Undo,
  keyboard: Keyboard,
  folder: Folder,
  calculator: Calculator,
  'app-window': Window,
  globe: Globe2,
  link: Link,
  terminal: TerminalSquare,
  code: Code,
  home: Home,
  search: Search,
  star: Star,
  heart: Heart,
  music: Music,
  video: Video,
  camera: Camera,
  mic: Mic,
  'mic-mute': MicOff,
  headphones: Headphones,
  monitor: Monitor,
  mail: Envelope,
  chat: Messages,
  download: Download,
  chrome: Chrome,
  discord: Discord,
  spotify: Spotify,
  figma: Figma,
  docker: Docker,
};
