// Logotipos oficiais, gerados por `pnpm build:brand-icons` a partir dos originais da web.
// O `require` precisa ser literal: é assim que o Metro sabe quais arquivos incluir no app.
import type { BrandIconKey } from '@tapdeck/shared';
import type { ImageSourcePropType } from 'react-native';

export const BRAND_ICONS: Record<BrandIconKey, ImageSourcePropType> = {
  googlechrome: require('../../assets/brand-icons/googlechrome.webp'),
  spotify: require('../../assets/brand-icons/spotify.webp'),
  notion: require('../../assets/brand-icons/notion.webp'),
  slack: require('../../assets/brand-icons/slack.webp'),
  discord: require('../../assets/brand-icons/discord.webp'),
  figma: require('../../assets/brand-icons/figma.webp'),
  microsoftword: require('../../assets/brand-icons/microsoftword.webp'),
  microsoftexcel: require('../../assets/brand-icons/microsoftexcel.webp'),
  microsoftpowerpoint: require('../../assets/brand-icons/microsoftpowerpoint.webp'),
  whatsapp: require('../../assets/brand-icons/whatsapp.webp'),
  visualstudiocode: require('../../assets/brand-icons/visualstudiocode.webp'),
  github: require('../../assets/brand-icons/github.webp'),
  docker: require('../../assets/brand-icons/docker.webp'),
  steam: require('../../assets/brand-icons/steam.webp'),
  epicgames: require('../../assets/brand-icons/epicgames.webp'),
  valorant: require('../../assets/brand-icons/valorant.webp'),
  twitch: require('../../assets/brand-icons/twitch.webp'),
  youtube: require('../../assets/brand-icons/youtube.webp'),
  obsstudio: require('../../assets/brand-icons/obsstudio.webp'),
};
