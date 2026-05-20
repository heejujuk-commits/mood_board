import type { BriefFileKind } from './types';

export function detectFileKind(fileName: string, mime?: string): BriefFileKind {
  const ext = fileName.toLowerCase().split('.').pop() ?? '';
  const m = (mime ?? '').toLowerCase();

  if (ext === 'pdf' || m.includes('pdf')) return 'pdf';
  if (ext === 'pptx' || m.includes('presentationml')) return 'pptx';
  if (ext === 'docx' || m.includes('wordprocessingml')) return 'docx';
  if (ext === 'xlsx' || m.includes('spreadsheetml.sheet')) return 'xlsx';
  if (ext === 'xls' || m.includes('ms-excel')) return 'xls';
  if (ext === 'csv' || m.includes('csv')) return 'csv';
  return 'unknown';
}

export const BRIEF_ACCEPT =
  '.pdf,.pptx,.docx,.xlsx,.xls,.csv,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv';

export const MAX_BRIEF_FILE_BYTES = 12 * 1024 * 1024;
