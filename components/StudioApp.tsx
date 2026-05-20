'use client';

import { useCallback, useRef, useState } from 'react';
import { applyBriefToForm, buildPinterestQueryFromBrief } from '@/lib/brief/apply';
import type { BriefAnalysisResult } from '@/lib/brief/types';
import {
  colorsFromAnalyzeList,
  type ColorStyleType,
  type RefColorExtract,
} from '@/lib/moodboard/color-system';
import {
  generateMoodboard,
  buildSearchQueryFromForm,
  hasFormSearchInput,
} from '@/lib/moodboard/generate';
import type { MoodboardData, StudioFormState } from '@/lib/moodboard/types';
import type { PinterestPin } from '@/lib/pinterest/types';

type ColorStyleChoice = ColorStyleType | 'auto';
import { MoodboardPanel } from './MoodboardPanel';
import { PinterestPanel } from './PinterestPanel';
import { Sidebar } from './Sidebar';

type Tab = 'moodboard' | 'reference' | 'visual';

const RATIO_LABELS: Record<string, string> = {
  '16-9': '16:9 PC',
  '9-16': '9:16 모바일',
  '1-1': '1:1 SNS',
  '3-1': '3:1 배너',
};

function buildVisualMeta(ratio: string, activePrompt: string, hasImage: boolean): string {
  const ratioLabel = RATIO_LABELS[ratio] ?? ratio;
  const promptReady = activePrompt !== '—';
  const parts = [`비율: ${ratioLabel}`];
  if (promptReady) parts.push('프롬프트 적용됨');
  if (hasImage) parts.push('생성 완료');
  return parts.join(' · ');
}

const initialForm: StudioFormState = {
  campaign: '',
  keywords: '',
  season: [],
  mood: [],
  category: [],
};

