/**
 * CatCat Visual Design Tokens
 * Single Source of Truth mapped 1:1 from docs/05-DESIGN-SYSTEM.md
 */

export const Colors = {
  canvas: '#FFFBF4',
  surface: '#FFFFFF',
  surfaceSoft: '#FFFDF9',
  surfaceWarm: '#FFFAF3',
  headerTop: '#FFF1E2',
  headerBottom: '#FFFBF4',

  ink: '#2B2927',
  inkSoft: '#44403C',
  muted: '#78716C',
  mutedLight: '#A8A098',
  line: '#F1E8DC',
  lineWarm: '#F4E6D6',

  brand: '#FF7A3D',
  brandLight: '#FF9259',
  brandDeep: '#EA5E20',
  brandSoft: '#FFF2E8',
  brandBorder: '#F2E2D2',

  trust: '#0F6E6E',
  trustSoft: '#E9F6F5',
  trustBorder: '#CCE7E5',

  success: '#18864B',
  successSoft: '#EEFBF3',
  successBorder: '#BBF7D0',

  warn: '#B45309',
  warnText: '#78350F',
  warnSoft: '#FFF8E6',
  warnBorder: '#FCD34D',

  danger: '#DC2626',
  dangerDeep: '#991B1B',
  dangerSoft: '#FEF2F2',
  dangerBorder: '#FECACA',
} as const;

export const Radii = {
  card: 22,
  inner: 16,
  tile: 14,
  sm: 10,
  pill: 999,
} as const;

export const Spacing = {
  pageX: 16,
  cardGap: 14,
  cardPad: 16,
} as const;

export const TopicPalettes = [
  { bg: '#FFEAD8', fg: '#7C2D12' },
  { bg: '#DFF4F2', fg: '#115E59' },
  { bg: '#EDE8FF', fg: '#4C1D95' },
  { bg: '#E3F8EB', fg: '#14532D' },
  { bg: '#FFF2D6', fg: '#92400E' },
  { bg: '#FDE8EA', fg: '#9F1239' },
] as const;
