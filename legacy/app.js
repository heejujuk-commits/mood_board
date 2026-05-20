/* Moodboard Studio — 프로모션 디자인 툴 */

const STORAGE_KEY = 'moodboard_api_key';

const state = {
  campaign: '',
  keywords: [],
  season: [],
  mood: [],
  category: [],
  moodboardData: null,
  activeRatio: '16-9',
  textSpace: false,
  currentPrompt: '',
  currentImgUrl: '',
  lbImgUrl: '',
  lbCaption: '',
  lbStyle: '',
  selectedStyleHint: '',
  modifiers: [],
  promptIndex: 0,
};

const SEASON_PALETTES = {
  봄: ['#F8E8EE', '#E8A0BF', '#BA90C6', '#C0DBEA', '#F9F5F0'],
  여름: ['#E8F6FF', '#7EC8E3', '#4A90A4', '#FFF8E7', '#FF6B6B'],
  가을: ['#F5E6D3', '#C4A77D', '#8B6914', '#5C4033', '#E8DCC8'],
  겨울: ['#E8EEF4', '#6B8CAE', '#2C3E50', '#D4DCE8', '#FFFFFF'],
  상시: ['#F5F5F0', '#D4D4CE', '#8A8A84', '#3A3A36', '#FFFFFF'],
  발렌타인: ['#FFE4EC', '#E84393', '#FD79A8', '#FFF0F5', '#2D3436'],
  크리스마스: ['#1B4332', '#C1121F', '#F4E4BC', '#FFFFFF', '#2D6A4F'],
  블랙프라이데이: ['#0D0D0D', '#1A1A1A', '#C9A227', '#FFFFFF', '#333333'],
};

const MOOD_STYLES = {
  화사한: ['파스텔 톤', '밝은 조명', '생동감', '경쾌한 구도'],
  고급스러운: ['딥 톤', '미니멀 구성', '프리미엄 질감', '절제된 오브젝트'],
  청량한: ['쿨 톤', '공기감', '시원한 색감', '여백'],
  포근한: ['웜 톤', '소프트 라이트', '친근함', '자연 소재'],
  미니멀: ['단순 구성', '여백 강조', '모노톤', '기하학'],
  트렌디한: ['Y2K', 'Z세대 감성', '볼드 타이포', '하이 컨트라스트'],
  레트로: ['빈티지 필름', '세피아', '아날로그', '노스탤지어'],
  자연스러운: ['오가닉', '식물', '자연광', '어스 톤'],
};

const MOOD_TEXTURES = {
  화사한: ['매트', '소프트 그레인', '반투명'],
  고급스러운: ['새틴', '메탈릭 포인트', '벨벳'],
  청량한: ['글로시', '워터리', '크리스탈'],
  포근한: ['니트', '코튼', '페이퍼'],
  미니멀: ['플랫', '무광', '스무스'],
  트렌디한: ['홀로그램', '네온', '글리치'],
  레트로: ['필름 그레인', '페이드', '스크래치'],
  자연스러운: ['린넨', '우드', '스톤'],
};

