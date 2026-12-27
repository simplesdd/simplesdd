// The confirmations of the user stand in the Markdown files, and nowhere else.
// A confirmed spec has the line `Confirmed: 2026-12-27`. CONFIRMED.md holds the words that the user confirmed:
// when a spec changes later, the dashboard shows the old and the new words.
import path from 'node:path';
import { createHash } from 'node:crypto';
import { readExact, saveAll } from './files.mjs';
import { PICTURE_LINE, parseSpecFile, parseVisual, plain, splitRow } from './parse.mjs';

export const CONFIRMED = 'CONFIRMED.md';
const HEAD = `# Confirmed

The words that you confirmed, with the date. The dashboard writes this file when you click Confirm. Do not edit it: what is true now stands in the specs.
`;

export const isRow = (line) => line?.trim().startsWith('|');
export const isDashes = (line) => isRow(line) && splitRow(line).every((cell) => /^:?-+:?$/.test(cell));
// A row as one line of text. An empty cell keeps its place: a mark that moves to another column is a change.
export const rowText = (cells) => cells.map((text) => text || '–').join(' · ');

const short = (value) => createHash('sha256').update(value).digest('hex').slice(0, 12);
const keyOf = ({ kind, id, title }) => kind + (id ? `:id:${id}` : `:title:${title}`);
// Spaces at the end of a line and empty lines are no words.
const words = (lines) => lines.map((line) => line.trimEnd()).filter(Boolean);
// The text of a visual without the marks of Markdown: a reader compares it after an edit.
const shownText = (body) => words(body).filter((line) => !isDashes(line) && !/^\s*(```|~~~)/.test(line)).map((line) => line.match(PICTURE_LINE)?.[1] ?? (isRow(line) ? rowText(splitRow(line)) : line));

// Only a spec with a summary and no open question can be confirmed.
export const isReady = (f) => Boolean(f.summary.join('').trim() && !f.question);

// Everything that the user can confirm. `check` changes when the words change. It holds no parent, file or code path:
// moving a spec keeps its confirmation. A spec group shows only its summary, so only its summary counts.
export function cards(data) {
  const { features, architecture = [], visuals = [] } = data;
  const groups = new Set(features.map((f) => f.parentIndex));
  const block = (kind, f, card, file, group) => {
    const text = { kind, title: f.title, summary: f.summary.join(' ').trim(), chosen: group ? [] : words(f.chosen ?? []), details: group ? [] : words(f.details) };
    return { key: keyOf({ kind, ...f }), kind, id: f.id, title: f.title, card, file, ready: isReady(f), explains: [], prints: [], text,
      check: short(JSON.stringify([kind, f.title, text.summary, text.chosen, text.details])),
      lines: [...f.summary, ...(text.chosen.length ? ['', '### Chosen by the agent', ...f.chosen] : []), ...(text.details.length ? ['', '### Details', ...f.details] : [])] };
  };
  const specs = features.map((f, i) => block('specs', f, `s-${i}`, `specs/${f.spec}`, groups.has(i)));
  const topics = architecture.map((t, i) => block('architecture', t, `a-topic-${i}`, 'ARCHITECTURE.md'));
  const seen = visuals.map((v, i) => {
    const targets = v.explains.map((link) => (link.kind === 'specs' ? specs : topics)[link.index]).filter((target, at) => target?.title === v.explains[at].title);
    // The bytes of the pictures count too.
    const prints = v.body.map((line) => line.match(PICTURE_LINE)?.[2]).filter((file) => v.pictures[file]).map((file) => short(v.pictures[file].data));
    const text = { kind: 'visuals', title: v.title, summary: '', chosen: [], details: shownText(v.body), prints };
    return { key: keyOf({ kind: 'visuals', ...v }), kind: 'visuals', id: v.id, title: v.title, card: `v-${i}`, file: `visuals/${v.file}`, prints, text,
      // A spec that cannot be confirmed yet holds back every visual that explains it.
      ready: Boolean(v.title && targets.length && targets.every((t) => t.ready)), explains: targets.map((t) => t.key),
      // What it explains is not in here: each spec has its own check, and the visual is confirmed only together with them.
      check: short(JSON.stringify(['visuals', v.title, text.details, prints])),
      lines: [...targets.map((t) => `Explains: ${t.title}`), '', ...v.body] };
  });
  return [...specs, ...topics, ...seen];
}

// One click on the button of a card. `make` gives the new entry of a card. It also runs in the page of the example, where nothing is saved.
// A visual confirms the specs that it explains too. A second click brings back what stood there before the first one.
// `undo` has a list for each click: what stood there before and what stands there now. `loose` are the visuals that this click made whole again.
export function toggle(items, entries, undo, key, make) {
  const find = (k) => items.find((item) => item.key === k);
  const confirmed = (item) => entries.get(item?.key)?.check === item?.check;
  const item = find(key);
  const all = [item, ...item.explains.map(find)].filter((part) => part?.ready);
  const mine = undo.get(key) ?? { parts: [], loose: [] };
  // A card that the user clicks by itself no longer belongs to the click on a visual.
  for (const [k, other] of undo) {
    if (k === key) continue;
    mine.parts.push(...other.parts.filter(([part]) => part === key));
    other.parts = other.parts.filter(([part]) => part !== key);
    other.loose = other.loose.filter((visual) => visual !== key);
  }
  if (all.every(confirmed)) {
    let done = false;
    for (const [k, before, now] of mine.parts) {
      // Confirmed again since then.
      if (entries.get(k)?.check !== now.check) continue;
      // What another confirmed visual explains stays, until a second click there.
      const holder = k !== key && !before && items.find((other) => other !== item && other.explains.includes(k) && confirmed(other) && !mine.loose.includes(other.key));
      if (holder) {
        if (!undo.has(holder.key)) undo.set(holder.key, { parts: [[holder.key, undefined, entries.get(holder.key)]], loose: [] });
        undo.get(holder.key).parts.push([k, before, now]);
        continue;
      }
      if (before) entries.set(k, before);
      else entries.delete(k);
      done = true;
    }
    if (!done) entries.delete(key);
    undo.delete(key);
  } else {
    const loose = items.filter((other) => other !== item && other.explains.length && confirmed(other) && !other.explains.map(find).every(confirmed)).map((other) => other.key);
    const parts = all.filter((part) => !confirmed(part)).map((part) => {
      const [before, now] = [entries.get(part.key), make(part)];
      entries.set(part.key, now);
      return [part.key, before, now];
    });
    undo.set(key, { parts, loose });
  }
}

const MARK = /^<!-- (specs|architecture|visuals)(?:: (\S+))? · check: ([0-9a-f]{12})(?: · pictures: ([0-9a-f ]+))? -->$/;

// When two people change the same place, git puts both versions into the file, between marks. Each version is read as a file of its own.
function versions(text) {
  const [ours, theirs] = [[], []];
  let side = '';
  for (const line of text.split('\n')) {
    const mark = line.match(/^([<|=>])\1{6}(?: |$)/)?.[1];
    if (mark) side = mark === '>' ? '' : mark;
    else {
      if (!side || side === '<') ours.push(line);
      if (!side || side === '=') theirs.push(line);
    }
  }
  return ours.length === theirs.length && ours.every((line, i) => line === theirs[i]) ? [ours] : [ours, theirs];
}

// The parts of CONFIRMED.md, one per title. A part with no `kind` cannot be read: somebody changed its lines.
function partsOf(text) {
  return versions(plain(text)).flatMap((lines) => {
    const parts = [];
    for (const line of lines) {
      const title = line.match(/^## (.+)$/)?.[1].trim();
      if (title) parts.push({ title, date: '', lines: [], raw: [] });
      const part = parts.at(-1);
      if (!part) continue;
      part.raw.push(line);
      const mark = !part.kind && line.match(MARK);
      if (mark) Object.assign(part, { kind: mark[1], id: mark[2] ?? null, check: mark[3], prints: mark[4]?.split(' ') ?? [] });
      else if (/^Confirmed: \d{4}-\d\d-\d\d$/.test(line)) part.date = line.slice(11);
      else if (line.startsWith('>')) part.lines.push(line.replace(/^> ?/, ''));
    }
    // Without the date it is not one of ours either.
    return parts.map((part) => (part.date ? part : { ...part, kind: undefined }));
  });
}

const fileOf = (root) => path.join(root, 'simplesdd', CONFIRMED);

// Reads CONFIRMED.md. The result has one entry per card, also for a card that is gone.
export function readConfirmed(root, items) {
  const found = partsOf(readExact(fileOf(root)) ?? '').filter((part) => part.kind);
  const now = new Map(items.map((item) => [item.key, item]));
  const entries = new Map();
  for (const one of found) {
    const key = keyOf(one);
    const other = entries.get(key);
    // Two people can confirm the same spec. The words that stand there now win, then the newest date.
    if (other && (other.check === now.get(key)?.check || (one.check !== now.get(key)?.check && other.date >= one.date))) continue;
    entries.set(key, one);
  }
  // A spec that got an ID, or a new one, is found by its title.
  for (const item of items) {
    if (entries.has(item.key)) continue;
    const [key, one] = [...entries].find(([k, e]) => e.kind === item.kind && e.title === item.title && !now.has(k)) ?? [];
    if (!one) continue;
    entries.delete(key);
    entries.set(item.key, { ...one, id: item.id });
  }
  return entries;
}

// What the page needs of an entry: the date, the check and the words.
export function wordsOf({ kind, title, date, check, prints, lines }) {
  if (kind === 'visuals') {
    const { body } = parseVisual(`# ${title}\n${lines.join('\n')}`);
    return { date, check, text: { kind, title, summary: '', chosen: [], details: shownText(body), prints } };
  }
  const at = lines.findIndex((line) => line.startsWith('### '));
  const [top, rest] = at < 0 ? [lines, []] : [lines.slice(0, at), lines.slice(at)];
  const [block] = parseSpecFile(['## x', ...top.map((line) => `> ${line}`), ...rest].join('\n')).blocks;
  return { date, check, text: { kind, title, summary: block.summary.join(' ').trim(), chosen: words(block.chosen), details: words(block.details) } };
}

