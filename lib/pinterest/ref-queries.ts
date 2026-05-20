import type { StudioFormState } from '@/lib/moodboard/types';
import { parseKeywords } from '@/lib/moodboard/generate';
import { buildEnglishSearchQuery, buildEnglishSearchQueryFromParts } from './keywords';
import { getCategoryMeta } from './categories';
import type { PinterestPin, RefKind } from './types';

function baseParts(form: StudioFormState | undefined, rawQuery: string): string[] {
  if (form) {
    return [
      form.campaign,
      ...parseKeywords(form.keywords),
      ...form.season,
      ...form.mood,
      ...form.category,
    ].filter(Boolean);
  }
  return rawQuery
    .split(/[,/|·\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function buildRefSearchQuery(
  form: StudioFormState | undefined,
  rawQuery: string,
  kind: RefKind
): string {
  const parts = baseParts(form, rawQuery);
  if (!parts.length && rawQuery.trim()) {
    parts.push(rawQuery.trim());
  }

  const { terms } = getCategoryMeta(kind);
  const extras =
    kind === 'mood'
      ? ['editorial photography', 'lifestyle mood']
      : kind === 'design'
        ? ['promotion design', 'banner key visual']
        : ['3d object', 'icon set'];

  return buildEnglishSearchQueryFromParts([...parts, ...extras], {
    suffix: terms.join(' '),
  });
}

export function buildDesignSearchFromMoodPin(
  form: StudioFormState | undefined,
  pin: PinterestPin,
  rawQuery: string
): string {
  const moodHint = pin.title.split(/[·|,]/)[0]?.trim() || '';
  const parts = form
    ? [form.campaign, ...(form.mood ?? []), ...(form.category ?? []), moodHint]
    : [rawQuery, moodHint].filter(Boolean);

  return buildRefSearchQuery(
    form,
    parts.filter(Boolean).join(' '),
    'design'
  );
}

export function buildLegacySearchQuery(form: StudioFormState | undefined, rawQuery: string): string {
  const q = rawQuery.trim() || baseParts(form, rawQuery).join(' / ');
  return buildEnglishSearchQuery(q);
}
