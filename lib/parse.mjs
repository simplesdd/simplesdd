// Reads a simplesdd/ folder into plain data and lists what is wrong with its format.
// No dependencies. Nothing here writes a file or calls a server.
import fs from 'node:fs';
import path from 'node:path';

export const DECISION_COLUMNS = ['Date', 'Decision', 'Chosen', 'Rejected', 'Why'];
// What stands beside a text in its own file: lines like `Code: src/pay/`, between the title and the summary. A line with another name is the user's own.
export const KNOWN = ['Parent', 'Related', 'Explains', 'Code', 'Built by', 'E2E', 'Confirmed'];
const FACT = /^(\p{L}[\p{L}\p{M}\p{N} .'’&+#/()-]{0,39}?)\s*:(?!\/\/)\s*(.*?)\s*$/u;
export const knownName = (name) => KNOWN.find((one) => one.toLowerCase() === name.toLowerCase()) ?? name;
function factOf(line) {
  const [, name, value] = line.match(FACT) ?? [];
  // "Confirmed: the shop has packed the bag" is a sentence. The line of the dashboard holds a day and a check, and before version 0.3 only a day.
  return !name || (knownName(name) === 'Confirmed' && !/^\d{4}-\d\d-\d\d(\s*·\s*[0-9a-f]*)?$/.test(value)) ? null : { name: knownName(name), value };
}
// The dashboard writes this one: the day and the check of the words that the user confirmed.
const CONFIRMED = /^(\d{4}-\d\d-\d\d) · ([0-9a-f]{12})$/;
// Older projects keep the reason in a second file. Their rows name it.
const LINKED_COLUMNS = ['Date', 'Decision', 'Chosen', 'Rejected', 'By', 'Status', 'File'];

const MISSING = 'The file is missing. Get your own back from git. Or run `npx @simplesdd/cli update`: it adds the starter file.';
const STRAY = 'The table stops here, but rows follow. Every row starts with `|`. Between the rows there is no empty line and no other text.';

// The text of a file as the parsers read it. U+2028 and U+2029 are line breaks that come with pasted text. A space is safe.
export const plain = (text) => text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/[\u2028\u2029]/g, ' ');

export function readText(file) {
  try {
    return plain(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

function listMarkdown(dir) {
  try {
    return fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.md')).sort();
  } catch {
    return [];
  }
}

// "| a | b \| c |" -> ["a", "b | c"]
export function splitRow(line) {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);
  const cells = [];
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\\' && s[i + 1] === '|') {
      cur += '|';
      i++;
    } else if (s[i] === '|') {
      cells.push(cur.trim());
      cur = '';
    } else {
      cur += s[i];
    }
  }
  cells.push(cur.trim());
  return cells;
}

// The line under a table header: "| :--- | --- |". One dash per cell is enough.
const isSeparator = (line) => splitRow(line).every((c) => /^:?-+:?$/.test(c));

// The first table whose header has the column `mustHave`. Rows are keyed by lower-case header.
// `end` is the index of the first line after the table.
// A table in a code block is an example. It counts only when there is no other.
export function readTable(text, mustHave) {
  return findTable(text, mustHave, false) ?? findTable(text, mustHave, true);
}

function findTable(text, mustHave, inCode) {
  const lines = text.split('\n');
  let fence = false;
  for (let i = 0; i < lines.length - 1; i++) {
    if (/^\s*(```|~~~)/.test(lines[i])) fence = !fence;
    if ((fence && !inCode) || !lines[i].trim().startsWith('|') || !isSeparator(lines[i + 1])) continue;
    const header = splitRow(lines[i]);
    if (!header.some((h) => h.toLowerCase() === mustHave.toLowerCase())) continue;
    const rows = [];
    let j = i + 2;
    for (; j < lines.length && lines[j].trim().startsWith('|'); j++) {
      const cells = splitRow(lines[j]);
      const row = {};
      header.forEach((h, k) => {
        row[h.toLowerCase()] = cells[k] ?? '';
      });
      row.line = j + 1;
      row.values = cells;
      rows.push(row);
    }
    return { header, rows, line: i + 1, end: j };
  }
  return null;
}

// The text with its HTML comments taken out. With `keepLines`, the line numbers stay the same.
export function withoutComments(text, keepLines = false) {
  let out = '';
  let at = 0;
  for (;;) {
    const open = text.indexOf('<!--', at);
    const close = open < 0 ? -1 : text.indexOf('-->', open + 4);
    if (close < 0) return out + text.slice(at);
    out += text.slice(at, open);
    if (keepLines) out += text.slice(open, close + 3).replace(/[^\r\n]/g, ' ');
    at = close + 3;
  }
}

// The line number where the table stops although a row follows, or null.
// A second table, a code block and a comment under the table are not rows.
function strayRow(text, table) {
  const lines = withoutComments(text, true).split('\n');
  if ((lines[table.end] ?? '').includes('|')) return table.end + 1;
  let fence = false;
  for (let i = table.end + 1; i < lines.length; i++) {
    if (/^\s*(```|~~~)/.test(lines[i])) fence = !fence;
    if (fence || !lines[i].trim().startsWith('|')) continue;
    if (!isSeparator(lines[i + 1] ?? '')) return table.end + 1;
    i += 2;
    while (i < lines.length && lines[i].trim().startsWith('|')) i++;
    i--;
  }
  return null;
}

// What is wrong with the shape of a table: rows that stand apart from it, and rows with more or fewer cells than its header.
export function brokenRows(text, table) {
  const stray = strayRow(text, table);
  const uneven = table.rows.filter((row) => row.values.length !== table.header.length).map(({ line, values }) => ({ line, text: `The row has ${values.length} cells. The header has ${table.header.length}. ${values.length > table.header.length ? 'Write a `|` inside a cell as `\\|`.' : 'Write `-` in each cell that has no value.'}` }));
  return [...(stray ? [{ line: stray, text: STRAY }] : []), ...uneven];
}

// The table is there, but the line of dashes under its header row is not.
export function noDashes(text, column) {
  const lines = text.split('\n');
  const isHeader = (l, i) => l.trim().startsWith('|') && !lines[i - 1]?.trim().startsWith('|') && !isSeparator(lines[i + 1] ?? '');
  const header = lines.filter(isHeader).map(splitRow).find((cells) => cells.some((h) => h.toLowerCase() === column));
  return header && `The header row is there, but the line under it is missing. Add this line under the header row: |${' :--- |'.repeat(header.length)}`;
}

// The list of specs of an older version, or null. Another table in specs/INDEX.md is the user's own.
export function oldList(text) {
  const table = readTable(text, 'Feature');
  return table?.header.some((h) => h.toLowerCase() === 'spec') ? table : null;
}

// "`auth.md`" -> "auth.md". "[auth.md](./auth.md)" -> "./auth.md".
const unquote = (s) => (s ?? '').trim().replace(/^\[[^\]]*\]\(([^)]*)\)$/, '$1').replace(/^`+|(?<!`)`+$/g, '').trim();

export const fileOf = (cell) => path.basename(unquote(cell));

const isEmpty = (raw) => /^([-–—]*|no|none|n\/a)$/i.test(raw);
// A value that says "not yet, or nobody": empty, a dash, or a word for it.
export const isNone = (raw) => isEmpty(raw) || /^(nobody|todo|tbd|pending|not yet)$/i.test(raw);

// Who built the spec: "Fable 5.2 (high)" -> { model: 'Fable 5.2', effort: 'high' }. No line -> null.
export function parseBuiltBy(value) {
  const [, model, effort = null] = value.slice(0, 200).match(/^(.+?)(?:\s+\(([^)]*)\))?$/s) ?? [];
  return isNone(value) ? null : { model, effort };
}

// What the lines beside a title say. A line with "-" or "none" says nothing.
function readFacts(block) {
  const value = (name) => { const found = block.facts.find((fact) => fact.name === name)?.value ?? ''; return isNone(unquote(found)) ? '' : found; };
  const [, date, check] = value('Confirmed').match(CONFIRMED) ?? [];
  return { code: value('Code'), builtBy: parseBuiltBy(unquote(value('Built by'))), e2eTest: unquote(value('E2E')), confirmed: date ? { date, check } : null, own: block.facts.filter(({ name }) => !KNOWN.includes(name)) };
}
function checkFacts(block, file, problem) {
  const name = `"${block.title}"`;
  for (const [i, fact] of block.facts.entries()) {
    const where = `${file}:${fact.line}`;
    // Two lines with a name of the user's own are fine.
    if (fact.name !== 'Explains' && KNOWN.includes(fact.name) && block.facts.findIndex((other) => other.name === fact.name) !== i) problem('error', where, `${name} has more than one ${fact.name} line. Keep ${fact.name === 'Confirmed' ? 'the newer one' : 'one'}.`);
    else if (fact.name === 'Confirmed' && !CONFIRMED.test(fact.value)) problem('warning', where, `${name}: this \`Confirmed:\` line does not count, because it has no check of the words. The dashboard writes it again when the user confirms the text.`);
    else if (file === 'ARCHITECTURE.md' ? ['Related', 'Code', 'Built by', 'E2E', 'Explains'].includes(fact.name) : fact.name === 'Explains' && !file.startsWith('visuals/')) problem('warning', where, `${name}: the dashboard does not show the line \`${fact.name}:\` here. ${fact.name === 'Explains' ? 'It belongs in a visual' : 'Move it to Details'}.`);
    else if (fact.name === 'Built by' && API_ID.test(parseBuiltBy(unquote(fact.value))?.model)) problem('warning', where, `${name}: \`Built by\` names the model "${fact.value}". That is an API id. Write the public name of the model.`);
  }
}

