import { getOpenAI } from '@/lib/openai/client';
import { parseKeywords } from '@/lib/moodboard/generate';
import type {
  KeywordSuggestRequest,
  KeywordSuggestResponse,
  SuggestionGroupKey,
  SuggestionGroups,
} from './types';
import { SUGGESTION_GROUP_KEYS } from './types';

const EMPTY_GROUPS = (): SuggestionGroups => ({
  mood: [],
  design: [],
  photo: [],
  trend: [],
  commerce: [],
});

const SEASON_MOOD: Record<string, string[]> = {
  봄: ['화사한', '파스텔', '플로럴', 'soft bloom', 'fresh start'],
  여름: ['청량한', '휴양지', 'vacation mood', 'resortwear', 'summer editorial'],
  가을: ['어스톤', 'warm knit', 'harvest mood', '딥 톤', 'cozy editorial'],
  겨울: ['쿨톤', 'snow light', 'holiday premium', 'layered styling', 'crisp minimal'],
  상시: ['evergreen', 'timeless', 'clean commercial', 'brand core', 'neutral palette'],
  발렌타인: ['로맨틱', '핑크 포인트', 'gift mood', 'heart motif', 'soft glow'],
  크리스마스: ['홀리데이', '레드 그린', 'warm sparkle', 'festive layout', 'premium gift'],
  블랙프라이데이: ['bold sale', 'high contrast', 'neon accent', 'urgency layout', 'dark premium'],
};

const MOOD_POOL: Record<string, Partial<Record<SuggestionGroupKey, string[]>>> = {
  화사한: {
    mood: ['밝은', '경쾌한', 'cheerful'],
    design: ['pastel layout', 'playful grid'],
    photo: ['bright daylight', 'high key'],
    trend: ['dopamine color', 'pop aesthetic'],
    commerce: ['lifestyle banner', 'fresh campaign'],
  },
  고급스러운: {
    mood: ['프리미엄', '절제된', 'elegant'],
    design: ['editorial', 'luxury minimal'],
    photo: ['soft shadow', 'studio light'],
    trend: ['quiet luxury', 'refined serif'],
    commerce: ['premium fashion', 'high-end product'],
  },
  청량한: {
    mood: ['시원한', '공기감', 'airy'],
    design: ['clean layout', 'white space'],
    photo: ['soft light', 'cool tone'],
    trend: ['glassmorphism', 'light UI'],
    commerce: ['summer campaign', 'refresh promo'],
  },
  포근한: {
    mood: ['따뜻한', '친근한', 'cozy'],
    design: ['rounded card', 'soft UI'],
    photo: ['golden hour', 'warm ambient'],
    trend: ['hygge', 'natural texture'],
    commerce: ['home lifestyle', 'gift set'],
  },
  미니멀: {
    mood: ['단정한', '차분한', 'calm'],
    design: ['minimal', 'grid system'],
    photo: ['even lighting', 'flat lay'],
    trend: ['brutalist type', 'mono palette'],
    commerce: ['clean PDP', 'simple hero'],
  },
  트렌디한: {
    mood: ['역동적인', 'bold', 'youthful'],
    design: ['experimental layout', 'mixed media'],
    photo: ['hard flash', 'street snap'],
    trend: ['Y2K', 'gen-z aesthetic'],
    commerce: ['drop campaign', 'hype commerce'],
  },
  레트로: {
    mood: ['노스탤지어', '빈티지', 'analog feel'],
    design: ['retro poster', 'film grain UI'],
    photo: ['film look', 'warm fade'],
    trend: ['70s revival', 'vintage color'],
    commerce: ['heritage brand', 'classic packaging'],
  },
  자연스러운: {
    mood: ['오가닉', '순수한', 'earthy'],
    design: ['organic shape', 'eco layout'],
    photo: ['natural light', 'outdoor'],
    trend: ['sustainable', 'botanical'],
    commerce: ['clean label', 'wellness promo'],
  },
};