const CAT_OBJECTS = {
  뷰티: [
    { emoji: '💄', name: '립스틱', desc: '메인 제품' },
    { emoji: '🧴', name: '스킨케어', desc: '보조 오브젝트' },
    { emoji: '✨', name: '글리터', desc: '포인트 질감' },
    { emoji: '🪞', name: '거울', desc: '반사 소재' },
    { emoji: '🌸', name: '꽃잎', desc: '시즌 소품' },
    { emoji: '💧', name: '워터 드롭', desc: '수분 연출' },
    { emoji: '🧊', name: '아이스 큐브', desc: '쿨링 연출' },
    { emoji: '🎀', name: '리본', desc: '기프트 무드' },
  ],
  패션: [
    { emoji: '👜', name: '핸드백', desc: '메인 제품' },
    { emoji: '👟', name: '스니커즈', desc: '라이프스타일' },
    { emoji: '🧥', name: '아우터', desc: '시즌 아이템' },
    { emoji: '⌚', name: '워치', desc: '액세서리' },
    { emoji: '🕶️', name: '선글라스', desc: '포인트' },
    { emoji: '📦', name: '패키지', desc: '언박싱' },
    { emoji: '🪡', name: '패브릭', desc: '질감 소재' },
    { emoji: '✂️', name: '디테일', desc: '마감 강조' },
  ],
  식품: [
    { emoji: '🍰', name: '디저트', desc: '메인 푸드' },
    { emoji: '☕', name: '음료', desc: '라이프스타일' },
    { emoji: '🍓', name: '과일', desc: '신선함' },
    { emoji: '🫖', name: '티웨어', desc: '테이블 세팅' },
    { emoji: '🌿', name: '허브', desc: '내추럴' },
    { emoji: '🍯', name: '시럽', desc: '광택 연출' },
    { emoji: '🥄', name: '커트러리', desc: '플랫레이' },
    { emoji: '🧺', name: '바구니', desc: '소품' },
  ],
  라이프스타일: [
    { emoji: '🕯️', name: '캔들', desc: '무드 소품' },
    { emoji: '📖', name: '북', desc: '데스크 셋업' },
    { emoji: '🪴', name: '플랜트', desc: '그린 포인트' },
    { emoji: '☕', name: '머그', desc: '일상 연출' },
    { emoji: '🖼️', name: '프레임', desc: '인테리어' },
    { emoji: '🧴', name: '디퓨저', desc: '향 연출' },
    { emoji: '✉️', name: '카드', desc: '기프트' },
    { emoji: '🎁', name: '박스', desc: '패키징' },
  ],
  전자기기: [
    { emoji: '📱', name: '스마트폰', desc: '메인 제품' },
    { emoji: '🎧', name: '이어폰', desc: '액세서리' },
    { emoji: '💻', name: '노트북', desc: '데스크' },
    { emoji: '⌨️', name: '키보드', desc: '셋업' },
    { emoji: '🔌', name: '충전기', desc: '실사용' },
    { emoji: '📷', name: '카메라', desc: '크리에이터' },
    { emoji: '🖥️', name: '모니터', desc: '워크스페이스' },
    { emoji: '✨', name: 'LED', desc: '라이팅' },
  ],
  여행: [
    { emoji: '✈️', name: '티켓', desc: '여행 모티프' },
    { emoji: '🧳', name: '캐리어', desc: '메인 소품' },
    { emoji: '🗺️', name: '지도', desc: '배경 요소' },
    { emoji: '📷', name: '폴라로이드', desc: '추억 연출' },
    { emoji: '🌊', name: '바다', desc: '배경' },
    { emoji: '🏔️', name: '산', desc: '풍경' },
    { emoji: '☀️', name: '선글라스', desc: '서머' },
    { emoji: '🧴', name: '선크림', desc: '뷰티 크로스' },
  ],
  홈인테리어: [
    { emoji: '🛋️', name: '소파', desc: '공간 연출' },
    { emoji: '🪑', name: '체어', desc: '포인트' },
    { emoji: '💡', name: '조명', desc: '무드 라이트' },
    { emoji: '🖼️', name: '아트', desc: '월 데코' },
    { emoji: '🪟', name: '커튼', desc: '자연광' },
    { emoji: '🧶', name: '러그', desc: '텍스처' },
    { emoji: '🪴', name: '플랜트', desc: '그린' },
    { emoji: '🕯️', name: '캔들', desc: '코지' },
  ],
  건강: [
    { emoji: '💊', name: '서플리먼트', desc: '메인 제품' },
    { emoji: '🥤', name: '프로틴', desc: '음료' },
    { emoji: '🧘', name: '요가 매트', desc: '라이프' },
    { emoji: '🏃', name: '러닝', desc: '액티브' },
    { emoji: '🥗', name: '샐러드', desc: '푸드' },
    { emoji: '💧', name: '물병', desc: '수분' },
    { emoji: '🌿', name: '허브', desc: '내추럴' },
    { emoji: '⚡', name: '에너지', desc: '비주얼 모티프' },
  ],
};

const REF_CAPTIONS = [
  '메인 히어로 비주얼', '제품 클로즈업', '라이프스타일 컷',
  '플랫레이 구성', '텍스처 디테일', '컬러 무드 샷',
  '시즌 프로모션 레퍼런스', 'SNS 피드 스타일', '배너 레이아웃',
  '패키지 연출', '자연광 스튜디오', '미니멀 배경',
];

const REF_SIZES = [
  [300, 420], [300, 260], [300, 380], [300, 450],
  [300, 300], [300, 340], [300, 400], [300, 280],
  [300, 360], [300, 430], [300, 320], [300, 390],
];

