// Al Subhani visual system: dark forest-green ground, frosted "glass" surfaces (translucent white + hairline border), mint + amber accents.
import { Platform } from 'react-native';

export const C = {
  bg: '#08231F',
  bg2: '#0E3A36',
  bg3: '#134B45',
  // glass surfaces (translucent, so NEVER give them an elevation: Android would draw a grey shadow box through them)
  card: 'rgba(255,255,255,0.10)',
  cardStrong: 'rgba(255,255,255,0.16)',
  cardBorder: 'rgba(255,255,255,0.22)',
  surface: 'rgba(255,255,255,0.10)',
  input: 'rgba(255,255,255,0.10)',
  line: 'rgba(255,255,255,0.14)',
  ink: '#FFFFFF',
  soft: 'rgba(255,255,255,0.80)',
  faint: 'rgba(255,255,255,0.64)',
  primary: '#34D399',
  primary2: '#10B981',
  onPrimary: '#04261F',
  accent: '#FCD34D',
  accent2: '#F59E0B',
  sky: '#7DD3FC',
  danger: '#FCA5A5',
  dangerSolid: '#F87171',
  success: '#6EE7B7',
  warning: '#FCD34D',
  white: '#FFFFFF',
  sheet: '#0C2F2B',
};

export const GRADIENT = ['#08231F', '#0E3A36', '#134B45'] as const;
export const BTN_GRADIENT = ['#34D399', '#10B981'] as const;

export const TONES = {
  mint: { bg: 'rgba(110,231,183,0.18)', fg: '#A7F3D0' },
  amber: { bg: 'rgba(252,211,77,0.18)', fg: '#FDE68A' },
  sky: { bg: 'rgba(125,211,252,0.18)', fg: '#BAE6FD' },
  red: { bg: 'rgba(252,165,165,0.20)', fg: '#FECACA' },
};
export type Tone = keyof typeof TONES;

// Urdu font: Alvi Nastaleeq (file copied to assets/fonts by scripts/copy-font.mjs). One weight only, so bold uses the same family.
export const FONT_UR = 'AlviNastaleeq';
export const FONT_UR_BOLD = 'AlviNastaleeq';

/** Soft glow for primary buttons (opaque gradient views only). */
export const glow = Platform.select({
  android: { elevation: 0 },
  default: { shadowColor: '#10B981', shadowOpacity: 0.4, shadowRadius: 16, shadowOffset: { width: 0, height: 8 } },
}) as { elevation?: number; shadowColor?: string; shadowOpacity?: number; shadowRadius?: number; shadowOffset?: { width: number; height: number } };