const CATEGORY_POOL: Record<string, Partial<Record<SuggestionGroupKey, string[]>>> = {
  뷰티: {
    mood: ['글로우', 'dewy skin'],
    design: ['beauty editorial', 'macro detail'],
    photo: ['ring light', 'gloss highlight'],
    trend: ['skinimalism', 'glass skin'],
    commerce: ['cosmetic PDP', 'shade swatch'],
  },
  패션: {
    mood: ['룩북', 'styling'],
    design: ['fashion editorial', 'lookbook grid'],
    photo: ['runway light', 'full body'],
    trend: ['resortwear', 'streetwear'],
    commerce: ['premium fashion', 'outfit flat lay'],
  },
  식품: {
    mood: ['appetizing', 'fresh'],
    design: ['food styling', 'recipe card'],
    photo: ['top-down', 'steam shot'],
    trend: ['artisan food', 'craft label'],
    commerce: ['grocery promo', 'meal kit'],
  },
  라이프스타일: {
    mood: ['daily ritual', '감성적인'],
    design: ['lifestyle editorial', 'magazine spread'],
    photo: ['window light', 'candid'],
    trend: ['slow living', 'home cafe'],
    commerce: ['curated bundle', 'subscription box'],
  },
  전자기기: {
    mood: ['테크', 'sleek'],
    design: ['product hero', 'spec layout'],
    photo: ['rim light', 'reflection'],
    trend: ['futuristic UI', 'dark mode'],
    commerce: ['gadget launch', 'feature callout'],
  },
  여행: {
    mood: ['여행지', 'escape'],
    design: ['travel poster', 'destination map'],
    photo: ['golden hour landscape', 'wide angle'],
    trend: ['wanderlust', 'airport editorial'],
    commerce: ['booking banner', 'package deal'],
  },
  홈인테리어: {
    mood: ['아늑한 공간', 'interior mood'],
    design: ['room styling', 'furniture layout'],
    photo: ['ambient light', 'wide interior'],
    trend: ['japandi', 'scandi minimal'],
    commerce: ['home collection', 'room set'],
  },
  건강: {
    mood: ['웰니스', 'energizing'],
    design: ['wellness layout', 'infographic'],
    photo: ['morning light', 'active lifestyle'],
    trend: ['fitness aesthetic', 'supplement brand'],
    commerce: ['health promo', 'routine kit'],
  },
};

const DEFAULT_POOL: Record<SuggestionGroupKey, string[]> = {
  mood: ['감성적인', '청량한', '프리미엄', 'casual', 'dynamic'],
  design: ['editorial', 'minimal', 'magazine layout', 'bold typography', 'clean grid'],
  photo: ['soft light', 'natural light', 'studio lighting', 'high key', 'cinematic'],
  trend: ['glassmorphism', 'Y2K', 'quiet luxury', 'dopamine', 'neo-brutalism'],
  commerce: ['summer campaign', 'premium mood', 'sale banner', 'lifestyle PDP', 'hero visual'],
};

