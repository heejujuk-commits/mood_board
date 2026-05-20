import mammoth from 'mammoth';
import JSZip from 'jszip';
import type { BriefFileKind } from './types';

export async function extractTextFromDocument(
  buffer: Buffer,
  kind: BriefFileKind
): Promise<string> {
  switch (kind) {
    case 'docx': {
      const { value } = await mammoth.extractRawText({ buffer });
      return value.trim();
    }
    case 'pdf': {
      const { PDFParse } = await import('pdf-parse');
      const parser = new PDFParse({ data: buffer });
      try {
        const textResult = await parser.getText();
        return (textResult.text ?? '').trim();
      } finally {
        await parser.destroy();
      }
    }
    case 'pptx':
      return extractPptxText(buffer);
    default:
      return '';
  }
}

async function extractPptxText(buffer: Buffer): Promise<string> {
  const zip = await JSZip.loadAsync(buffer);
  const slideFiles = Object.keys(zip.files)
    .filter((p) => /^ppt\/slides\/slide\d+\.xml$/i.test(p))
    .sort((a, b) => {
      const na = parseInt(a.match(/\d+/)?.[0] ?? '0', 10);
      const nb = parseInt(b.match(/\d+/)?.[0] ?? '0', 10);
      return na - nb;
    });

  const chunks: string[] = [];
  for (const path of slideFiles.slice(0, 30)) {
    const xml = await zip.file(path)?.async('string');
    if (!xml) continue;
    const texts = [...xml.matchAll(/<a:t[^>]*>([^<]*)<\/a:t>/g)].map((m) => m[1]?.trim() ?? '');
    const line = texts.filter(Boolean).join(' ');
    if (line) chunks.push(line);
  }

  return chunks.join('\n').trim();
}