function hashStr(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function getApiKey() {
  return localStorage.getItem(STORAGE_KEY) || '';
}

function collectInputs() {
  state.campaign = document.getElementById('f-campaign').value.trim();
  state.keywords = document.getElementById('f-keywords').value
    .split(/[,，\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
  state.season = [...document.querySelectorAll('#season-chips .chip.active')].map((c) => c.textContent);
  state.mood = [...document.querySelectorAll('#mood-chips .chip.active')].map((c) => c.textContent);
  state.category = [...document.querySelectorAll('#cat-chips .chip.active')].map((c) => c.textContent);
}

function buildUserMsg() {
  return `프로모션명: ${state.campaign || '미입력'}
키워드: ${state.keywords.join(', ') || '없음'}
시즌: ${state.season.join(', ') || '없음'}
분위기: ${state.mood.join(', ') || '없음'}
상품 카테고리: ${state.category.join(', ') || '없음'}`;
}

function pickPalette() {
  const season = state.season[0] || '상시';
  const base = SEASON_PALETTES[season] || SEASON_PALETTES.상시;
  const roles = ['메인', '서브', '포인트', '배경', '텍스트'];
  const names = ['Primary', 'Secondary', 'Accent', 'Background', 'Text'];
  return base.map((hex, i) => ({
    name: names[i],
    hex,
    role: roles[i],
  }));
}

function buildStyleKeywords() {
  const set = new Set();
  state.mood.forEach((m) => (MOOD_STYLES[m] || []).forEach((k) => set.add(k)));
  state.keywords.forEach((k) => set.add(k));
  state.category.forEach((c) => set.add(`${c} 프로모션`));
  if (state.campaign) set.add(state.campaign);
  ['커머셜 포토', '프로모션 비주얼', '한국 이커머스'].forEach((k) => set.add(k));
  return [...set].slice(0, 10);
}

function buildTextureKeywords() {
  const set = new Set();
  state.mood.forEach((m) => (MOOD_TEXTURES[m] || []).forEach((k) => set.add(k)));
  ['소프트 섀도우', '자연광', '하이키'].forEach((k) => set.add(k));
  return [...set].slice(0, 8);
}

function buildObjects() {
  const cat = state.category[0] || '라이프스타일';
  const base = CAT_OBJECTS[cat] || CAT_OBJECTS.라이프스타일;
  return base.slice(0, 8);
}

function buildReferences(seedBase) {
  const styles = buildStyleKeywords();
  return REF_SIZES.map(([w, h], i) => {
    const seed = seedBase + i * 17;
    const style = styles[i % styles.length] || '프로모션';
    return {
      url: `https://picsum.photos/seed/mb${seed}/${w}/${h}`,
      caption: `${REF_CAPTIONS[i]} · ${style}`,
      style,
    };
  });
}

function buildMjPrompts() {
  const kw = [...state.keywords, ...state.mood, ...state.season].join(', ');
  const cat = state.category.join(' ') || 'lifestyle';
  const styleHint = state.selectedStyleHint || state.mood.join(' ') || 'clean commercial';
  const textNote = state.textSpace ? ', generous negative space on left for Korean headline text' : '';
  const base = `Korean e-commerce promotion visual, ${cat} campaign, ${kw}, ${styleHint}, soft studio lighting, premium commercial photography${textNote}`;

  return [
    { label: '메인 비주얼', prompt: `${base}, hero product arrangement --ar 16:9 --style raw --v 6` },
    { label: 'SNS 썸네일', prompt: `${base}, centered product, minimal background --ar 1:1 --style raw --v 6` },
    { label: '모바일 배너', prompt: `${base}, vertical composition, copy space top --ar 9:16 --style raw --v 6` },
  ];
}

function generateLocalMoodboard() {
  const seedBase = hashStr(buildUserMsg());
  return {
    palette: pickPalette(),
    style_keywords: buildStyleKeywords(),
    texture_keywords: buildTextureKeywords(),
    objects: buildObjects(),
    references: buildReferences(seedBase),
    mj_prompts: buildMjPrompts(),
  };
}

async function fetchClaudeMoodboard(apiKey) {
  const systemPrompt = `당신은 한국 프로모션 디자인 전문가입니다. 입력된 프로모션 정보를 분석해 JSON만 반환합니다. 마크다운 코드블록 없이 순수 JSON만 출력하세요.

형식:
{
  "palette": [{"name":"컬러이름","hex":"#XXXXXX","role":"메인|서브|포인트|배경|텍스트"}],
  "style_keywords": ["스타일 키워드",...최대10],
  "texture_keywords": ["질감 키워드",...최대8],
  "objects": [{"emoji":"이모지","name":"오브젝트명","desc":"2-3단어 설명"},...8개],
  "references": [
    {"url":"https://picsum.photos/seed/{고유숫자}/{너비}/{높이}","caption":"레퍼런스 설명","style":"스타일명"},
    ...12개, 다양한 너비높이
  ],
  "mj_prompts": [
    {"label":"메인 비주얼","prompt":"detailed english midjourney prompt --ar 16:9 --style raw --v 6"},
    {"label":"SNS 썸네일","prompt":"...--ar 1:1 --style raw --v 6"},
    {"label":"모바일 배너","prompt":"...--ar 9:16 --style raw --v 6"}
  ]
}`;

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2000,
      system: systemPrompt,
      messages: [{ role: 'user', content: buildUserMsg() }],
    }),
  });

  if (!res.ok) throw new Error('API error');
  const data = await res.json();
  const raw = data.content.map((b) => b.text || '').join('');
  const clean = raw.replace(/```json|```/g, '').trim();
  return JSON.parse(clean);
}

