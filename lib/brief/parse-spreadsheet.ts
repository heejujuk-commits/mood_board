import * as XLSX from 'xlsx';
import { matchColumnHeader } from './columns';
import type { BriefAnalysisResult } from './types';

export interface SpreadsheetParseOutput {
  compactText: string;
  hints: Partial<BriefAnalysisResult>;
  sheetSummary: string;
}

function cellStr(v: unknown): string {
  if (v == null) return '';
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  return String(v).trim();
}

function scoreSheet(rows: string[][]): number {
  if (!rows.length) return 0;
  let score = 0;
  const header = rows[0] ?? [];
  for (const h of header) {
    if (matchColumnHeader(cellStr(h))) score += 12;
  }
  const dataRows = rows.slice(1).filter((r) => r.some((c) => cellStr(c)));
  score += Math.min(dataRows.length, 40);
  score += header.filter((c) => cellStr(c)).length;
  return score;
}

function rowsFromSheet(sheet: XLSX.WorkSheet): string[][] {
  const raw = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
    raw: false,
  }) as unknown[][];

  return raw
    .map((row) => (Array.isArray(row) ? row.map(cellStr) : []))
    .filter((row) => row.some((c) => c));
}

function addHint(
  hints: Partial<BriefAnalysisResult>,
  field: keyof BriefAnalysisResult,
  value: string
) {
  if (!value) return;
  if (field === 'eventName' || field === 'promotionName' || field === 'period') {
    if (!(hints[field] as string | undefined)) hints[field] = value;
    return;
  }
  const arr = (hints[field] as string[] | undefined) ?? [];
  if (!arr.includes(value)) arr.push(value);
  hints[field] = arr as never;
}

function extractHintsFromRows(rows: string[][]): Partial<BriefAnalysisResult> {
  const hints: Partial<BriefAnalysisResult> = {};
  if (!rows.length) return hints;

  const header = rows[0];
  const colMap: (keyof BriefAnalysisResult | null)[] = header.map((h) =>
    matchColumnHeader(h)
  );

  const hasMappedCols = colMap.some(Boolean);

  if (hasMappedCols) {
    for (let r = 1; r < rows.length; r++) {
      const row = rows[r];
      for (let c = 0; c < row.length; c++) {
        const field = colMap[c];
        const val = cellStr(row[c]);
        if (!field || !val) continue;
        addHint(hints, field, val);
      }
    }
    return hints;
  }

  for (const row of rows) {
    if (row.length < 2) continue;
    const key = cellStr(row[0]);
    const val = cellStr(row[1]);
    if (!key || !val) continue;
    const field = matchColumnHeader(key);
    if (!field) continue;
    addHint(hints, field, val);
  }

  return hints;
}

function sheetToCompactText(name: string, rows: string[][], maxRows = 35): string {
  const lines: string[] = [`[시트: ${name}]`];
  const slice = rows.slice(0, maxRows + 1);
  for (const row of slice) {
    lines.push(row.filter(Boolean).join(' | '));
  }
  if (rows.length > maxRows + 1) {
    lines.push(`… (${rows.length - maxRows - 1}행 생략)`);
  }
  return lines.join('\n');
}

export function parseSpreadsheetBuffer(buffer: Buffer, fileName: string): SpreadsheetParseOutput {
  const isCsv = fileName.toLowerCase().endsWith('.csv');
  const wb = XLSX.read(buffer, {
    type: 'buffer',
    cellDates: true,
    codepage: isCsv ? 65001 : undefined,
  });

  const ranked = wb.SheetNames.map((name) => {
    const rows = rowsFromSheet(wb.Sheets[name]);
    return { name, rows, score: scoreSheet(rows) };
  }).sort((a, b) => b.score - a.score);

  const active = ranked.filter((s) => s.score > 0 && s.rows.length > 0);
  const sheets = (active.length ? active : ranked).slice(0, 4);

  const mergedHints: Partial<BriefAnalysisResult> = {};
  const textParts: string[] = [];

  for (const sheet of sheets) {
    const partHints = extractHintsFromRows(sheet.rows);
    for (const key of Object.keys(partHints) as (keyof BriefAnalysisResult)[]) {
      const val = partHints[key];
      if (Array.isArray(val) && val.length) {
        const target = (mergedHints[key] as string[]) ?? [];
        for (const item of val) {
          if (!target.includes(item)) target.push(item);
        }
        mergedHints[key] = target as never;
      } else if (typeof val === 'string' && val && !(mergedHints[key] as string)) {
        mergedHints[key] = val as never;
      }
    }
    textParts.push(sheetToCompactText(sheet.name, sheet.rows));
  }

  const sheetSummary =
    ranked.length > 0
      ? `${ranked.length}개 시트 · 우선 분석: ${sheets.map((s) => s.name).join(', ')}`
      : '시트 없음';

  const compactText = textParts.join('\n\n').slice(0, 12000);

  return { compactText, hints: mergedHints, sheetSummary };
}
