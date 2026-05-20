import type { RefKind } from './types';

export function logCollect(
  kind: RefKind,
  stage: string,
  data?: Record<string, unknown>
): void {
  if (process.env.NODE_ENV !== 'development') return;
  console.log(`[pinterest:${kind}] ${stage}`, data ?? '');
}