async function runAnalysis() {
  collectInputs();
  const btn = document.getElementById('run-btn');
  btn.disabled = true;
  btn.textContent = '분석 중…';

  try {
    const apiKey = getApiKey();
    let parsed;
    if (apiKey) {
      try {
        parsed = await fetchClaudeMoodboard(apiKey);
        showNotif('Claude API로 무드보드를 생성했습니다');
      } catch {
        parsed = generateLocalMoodboard();
        showNotif('API 오류 — 로컬 분석으로 생성했습니다');
      }
    } else {
      parsed = generateLocalMoodboard();
      showNotif('무드보드가 생성되었습니다');
    }

    state.moodboardData = parsed;
    state.modifiers = [];
    state.selectedStyleHint = '';
    renderMoodboard(parsed);
    renderReferences(parsed);
    renderVisualPanel(parsed);
  } catch {
    showNotif('오류가 발생했습니다. 다시 시도해주세요.');
  }

  btn.disabled = false;
  btn.textContent = '무드보드 생성 →';
}

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderMoodboard(d) {
  document.getElementById('empty-moodboard').style.display = 'none';
  const result = document.getElementById('moodboard-result');
  result.style.display = 'block';
  result.hidden = false;

  document.getElementById('palette-row').innerHTML = d.palette
    .map(
      (c) => `
    <div class="swatch" data-hex="${esc(c.hex)}">
      <div class="swatch-color" style="background:${esc(c.hex)}"></div>
      <div class="swatch-meta">
        <div class="swatch-name">${esc(c.name)}</div>
        <div class="swatch-hex">${esc(c.hex)}</div>
        <div class="swatch-role">${esc(c.role)}</div>
      </div>
    </div>`
    )
    .join('');

  document.getElementById('style-tags').innerHTML = d.style_keywords
    .map((k) => `<span class="style-tag">${esc(k)}</span>`)
    .join('');

  document.getElementById('texture-tags').innerHTML = d.texture_keywords
    .map((k) => `<span class="style-tag">${esc(k)}</span>`)
    .join('');

  document.getElementById('obj-grid').innerHTML = d.objects
    .map(
      (o) => `
    <div class="obj-card">
      <strong>${esc(o.emoji)} ${esc(o.name)}</strong>${esc(o.desc)}
    </div>`
    )
    .join('');
}

function renderReferences(d) {
  document.getElementById('empty-reference').style.display = 'none';
  const result = document.getElementById('reference-result');
  result.style.display = 'block';
  result.hidden = false;

  document.getElementById('masonry-grid').innerHTML = d.references
    .map((r, i) => {
      const fallback = `https://picsum.photos/seed/${i * 7 + 13}/300/350`;
      return `
    <div class="ref-item" data-url="${esc(r.url)}" data-caption="${esc(r.caption)}" data-style="${esc(r.style)}">
      <img class="ref-img" src="${esc(r.url)}" alt="${esc(r.caption)}" loading="lazy"
           onerror="this.src='${fallback}'">
      <div class="ref-overlay">
        <button type="button" class="ref-ov-btn primary" data-action="use-style" data-style="${esc(r.style)}">이 스타일로 생성 →</button>
        <button type="button" class="ref-ov-btn" data-action="save" data-url="${esc(r.url)}">저장</button>
        <button type="button" class="ref-ov-btn" data-action="zoom">확대</button>
      </div>
      <div class="ref-caption">${esc(r.caption)}</div>
    </div>`;
    })
    .join('');
}

