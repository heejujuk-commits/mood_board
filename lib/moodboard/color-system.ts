import type { PaletteColor, StudioFormState } from './types';

function parseKeywords(raw: string): string[] {
  return raw
    .split(/[,，/\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export type ColorStyleType =
  | 'neutral'
  | 'trendy'
  | 'luxury'
  | 'vivid'
  | 'pastel'
  | 'high-teen'
  | 'ai-glossy'
  | 'natural'
  | 'minimal';

export type PaletteRole = 'Hero' | 'Sub' | 'Accent' | 'Background' | 'CTA';

export const COLOR_STYLE_TYPES: { id: ColorStyleType; label: string }[] = [
  { id: 'neutral', label: '뉴트럴' },
  { id: 'trendy', label: '트렌디' },
  { id: 'luxury', label: '럭셔리' },
  { id: 'vivid', label: '비비드' },
  { id: 'pastel', label: '파스텔' },
  { id: 'high-teen', label: '하이틴' },
  { id: 'ai-glossy', label: 'AI 글로시' },
  { id: 'natural', label: '내추럴' },
  { id: 'minimal', label: '미니멀' },
];

export const PALETTE_ROLES: PaletteRole[] = ['Hero', 'Sub', 'Accent', 'Background', 'CTA'];

export interface RefColorExtract {
  dominant: string;
  accent: string;
  background: string;
}

export interface ColorSystemOptions {
  boldness?: number;
  styleType?: ColorStyleType;
  variantSeed?: number;
  refExtracts?: RefColorExtract[];
}

export interface ColorSystemResult {
  palette: PaletteColor[];
  styleType: ColorStyleType;
  styleLabel: string;
  direction: string;
  variantIndex: number;
}

type RoleHex = [string, string, string, string, string];

interface StyleStrategy {
  label: string;
  direction: string;
  /** [Hero, Sub, Accent, Background, CTA] per variant */
  variants: RoleHex[];
}

const ROLE_NAMES: PaletteRole[] = ['Hero', 'Sub', 'Accent', 'Background', 'CTA'];

const STYLE_STRATEGIES: Record<ColorStyleType, StyleStrategy> = {
  neutral: {
    label: '뉴트럴',
    direction: '절제된 뉴트럴·웜 그레이, 프로모션 베이스에 안전한 톤',
    variants: [
      ['#1A1A18', '#5C5C58', '#B8956B', '#F3F1EC', '#2563EB'],
      ['#2D2D2A', '#7A7874', '#8B9A6B', '#FAF9F6', '#C45C3E'],
      ['#0F0F0E', '#4A4A46', '#D4A574', '#EDEAE4', '#1D4ED8'],
    ],
  },
  trendy: {
    label: '트렌디',
    direction: 'Y2K·Z세대 감성, 캔디·네온 포인트와 하이 컨트라스트',
    variants: [
      ['#FF2D6A', '#7B5CFF', '#00F5D4', '#F0F0FF', '#FFE600'],
      ['#FF6B35', '#C724B1', '#39FF14', '#1A0A2E', '#00D4FF'],
      ['#E91E8C', '#5B4FFF', '#FFFC00', '#2B2B3D', '#00FFC6'],
    ],
  },
  luxury: {
    label: '럭셔리',
    direction: '저채도 딥톤, 골드·버건디 액센트의 프리미엄 무드',
    variants: [
      ['#1C1410', '#4A3F35', '#B8860B', '#F5F0E8', '#722F37'],
      ['#0D0D0D', '#3D3632', '#C9A227', '#E8E4DC', '#5C1A1A'],
      ['#2A2420', '#6B5E54', '#D4AF37', '#FAF7F2', '#4A0E0E'],
    ],
  },
  vivid: {
    label: '비비드',
    direction: '고채도 대비, 프로모션 임팩트를 위한 볼드 컬러',
    variants: [
      ['#FF3366', '#FF9500', '#00C2FF', '#FFF5F0', '#7C3AED'],
      ['#E63946', '#F4A261', '#2A9D8F', '#FFFBF5', '#4361EE'],
      ['#FF0055', '#FFB800', '#00E5A0', '#FFFFFF', '#6B21A8'],
    ],
  },
  pastel: {
    label: '파스텔',
    direction: '소프트 파스텔, 화사하고 친근한 시즌 프로모션',
    variants: [
      ['#F8A5C2', '#A8D8EA', '#B5EAD7', '#FFF9F5', '#C9B1FF'],
      ['#FFB7C5', '#BDE0FE', '#CDB4DB', '#FEFAE0', '#FFC8A2'],
      ['#E8B4BC', '#A2D2FF', '#B8E0D2', '#FFFAF5', '#D4A5FF'],
    ],
  },
  'high-teen': {
    label: '하이틴',
    direction: '청량·팝, SNS 친화적 밝은 톤과 라임·스카이 포인트',
    variants: [
      ['#5CE1E6', '#FF6AC1', '#B8F28C', '#F0FBFF', '#7B61FF'],
      ['#00D9FF', '#FF85A2', '#C4F82A', '#FFFFFF', '#9D4EDD'],
      ['#4DD0E1', '#F48FB1', '#AED581', '#E3F9FF', '#5C6BC0'],
    ],
  },
  'ai-glossy': {
    label: 'AI 글로시',
    direction: '홀로그램·사이버톤, 메탈릭 그라데이션과 네온 글로우',
    variants: [
      ['#7B2FF7', '#00D4FF', '#FF00E5', '#0A0E17', '#00FFC8'],
      ['#6366F1', '#22D3EE', '#F472B6', '#111827', '#A3E635'],
      ['#8B5CF6', '#06B6D4', '#EC4899', '#030712', '#34D399'],
    ],
  },
  natural: {
    label: '내추럴',
    direction: '어스·오가닉 톤, 자연광과 친환경 브랜드 무드',
    variants: [
      ['#3D5A45', '#8B7355', '#C4A77D', '#F5F0E6', '#6B8E6B'],
      ['#4A6741', '#A67B5B', '#D4A574', '#FAF6F0', '#5C7A5C'],
      ['#2F4538', '#7D6E5A', '#B8956B', '#EDE8DF', '#4A6FA5'],
    ],
  },
  minimal: {
    label: '미니멀',
    direction: '모노·여백 중심, 단정한 타이포와 절제된 포인트',
    variants: [
      ['#111111', '#6B6B6B', '#111111', '#FFFFFF', '#0066FF'],
      ['#1A1A1A', '#8A8A8A', '#E85D4A', '#FAFAFA', '#1A1A1A'],
      ['#000000', '#525252', '#3B82F6', '#F5F5F5', '#EF4444'],
    ],
  },
};

const SEASON_MODIFIERS: Record<
  string,
  { accentShift: string; heroShift?: string; note: string }
> = {
  봄: { accentShift: '#E8A0BF', heroShift: '#BA90C6', note: '플로럴·파스텔 시즌' },
  여름: { accentShift: '#7EC8E3', heroShift: '#4A90A4', note: '쿨·청량 시즌' },
  가을: { accentShift: '#C4A77D', heroShift: '#8B6914', note: '어스·웜 시즌' },
  겨울: { accentShift: '#6B8CAE', heroShift: '#2C3E50', note: '쿨·딥 시즌' },
  상시: { accentShift: '#8A8A84', note: '시즌리스' },
  발렌타인: { accentShift: '#E84393', heroShift: '#FD79A8', note: '로맨틱 시즌' },
  크리스마스: { accentShift: '#C1121F', heroShift: '#1B4332', note: '홀리데이 시즌' },
  블랙프라이데이: { accentShift: '#C9A227', heroShift: '#0D0D0D', note: '세일 시즌' },
};

const MOOD_TO_STYLE: Record<string, ColorStyleType> = {
  화사한: 'pastel',
  고급스러운: 'luxury',
  청량한: 'high-teen',
  포근한: 'natural',
  미니멀: 'minimal',
  트렌디한: 'trendy',
  레트로: 'trendy',
  자연스러운: 'natural',
};

const KEYWORD_STYLE: Record<string, ColorStyleType> = {
  y2k: 'trendy',
  네온: 'vivid',
  neon: 'vivid',
  ai: 'ai-glossy',
  글로시: 'ai-glossy',
  glossy: 'ai-glossy',
  럭셔리: 'luxury',
  luxury: 'luxury',
  파스텔: 'pastel',
  pastel: 'pastel',
  미니멀: 'minimal',
  minimal: 'minimal',
};

function hashSeed(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const h = hex.replace('#', '');
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${[c(r), c(g), c(b)].map((x) => x.toString(16).padStart(2, '0')).join('')}`;
}

function mixHex(a: string, b: string, t: number): string {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return rgbToHex(
    A.r + (B.r - A.r) * t,
    A.g + (B.g - A.g) * t,
    A.b + (B.b - A.b) * t
  );
}

function saturateHex(hex: string, amount: number): string {
  const { r, g, b } = hexToRgb(hex);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === min) return hex;
  const l = (max + min) / 2 / 255;
  const s = (max - min) / (255 - Math.abs(2 * l * 255 - 255) || 1);
  const newS = Math.min(1, s + amount);
  const chroma = newS * (1 - Math.abs(2 * l - 1));
  const x = chroma * (1 - Math.abs(((r / max) * 6) % 2 - 1));
  // simplified boost: push away from gray
  const gray = (r + g + b) / 3;
  return rgbToHex(
    gray + (r - gray) * (1 + amount),
    gray + (g - gray) * (1 + amount),
    gray + (b - gray) * (1 + amount)
  );
}

function luminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function chromaScore(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max - min;
}

export function resolveColorStyleType(form: StudioFormState): ColorStyleType {
  for (const m of form.mood) {
    if (MOOD_TO_STYLE[m]) return MOOD_TO_STYLE[m];
  }
  const blob = [
    form.campaign,
    ...parseKeywords(form.keywords),
    ...form.category,
  ]
    .join(' ')
    .toLowerCase();
  for (const [kw, style] of Object.entries(KEYWORD_STYLE)) {
    if (blob.includes(kw)) return style;
  }
  if (form.mood.includes('트렌디한') || form.mood.includes('레트로')) return 'trendy';
  if (form.category.includes('뷰티')) return 'pastel';
  if (form.category.includes('전자기기')) return 'ai-glossy';
  return 'neutral';
}

function pickVariant(
  strategy: StyleStrategy,
  seed: number,
  boldness: number
): RoleHex {
  const idx = seed % strategy.variants.length;
  let colors = [...strategy.variants[idx]] as RoleHex;
  if (boldness >= 65) {
    colors = colors.map((hex, i) =>
      i === 2 || i === 0 ? saturateHex(hex, 0.25) : hex
    ) as RoleHex;
  } else if (boldness <= 25) {
    colors = colors.map((hex, i) =>
      i === 3 ? mixHex(hex, '#F5F5F0', 0.15) : i === 2 ? mixHex(hex, '#888888', 0.2) : hex
    ) as RoleHex;
  }
  return colors;
}

function applySeason(
  colors: RoleHex,
  season: string,
  boldness: number
): RoleHex {
  const mod = SEASON_MODIFIERS[season] ?? SEASON_MODIFIERS.상시;
  const out = [...colors] as RoleHex;
  const t = boldness >= 50 ? 0.45 : 0.28;
  if (mod.heroShift) out[0] = mixHex(out[0], mod.heroShift, t);
  out[2] = mixHex(out[2], mod.accentShift, t + 0.1);
  return out;
}

function roleHexToPalette(colors: RoleHex): PaletteColor[] {
  return ROLE_NAMES.map((role, i) => ({
    name: role,
    hex: colors[i],
    role,
  }));
}

export function colorsFromAnalyzeList(hexList: string[]): RefColorExtract | null {
  const valid = hexList.filter((c) => /^#[0-9A-Fa-f]{6}$/i.test(c));
  if (!valid.length) return null;

  const sorted = [...valid].sort((a, b) => luminance(a) - luminance(b));
  const background = sorted[sorted.length - 1] ?? sorted[0];
  const dominant = sorted[Math.floor(sorted.length / 2)] ?? sorted[0];
  const accent = [...valid].sort((a, b) => chromaScore(b) - chromaScore(a))[0] ?? dominant;

  return { dominant, accent, background };
}

export function mergeRefExtractsIntoPalette(
  palette: PaletteColor[],
  extracts: RefColorExtract[]
): PaletteColor[] {
  if (!extracts.length) return palette;

  const dom = extracts.map((e) => e.dominant).filter(Boolean);
  const acc = extracts.map((e) => e.accent).filter(Boolean);
  const bg = extracts.map((e) => e.background).filter(Boolean);

  const avg = (arr: string[]) => {
    if (!arr.length) return null;
    const rgb = arr.map(hexToRgb);
    return rgbToHex(
      rgb.reduce((s, c) => s + c.r, 0) / rgb.length,
      rgb.reduce((s, c) => s + c.g, 0) / rgb.length,
      rgb.reduce((s, c) => s + c.b, 0) / rgb.length
    );
  };

  const hero = avg(dom);
  const accent = avg(acc);
  const background = avg(bg);

  return palette.map((c) => {
    if (c.role === 'Hero' && hero) return { ...c, hex: hero };
    if (c.role === 'Accent' && accent) return { ...c, hex: accent };
    if (c.role === 'Background' && background) return { ...c, hex: background };
    return c;
  });
}

export function generateColorSystem(
  form: StudioFormState,
  options: ColorSystemOptions = {}
): ColorSystemResult {
  const boldness = options.boldness ?? 45;
  const styleType = options.styleType ?? resolveColorStyleType(form);
  const strategy = STYLE_STRATEGIES[styleType];

  const seedBase = [
    form.campaign,
    form.keywords,
    ...form.season,
    ...form.mood,
    String(options.variantSeed ?? 0),
    styleType,
    String(boldness),
  ].join('|');
  const seed = hashSeed(seedBase);
  const variantIndex = seed % strategy.variants.length;

  let colors = pickVariant(strategy, seed + (options.variantSeed ?? 0), boldness);
  const season = form.season[0] || '상시';
  colors = applySeason(colors, season, boldness);

  let palette = roleHexToPalette(colors);

  if (options.refExtracts?.length) {
    palette = mergeRefExtractsIntoPalette(palette, options.refExtracts);
  }

  const seasonNote = SEASON_MODIFIERS[season]?.note ?? '';
  const direction = [strategy.direction, seasonNote].filter(Boolean).join(' · ');

  return {
    palette,
    styleType,
    styleLabel: strategy.label,
    direction,
    variantIndex,
  };
}
