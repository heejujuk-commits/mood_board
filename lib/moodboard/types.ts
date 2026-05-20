export type PaletteRole = 'Hero' | 'Sub' | 'Accent' | 'Background' | 'CTA';

export interface PaletteColor {
  name: string;
  hex: string;
  role: PaletteRole | string;
}

export interface MoodObject {
  emoji: string;
  name: string;
  desc: string;
}

export interface MjPrompt {
  label: string;
  prompt: string;
}

export interface MoodboardData {
  palette: PaletteColor[];
  /** 아트디렉션 컬러 스타일 */
  color_style_type?: string;
  color_style_label?: string;
  color_direction?: string;
  color_boldness?: number;
  palette_variant?: number;
  palette_from_refs?: boolean;
  style_keywords: string[];
  texture_keywords: string[];
  objects: MoodObject[];
  mj_prompts: MjPrompt[];
}

export interface StudioFormState {
  campaign: string;
  keywords: string;
  season: string[];
  mood: string[];
  category: string[];
}