function renderVisualPanel(d) {
  document.getElementById('empty-visual').style.display = 'none';
  const result = document.getElementById('visual-result');
  result.style.display = 'block';
  result.hidden = false;

  document.getElementById('mj-output').innerHTML = d.mj_prompts
    .map(
      (p, i) => `
    <div class="mj-block">
      <div class="mj-label">${esc(p.label)}</div>
      <div class="mj-text" id="mj-text-${i}">${esc(p.prompt)}</div>
      <div class="mj-actions">
        <button type="button" class="mj-btn" data-copy="mj-text-${i}">복사</button>
        <button type="button" class="mj-btn primary" data-generate="${i}">이걸로 생성 →</button>
      </div>
    </div>`
    )
    .join('');

  state.currentPrompt = d.mj_prompts[0]?.prompt || '';
  state.promptIndex = 0;
  document.getElementById('active-prompt-text').textContent = state.currentPrompt;
}

function switchTab(id, btn) {
  document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
  document.querySelectorAll('.panel').forEach((p) => p.classList.remove('active'));
  if (btn) btn.classList.add('active');
  else document.querySelector(`[data-tab="${id}"]`)?.classList.add('active');
  document.getElementById('panel-' + id).classList.add('active');
}

function setRatio(r, btn) {
  state.activeRatio = r;
  document.querySelectorAll('#ratio-group .gen-opt').forEach((b) => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  const canvas = document.getElementById('visual-canvas');
  canvas.className = 'visual-canvas ratio-' + r;
}

function getRatioDims() {
  const map = { '16-9': [960, 540], '9-16': [540, 960], '1-1': [720, 720], '3-1': [1200, 400] };
  return map[state.activeRatio] || [960, 540];
}

function renderCanvasVisual(prompt) {
  const [w, h] = getRatioDims();
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const palette = state.moodboardData?.palette || pickPalette();
  const colors = palette.map((c) => c.hex);

  ctx.fillStyle = colors[3] || colors[0] || '#f5f5f0';
  ctx.fillRect(0, 0, w, h);

  if (state.textSpace) {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    const tw = state.activeRatio === '9-16' ? w * 0.85 : w * 0.42;
    ctx.fillRect(0, 0, tw, h);
  }

  const seed = hashStr(prompt + state.modifiers.join('|'));
  for (let i = 0; i < 5 + (seed % 4); i++) {
    const x = ((seed * (i + 3)) % 80) / 100 * w;
    const y = ((seed * (i + 7)) % 70) / 100 * h;
    const r = 40 + ((seed + i * 13) % 120);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = colors[i % colors.length] + '33';
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(26,26,24,0.75)';
  ctx.font = '500 14px Pretendard, sans-serif';
  const label = state.campaign || state.keywords[0] || 'Promotion Visual';
  ctx.fillText(label, 24, h - 28);
  ctx.font = '400 11px Pretendard, sans-serif';
  ctx.fillStyle = 'rgba(26,26,24,0.45)';
  const mods = state.modifiers.slice(-2).join(' · ');
  ctx.fillText(mods || 'AI Moodboard Studio', 24, h - 10);

  return canvas.toDataURL('image/png');
}

async function generateVisual(idx) {
  const d = state.moodboardData;
  if (!d) return;

  const promptEl = document.getElementById('mj-text-' + idx);
  let basePrompt = promptEl ? promptEl.textContent : d.mj_prompts[0].prompt;
  if (state.selectedStyleHint) {
    basePrompt += `, reference style: ${state.selectedStyleHint}`;
  }
  if (state.textSpace && !basePrompt.includes('negative space')) {
    basePrompt += ', generous negative space for headline copy';
  }
  state.currentPrompt = basePrompt;
  state.promptIndex = idx;
  document.getElementById('active-prompt-text').textContent = basePrompt;

  const loading = document.getElementById('gen-loading');
  const msgs = ['프롬프트 구성 중...', '스타일 분석 중...', '이미지 생성 중...', '후처리 중...'];
  loading.classList.add('show');
  let mi = 0;
  const t = setInterval(() => {
    document.getElementById('gen-loading-msg').textContent = msgs[++mi % msgs.length];
  }, 900);

  await new Promise((r) => setTimeout(r, 2200));
  clearInterval(t);

  const imgUrl = renderCanvasVisual(basePrompt);
  state.currentImgUrl = imgUrl;

  const canvasEl = document.getElementById('visual-canvas');
  const ph = document.getElementById('canvas-ph');
  let img = canvasEl.querySelector('.gen-ai-img');
  if (!img) {
    img = document.createElement('img');
    img.className = 'gen-ai-img';
    canvasEl.insertBefore(img, loading);
  }
  img.src = imgUrl;
  ph.style.display = 'none';
  loading.classList.remove('show');

  document.getElementById('dl-strip').style.display = 'flex';
  document.getElementById('dl-strip').hidden = false;
  showNotif('비주얼이 생성되었습니다');
}

async function modifyPrompt(modifier) {
  if (!state.moodboardData) {
    showNotif('먼저 무드보드를 생성해주세요');
    return;
  }

  if (!state.modifiers.includes(modifier)) state.modifiers.push(modifier);

  const loading = document.getElementById('gen-loading');
  loading.classList.add('show');
  document.getElementById('gen-loading-msg').textContent = `${modifier} 적용 중...`;

  const apiKey = getApiKey();
  let newPrompt = state.currentPrompt;

  if (apiKey && state.currentPrompt) {
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 400,
          system: 'You are a Midjourney prompt optimizer. Return ONLY the updated prompt, no explanation.',
          messages: [
            {
              role: 'user',
              content: `Original prompt: ${state.currentPrompt}\nModification: Apply "${modifier}" style change. Keep --ar and --v flags unchanged.`,
            },
          ],
        }),
      });
      const data = await res.json();
      newPrompt = data.content.map((b) => b.text || '').join('').trim();
    } catch {
      newPrompt = applyLocalModifier(state.currentPrompt, modifier);
    }
  } else {
    newPrompt = applyLocalModifier(state.currentPrompt || buildMjPrompts()[0].prompt, modifier);
  }

  state.currentPrompt = newPrompt;
  document.getElementById('active-prompt-text').textContent = newPrompt;
  const idx = state.promptIndex;
  const el = document.getElementById('mj-text-' + idx);
  if (el) el.textContent = newPrompt;

  const imgUrl = renderCanvasVisual(newPrompt);
  state.currentImgUrl = imgUrl;
  const canvasEl = document.getElementById('visual-canvas');
  let img = canvasEl.querySelector('.gen-ai-img');
  if (!img) {
    img = document.createElement('img');
    img.className = 'gen-ai-img';
    canvasEl.appendChild(img);
  }
  img.src = imgUrl;
  document.getElementById('canvas-ph').style.display = 'none';
  document.getElementById('dl-strip').style.display = 'flex';
  document.getElementById('dl-strip').hidden = false;

  loading.classList.remove('show');
  showNotif(`${modifier} 적용 완료`);
}

