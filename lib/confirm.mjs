// The confirmations of the user stand beside the texts, in the same files, and nowhere else.
// A confirmed spec has the line `Confirmed: 2026-12-27 · 980c5f2cd8c0`: the day of the click and the check of the words.
// When the words change later, the check no longer fits: then the dashboard asks again.
import path from 'node:path';
import { createHash } from 'node:crypto';
import { changed, readExact } from './files.mjs';
import { PICTURE_LINE, parseSpecFile, parseVisual, plain, splitRow } from './parse.mjs';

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

// The words of a spec or a topic, and their check: it changes when the words change. It holds no parent, code path or model:
// moving a spec keeps its confirmation. A spec group shows only its summary, so only its summary counts.
export function wordsOf(kind, f, group) {
  const text = { kind, title: f.title, summary: f.summary.join(' ').trim(), chosen: group ? [] : words(f.chosen), details: group ? [] : words(f.details) };
  return { text, check: short(JSON.stringify([kind, f.title, text.summary, text.chosen, text.details])) };
}
// The same for a visual. The bytes of its pictures count too.
export function wordsOfVisual(v) {
  const prints = v.body.map((line) => line.match(PICTURE_LINE)?.[2]).filter((file) => v.pictures[file]).map((file) => short(v.pictures[file].data));
  const text = { kind: 'visuals', title: v.title, summary: '', chosen: [], details: shownText(v.body), prints };
  return { text, check: short(JSON.stringify(['visuals', v.title, text.details, prints])) };
}

// Everything that the user can confirm.
export function cards(data) {
  const { features, architecture = [], visuals = [] } = data;
  const groups = new Set(features.map((f) => f.parentIndex));
  const block = (kind, f, card, file, nth, group) => ({ key: keyOf({ kind, ...f }), kind, id: f.id, title: f.title, card, file, nth, confirmed: f.confirmed, ready: isReady(f), explains: [], ...wordsOf(kind, f, group) });
  const specs = features.map((f, i) => block('specs', f, `s-${i}`, `specs/${f.spec}`, features.slice(0, i).filter(({ spec }) => spec === f.spec).length, groups.has(i)));
  const topics = architecture.map((t, i) => block('architecture', t, `a-topic-${i}`, 'ARCHITECTURE.md', i));
  // Two texts with one title and no ID: `check` names them. Nobody knows which one a click means.
  for (const list of [specs, topics]) for (const one of list) one.ready &&= list.every((other) => other === one || other.key !== one.key);
  const seen = visuals.map((v, i) => {
    const targets = v.explains.map((link) => (link.kind === 'specs' ? specs : topics)[link.index]).filter((target, at) => target?.title === v.explains[at].title);
    return { key: keyOf({ kind: 'visuals', ...v }), kind: 'visuals', id: v.id, title: v.title, card: `v-${i}`, file: `visuals/${v.file}`, confirmed: v.confirmed,
      // A spec that cannot be confirmed yet holds back every visual that explains it.
      ready: Boolean(v.title && targets.length && targets.every((t) => t.ready)), explains: targets.map((t) => t.key),
      // What it explains is not in its check: each spec has its own, and the visual is confirmed only together with them.
      ...wordsOfVisual(v) };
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

// The confirmations as the files hold them: the day and the check of each.
export const readConfirmed = (items) => new Map(items.filter((item) => item.confirmed).map((item) => [item.key, item.confirmed]));

// The text of a file with these lines beside the title of one text: { Confirmed: '2026-12-27 · 980c5f2cd8c0' }. null takes a line out.
// `nth` is the place of the text in its file, from 0. A new line comes after the lines that stand there. Every other byte stays.
export function withLines(raw, { kind, title, nth = 0 }, values) {
  const visual = kind === 'visuals';
  const block = visual ? parseVisual(plain(raw)) : parseSpecFile(plain(raw)).blocks[nth];
  // The caller read the file a moment ago, and it has other texts by now.
  if (block?.title !== title) throw changed(`"${title}"`);
  const { facts, firstLine, idLine, line } = block;
  const eol = raw.match(/\r\n?|\n/)?.[0] ?? '\n';
  const open = !/[\r\n]$/.test(raw); // the last line has no line end
  const lines = (open ? raw + eol : raw).split(/(?<=\n|\r(?!\n))/);
  const blank = (at) => lines[at]?.trim() === '';

  const fresh = [];
  for (const [name, value] of Object.entries(values)) {
    const [first, ...more] = facts.filter((fact) => fact.name === name).map((fact) => fact.line - 1);
    if (value === null) more.push(first);
    else if (first === undefined) fresh.push(`${name}: ${value}${eol}`);
    else lines[first] = `${name}: ${value}${lines[first].match(/[\r\n]*$/)[0]}`;
    for (const at of more) if (at !== undefined) lines[at] = null;
  }
  const last = facts.filter((fact) => visual || !firstLine || fact.line < firstLine).at(-1)?.line;
  let at = last ?? idLine ?? line;
  if (!last) while (blank(at)) at++;
  // A line of the user can go on in the next ones.
  else if (!visual) while (lines[at]?.trim() && !/^(>|#{1,3} |\s*(<!--|```|~~~)|- \[[ xX]\] )/.test(lines[at])) at++;
  if (fresh.length && !last) {
    if (!blank(at - 1)) fresh.unshift(eol);
    if (at < lines.length && !blank(at)) fresh.push(eol);
  }
  lines.splice(at, 0, ...fresh);
  for (let i = lines.length - 1; i >= 0; i--) if (lines[i] === null) lines.splice(i, blank(i - 1) && blank(i + 1) ? 2 : 1);
  const text = lines.join('');
  return open ? text.replace(/(\r\n?|\n)$/, '') : text;
}

// New lines for several files. Each file is read once.
export function edits(root) {
  const files = new Map();
  return {
    write(item, values) {
      const file = path.join(root, 'simplesdd', ...item.file.split('/'));
      if (!files.has(file)) files.set(file, { file, was: readExact(file) });
      const one = files.get(file);
      // Somebody moved the file a moment ago.
      if (one.was === null) throw changed(item.file);
      one.text = withLines(one.text ?? one.was, item, values);
    },
    all: () => [...files.values()],
  };
}

// Saves what a click changed: the lines in the files of the texts. All of them, or none.
export function saveConfirmed(root, items, before, entries, save) {
  const { write, all } = edits(root);
  for (const item of items) {
    const entry = entries.get(item.key);
    if (entry !== before.get(item.key)) write(item, { Confirmed: entry ? `${entry.date} · ${entry.check}` : null });
  }
  save(all());
}
