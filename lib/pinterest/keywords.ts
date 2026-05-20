const KO_EN: Record<string, string> = {
  봄: 'spring',
  여름: 'summer',
  가을: 'autumn fall',
  겨울: 'winter',
  세일: 'sale',
  상큼: 'fresh bright',
  핑크: 'pink',
  선물: 'gift',
  프로모션: 'promotion',
  뷰티: 'beauty',
  패션: 'fashion',
  식품: 'food',
  미니멀: 'minimal',
  고급: 'luxury premium',
  고급스러운: 'luxury elegant',
  화사한: 'bright cheerful',
  청량: 'refreshing cool',
  청량한: 'refreshing airy',
  포근: 'cozy warm',
  포근한: 'cozy soft',
  레트로: 'retro vintage',
  자연: 'natural organic',
  자연스러운: 'natural lifestyle',
  트렌디: 'trendy modern',
  트렌디한: 'trendy editorial',
  플랫레이: 'flat lay',
  배너: 'banner',
  캠페인: 'campaign',
  카드: 'greeting card',
  꽃: 'floral flower',
  파스텔: 'pastel',
  화이트: 'white clean',
  블랙: 'black monochrome',
  골드: 'gold accent',
  선물포장: 'gift wrapping',
  디저트: 'dessert',
  커피: 'coffee cafe',
  홈: 'home interior',
  여행: 'travel',
};

function translateParts(parts: string[]): string[] {
  return parts.flatMap((part) => {
    const tokens = part.split(/\s+/).filter(Boolean);
    return tokens.map((t) => KO_EN[t] ?? (/^[a-zA-Z0-9\s-]+$/.test(t) ? t : ''));
  });
}

export function buildEnglishSearchQueryFromParts(
  parts: string[],
  options?: { suffix?: string }
): string {
  const translated = [...new Set(translateParts(parts).filter(Boolean))];
  const base = translated.length ? translated.join(' ') : parts.join(' ');
  const suffix = options?.suffix ?? 'aesthetic moodboard';
  const query = suffix ? `${base} ${suffix}` : base;
  return query.replace(/\s+/g, ' ').trim().slice(0, 120);
}

export function buildEnglishSearchQuery(raw: string): string {
  const parts = raw
    .split(/[,/|·\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  return buildEnglishSearchQueryFromParts(parts.length ? parts : [raw]);
}