function applyLocalModifier(prompt, modifier) {
  const hints = {
    '더 화사하게': ', brighter exposure, vivid pastel tones, high key lighting',
    고급스럽게: ', luxury editorial, muted palette, refined minimal props',
    '오브젝트 줄이기': ', fewer props, single hero product, clean composition',
    '배경 심플하게': ', plain studio backdrop, minimal set design',
    '컬러 채도 높이기': ', saturated colors, punchy commercial grade',
    '자연광 연출': ', soft window light, natural shadows',
    '플랫레이 스타일': ', top-down flat lay, organized grid layout',
  };
  const extra = hints[modifier] || `, ${modifier}`;
  if (prompt.includes(extra.trim())) return prompt;
  return prompt.replace(/\s--ar/, `${extra} --ar`);
}

function openLightbox(url, cap, style) {
  state.lbImgUrl = url;
  state.lbCaption = cap;
  state.lbStyle = style || '';
  document.getElementById('lb-img').src = url;
  document.getElementById('lightbox').classList.add('open');
}

function closeLightbox() {
  document.getElementById('lightbox').classList.remove('open');
}

function useRefStyle(style) {
  state.selectedStyleHint = style;
  switchTab('visual');
  const d = state.moodboardData;
  if (!d) return;
  const idx = Math.max(0, d.mj_prompts.findIndex((p) => p.label.includes('메인')));
  const el = document.getElementById('mj-text-' + idx);
  if (el) {
    const updated = `${el.textContent.replace(/, reference style:.*?(?= --ar)/, '')}, reference style: ${style}`;
    el.textContent = updated;
    state.currentPrompt = updated;
    document.getElementById('active-prompt-text').textContent = updated;
  }
  showNotif(`"${style}" 스타일이 프롬프트에 반영됐습니다`);
}