function hashSeed(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function shuffle<T>(arr: T[], seed: number): T[] {
  const out = [...arr];
  let s = seed || 1;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function mergePools(
  pools: Partial<Record<SuggestionGroupKey, string[]>>[]
): SuggestionGroups {
  const groups = EMPTY_GROUPS();
  for (const pool of pools) {
    for (const key of SUGGESTION_GROUP_KEYS) {
      const items = pool[key];
      if (items) groups[key].push(...items);
    }
  }
  return groups;
}

function dedupeGroups(groups: SuggestionGroups, limit = 5): SuggestionGroups {
  const seen = new Set<string>();
  const out = EMPTY_GROUPS();
  for (const key of SUGGESTION_GROUP_KEYS) {
    for (const raw of groups[key]) {
      const norm = raw.replace(/^#/, '').trim();
      if (!norm) continue;
      const id = norm.toLowerCase();
      if (seen.has(id)) continue;
      seen.add(id);
      if (out[key].length < limit) out[key].push(norm);
    }
  }
  for (const key of SUGGESTION_GROUP_KEYS) {
    if (out[key].length === 0) {
      out[key] = DEFAULT_POOL[key].slice(0, limit);
    }
  }
  return out;
}

export function hasSuggestContext(req: KeywordSuggestRequest): boolean {
  const kw = parseKeywords(req.keywords ?? '');
  return Boolean(
    (req.campaign ?? '').trim() ||
      kw.length ||
      (req.season?.length ?? 0) ||
      (req.mood?.length ?? 0) ||
      (req.category?.length ?? 0)
  );
}

export function suggestKeywordsLocal(req: KeywordSuggestRequest): KeywordSuggestResponse {
  const seedBase = [
    req.campaign ?? '',
    req.keywords ?? '',
    ...(req.season ?? []),
    ...(req.mood ?? []),
    ...(req.category ?? []),
    String(req.refreshSeed ?? 0),
    req.refresh ? 'refresh' : '',
  ].join('|');

  const seed = hashSeed(seedBase);
  const pools: Partial<Record<SuggestionGroupKey, string[]>>[] = [];

  for (const s of req.season ?? []) {
    const words = SEASON_MOOD[s];
    if (words) pools.push({ mood: words.slice(0, 3), trend: words.slice(2, 5) });
  }
  for (const m of req.mood ?? []) {
    const block = MOOD_POOL[m];
    if (block) pools.push(block);
  }
  for (const c of req.category ?? []) {
    const block = CATEGORY_POOL[c];
    if (block) pools.push(block);
  }

  const campaignKw = parseKeywords(
    [req.campaign, ...(parseKeywords(req.keywords ?? ''))].filter(Boolean).join(', ')
  );
  if (campaignKw.length) {
    pools.push({
      mood: campaignKw.slice(0, 3),
      design: campaignKw.map((k) => `${k} style`).slice(0, 2),
      commerce: campaignKw.map((k) => `${k} campaign`).slice(0, 2),
    });
  }

  pools.push(DEFAULT_POOL);

  let merged = mergePools(pools);
  for (const key of SUGGESTION_GROUP_KEYS) {
    merged[key] = shuffle(merged[key], seed + key.charCodeAt(0));
  }

  return { groups: dedupeGroups(merged), source: 'local' };
}

function buildUserMessage(req: KeywordSuggestRequest): string {
  const kw = parseKeywords(req.keywords ?? '');
  const lines = [
    `프로모션명: ${req.campaign?.trim() || '미입력'}`,
    `키워드: ${kw.join(', ') || '없음'}`,
    `시즌: ${(req.season ?? []).join(', ') || '없음'}`,
    `분위기: ${(req.mood ?? []).join(', ') || '없음'}`,
    `카테고리: ${(req.category ?? []).join(', ') || '없음'}`,
  ];
  if (req.refresh) {
    lines.push(
      '이번에는 이전과 다른 조합으로, 같은 맥락이지만 새로운 스타일 키워드를 추천해 주세요.'
    );
  }
  return lines.join('\n');
}

function parseOpenAIJson(content: string): SuggestionGroups | null {
  try {
    const cleaned = content.replace(/```json?\s*|\s*```/g, '').trim();
    const parsed = JSON.parse(cleaned) as { groups?: SuggestionGroups };
    if (!parsed.groups) return null;
    const groups = EMPTY_GROUPS();
    for (const key of SUGGESTION_GROUP_KEYS) {
      const arr = parsed.groups[key];
      if (Array.isArray(arr)) {
        groups[key] = arr
          .map((v) => String(v).replace(/^#/, '').trim())
          .filter(Boolean);
      }
    }
    return groups;
  } catch {
    return null;
  }
}

export async function suggestKeywords(
  req: KeywordSuggestRequest
): Promise<KeywordSuggestResponse> {
  if (!hasSuggestContext(req)) {
    return { groups: EMPTY_GROUPS(), source: 'local' };
  }

  const openai = getOpenAI();
  if (!openai) return suggestKeywordsLocal(req);

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      max_tokens: 500,
      temperature: req.refresh ? 0.95 : 0.75,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `You are a senior Korean e-commerce promotion art director. Suggest style keywords for moodboard and Pinterest exploration.

Return JSON only:
{
  "groups": {
    "mood": ["..."],
    "design": ["..."],
    "photo": ["..."],
    "trend": ["..."],
    "commerce": ["..."]
  }
}

Rules:
- Each group: 4-6 keywords
- Base suggestions on season, mood, category, campaign, and keywords
- Mix Korean and English where useful for design search
- Cover: atmosphere, design style, lighting/photo tone, trends, e-commerce visual style
- No hashtags in values; short phrases (1-3 words)`,
        },
        { role: 'user', content: buildUserMessage(req) },
      ],
    });

    const content = completion.choices[0]?.message?.content ?? '';
    const groups = parseOpenAIJson(content);
    if (groups) {
      return { groups: dedupeGroups(groups, 6), source: 'openai' };
    }
  } catch {
    /* fallback */
  }

  return suggestKeywordsLocal(req);
}