// The state for the page: entries of cards that are there, and of cards that are gone.
export const stateOf = (entries) => [...entries].map(([key, entry]) => [key, wordsOf(entry)]);

// The new text of CONFIRMED.md, or null when nothing is confirmed.
function confirmedText(was, items, entries) {
  // The order of the project, not of the clicks: two people rarely change the same place in the file.
  const order = new Map(items.map((item, at) => [item.key, at]));
  const place = ([key]) => order.get(key) ?? items.length;
  const blocks = [...entries].sort((a, b) => place(a) - place(b)).map(([, { kind, id, title, date, check, prints, lines }]) => `
## ${title}
<!-- ${kind}${id ? `: ${id}` : ''} · check: ${check}${prints.length ? ` · pictures: ${prints.join(' ')}` : ''} -->

Confirmed: ${date}

${lines.map((line) => `> ${line}`.trimEnd()).join('\n')}
`);
  // A part that cannot be read stays, until its spec is confirmed again.
  const titles = new Set([...entries.values()].map((entry) => entry.title));
  const others = new Set(partsOf(was ?? '').filter((part) => !part.kind && !titles.has(part.title)).map((part) => `\n${part.raw.join('\n').trimEnd()}\n`));
  const text = [...blocks, ...others].join('');
  return text ? (HEAD + text).replaceAll('\n', was?.includes('\r\n') ? '\r\n' : '\n') : null;
}