function copyHex(hex) {
  navigator.clipboard.writeText(hex).then(() => showNotif(`${hex} 복사됨`));
}

function copyText(id) {
  const el = document.getElementById(id);
  if (!el) return;
  navigator.clipboard.writeText(el.textContent).then(() => showNotif('프롬프트 복사됨'));
}

function copyPromptToClipboard() {
  if (!state.currentPrompt) {
    showNotif('생성된 프롬프트가 없습니다');
    return;
  }
  navigator.clipboard.writeText(state.currentPrompt).then(() => showNotif('프롬프트 복사됨'));
}

async function saveImg(url, name = 'moodboard-image.jpg') {
  try {
    if (url.startsWith('data:')) {
      const a = document.createElement('a');
      a.href = url;
      a.download = name.replace(/\.jpg$/, '.png');
      a.click();
    } else {
      const res = await fetch(url);
      const blob = await res.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      URL.revokeObjectURL(a.href);
    }
    showNotif('이미지 저장 중...');
  } catch {
    showNotif('저장에 실패했습니다');
  }
}

function downloadVisual() {
  if (!state.currentImgUrl) {
    showNotif('먼저 비주얼을 생성해주세요');
    return;
  }
  const name = (state.campaign || 'visual').replace(/\s+/g, '-') + '.png';
  saveImg(state.currentImgUrl, name);
}

