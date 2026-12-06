import { useState } from "react";
import {
  Activity,
  AlignLeft,
  AppWindow,
  AudioLines,
  Bug,
  Camera,
  CircleDot,
  Clapperboard,
  Zap,
  Trash2,
  Layers3,
  Clipboard,
  CloudUpload,
  Code2,
  Container,
  Copy,
  ExternalLink,
  FileText,
  Gamepad,
  Gamepad2,
  GitBranch,
  Github,
  GitPullRequestArrow,
  Globe2,
  Grip,
  LayoutGrid,
  LockKeyhole,
  MessageCircle,
  MessagesSquare,
  MessageSquare,
  Mic,
  Moon,
  Music2,
  NotebookPen,
  PanelBottom,
  PenTool,
  Play,
  Pause as PlayPause,
  PlusSquare,
  Presentation,
  Radio,
  Redo2,
  RefreshCw,
  Rocket,
  RotateCcw,
  Scissors,
  SkipBack,
  SkipForward,
  Smile,
  SquareTerminal,
  Table2,
  Timer,
  TimerReset,
  Twitch,
  Type,
  Undo2,
  Video,
  Volume1,
  Volume2,
  VolumeX,
  Youtube,
  type LucideIcon,
} from "lucide-react";
import type { DeckItem } from "@/lib/deck-data";
import { cn } from "@/lib/utils";

export const ICONS: Record<string, LucideIcon> = {
  Activity,
  AlignLeft,
  AppWindow,
  AudioLines,
  Bug,
  Camera,
  CircleDot,
  Clapperboard,
  Zap,
  Trash2,
  Layers3,
  Clipboard,
  CloudUpload,
  Code2,
  Container,
  Copy,
  ExternalLink,
  FileText,
  Gamepad,
  Gamepad2,
  GitBranch,
  Github,
  GitPullRequestArrow,
  Globe2,
  Grip,
  LayoutGrid,
  LockKeyhole,
  MessageCircle,
  MessagesSquare,
  MessageSquare,
  Mic,
  Moon,
  Music2,
  NotebookPen,
  PanelBottom,
  PenTool,
  Play,
  PlayPause,
  PlusSquare,
  Presentation,
  Radio,
  Redo2,
  RefreshCw,
  Rocket,
  RotateCcw,
  Scissors,
  SkipBack,
  SkipForward,
  Smile,
  SquareTerminal,
  Table2,
  Timer,
  TimerReset,
  Twitch,
  Type,
  Undo2,
  Video,
  Volume1,
  Volume2,
  VolumeX,
  Youtube,
};

export const ICON_CHOICES = [
  "AppWindow",
  "AudioLines",
  "Camera",
  "CloudUpload",
  "Code2",
  "Copy",
  "ExternalLink",
  "Gamepad2",
  "Globe2",
  "LayoutGrid",
  "LockKeyhole",
  "MessageSquare",
  "Mic",
  "Music2",
  "Play",
  "Radio",
  "Rocket",
  "SquareTerminal",
  "TimerReset",
  "Video",
  "Volume2",
];

interface DeckIconProps {
  item: Pick<DeckItem, "icon" | "brand" | "name">;
  className?: string;
}

export function DeckIcon({ item, className }: DeckIconProps) {
  const [failed, setFailed] = useState(false);
  const Icon = ICONS[item.icon] ?? AppWindow;

  if (item.brand && !failed) {
    return (
      <img
        src={`https://cdn.simpleicons.org/${item.brand}`}
        alt={`Logotipo ${item.name}`}
        className={cn("h-7 w-7 object-contain", className)}
        loading="lazy"
        onError={() => setFailed(true)}
      />
    );
  }

  return <Icon aria-hidden="true" className={cn("h-7 w-7", className)} strokeWidth={1.7} />;
}