// The text of a file with the line `Confirmed: 2026-12-27` above the words of this spec, topic or visual, or without it. Every other byte stays.
function withLine(raw, { kind, title }, date) {
  const parts = raw.split(/(\r\n?|\n)/); // a line, its line end, a line, its line end ...
  const find = () => {
    const text = plain(parts.join(''));
    return kind === 'visuals' ? parseVisual(text) : parseSpecFile(text).blocks.find((b) => b.title === title);
  };
  const block = find();
  if (!block?.firstLine || block.title !== title) return raw;
  const empty = (at) => at >= 0 && at < parts.length && !parts[at].trim();
  const eol = parts[1] ?? '\n';
  const lines = block.confirmedLines.map((line) => 2 * (line - 1));
  if (date && lines.length === 1 && lines[0] < 2 * (block.firstLine - 1)) parts[lines[0]] = `Confirmed: ${date}`;
  else {
    for (const at of lines.reverse()) parts.splice(at, empty(at - 2) && empty(at + 2) ? 4 : 2);
    if (date) {
      const at = 2 * (find().firstLine - 1);
      parts.splice(at, 0, ...(empty(at - 2) ? [] : ['', eol]), `Confirmed: ${date}`, eol, '', eol);
    }
  }
  return parts.join('');
}

// Saves what a click changed: the words in CONFIRMED.md and the lines in the specs. All of it, or nothing.
export function saveConfirmed(root, items, before, entries, save = (changes) => saveAll(root, changes)) {
  const was = readExact(fileOf(root));
  const files = new Map();
  for (const item of items) {
    const file = path.join(root, 'simplesdd', ...item.file.split('/'));
    if (!files.has(file)) files.set(file, { file, items: [] });
    files.get(file).items.push(item);
  }
  // A line can be missing or no longer true, for example after the agent took its change back. Each click puts all lines right.
  const change = ({ file, items: own }) => {
    const text = readExact(file);
    return { file, was: text, text: text && own.reduce((now, item) => withLine(now, item, entries.get(item.key)?.check === item.check ? entries.get(item.key).date : null), text) };
  };
  const clicked = ({ items: own }) => own.some(({ key }) => entries.get(key) !== before.get(key));
  const all = [...files.values()];
  save([{ file: fileOf(root), was, text: confirmedText(was, items, entries) }, ...all.filter(clicked).map(change)]);
  // The click itself is saved. A file that cannot be written now waits for the next one.
  for (const one of all.filter((file) => !clicked(file))) {
    try {
      const line = change(one);
      if (line.was !== line.text) save([line]);
    } catch {}
  }
}

export const entryOf = ({ kind, id, title, check, prints, lines }, date) => ({ kind, id, title, date, check, prints, lines });

// A line `Confirmed:` that is no longer true, for `check`: nobody read the words under it.
export function staleLines(root, data) {
  const items = cards(data);
  const entries = readConfirmed(root, items);
  const confirmed = [...data.features, ...(data.architecture ?? []), ...(data.visuals ?? [])].map((f) => f.confirmed);
  return items.filter((item, i) => confirmed[i] && entries.get(item.key)?.check !== item.check)
    .map((item) => ({ level: 'warning', where: item.file, text: `"${item.title}" has a line \`Confirmed:\`, but ${entries.has(item.key) ? 'its words changed after that' : 'the user did not confirm it in the dashboard'}. Delete this line. Only the dashboard writes it.` }));
}