function downloadMoodboardJson() {
  if (!state.moodboardData) {
    showNotif('먼저 무드보드를 생성해주세요');
    return;
  }
  const payload = {
    campaign: state.campaign,
    inputs: {
      keywords: state.keywords,
      season: state.season,
      mood: state.mood,
      category: state.category,
    },
    generated_at: new Date().toISOString(),
    ...state.moodboardData,
    current_prompt: state.currentPrompt,
    visual_url: state.currentImgUrl || null,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${(state.campaign || 'moodboard').replace(/\s+/g, '-')}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  showNotif('JSON 다운로드 완료');
}

function downloadAll() {
  if (!state.moodboardData) {
    showNotif('먼저 무드보드를 생성해주세요');
    return;
  }
  downloadMoodboardJson();
  if (state.currentImgUrl) downloadVisual();
  showNotif('무드보드 JSON과 비주얼을 다운로드했습니다');
}

function resetAll() {
  if (!confirm('모든 내용을 초기화할까요?')) return;
  document.getElementById('f-campaign').value = '';
  document.getElementById('f-keywords').value = '';
  document.querySelectorAll('.chip.active').forEach((c) => c.classList.remove('active'));
  Object.assign(state, {
    campaign: '',
    keywords: [],
    season: [],
    mood: [],
    category: [],
    moodboardData: null,
    activeRatio: '16-9',
    textSpace: false,
    currentPrompt: '',
    currentImgUrl: '',
    lbImgUrl: '',
    lbCaption: '',
    lbStyle: '',
    selectedStyleHint: '',
    modifiers: [],
    promptIndex: 0,
  });

  ['moodboard', 'reference', 'visual'].forEach((panel) => {
    document.getElementById(`empty-${panel}`).style.display = 'flex';
    const result = document.getElementById(`${panel}-result`);
    if (result) {
      result.style.display = 'none';
      result.hidden = true;
    }
  });

  const img = document.querySelector('.gen-ai-img');
  if (img) img.remove();
  document.getElementById('canvas-ph').style.display = 'block';
  document.getElementById('dl-strip').style.display = 'none';
  document.getElementById('dl-strip').hidden = true;
  document.getElementById('active-prompt-text').textContent = '—';
  switchTab('moodboard', document.querySelector('[data-tab="moodboard"]'));
}

function showNotif(msg) {
  const n = document.getElementById('notif');
  n.textContent = msg;
  n.classList.add('show');
  setTimeout(() => n.classList.remove('show'), 2200);
}

function openSettings() {
  document.getElementById('api-key-input').value = getApiKey();
  document.getElementById('settings-modal').classList.add('open');
}

function closeSettings() {
  document.getElementById('settings-modal').classList.remove('open');
}

function saveSettings() {
  const key = document.getElementById('api-key-input').value.trim();
  if (key) localStorage.setItem(STORAGE_KEY, key);
  else localStorage.removeItem(STORAGE_KEY);
  closeSettings();
  showNotif(key ? 'API 키가 저장되었습니다' : 'API 키가 삭제되었습니다');
}

function initEvents() {
  document.querySelectorAll('.chip').forEach((chip) => {
    chip.addEventListener('click', () => chip.classList.toggle('active'));
  });

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab, btn));
  });

  document.getElementById('run-btn').addEventListener('click', runAnalysis);

  document.getElementById('ratio-group')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-ratio]');
    if (btn) setRatio(btn.dataset.ratio, btn);
  });

  document.getElementById('opt-text')?.addEventListener('click', function () {
    this.classList.toggle('active');
    state.textSpace = this.classList.contains('active');
  });

  document.getElementById('btn-generate-main')?.addEventListener('click', () => {
    if (!state.moodboardData) {
      showNotif('먼저 무드보드를 생성해주세요');
      return;
    }
    generateVisual(state.promptIndex);
  });

  document.getElementById('palette-row')?.addEventListener('click', (e) => {
    const sw = e.target.closest('[data-hex]');
    if (sw) copyHex(sw.dataset.hex);
  });

  document.getElementById('masonry-grid')?.addEventListener('click', (e) => {
    const item = e.target.closest('.ref-item');
    if (!item) return;
    const actionBtn = e.target.closest('[data-action]');
    if (actionBtn) {
      e.stopPropagation();
      const action = actionBtn.dataset.action;
      if (action === 'use-style') useRefStyle(actionBtn.dataset.style);
      else if (action === 'save') saveImg(actionBtn.dataset.url);
      else if (action === 'zoom') openLightbox(item.dataset.url, item.dataset.caption, item.dataset.style);
      return;
    }
    openLightbox(item.dataset.url, item.dataset.caption, item.dataset.style);
  });

  document.getElementById('mj-output')?.addEventListener('click', (e) => {
    const copyBtn = e.target.closest('[data-copy]');
    if (copyBtn) {
      copyText(copyBtn.dataset.copy);
      return;
    }
    const genBtn = e.target.closest('[data-generate]');
    if (genBtn) generateVisual(Number(genBtn.dataset.generate));
  });

  document.getElementById('modify-strip')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-mod]');
    if (btn) modifyPrompt(btn.dataset.mod);
  });

  document.getElementById('btn-dl-visual')?.addEventListener('click', downloadVisual);
  document.getElementById('btn-copy-prompt')?.addEventListener('click', copyPromptToClipboard);
  document.getElementById('btn-dl-json')?.addEventListener('click', downloadMoodboardJson);
  document.getElementById('btn-download-all')?.addEventListener('click', downloadAll);
  document.getElementById('btn-reset')?.addEventListener('click', resetAll);
  document.getElementById('btn-settings')?.addEventListener('click', openSettings);
  document.getElementById('open-settings-link')?.addEventListener('click', openSettings);
  document.getElementById('settings-cancel')?.addEventListener('click', closeSettings);
  document.getElementById('settings-save')?.addEventListener('click', saveSettings);

  document.getElementById('lb-close')?.addEventListener('click', closeLightbox);
  document.getElementById('lightbox')?.addEventListener('click', (e) => {
    if (e.target.id === 'lightbox') closeLightbox();
  });
  document.getElementById('lb-save')?.addEventListener('click', () => saveImg(state.lbImgUrl));
  document.getElementById('lb-use-style')?.addEventListener('click', () => {
    closeLightbox();
    useRefStyle(state.lbStyle || state.lbCaption);
    switchTab('visual');
    setTimeout(() => generateVisual(0), 300);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeLightbox();
  });
}

document.addEventListener('DOMContentLoaded', initEvents);
