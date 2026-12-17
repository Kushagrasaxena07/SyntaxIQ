export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

export function formatNumber(n: number | null | undefined): string {
  if (n == null) return '–';
  return new Intl.NumberFormat('en', { notation: n >= 100000 ? 'compact' : 'standard' }).format(n);
}

export function timeAgo(input: string | number | null | undefined): string {
  if (!input) return 'never';
  const t = typeof input === 'number' ? input : new Date(input).getTime();
  if (Number.isNaN(t)) return 'never';
  const s = Math.max(0, Math.round((Date.now() - t) / 1000));
  if (s < 45) return 'just now';
  const steps: Array<[number, string]> = [[31536000, 'y'], [2592000, 'mo'], [86400, 'd'], [3600, 'h'], [60, 'm']];
  for (const [secs, unit] of steps) if (s >= secs) return `${Math.floor(s / secs)}${unit} ago`;
  return 'just now';
}

export function formatDuration(ms: number | null | undefined): string {
  if (!ms) return '–';
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)}m ${s % 60}s`;
}

/** "https://github.com/owner/repo" -> { owner, repo } */
export function parseGithub(url: string): { owner: string; repo: string } | null {
  const m = url.match(/github\.com\/([^/\s]+)\/([^/\s#?]+?)(?:\.git)?(?:[/?#].*)?$/i);
  return m ? { owner: m[1], repo: m[2] } : null;
}

export const isGithubUrl = (v: string) => /^https:\/\/github\.com\/[^/\s]+\/[^/\s]+/i.test(v.trim());

const EXT_LANG: Record<string, string> = {
  ts: 'TypeScript', tsx: 'TypeScript', js: 'JavaScript', jsx: 'JavaScript', mjs: 'JavaScript', cjs: 'JavaScript',
  py: 'Python', go: 'Go', rs: 'Rust', java: 'Java', kt: 'Kotlin', rb: 'Ruby', php: 'PHP', cs: 'C#',
  c: 'C', h: 'C', cpp: 'C++', cc: 'C++', hpp: 'C++', swift: 'Swift', scala: 'Scala', sql: 'SQL',
  sh: 'Shell', css: 'CSS', scss: 'SCSS', html: 'HTML', vue: 'Vue', svelte: 'Svelte', dart: 'Dart',
  md: 'Markdown', json: 'JSON', yml: 'YAML', yaml: 'YAML',
};
const CODE_LANGS = new Set(Object.values(EXT_LANG).filter((l) => !['Markdown', 'JSON', 'YAML', 'CSS', 'SCSS', 'HTML'].includes(l)));

export function extOf(path: string): string {
  const i = path.lastIndexOf('.');
  return i < 0 ? '' : path.slice(i + 1).toLowerCase();
}

export function languageOfPath(path: string): string | null {
  return EXT_LANG[extOf(path)] ?? null;
}

/** Dominant programming language, weighted by chunk count. Prefers real code over config/docs. */
export function dominantLanguage(files: Array<{ filePath: string; chunkCount: number }>): string | null {
  const totals = new Map<string, number>();
  for (const f of files) {
    const lang = languageOfPath(f.filePath);
    if (lang) totals.set(lang, (totals.get(lang) ?? 0) + f.chunkCount);
  }
  const ranked = [...totals.entries()].sort((a, b) => b[1] - a[1]);
  return (ranked.find(([l]) => CODE_LANGS.has(l)) ?? ranked[0])?.[0] ?? null;
}

export const LANG_COLORS: Record<string, string> = {
  TypeScript: '#3178c6', JavaScript: '#f1e05a', Python: '#3572a5', Go: '#00add8', Rust: '#dea584', Java: '#b07219',
  Kotlin: '#a97bff', Ruby: '#cc342d', PHP: '#4f5d95', 'C#': '#178600', C: '#8a8a8a', 'C++': '#f34b7d',
  Swift: '#f05138', Scala: '#c22d40', Shell: '#89e051', Vue: '#41b883', Svelte: '#ff3e00', Dart: '#00b4ab',
};

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch { return false; }
  }
}
