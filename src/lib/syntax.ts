import type { ReactNode } from 'react';
import { createElement } from 'react';

const PY_KEYWORDS = new Set([
  'def', 'class', 'return', 'import', 'from', 'as', 'if', 'elif', 'else',
  'for', 'while', 'in', 'not', 'and', 'or', 'is', 'None', 'True', 'False',
  'try', 'except', 'finally', 'raise', 'with', 'yield', 'lambda', 'pass',
  'break', 'continue', 'async', 'await', 'assert', 'global', 'nonlocal',
  'function', 'const', 'let', 'var', 'export', 'default', 'interface', 'type',
  'echo', 'fi', 'then', 'esac', 'case', 'do', 'done', 'exit', 'shift',
]);

const TOKEN_RE =
  /(#.*$|\/\/.*$|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b(?=\s*\()|\b[A-Za-z_][A-Za-z0-9_]*\b)/gm;

export function highlightLine(line: string): ReactNode[] {
  if (!line) return ['\u00A0'];
  const out: ReactNode[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  TOKEN_RE.lastIndex = 0;

  while ((match = TOKEN_RE.exec(line)) !== null) {
    if (match.index > lastIdx) {
      out.push(line.slice(lastIdx, match.index));
    }
    const tok = match[0];
    const key = `${match.index}-${tok.length}`;
    if (tok.startsWith('#') || tok.startsWith('//')) {
      out.push(createElement('span', { key, className: 'tok-com' }, tok));
    } else if (tok.startsWith('"') || tok.startsWith("'")) {
      out.push(createElement('span', { key, className: 'tok-str' }, tok));
    } else if (/^\d/.test(tok)) {
      out.push(createElement('span', { key, className: 'tok-num' }, tok));
    } else if (PY_KEYWORDS.has(tok)) {
      out.push(createElement('span', { key, className: 'tok-kw' }, tok));
    } else if (line[match.index + tok.length] === '(') {
      out.push(createElement('span', { key, className: 'tok-fn' }, tok));
    } else {
      out.push(tok);
    }
    lastIdx = match.index + tok.length;
  }
  if (lastIdx < line.length) {
    out.push(line.slice(lastIdx));
  }
  return out;
}
