import hljs from 'highlight.js/lib/core';
import javascript from 'highlight.js/lib/languages/javascript';
import typescript from 'highlight.js/lib/languages/typescript';
import python from 'highlight.js/lib/languages/python';
import json from 'highlight.js/lib/languages/json';
import bash from 'highlight.js/lib/languages/bash';
import css from 'highlight.js/lib/languages/css';
import xml from 'highlight.js/lib/languages/xml';
import sql from 'highlight.js/lib/languages/sql';
import go from 'highlight.js/lib/languages/go';
import rust from 'highlight.js/lib/languages/rust';
import java from 'highlight.js/lib/languages/java';
import yaml from 'highlight.js/lib/languages/yaml';
import markdown from 'highlight.js/lib/languages/markdown';
import cpp from 'highlight.js/lib/languages/cpp';
import csharp from 'highlight.js/lib/languages/csharp';
import ruby from 'highlight.js/lib/languages/ruby';
import php from 'highlight.js/lib/languages/php';
import kotlin from 'highlight.js/lib/languages/kotlin';
import swift from 'highlight.js/lib/languages/swift';

const langs = { javascript, typescript, python, json, bash, css, xml, sql, go, rust, java, yaml, markdown, cpp, csharp, ruby, php, kotlin, swift };
Object.entries(langs).forEach(([name, def]) => hljs.registerLanguage(name, def));

const ALIASES: Record<string, string> = {
  js: 'javascript', jsx: 'javascript', mjs: 'javascript', cjs: 'javascript', ts: 'typescript', tsx: 'typescript',
  py: 'python', sh: 'bash', shell: 'bash', zsh: 'bash', html: 'xml', vue: 'xml', svelte: 'xml', yml: 'yaml',
  md: 'markdown', rs: 'rust', 'c#': 'csharp', cs: 'csharp', 'c++': 'cpp', c: 'cpp', h: 'cpp', rb: 'ruby', kt: 'kotlin',
  scss: 'css', golang: 'go',
};

export function normalizeLang(lang?: string | null): string | null {
  if (!lang) return null;
  const l = lang.toLowerCase();
  const mapped = ALIASES[l] ?? l;
  return hljs.getLanguage(mapped) ? mapped : null;
}

/** Returns highlighted HTML (escaped by highlight.js) – safe for dangerouslySetInnerHTML. */
export function highlight(code: string, lang?: string | null): string {
  const l = normalizeLang(lang);
  try {
    return l ? hljs.highlight(code, { language: l, ignoreIllegals: true }).value : hljs.highlightAuto(code).value;
  } catch {
    return code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
}
