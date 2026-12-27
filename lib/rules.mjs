// The dashboard changes the constitution here: one rule at a time, straight in simplesdd/CONSTITUTION.md.
import path from 'node:path';
import { readExact, saveAll } from './files.mjs';
import { parseConstitution, withoutComments } from './parse.mjs';

const unsafe = /[\p{Cc}\p{Bidi_Control}\u2028\u2029]|<!--|-->/u;

// Keep the original bytes outside the selected line, including comments and line endings.
// Decline edits if we cannot match each displayed rule to exactly one line.
function locate(raw, rules) {
  const lines = raw.split(/(\r\n?|\n)/);
  const visible = withoutComments(raw, true).split(/(\r\n?|\n)/);
  const rows = new Map();
  let start = -1;
  for (let i = 0; i < lines.length; i += 2) {
    const line = visible[i];
    if (/^## Details(\s+#+)?\s*$/i.test(line)) break;
    if (/^## Rules(\s+#+)?\s*$/i.test(line)) {
      if (start !== -1 || lines[i] !== line) return null;
      start = i;
    } else if (start >= 0 && line.trim()) {
      const n = Number(line.match(/^([1-9]\d*)\.\s+\S/)?.[1]);
      if (!Number.isSafeInteger(n + 1) || rows.has(n) || unsafe.test(lines[i])) return null;
      rows.set(n, i);
    } else if (/^\s*(```|~~~)|<!--/.test(line)) return null;
  }
  if (start === -1 || rows.size !== rules.length || rules.some(r => !rows.has(r.n))) return null;
  return { lines, start, rows };
}

// Changes only the words that the user changed, so bold words stay bold: "**Prices.** Show tax." -> "**Prices.** Show the total."
function written(old, text) {
  if (!old.includes('**') || text.includes('**')) return text;
  const at = []; // the place of each letter in `old`, without the marks
  for (let i = 0; i < old.length;) if (old.startsWith('**', i)) i += 2; else at.push(i++);
  const words = at.map((i) => old[i]);
  const most = Math.min(words.length, text.length);
  let [start, end] = [0, 0];
  while (start < most && words[start] === text[start]) start++;
  while (end < most - start && words.at(-1 - end) === text.at(-1 - end)) end++;
  const from = start < words.length ? at[start] : old.length;
  const to = start < words.length - end ? at[words.length - end - 1] + 1 : from;
  const next = old.slice(0, from) + text.slice(start, text.length - end) + old.slice(to);
  // The change went over the edge of a bold part. The first sentence stays the title, if there was one.
  if (next.split('**').length % 2 === 0) return old.startsWith('**') ? text.replace(/^([^.!?]+[.!?])(?=\s)/, '**$1**') : text;
  return next.replaceAll('****', '');
}

// Adds a rule, changes rule `n` or removes it when `text` is empty. `was` holds the words that the page showed:
// when the file says something else by now, nothing changes. Returns an error message, or null when the rule is saved.
export function changeRule(root, { n = null, was = '', text = '' }, save = (changes) => saveAll(root, changes)) {
  const file = path.join(root, 'simplesdd', 'CONSTITUTION.md');
  const raw = readExact(file);
  if (raw === null) return 'simplesdd/CONSTITUTION.md is missing. Run npx @simplesdd/cli update.';
  const rules = parseConstitution(raw.replace(/\r\n?/g, '\n'));
  const layout = locate(raw, rules);
  if (!layout) return 'The dashboard cannot change this file safely. In simplesdd/CONSTITUTION.md, write one rule per line under “## Rules”, each with a number: 1. Never share personal data.';
  const plain = text.replace(/\s+/g, ' ').trim();
  if (unsafe.test(plain) || plain.length > 2000) return 'Write the rule as plain text.';
  const { lines, start, rows } = layout;
  if (n === null) {
    if (!plain) return 'Write the rule first.';
    const eol = lines[1] || '\n';
    const last = [...rows.values()].at(-1) ?? start;
    lines[last] += `${eol}${last === start ? eol : ''}${Math.max(0, ...rules.map(r => r.n)) + 1}. ${plain}`;
  } else {
    const old = rules.find(r => r.n === n);
    if (!old || old.words !== was) return 'This rule changed a moment ago. Read it again.';
    const [, number, body] = lines[rows.get(n)].match(/^(\d+\.\s+)(.*?)\s*$/);
    if (plain) lines[rows.get(n)] = number + written(body, plain);
    else lines.splice(rows.get(n), 2);
  }
  save([{ file, was: raw, text: lines.join('') }]);
  return null;
}
