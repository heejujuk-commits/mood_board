import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Moodboard — 프로모션 비주얼 스튜디오',
  description: 'Pinterest 레퍼런스 검색 및 프로모션 비주얼 생성',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://cdn.jsdelivr.net" />
        <link
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/static/pretendard.css"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
