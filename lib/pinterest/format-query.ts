/** Space-separated EN query → compact inline: "a / b / c" */
export function formatQueryInline(query: string): string {
  const tokens = query.split(/\s+/).filter(Boolean);
  const unique = [...new Set(tokens)];
  return unique.join(' / ');
}