// "## Google login ##" -> "Google login". "C#" stays whole: the closing `#` needs a space before it.
const heading = (s) => s.replace(/\s+#+\s*$/, '').trim();

// Specs and architecture topics share a heading, optional ID, summary and Details.
// A spec can also list what the agent decided, under its own heading: `chosen`.
// Parent names refer to indexed spec titles, possibly in other files.
// Older spec files may include a check box and questions before Details.
// `questions` holds one text per question line. `question` is all of them in one text.
// `facts` holds the lines beside the title: { name, value, line }.
// `stray` holds the numbers of the lines that are no summary, no such line, no check box and not under a `###` heading.
// With two check box lines, an empty one wins and the questions are joined.
export function parseSpecFile(text) {
  const blocks = [];
  let area = null;
  let preamble = null;
  let cur = null;
  let into = null; // the list that takes the lines under a `###` heading
  let afterBox = false;
  let fence = null;
  let comment = false;
  const ask = (s) => s.replace(/^[.,;]?[\s—–:-]*/, '').replace(/^question\s*[:—–-]\s*/i, '').trim();
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (comment) {
      comment = !line.includes('-->');
      continue;
    }
    const marker = line.match(/^\s*(`{3,}|~{3,})/)?.[1];
    if (fence || marker) {
      into?.push(line);
      if (!fence) {
        if (cur && !into) cur.stray.push(i + 1);
        fence = marker;
        if (cur) cur.openFence = i + 1;
      } else if (marker?.startsWith(fence) && line.trim() === marker) {
        fence = null;
        if (cur) cur.openFence = null;
      }
      continue;
    }
    if (/^\s*<!--/.test(line)) {
      comment = !line.includes('-->');
      if (cur && !into && /^\s*<!--\s*id\s*:/i.test(line)) {
        const id = line.match(/^\s*<!--\s*id:\s*([\p{L}\p{N}]+(?:[-_][\p{L}\p{N}]+)*)\s*-->\s*$/iu)?.[1];
        if (!id || cur.id || cur.summary.length || cur.facts.length) cur.badIdLine = i + 1;
        else {
          cur.id = id;
          cur.idLine = i + 1;
        }
      }
      continue;
    }
    let m;
    if ((m = line.match(/^# (.+)$/))) {
      if (!area) area = heading(m[1]);
      continue;
    }
    if ((m = line.match(/^##(?: (.*))?$/))) {
      cur = { title: heading(m[1] ?? ''), id: null, line: i + 1, facts: [], firstLine: null, summary: [], box: null, boxes: 0, question: null, questions: [], chosen: [], hasChosen: false, details: [], hasDetails: false, stray: [] };
      blocks.push(cur);
      into = null;
      afterBox = false;
      continue;
    }
    if (!cur) {
      if (line.trim()) preamble ??= i + 1;
      continue;
    }
    if (/^### Chosen by the agent:?(\s+#+)?\s*$/i.test(line)) {
      if (cur.hasChosen) cur.duplicateChosen = i + 1;
      into = cur.chosen;
      cur.hasChosen = true;
      continue;
    }
    if (/^### Details:?(\s+#+)?\s*$/i.test(line)) {
      if (cur.hasDetails) cur.duplicateDetails = i + 1;
      into = cur.details;
      cur.hasDetails = true;
      continue;
    }
    if (into) {
      into.push(line);
    } else if ((m = factOf(line)) && (KNOWN.includes(m.name) || !cur.summary.length)) {
      cur.facts.push({ ...m, line: i + 1 });
      afterBox = false;
    } else if ((m = line.match(/^>\s?(.*)$/))) {
      cur.firstLine ??= i + 1;
      cur.summary.push(m[1].trim());
      afterBox = false;
    } else if ((m = line.match(/^- \[( |x|X)\] Details match the summary(.*)$/))) {
      cur.boxes++;
      cur.box = m[1] !== ' ' && cur.box !== false;
      if (ask(m[2])) cur.questions.push(ask(m[2]));
      afterBox = true;
    } else if (afterBox && /^\s+\S/.test(line)) {
      // An indented line under the box line is one more question.
      if (ask(line.trim().replace(/^[-*+]\s+/, ''))) cur.questions.push(ask(line.trim().replace(/^[-*+]\s+/, '')));
    } else if (line.trim() !== '') {
      cur.stray.push(i + 1);
      afterBox = false;
    }
  }
  for (const b of blocks) {
    b.question = b.questions.join(' ') || null;
    for (const list of [b.chosen, b.details]) {
      while (list.length && list[list.length - 1].trim() === '') list.pop();
      while (list.length && list[0].trim() === '') list.shift();
    }
  }
  return { area, blocks, preamble };
}

// Each kind of document has its own IDs. Never match two cards to one ID.
function checkIds(blocks, file, seen, problem) {
  for (const block of blocks) {
    if (block.badIdLine) {
      problem('error', `${file}:${block.badIdLine}`, 'Write one ID on its own line below the title, like `<!-- id: store-pickup -->`.');
      block.id = null;
    }
    if (!block.id) continue;
    const key = block.id.toLowerCase();
    const first = seen.get(key);
    if (first) {
      problem('error', `${file}:${block.idLine}`, `Duplicate ID "${block.id}" on "${first.title}" and "${block.title}". Give each its own ID.`);
      first.id = block.id = null;
    } else seen.set(key, block);
  }
}

// "e.g." and "9 a.m." do not end a sentence. Nor does a dot before a word in small letters, or a dot in brackets: "(žr. Closing time)".
export function countSentences(text) {
  const plain = text.replace(/\([^()]*\)/g, '').replace(/\b(e\.g|i\.e|etc|vs|a\.m|p\.m|excl|incl|approx)\./gi, '$1');
  return plain.split(/(?<![.!?])[.!?]+(?:\s+(?![\p{Ll}\s])|$)/u).filter((s) => s.trim() !== '').length;
}

export const countWords = (text) => text.split(/\s+/).filter(Boolean).length;

// A file name or a name from the code inside a summary: `x`, save(), src/a.ts, src/auth/, README.md, is_admin
const CODE_WORD = /`[^`]*`|\b\w+\(\)|[\w.-]+\/[\w./-]*\.[a-z]{1,5}\b|\b[\w-]+\.(?:tsx?|jsx|mjs|cjs|py|rb|go|rs|java|cs|php|md|json|ya?ml|html|css|sql|sh|txt|csv|xml|toml)\b|(?<![\w./-])[a-z][\w-]*\/(?:[\w.-]+\/)+(?![\w.-])|\b[a-z]+_[a-z0-9_]+\b/i;
// index.js and .env, but not Next.js or Node.js: no `i` flag here.
const JS_FILE = /\b[a-z][\w-]*\.js\b|(?<![\w.])\.env\b/;

// "## 2026-12-20 — Session storage" entries with "- **Why:** ..." fields
export function parseDecisionFile(text) {
  const entries = [];
  let cur = null;
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    let m;
    if ((m = line.match(/^## (\d{4}-\d{2}-\d{2})\s*[—–-]+\s*(.+)$/))) {
      cur = { date: m[1], title: heading(m[2]), line: i + 1, fields: {} };
      entries.push(cur);
    } else if (/^#{1,2} /.test(line)) {
      cur = null; // another heading ends the entry
    } else if (cur && (m = line.match(/^[-*+] \*\*(.+?)(?::\*\*|\*\*:)\s*(.*)$/))) {
      cur.fields[m[1].toLowerCase()] = m[2].trim();
    }
  }
  return entries;
}

// Keep the rules API for older callers. Some projects also keep notes below the rules.
export function parseConstitution(text) {
  return constitutionParts(text).rules;
}

function constitutionParts(text) {
  const rules = [];
  const lines = withoutComments(text, true).split('\n');
  let details = '';
  let inRules = false;
  let stray = null;
  for (const [i, line] of lines.entries()) {
    if (/^## Details(\s+#+)?\s*$/i.test(line)) {
      details = text.split('\n').slice(i + 1).join('\n').trim();
      break;
    }
    if (/^## Rules(\s+#+)?\s*$/i.test(line)) {
      inRules = true;
      continue;
    }
    if (!line.trim()) continue;
    const m = line.match(/^(\d+)\.\s+(.+)$/);
    if (!m || !m[2].trim()) {
      if (inRules) stray ??= i + 1;
      if (inRules && rules.length && /^\s/.test(line)) rules.at(-1).words += ` ${line.trim()}`;
      continue;
    }
    const t = m[2].match(/^\*\*(.+?)\*\*\s*(.*)$/);
    rules.push({ n: Number(m[1]), title: t ? t[1].replace(/\.$/, '') : null, text: t ? t[2] : m[2], words: m[2].replaceAll('**', '').trim() });
  }
  if (!inRules && !rules.length) {
    const first = lines.findIndex(line => line.trim() && !/^# .+/.test(line));
    if (first >= 0) stray = first + 1;
  }
  return { rules, details, stray };
}

// Reads <root>/simplesdd. Never throws for a broken folder: the problems are in `problems`.
export function load(root) {
  const dir = path.join(root, 'simplesdd');
  const problems = [];
  const problem = (level, where, text) => problems.push({ level, where, text });
  const data = {
    root: path.resolve(root),
    name: path.basename(path.resolve(root)),
    version: null,
    rules: [],
    constitutionDetails: '',
    architecture: [],
    features: [],
    visuals: [],
    decisions: [],
    problems,
  };

  if (!fs.existsSync(dir)) {
    problem('error', 'simplesdd/', 'The folder is missing. Run: npx @simplesdd/cli init');
    return data;
  }

  const workflow = readText(path.join(dir, 'WORKFLOW.md'));
  if (workflow === null) problem('error', 'WORKFLOW.md', 'The file is missing. Run: npx @simplesdd/cli update');
  else data.version = (workflow.match(/^Version\s+(\S+)/m) || [])[1] ?? null;
  if (workflow !== null && !data.version) problem('warning', 'WORKFLOW.md', 'The file has no `Version` line. To replace the file: npx @simplesdd/cli update');

  const constitution = readText(path.join(dir, 'CONSTITUTION.md'));
  if (constitution === null) {
    problem('error', 'CONSTITUTION.md', MISSING);
  } else {
    const { rules, details, stray } = constitutionParts(constitution);
    data.rules = rules;
    data.constitutionDetails = details;
    if (stray) {
      problem('warning', `CONSTITUTION.md:${stray}`, 'Write each rule as a numbered line above `## Details`: `1. **Title.** Text.`');
    }
  }

  readArchitecture(dir, data, problem);
  readSpecs(dir, data, problem);
  readVisuals(dir, data, problem);
  checkPointers(dir, data, problem);
  readDecisions(dir, data, problem);
  return data;
}

// "(see Closing time)" points to a card by its title. Each language has its own word for "see":
// it is the word that the project writes before a title in brackets.
export function pointers({ features, architecture = [], visuals = [] }, write = (s) => s) {
  const oneOf = (list) => [...new Set(list)].sort((a, b) => b.length - a.length).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const cards = [...features, ...architecture, ...visuals].filter((card) => card.title);
  const title = `(?<![\\p{L}\\p{N}])(?:${oneOf(cards.map((card) => write(card.title)))})(?![\\p{L}\\p{N}])`;
  const text = write(cards.flatMap(textOf).join('\n'));
  const words = cards.length ? [...text.matchAll(new RegExp(`\\((\\p{L}+\\.?) (?:[„“”"«]|&quot;)?${title}`, 'gu'))].map((m) => m[1]) : [];
  const see = `(?<![\\p{L}\\p{N}])(?:${oneOf(['see', ...words].flatMap((word) => [word, word[0].toUpperCase() + word.slice(1)]))}) `;
  // From the word "see" to the end of the sentence or the bracket: it can name several titles.
  return { title, see, pointer: `${see}(?:${title}|[^.()<]|\\.(?=[^\\s<]))*` };
}
const textOf = (card) => [card.summary, card.chosen, card.details, card.body].flat();

// The specs that the text of each spec points to with "(see Title)", without itself and its group.
// Before version 0.4 the map drew its lines from these words.
export function pointedAt(data) {
  const { title, pointer } = pointers(data);
  const titles = new Map(data.features.map((f, i) => [f.title, i]));
  return data.features.map((f, i) => {
    const text = textOf(f).join('\n').replace(/`[^`]*`/g, '');
    const found = f.title ? [...text.matchAll(new RegExp(pointer, 'gu'))].flatMap(([words]) => [...words.matchAll(new RegExp(title, 'gu'))].map(([name]) => titles.get(name))) : [];
    return [...new Set(found)].filter((to) => to !== undefined && to !== i && to !== f.parentIndex);
  });
}

// After a rename a "(see Title)" can lead nowhere. Small letters, a file and a code word name no title.
function checkPointers(dir, data, problem) {
  const { title, see } = pointers(data);
  const known = new RegExp(title, 'u');
  const pointer = new RegExp(`\\(${see}[„“”"«]?(\\p{Lu}[^()\`]*)\\)`, 'gu');
  for (const file of ['ARCHITECTURE.md', ...listMarkdown(path.join(dir, 'specs')).map((name) => `specs/${name}`)]) {
    (readText(path.join(dir, file)) ?? '').split('\n').forEach((line, i) => {
      for (const [found, name] of line.matchAll(pointer)) {
        if (!known.test(name) && !/[./]\w/.test(name)) problem('warning', `${file}:${i + 1}`, `"${found}" leads nowhere: no spec, topic or visual has this title. Use the exact title.`);
      }
    });
  }
}

function readArchitecture(dir, data, problem) {
  const file = 'ARCHITECTURE.md';
  const target = path.join(dir, file);
  if (!fs.existsSync(target)) return;
  const text = readText(target);
  if (text === null) {
    problem('error', file, 'Could not read the architecture file.');
    return;
  }
  const { blocks, preamble } = parseSpecFile(text);
  if (preamble) problem('warning', `${file}:${preamble}`, 'Start each topic with `## Title`. Text before the first topic stays off the dashboard.');
  checkIds(blocks, file, new Map(), problem);
  const titles = new Set();
  for (const block of blocks) {
    const where = `${file}:${block.line}`;
    const key = block.title.toLowerCase();
    if (!key) problem('error', where, 'Give this architecture topic a title.');
    else if (titles.has(key)) problem('error', where, `Two architecture topics are named "${block.title}".`);
    titles.add(key);
    Object.assign(block, readFacts(block));
    checkFacts(block, file, problem);
    if (block.facts.some(({ name }) => name === 'Parent') || block.boxes) problem('error', where, 'Remove Parent lines and checkboxes from architecture topics.');
    checkBlock(block, where, problem);
    checkDetails(block, where, problem, false);
  }
  data.architecture = blocks;
}

// "claude-fable-5-2", "gpt-5.1-codex": small letters, no space, two dashes or more.
const API_ID = /^[a-z0-9.]+(-[a-z0-9.]+){2,}$/;

// The files of the specs: first the ones that INDEX.md lists, in its order, then the others.
function specFiles(dir, problem) {
  const names = listMarkdown(dir).filter((name) => name.toLowerCase() !== 'index.md');
  const list = readText(path.join(dir, 'INDEX.md'));
  if (list === null) problem('error', 'specs/INDEX.md', MISSING);
  const text = list ?? '';
  if (fs.existsSync(path.join(dir, '..', 'CONFIRMED.md'))) problem('error', 'CONFIRMED.md', 'This file is from an older version: now each confirmation stands beside its title. Run: npx @simplesdd/cli@latest update');
  if (oldList(text) || noDashes(text, 'spec')) problem('error', 'specs/INDEX.md', 'This list is from an older version: now each spec holds its code, model and test itself. Run: npx @simplesdd/cli@latest update');
  const listed = [];
  for (const [i, line] of text.split('\n').entries()) {
    // "- shopping.md", "- shopping.md: what people buy" or "- [Shopping](shopping.md)"
    const name = line.match(/^[-*+]\s+(?:\[[^\]]*\]\((?:\.\/)?([^()]+\.md)\).*|`?(?:\.\/)?([^()`\s]+\.md)`?(?:[\s:].*)?|`?([^()`]+\.md)`?\s*)$/i)?.slice(1).find(Boolean);
    if (!name) continue;
    if (names.includes(name)) listed.push(name);
    else problem('warning', `specs/INDEX.md:${i + 1}`, `The file specs/${name} does not exist. Correct this line or delete it.`);
  }
  return [...new Set([...listed, ...names])];
}

function readSpecs(dir, data, problem) {
  const folder = path.join(dir, 'specs');
  const ids = new Map();
  const indexByTitle = new Map();
  const parentLines = new Map();
  for (const name of specFiles(folder, problem)) {
    const file = `specs/${name}`;
    const { area, blocks } = parseSpecFile(readText(path.join(folder, name)) ?? '');
    checkIds(blocks, file, ids, problem);
    if (!area && blocks.length) problem('warning', file, 'The file has no `#` title. Write the area as the first line: `# Auth`.');
    for (const block of blocks) {
      const where = `${file}:${block.line}`;
      const { title } = block;
      const duplicate = indexByTitle.has(title.toLowerCase());
      if (!title) problem('error', where, 'Give this spec a title.');
      else if (duplicate) problem('error', where, `Two specs are named "${title}". Give each its own title.`);
      indexByTitle.set(title.toLowerCase(), duplicate ? null : data.features.length);
      const parent = block.facts.find((fact) => fact.name === 'Parent');
      if (parent && !parent.value) problem('error', `${file}:${parent.line}`, `"${title}" has an empty Parent line. Give the parent title or remove the line.`);
      else if (parent) parentLines.set(data.features.length, `${file}:${parent.line}`);
      checkFacts(block, file, problem);
      checkBlock(block, where, problem);
      data.features.push(Object.assign(block, readFacts(block), { spec: name, area, parent: parent?.value || null, parentIndex: null }));
    }
  }
  resolveParents(data.features, indexByTitle, parentLines, problem);
  resolveRelated(data.features, indexByTitle, problem);
  // A spec that another spec names as its parent is a spec group.
  const groups = new Set(data.features.map((f) => f.parentIndex));
  data.features.forEach((f, i) => checkDetails(f, `specs/${f.spec}:${f.line}`, problem, groups.has(i)));
}

// Link only unambiguous parents. Invalid links leave the spec visible at the top level.
function resolveParents(features, titles, parentLines, problem) {
  for (const [i, where] of parentLines) {
    const f = features[i];
    const parent = titles.get(f.parent.toLowerCase());
    if (parent === null) problem('error', where, `"${f.title}" has an ambiguous parent "${f.parent}". Give each spec a unique title.`);
    else if (parent === undefined || features[parent].title !== f.parent) problem('error', where, `"${f.title}" has no parent named "${f.parent}". Use the exact title of the spec.`);
    else if (parent === i) problem('error', where, `"${f.title}" cannot be its own parent.`);
    else f.parentIndex = parent;
  }

  // Follow each edge once, without recursion. Keep valid branches leading to a cycle.
  const visited = new Set();
  for (const start of parentLines.keys()) {
    const chain = new Set();
    let i = start;
    while (i !== null && !visited.has(i)) {
      visited.add(i);
      chain.add(i);
      i = features[i].parentIndex;
    }
    if (!chain.has(i)) continue;
    const first = i;
    do {
      const f = features[i];
      problem('error', parentLines.get(i), `"${f.title}" forms a parent cycle with "${f.parent}". Break the cycle by removing one Parent line.`);
      i = f.parentIndex;
      f.parentIndex = null;
    } while (i !== first);
  }
}

// `Related: Pay, Order email` names other specs. The map draws a line to each. `related` holds the ones that are there: { title, index }.
export const MOST_RELATED = 3;
function resolveRelated(features, titles, problem) {
  for (const [i, f] of features.entries()) {
    f.related = [];
    const fact = f.facts.find(({ name }) => name === 'Related');
    const where = `specs/${f.spec}:${fact?.line}`;
    const parts = isNone(fact?.value ?? '') ? [] : fact.value.split(/\s*,\s*/).filter(Boolean);
    while (parts.length) {
      // The longest name first: a title can hold a comma itself.
      let size = parts.length;
      while (size > 1 && !titles.has(parts.slice(0, size).join(', ').toLowerCase())) size--;
      const title = parts.splice(0, size).join(', ');
      const index = titles.get(title.toLowerCase());
      if (index === undefined || (index !== null && features[index].title !== title)) problem('warning', where, `"${f.title}": \`Related:\` names "${title}", but no spec has this title. Use the exact title, with a comma between two.`);
      else if (index === i || index === f.parentIndex) problem('warning', where, `"${f.title}": \`Related:\` names ${index === i ? 'the spec itself' : 'its own group'}. Name another spec or remove the line.`);
      else if (index !== null && !f.related.some((other) => other.index === index)) f.related.push({ title, index });
    }
    if (f.related.length > MOST_RELATED) problem('warning', where, `"${f.title}" has ${f.related.length} related specs. The limit is ${MOST_RELATED}. Keep the ones that must change together with it.`);
  }
}

// The pictures that a browser shows inside a page, by the end of the file name.
const PICTURES = { svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' };
// `![What it shows](roles.svg)`, alone on its line.
export const PICTURE_LINE = /^\s*!\[([^\]]*)\]\(<?([^()<>]+?)>?\)\s*$/;

// One file holds one visual: a title, an ID, the titles of the specs and topics that it explains, and what to show.
export function parseVisual(text) {
  const visual = { title: '', line: null, id: null, idLine: null, badIdLine: null, facts: [], firstLine: null, explains: [], body: [], openFence: null };
  let fence = null;
  let comment = false;
  for (const [i, line] of text.split('\n').entries()) {
    const marker = line.match(/^\s*(`{3,}|~{3,})/)?.[1];
    if (!comment && (fence || marker)) {
      if (!fence) [fence, visual.openFence] = [marker, i + 1];
      else if (marker?.startsWith(fence) && line.trim() === marker) [fence, visual.openFence] = [null, null];
      visual.firstLine ??= i + 1;
      visual.body.push(line);
      continue;
    }
    if (comment || /^\s*<!--/.test(line)) {
      if (!comment && /^\s*<!--\s*id\s*:/i.test(line)) {
        const id = line.match(/^\s*<!--\s*id:\s*([\p{L}\p{N}]+(?:[-_][\p{L}\p{N}]+)*)\s*-->\s*$/iu)?.[1];
        if (!id || visual.id) visual.badIdLine = i + 1;
        else [visual.id, visual.idLine] = [id, i + 1];
      }
      comment = !line.includes('-->');
      continue;
    }
    const title = line.match(/^# (.+)$/);
    const fact = factOf(line);
    if (title && !visual.title) [visual.title, visual.line] = [heading(title[1]), i + 1];
    else if (/^(Explains|Confirmed):/.test(line) && fact) visual.facts.push({ ...fact, line: i + 1 });
    else {
      if (line.trim()) visual.firstLine ??= i + 1;
      visual.body.push(line);
    }
  }
  visual.explains = visual.facts.filter((fact) => fact.name === 'Explains').map((fact) => ({ title: fact.value, line: fact.line }));
  while (visual.body.length && !visual.body[0].trim()) visual.body.shift();
  while (visual.body.length && !visual.body.at(-1).trim()) visual.body.pop();
  return visual;
}

function readVisuals(dir, data, problem) {
  const folder = path.join(dir, 'visuals');
  if (fs.statSync(folder, { throwIfNoEntry: false })?.isDirectory() === false) return problem('error', 'visuals', 'This must be a folder. Rename or remove the file.');
  const ids = new Map();
  const titles = new Set();
  const shown = new Set();
  // A spec comes before a topic of the same name.
  const known = new Map();
  data.architecture.forEach((t, index) => known.set(t.title, { kind: 'architecture', index }));
  data.features.forEach((f, index) => known.set(f.title, { kind: 'specs', index }));
  for (const file of listMarkdown(folder)) {
    if (/^(readme|index)\.md$/i.test(file)) continue;
    const where = `visuals/${file}`;
    const visual = parseVisual(readText(path.join(folder, file)) ?? '');
    const name = `"${visual.title || file}"`;
    checkIds([visual], where, ids, problem);
    checkFacts(visual, where, problem);
    if (!visual.title) problem('error', where, 'The visual has no title. Start the file with `# Title`.');
    else if (titles.has(visual.title.toLowerCase())) problem('error', where, `Two visuals are named ${name}.`);
    titles.add(visual.title.toLowerCase());
    if (visual.openFence) problem('warning', `${where}:${visual.openFence}`, `${name}: the code block has no end. Close it with the same marks.`);

    const links = [];
    for (const { title, line } of visual.explains) {
      const target = known.get(title);
      if (!target) problem('error', `${where}:${line}`, `${name} explains "${title}", but no spec and no architecture topic has this title. Use the exact title.`);
      else if (links.some((l) => l.title === title)) problem('warning', `${where}:${line}`, `${name} names "${title}" twice. Remove one line.`);
      else links.push({ title, ...target });
    }
    if (!visual.explains.length) problem('error', where, `${name} explains no spec. Add one line for each spec or topic that it shows: \`Explains: Exact title\`.`);
    if (!visual.body.some((l) => l.trim())) problem('error', where, `${name} shows nothing. Add a table, a chain in a code block or a picture.`);
    if (/^\s*(?:```|~~~)\s*(?:mermaid|plantuml|dot)\b/im.test(visual.body.join('\n'))) {
      problem('warning', where, `${name} holds a diagram in a language that the dashboard does not draw. Write a chain, like \`shopper → shop → payment company\`, or draw an SVG.`);
    }
    if (rawTable(visual.body)) problem('warning', where, `${name}: a table shows as plain characters. Start each row with \`|\` and write a line of dashes under the first row.`);
    data.visuals.push({ title: visual.title, id: visual.id, confirmed: readFacts(visual).confirmed, file, explains: links, body: visual.body, pictures: readPictures(folder, visual, where, name, shown, problem) });
  }
  if (!fs.existsSync(folder)) return;
  for (const file of fs.readdirSync(folder)) {
    if (PICTURES[path.extname(file).slice(1).toLowerCase()] && !shown.has(file)) problem('warning', `visuals/${file}`, 'No visual shows this picture. Name it in a visual or delete it.');
  }
}

// A table that the dashboard cannot draw: no line of dashes, or no `|` at the start of a row.
function rawTable(lines) {
  let fence = false;
  return lines.some((line, i) => {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    if (fence || !line.includes('|')) return false;
    const next = lines[i + 1] ?? '';
    if (!line.trim().startsWith('|')) return next.includes('|') && isSeparator(next);
    return !lines[i - 1]?.trim().startsWith('|') && !isSeparator(next);
  });
}

// The pictures of a visual go into the page as data. Only a file that stands in the folder itself is read.
function readPictures(folder, visual, where, name, shown, problem) {
  const pictures = { __proto__: null };
  // Windows opens a picture by a name in other letters. Another computer does not.
  const files = fs.readdirSync(folder, { withFileTypes: true }).filter((f) => f.isFile()).map((f) => f.name);
  for (const line of visual.body) {
    const [, alt, file] = line.match(PICTURE_LINE) ?? [];
    if (file === undefined) continue;
    const type = PICTURES[path.extname(file).slice(1).toLowerCase()];
    const full = path.join(folder, file);
    if (!alt.trim()) problem('warning', where, `${name}: say in a few words what the picture shows: \`![Who can do what](${file})\`.`);
    if (/[\\/:]/.test(file) || file.startsWith('.')) problem('error', where, `${name}: the picture "${file}" must stand in \`visuals/\`. Write only its file name.`);
    else if (!type) problem('error', where, `${name}: "${file}" is no picture that a browser shows. Use SVG, PNG, JPG, GIF or WebP.`);
    else if (!files.includes(file)) problem('error', where, `${name}: the picture visuals/${file} does not exist. Write its name with the same capital and small letters.`);
    else {
      // Git may change the line ends of an SVG. That is no change of the picture.
      const bytes = type === PICTURES.svg ? Buffer.from(readText(full) ?? '') : fs.readFileSync(full);
      if (bytes.length > 1024 * 1024) problem('warning', where, `${name}: visuals/${file} is larger than 1 MB. Make it smaller: the dashboard holds every picture.`);
      if (type === PICTURES.svg && !/<svg\b[^>]*\sxmlns=/.test(bytes.toString())) problem('warning', where, `${name}: visuals/${file} does not show in a browser without \`xmlns="http://www.w3.org/2000/svg"\` on its \`<svg>\`.`);
      shown.add(file);
      pictures[file] = { type, data: bytes.toString('base64') };
    }
  }
  return pictures;
}

// The dashboard shows lists and code blocks in a spec. A table or a drawing is a visual of its own.
function unseen(lines) {
  let fence = false;
  for (const [i, line] of lines.entries()) {
    const mark = line.match(/^\s*(?:```|~~~)\s*(\w*)/);
    if (mark) {
      if (!fence && /^(mermaid|plantuml|dot)$/i.test(mark[1])) return 'diagram';
      fence = !fence;
    } else if (!fence && line.includes('|') && isSeparator(lines[i + 1] ?? '')) return 'table';
  }
  return null;
}

function checkBlock(block, where, problem) {
  const name = `"${block.title}"`;
  const summary = block.summary.join(' ').trim();
  if (!summary) problem('error', where, `${name} has no summary (lines that start with \`>\`).`);
  const sentences = countSentences(summary);
  const words = countWords(summary);
  if (sentences > 3 || words > 50) problem('warning', where, `${name}: the summary has ${sentences} ${sentences === 1 ? 'sentence' : 'sentences'} and ${words} words. The limit is 3 sentences and 50 words.`);
  // The address of a page is no code: the reader types `/menu`.
  const plain = summary.slice(0, 600).replace(/`\/[\p{L}\p{N}_/-]*`/gu, '');
  const code = plain.match(CODE_WORD) ?? plain.match(JS_FILE);
  if (code) problem('warning', where, `${name}: the summary holds a file name or a name from the code: "${code[0].trim()}". Move it to Details.`);
  if (block.box === true && block.question) {
    problem('warning', where, `${name}: the box is ticked, but a question follows it: "${block.question}". Empty the box, or remove the question.`);
  }
  if (block.boxes > 1) problem('warning', where, `${name} has ${block.boxes} check box lines. Keep one, with every question on it.`);
  if (block.stray.length) {
    problem('warning', where, `${name}: line ${block.stray[0]} is not a summary line. Start it with \`>\` or move it under \`### Chosen by the agent\` or \`### Details\` to show it in the dashboard.`);
  }
  if (block.openFence) problem('warning', where, `${name}: the code block that starts on line ${block.openFence} has no end. Close it with the same marks.`);
  const shape = unseen([...block.chosen, '', ...block.details]);
  if (shape) problem('warning', where, `${name} holds a ${shape}. The dashboard shows it here as plain characters. Move it to a visual in \`visuals/\`, or write a list or a chain in a code block: \`shopper → shop → payment company\`.`);
  const points = (lines) => lines.map((l) => l.trim()).filter((l) => /^[-*+] \S/.test(l));
  const chosen = points(block.chosen);
  const details = points(block.details);
  const twice = [...chosen, ...details].find((line, i, all) => all.indexOf(line) !== i);
  if (twice) {
    const place = !details.includes(twice) ? 'two Chosen by the agent lines say the same' : !chosen.includes(twice) ? 'two Details lines say the same' : 'the same line stands under Chosen by the agent and under Details';
    problem('warning', where, `${name}: ${place}: "${twice.slice(0, 80)}". Remove one.`);
  }
}

// A spec group only says what it is for: the dashboard shows no other text of it. Every other spec can hold Details
// and a list of what the agent chose. A summary that says it all is enough.
function checkDetails(block, where, problem, group) {
  const name = `"${block.title}"`;
  const filled = (lines) => lines.some((l) => l.trim() !== '');
  if (block.duplicateChosen) problem('warning', where, `${name} repeats \`### Chosen by the agent\` on line ${block.duplicateChosen}. Keep one heading.`);
  if (block.duplicateDetails) problem('warning', where, `${name} repeats \`### Details\` on line ${block.duplicateDetails}. Keep one Details heading.`);
  if (group) {
    const unseen = block.facts.find((fact) => !['Parent', 'Code', 'Confirmed', 'Explains'].includes(fact.name));
    if (unseen) problem('warning', where, `${name} is a spec group: the dashboard does not show its line \`${unseen.name}:\`. Move it to a spec of the group.`);
    if (filled(block.chosen) || filled(block.details)) problem('warning', where, `${name} is a spec group: other specs name it as their parent. The dashboard shows only its summary. Move its other lines to those specs.`);
    return;
  }
  const choices = block.chosen.filter((l) => /^(?:[-*+]|\d+\.) \S/.test(l)).length;
  if (block.hasChosen && !filled(block.chosen)) problem('warning', where, `${name}: \`### Chosen by the agent\` is empty. Remove the heading.`);
  else if (choices > 5) problem('warning', where, `${name} has ${choices} lines under \`### Chosen by the agent\`. The limit is 5. Move the small ones to Details.`);
  if (block.hasDetails && !filled(block.details)) problem('warning', where, `${name}: \`### Details\` is empty. Add details, one point per line, or remove the heading.`);
}

const sameWords = (a, b) => {
  const plain = (s) => (s ?? '').replace(/`/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
  return plain(a) === plain(b);
};

function readDecisions(dir, data, problem) {
  const decisionsDir = path.join(dir, 'decisions');
  const indexText = readText(path.join(decisionsDir, 'INDEX.md'));
  if (indexText === null) {
    problem('error', 'decisions/INDEX.md', MISSING);
    return;
  }
  const table = readTable(indexText, 'Decision');
  if (!table) {
    problem('error', 'decisions/INDEX.md', noDashes(indexText, 'decision') ?? `No table with a \`Decision\` column. The header row must be: | ${DECISION_COLUMNS.join(' | ')} |`);
    return;
  }
  const have = table.header.map((h) => h.toLowerCase());
  const linked = have.includes('file') || (have.includes('status') && !have.includes('why'));
  const missing = (linked ? LINKED_COLUMNS : DECISION_COLUMNS).filter((c) => !have.includes(c.toLowerCase()));
  if (missing.length) {
    problem('error', `decisions/INDEX.md:${table.line}`, `The table has no column: ${missing.join(', ')}. Add it to the header row and to every row.`);
  }
  for (const { line, text } of brokenRows(indexText, table)) problem('error', `decisions/INDEX.md:${line}`, text);

  const files = new Map();
  for (const name of listMarkdown(decisionsDir)) {
    if (name.toLowerCase() === 'index.md') continue;
    files.set(name, parseDecisionFile(readText(path.join(decisionsDir, name)) ?? ''));
  }

  const used = new Set();
  for (const row of table.rows) {
    const where = `decisions/INDEX.md:${row.line}`;
    const d = {
      date: unquote(row.date),
      title: (row.decision ?? '').trim(),
      chosen: (row.chosen ?? '').trim(),
      rejected: (row.rejected ?? '').trim(),
      by: (row.by ?? '').trim(),
      status: unquote(row.status),
      file: fileOf(row.file),
      why: (row.why ?? '').trim() || null,
    };
    // A row with no file is the whole decision. It holds as long as it stands in the table.
    const whole = !linked || isNone(unquote(row.file));
    d.active = whole ? !/^replaced$/i.test(d.status) : /^active$/i.test(d.status);
    d.byUser = /\buser\b/i.test(d.by);
    const name = `"${d.title}"`;
    if (!whole && !d.active && !/^replaced$/i.test(d.status)) problem('error', where, `${name}: \`Status\` is "${d.status}". Use \`Active\` or \`Replaced\`.`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date)) problem('warning', where, `${name}: \`Date\` should be \`YYYY-MM-DD\`. It is "${d.date}".`);
    if (isEmpty(unquote(d.rejected))) problem('warning', where, `${name}: \`Rejected\` is "${d.rejected}". A decision names what was rejected. With nothing rejected there was no choice.`);

    if (whole && (have.includes('why') || !linked)) {
      // An entry whose reason moved into the row may still stand in its older file.
      for (const e of [...files.values()].flat()) if (e.title === d.title && e.date === d.date) used.add(e);
      if (have.includes('why') && isNone(unquote(d.why ?? ''))) problem('warning', where, `${name}: \`Why\` is empty. Say in a few words why the other option was dropped.`);
      data.decisions.push(d);
      continue;
    }

    const entries = files.get(d.file);
    if (!d.file) {
      problem('error', where, `${name}: the \`File\` cell is empty. Write the file name: \`auth.md\`.`);
    } else if (!entries) {
      problem('error', where, `${name}: the file decisions/${d.file} does not exist.`);
    } else {
      const free = entries.filter((e) => e.title === d.title && !used.has(e));
      const entry = free.find((e) => e.date === d.date) ?? free[0];
      if (!entry) {
        problem('error', where, `${name}: no \`## ${d.date} — ${d.title}\` entry in decisions/${d.file}.`);
      } else {
        used.add(entry);
        d.why = entry.fields.why ?? null;
        if (/^\d{4}-\d{2}-\d{2}$/.test(d.date) && entry.date !== d.date) {
          problem('warning', where, `${name}: \`Date\` is "${d.date}" here and "${entry.date}" in decisions/${d.file}. Use the same date in both.`);
        }
        const absent = ['Chosen', 'Rejected', 'Why', 'By', 'Status'].filter((k) => !entry.fields[k.toLowerCase()]);
        if (absent.length) problem('warning', `decisions/${d.file}:${entry.line}`, `${name}: the entry has no line for: ${absent.join(', ')}.`);
        for (const key of ['Chosen', 'Rejected', 'By', 'Status']) {
          const inFile = entry.fields[key.toLowerCase()];
          if (inFile && !sameWords(inFile, d[key.toLowerCase()])) {
            problem('warning', where, `${name}: \`${key}\` is "${d[key.toLowerCase()]}" here and "${inFile}" in decisions/${d.file}. Use the same words in both.`);
          }
        }
      }
    }
    data.decisions.push(d);
  }

  for (const [name, entries] of files) {
    for (const entry of entries) {
      if (!used.has(entry)) problem('error', `decisions/${name}:${entry.line}`, `"${entry.title}" (${entry.date}) has no row in decisions/INDEX.md.`);
    }
  }
}