export function StudioApp() {
  const [tab, setTab] = useState<Tab>('moodboard');
  const [form, setForm] = useState<StudioFormState>(initialForm);
  const [moodboard, setMoodboard] = useState<MoodboardData | null>(null);
  const [notif, setNotif] = useState('');
  const [activePrompt, setActivePrompt] = useState('—');
  const [visualUrl, setVisualUrl] = useState<string | null>(null);
  const [ratio, setRatio] = useState('16-9');
  const [generating, setGenerating] = useState(false);
  const [briefApplying, setBriefApplying] = useState(false);
  const [searchNonce, setSearchNonce] = useState(0);
  const [pinterestQuery, setPinterestQuery] = useState('');
  const [objectSearchFocus, setObjectSearchFocus] = useState<string | null>(null);
  const [objectSearchNonce, setObjectSearchNonce] = useState(0);
  const [colorBoldness, setColorBoldness] = useState(45);
  const [colorStyleType, setColorStyleType] = useState<ColorStyleChoice>('auto');
  const [paletteVariant, setPaletteVariant] = useState(0);
  const [refExtracts, setRefExtracts] = useState<RefColorExtract[]>([]);
  const paletteEnrichedRef = useRef(false);

  const buildColorOptions = useCallback(
    () => ({
      boldness: colorBoldness,
      styleType: colorStyleType === 'auto' ? undefined : colorStyleType,
      variantSeed: paletteVariant,
      refExtracts: refExtracts.length ? refExtracts : undefined,
    }),
    [colorBoldness, colorStyleType, paletteVariant, refExtracts]
  );

  const applyMoodboard = useCallback(
    (nextForm: StudioFormState = form) => {
      setMoodboard(generateMoodboard(nextForm, buildColorOptions()));
    },
    [form, buildColorOptions]
  );

  const notify = useCallback((msg: string) => {
    setNotif(msg);
    setTimeout(() => setNotif(''), 2200);
  }, []);

  const handleApplyBrief = useCallback(
    async (result: BriefAnalysisResult) => {
      setBriefApplying(true);
      try {
        const nextForm = applyBriefToForm(result, form);
        setForm(nextForm);

        paletteEnrichedRef.current = false;
        setRefExtracts([]);
        setPaletteVariant(0);
        const data = generateMoodboard(nextForm, {
          boldness: colorBoldness,
          styleType: colorStyleType === 'auto' ? undefined : colorStyleType,
        });
        setMoodboard(data);
        setActivePrompt(data.mj_prompts[0]?.prompt ?? '—');
        setTab('moodboard');

        const q =
          buildPinterestQueryFromBrief(result) || buildSearchQueryFromForm(nextForm);
        if (q.trim()) {
          setPinterestQuery(q);
          setSearchNonce((n) => n + 1);
        }

        notify('기획안 분석 결과를 반영했습니다. 무드보드·레퍼런스가 업데이트됩니다.');
      } finally {
        setBriefApplying(false);
      }
    },
    [form, notify, colorBoldness, colorStyleType]
  );

  const handleRegenerateColorMood = useCallback(() => {
    setPaletteVariant((prev) => {
      const next = prev + 1;
      setMoodboard(
        generateMoodboard(form, {
          boldness: colorBoldness,
          styleType: colorStyleType === 'auto' ? undefined : colorStyleType,
          variantSeed: next,
          refExtracts: refExtracts.length ? refExtracts : undefined,
        })
      );
      return next;
    });
    notify('새로운 컬러 무드로 팔레트를 생성했습니다');
  }, [form, colorBoldness, colorStyleType, refExtracts, notify]);

  const handleColorStyleChange = useCallback(
    (type: ColorStyleChoice) => {
      setColorStyleType(type);
      setPaletteVariant(0);
      setMoodboard(
        generateMoodboard(form, {
          boldness: colorBoldness,
          styleType: type === 'auto' ? undefined : type,
          variantSeed: 0,
          refExtracts: refExtracts.length ? refExtracts : undefined,
        })
      );
    },
    [form, colorBoldness, refExtracts]
  );

  const handleColorBoldnessCommit = useCallback(() => {
    setPaletteVariant(0);
    applyMoodboard();
  }, [applyMoodboard]);

  const enrichPaletteFromPins = useCallback(
    async (pins: PinterestPin[]) => {
      if (paletteEnrichedRef.current || pins.length < 2) return;
      paletteEnrichedRef.current = true;

      const extracts: RefColorExtract[] = [];
      for (const pin of pins.slice(0, 4)) {
        try {
          const res = await fetch('/api/style/analyze', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              imageUrl: pin.imageUrl,
              title: pin.title,
              keywords: buildSearchQueryFromForm(form),
            }),
          });
          const data = await res.json();
          if (!res.ok) continue;
          const ex = colorsFromAnalyzeList(data.colors ?? []);
          if (ex) extracts.push(ex);
        } catch {
          /* skip pin */
        }
      }

      if (!extracts.length) return;

      setRefExtracts(extracts);
      setMoodboard(
        generateMoodboard(form, {
          ...buildColorOptions(),
          refExtracts: extracts,
        })
      );
      notify('Pinterest 레퍼런스 컬러를 팔레트에 반영했습니다');
    },
    [form, buildColorOptions, notify]
  );

  const handleGenerateMoodboard = useCallback(async () => {
    if (!hasFormSearchInput(form)) {
      notify('검색어(키워드)를 입력하거나 시즌·분위기·카테고리를 선택해주세요');
      return;
    }

    const q = buildSearchQueryFromForm(form);

    setGenerating(true);
    try {
      paletteEnrichedRef.current = false;
      setRefExtracts([]);
      setPaletteVariant(0);
      const data = generateMoodboard(form, buildColorOptions());
      setMoodboard(data);
      setActivePrompt(data.mj_prompts[0]?.prompt ?? '—');
      setTab('moodboard');

      setPinterestQuery(q);
      setSearchNonce((n) => n + 1);

      notify('무드보드와 Pinterest 레퍼런스를 생성했습니다');
    } finally {
      setGenerating(false);
    }
  }, [form, notify, buildColorOptions]);

  const handleExploreObject = useCallback(
    (name: string) => {
      setObjectSearchFocus(name);
      setObjectSearchNonce((n) => n + 1);
      setTab('reference');
      notify(`"${name}" 아이콘·3D 오브젝트 레퍼런스를 탐색합니다`);
    },
    [notify]
  );

  const handleUseStyle = useCallback(
    (pin: PinterestPin, stylePrompt: string) => {
      setActivePrompt(stylePrompt);
      setTab('visual');
      notify(`"${pin.title}" 스타일이 프롬프트에 반영됐습니다`);
    },
    [notify]
  );

  const handleSelectPrompt = useCallback(
    (prompt: string) => {
      setActivePrompt(prompt);
      setTab('visual');
      notify('프롬프트가 비주얼 생성 탭에 적용됐습니다');
    },
    [notify]
  );

  const generateVisual = useCallback(async () => {
    if (activePrompt === '—') {
      notify('먼저 레퍼런스를 선택하거나 프롬프트를 준비해주세요');
      return;
    }

    setGenerating(true);
    try {
      const res = await fetch('/api/images/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: activePrompt, ratio }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || '이미지 생성 실패');
        return;
      }
      setVisualUrl(data.imageUrl);
      notify('비주얼이 생성되었습니다');
    } catch {
      notify('이미지 생성 중 오류가 발생했습니다');
    } finally {
      setGenerating(false);
    }
  }, [activePrompt, ratio, notify]);

  const downloadVisual = useCallback(async () => {
    if (!visualUrl) return;
    try {
      const res = await fetch(visualUrl);
      const blob = await res.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `promotion-visual-${Date.now()}.png`;
      a.click();
      URL.revokeObjectURL(a.href);
      notify('다운로드 시작');
    } catch {
      notify('다운로드 실패');
    }
  }, [visualUrl, notify]);

  const copyHex = useCallback(
    (hex: string) => {
      navigator.clipboard.writeText(hex).then(() => notify(`${hex} 복사됨`));
    },
    [notify]
  );

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-brand">
          <div className="logo">
            <span>Moodboard</span>
            <span className="logo-sep" aria-hidden />
            <span className="logo-ko">프로모션 비주얼 스튜디오</span>
          </div>
        </div>
        <nav className="topbar-nav" aria-label="주요 메뉴">
          {(
            [
              ['moodboard', '무드보드'],
              ['reference', '레퍼런스'],
              ['visual', '비주얼 생성'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`tab-btn${tab === id ? ' active' : ''}`}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="topbar-right">
          <button type="button" className="icon-btn" title="초기화" onClick={() => window.location.reload()}>
            ↺
          </button>
        </div>
      </header>

      <div className="main">
        <Sidebar
          form={form}
          onChange={setForm}
          onGenerateMoodboard={handleGenerateMoodboard}
          onApplyBrief={handleApplyBrief}
          generating={generating}
          briefApplying={briefApplying}
        />

        <main className="content">
          <section className={`panel${tab === 'moodboard' ? ' active' : ''}`}>
            <MoodboardPanel
              data={moodboard}
              form={form}
              colorStyleType={colorStyleType}
              colorBoldness={colorBoldness}
              onColorStyleTypeChange={handleColorStyleChange}
              onColorBoldnessChange={setColorBoldness}
              onColorBoldnessCommit={handleColorBoldnessCommit}
              onRegenerateColorMood={handleRegenerateColorMood}
              colorControlsDisabled={generating}
              onCopyHex={copyHex}
              onSelectPrompt={handleSelectPrompt}
              onExploreObject={handleExploreObject}
            />
          </section>

          <section className={`panel${tab === 'reference' ? ' active' : ''}`}>
            <PinterestPanel
              defaultQuery={pinterestQuery}
              searchNonce={searchNonce}
              objectSearchFocus={objectSearchFocus}
              objectSearchNonce={objectSearchNonce}
              hideSearchBar
              form={form}
              onUseStyle={handleUseStyle}
              onNotify={notify}
              onMoodPinsLoaded={enrichPaletteFromPins}
            />
          </section>

          <section className={`panel${tab === 'visual' ? ' active' : ''}`}>
            <header className="panel-header">
              <h2 className="panel-title">비주얼 생성</h2>
              <p className="panel-meta">{buildVisualMeta(ratio, activePrompt, Boolean(visualUrl))}</p>
            </header>
            <div className="gen-toolbar">
              {(['16-9', '9-16', '1-1', '3-1'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`gen-opt${ratio === r ? ' active' : ''}`}
                  onClick={() => setRatio(r)}
                >
                  {r === '16-9' && '16:9 PC'}
                  {r === '9-16' && '9:16 모바일'}
                  {r === '1-1' && '1:1 SNS'}
                  {r === '3-1' && '3:1 배너'}
                </button>
              ))}
              <span className="gen-sep" />
              <button type="button" className="gen-opt gen-cta" onClick={generateVisual} disabled={generating}>
                {generating ? '생성 중…' : 'OpenAI로 생성'}
              </button>
            </div>

            <div className={`visual-canvas ratio-${ratio}`}>
              {visualUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="gen-ai-img" src={visualUrl} alt="Generated visual" />
              ) : (
                <p className="visual-placeholder">레퍼런스에서 스타일을 선택한 뒤 생성하세요</p>
              )}
            </div>

            {visualUrl && (
              <button type="button" className="run-btn run-btn-inline" onClick={downloadVisual}>
                이미지 다운로드
              </button>
            )}

            <div className="sec-title sec-title-spaced">현재 프롬프트</div>
            <div className="mj-block">
              <div className="mj-text">{activePrompt}</div>
            </div>
          </section>
        </main>
      </div>

      <div className={`notif${notif ? ' show' : ''}`}>{notif}</div>
    </div>
  );
}
