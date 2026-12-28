// Brings the files of an older version to the format of today: the table of specs/INDEX.md and the dates of CONFIRMED.md go into the specs,
// and the specs that a text points to with "(see Title)" get a line `Related:`.
// What it cannot read stops it before anything is changed. So nothing is lost.
import path from 'node:path';
import { cards, edits } from './confirm.mjs';
import { readExact, saveAll } from './files.mjs';
import { brokenRows, fileOf, isNone, KNOWN, knownName, load, MOST_RELATED, noDashes, oldList, plain, pointedAt } from './parse.mjs';

const stop = (where, text) => { throw new Error(`${where}: ${text} Then run this command again.`); };

// The table with a row for each spec, or null.
function tableOf(text) {
  const table = oldList(text);
  const broken = table ? brokenRows(text, table)[0] : { line: 1, text: noDashes(text, 'spec') };
  if (broken?.text) stop(`specs/INDEX.md:${broken.line}`, broken.text);
  return table;
}

// The lines for a spec from its row: { Code: 'src/pay/' }. A line that stands beside the title already is newer than the row.
function linesOf(row, header, facts) {
  const lines = {};
  for (const [i, column] of header.entries()) {
    if (/^(feature|spec)$/i.test(column)) continue;
    // The characters that the name of a line can have. An older version wrote the day too: "Built", "2026-12-01 Fable 5.2 (high)".
    let name = knownName(column.replace(/^built$/i, 'Built by').replace(/[^\p{L}\p{M}\p{N} .'’&+#/()-]+/gu, ' ').replace(/^\P{L}+/u, '').slice(0, 40).trim());
    const value = name === 'Built by' ? row.values[i].replace(/^\d{4}-\d\d-\d\d\s+/, '') : row.values[i];
    // In a column of the user "no" is an answer.
    if (KNOWN.includes(name) ? isNone(value) || /^0 scenarios/.test(value) : /^[-–—]*$/.test(value)) continue;
    if (!name) stop(`specs/INDEX.md:${row.line}`, `"${value}" stands in a column without a name. Give the column a name.`);
    name = name[0].toUpperCase() + name.slice(1);
    if (!facts.some((fact) => fact.name === name)) lines[name] = lines[name] ? `${lines[name]}; ${value}` : value;
  }
  return lines;
}

// The parts of CONFIRMED.md: "## Cart", "<!-- specs: cart · check: dbc328c0026a -->", "Confirmed: 2026-12-18" and the words that the user confirmed.
function confirmationsOf(text) {
  if (/^(<{7}|>{7}) /m.test(text)) stop('CONFIRMED.md', 'Git left a merge conflict in this file. Keep both sides and remove the marks.');
  return text.split(/^(?=## )/m).filter((part) => part.startsWith('## ')).map((part) => {
    const title = part.match(/^## (.*)/)[1].trim();
    const [, kind, id, check] = part.match(/^<!-- (specs|architecture|visuals)(?:: (\S+))? · check: ([0-9a-f]{12})\b.*-->\s*$/m) ?? [];
    const date = part.match(/^Confirmed: (\d{4}-\d\d-\d\d)\s*$/m)?.[1];
    if (!check || !date) stop('CONFIRMED.md', `The part "${title}" lost its date or its check. Delete this part.`);
    return { title, kind, id, check, date, words: part.match(/^>.*/gm)?.join('\n') ?? '' };
  });
}

// The new text of INDEX.md: the words of the template, the files in the order of the rows, and what the user wrote there.
function listOf(text, table, template) {
  const lines = text.split('\n');
  const own = [...lines.slice(0, table.line - 1), '', ...lines.slice(table.end)].map((line) => (/^(One row per |`Built by` is )/.test(line) ? '' : line)).join('\n').trimStart().replace(/^# .*/, '');
  const files = new Set(table.rows.map((row) => `- ${fileOf(row.spec)}`));
  return `${[template, [...files].join('\n'), ...own.split(/\n{2,}/)].map((part) => part.trim()).filter(Boolean).join('\n\n')}\n`;
}

// The line `Related:` for each spec that has none, by its place in the list. Two specs need it only once.
function relationsOf({ features }, pointed) {
  const groups = new Set(features.map((f) => f.parentIndex));
  const lines = new Map();
  for (const [i, all] of pointed.entries()) {
    const others = all.filter((to) => !lines.get(to)?.includes(i)).slice(0, MOST_RELATED);
    if (others.length && !groups.has(i) && !features[i].facts.some(({ name }) => name === 'Related')) lines.set(i, others);
  }
  return new Map([...lines].map(([i, others]) => [i, others.map((to) => features[to].title).join(', ')]));
}

// Changes all files or none. `relate` is true for a version that had no line `Related:`.
// Returns the names of the changed files, whether specs got that line, and the confirmations of texts that changed since then, with their old words.
export function migrate(root, template, relate = false) {
  const [index, confirmed] = ['specs/INDEX.md', 'CONFIRMED.md'].map((name) => { const file = path.join(root, 'simplesdd', name); return { file, was: readExact(file) }; });
  const table = tableOf(plain(index.was ?? ''));
  const older = table || confirmed.was !== null;
  if (!older && !relate) return { files: [], changed: [], related: false };

  const data = load(root);
  const related = relate ? relationsOf(data, pointedAt(data)) : new Map();
  const items = cards(data);
  const { write, all } = edits(root);
  const lines = new Map();
  for (const row of table?.rows ?? []) {
    const at = data.features.findIndex((f) => f.title === row.feature && f.spec === fileOf(row.spec));
    if (at < 0) stop(`specs/INDEX.md:${row.line}`, `specs/${fileOf(row.spec)} has no spec with the title "${row.feature}". Correct the row or delete it.`);
    if (lines.has(items[at])) stop(`specs/INDEX.md:${row.line}`, `Two rows are named "${row.feature}". Delete one.`);
    lines.set(items[at], linesOf(row, table.header, data.features[at].facts));
  }

  const old = confirmationsOf(plain(confirmed.was ?? ''));
  const changed = [];
  for (const [at, item] of items.entries()) {
    const relation = related.has(at) && { Related: related.get(at) };
    if (!older) {
      // The confirmation stays the last line.
      if (relation) write(item, { Confirmed: null });
      if (relation) write(item, { ...relation, ...(item.confirmed && { Confirmed: `${item.confirmed.date} · ${item.confirmed.check}` }) });
      continue;
    }
    const mine = old.filter((one) => one.kind === item.kind);
    const same = mine.filter((one) => item.id && one.id === item.id);
    // A spec with a new ID is found by its title.
    const found = same.length ? same : mine.filter((one) => one.title === item.title && !(one.id && items.some(({ kind, id }) => kind === one.kind && id === one.id)));
    // Two people confirmed the same spec: the words that stand there now win, then the newest day.
    const [entry] = [...(item.confirmed ? [item.confirmed] : []), ...found].sort((a, b) => (b.check === item.check) - (a.check === item.check) || b.date.localeCompare(a.date));
    if (entry?.words && entry.check !== item.check) changed.push(entry);
    // The line of the older version holds only the date. The new one comes after all other lines.
    write(item, { Confirmed: null });
    write(item, { ...relation, ...lines.get(item), ...(entry && { Confirmed: `${entry.date} · ${entry.check}` }) });
  }
  index.text = table ? listOf(plain(index.was), table, template).replaceAll('\n', index.was.includes('\r\n') ? '\r\n' : '\n') : index.was;
  const files = saveAll(root, [...all(), index, { ...confirmed, text: null }]);
  return { files: files.map(([file]) => path.relative(path.join(root, 'simplesdd'), file).split(path.sep).join('/')), changed, related: related.size > 0 };
}
