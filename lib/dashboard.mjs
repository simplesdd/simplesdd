// Builds the dashboard: one HTML page with no outside files.
// Every text from the Markdown files is escaped before it goes into the page.
import { cards, isDashes, isReady, isRow, rowText, toggle } from './confirm.mjs';
import { map, mapHtml } from './map.mjs';
import { PICTURE_LINE, pointers, splitRow } from './parse.mjs';
import { review } from './review.mjs';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Inline Markdown that specs use: `code` and **bold**.
// A code span wins over bold: `src/**` keeps its stars. Bold may hold code spans.
const codeSpans = (s) => s.replace(/`([^`]+)`/g, '<code>$1</code>');
const md = (s) => esc(s).replace(/`[^`]+`|\*\*((?:`[^`]+`|[^*`])+)\*\*/g, (m, bold) => (bold === undefined ? codeSpans(m) : `<strong>${codeSpans(bold)}</strong>`));

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// "keep the limit?" gets a capital letter. "e2e finding" and "iOS only?" stay as written.
const capital = (s) => (/^[a-z]+([\s,.?!:]|$)/.test(s) ? s.charAt(0).toUpperCase() + s.slice(1) : s);

// "shopper → shop → payment company": when every line is such a chain, the page draws boxes with arrows between them.
function chainHtml(lines) {
  const rows = lines.filter((line) => line.trim()).map((line) => line.split(/\s*→\s*/));
  if (!rows.length || rows.some((row) => row.length < 2 || row.some((part) => !part.trim()) || /^\s/.test(row[0]))) return `<pre>${esc(lines.join('\n'))}</pre>`;
  return `<div class="chain">${rows.map((row) => `<p>${row.map((part, i) => (i ? `<em><i>→</i><span>${md(part.trim())}</span></em>` : `<span>${md(part.trim())}</span>`)).join('')}</p>`).join('')}</div>`;
}

// "(see Closing time)" becomes a link to that card. A mouse on the link shows the summary of the card.
// It works on the finished HTML and leaves the tags and code alone: no revision and no saved text changes.
function linker(data) {
  const { title, see } = pointers(data, esc);
  const links = new Map([['v', data.visuals], ['a-topic', data.architecture], ['s', data.features]].flatMap(([id, list = []]) => list.map((card, i) => [esc(card.title), `href="#${id}-${i}" title="${esc((card.summary ?? []).join(' ').trim())}"`])));
  const titles = new RegExp(title, 'gu');
  // From the word "see" to the end of the sentence or the bracket: it can name several titles.
  const pointer = new RegExp(`<code>[^<]*</code>|<[^>]*>|${see}(?:${title}|[^.()<]|\\.(?=[^\\s<]))*`, 'gu');
  return (html) => (links.size ? html.replace(pointer, (found) => (found[0] === '<' ? found : found.replace(titles, (name) => `<a class="see" ${links.get(name)}>${name}</a>`))) : html);
}

// A mark at the start of a cell says yes or no, also with a word after it.
function tableHtml(lines) {
  const cell = (tag, text) => {
    const mark = /^(?:([✓✔])|[-–—✗✕✖])(?=\s|$)/.exec(text);
    const kind = mark ? ` class="${mark[1] ? 'yes' : 'no'}"` : '';
    const words = mark && text.slice(mark[0].length);
    if (words) return `<${tag}><span${kind}>${mark[0]}</span>${md(words)}</${tag}>`;
    return `<${tag}${text ? kind : ' class="no"'}>${md(text)}</${tag}>`;
  };
  const [head, , ...rows] = lines.map(splitRow);
  return `<div class="table"><table><thead><tr data-row="${esc(rowText(head))}">${head.map((text) => cell('th', text)).join('')}</tr></thead><tbody>${rows.map((row) => `<tr data-row="${esc(rowText(row))}">${row.map((text, i) => cell(i ? 'td' : 'th', text)).join('')}</tr>`).join('')}</tbody></table></div>`;
}

// Pictures on lines right under each other are one animation. The last one shows everything, so it stands there until the reader presses Play.
function picturesHtml(found) {
  const last = found.length - 1;
  const image = ({ alt, type, data }, i) => `<img src="data:${type};base64,${data}" alt="${esc(alt)}"${i < last ? ' hidden' : ''}>`;
  return `<figure${last ? ' class="steps"' : ''}>${found.map(image).join('')}${last ? `<figcaption>${esc(found[last].alt)}</figcaption><button><span>Play</span> <small>${Math.round(last * 2.5)} s</small></button>` : ''}</figure>`;
}

// A visual shows its tables, chains, pictures and lists in the order of its file.
function showHtml({ body, pictures }) {
  const out = [];
  let text = [];
  let fence = false;
  const flush = () => {
    out.push(detailsHtml(text));
    text = [];
  };
  for (let i = 0; i < body.length; i++) {
    if (/^\s*(```|~~~)/.test(body[i])) fence = !fence;
    let end = i;
    if (!fence && isRow(body[i]) && isDashes(body[i + 1])) {
      while (isRow(body[end])) end++;
      flush();
      out.push(tableHtml(body.slice(i, end)));
    } else if (!fence && PICTURE_LINE.test(body[i])) {
      while (PICTURE_LINE.test(body[end] ?? '')) end++;
      const found = body.slice(i, end).map((line) => line.match(PICTURE_LINE)).filter(([, , file]) => pictures[file]).map(([, alt, file]) => ({ alt, ...pictures[file] }));
      flush();
      if (found.length) out.push(picturesHtml(found));
    }
    if (end > i) i = end - 1;
    else text.push(body[i]);
  }
  flush();
  return out.join('');
}

function detailsHtml(lines) {
  const out = [];
  let list = '';
  let fence = null;
  const close = () => {
    if (list) out.push(`</${list}>`);
    list = '';
  };
  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) {
      if (fence === null) {
        close();
        fence = [];
      } else {
        out.push(chainHtml(fence));
        fence = null;
      }
      continue;
    }
    if (fence !== null) {
      fence.push(line);
      continue;
    }
    const item = line.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
    if (item) {
      const sub = item[1].length >= 2;
      // Steps keep their numbers. A point under a step stays in the list of that step.
      const kind = /\d/.test(item[2]) ? 'ol' : 'ul';
      if (!list || (kind !== list && !sub)) {
        close();
        out.push(kind === 'ol' ? `<ol start="${parseInt(item[2], 10)}">` : '<ul>');
        list = kind;
      }
      // An indented step writes its own number: the list around it counts other lines.
      out.push(!sub ? `<li>${md(item[3])}</li>` : kind === 'ol' ? `<li class="sub step">${item[2]} ${md(item[3])}</li>` : `<li class="sub">${md(item[3])}</li>`);
    } else if (line.trim() === '') {
      close();
    } else {
      close();
      out.push(`<p>${md(line.trim())}</p>`);
    }
  }
  if (fence !== null) out.push(`<pre>${esc(fence.join('\n'))}</pre>`);
  close();
  return out.join('');
}

const MARK = `<svg viewBox="0 0 24 24" width="38" height="38" aria-hidden="true">
        <circle cx="12" cy="12" r="11"/>
          <path class="tick" d="M6.8 12.2l3.4 3.5 7.2-7.5" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
          <path class="again" d="M18 10a6.3 6.3 0 1 0 .1 4M18 5.7V10h-4.3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`;
// On the map a question mark stands for a spec that waits for an answer or for the rest of its text.
const ASK = MARK.replace(/<path[^]*<\/svg>/, '<path class="ask" d="M9 9.6a3.1 3.1 0 1 1 4.6 2.7c-1 .6-1.6 1.1-1.6 2.3M12 17.6v.1" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>');
const confirmHtml = (what) => `<button class="confirm" aria-label="Confirm ${esc(what)}" aria-pressed="false" title="Confirm ${esc(what)}">
      <span class="who"></span>
      ${MARK}
    </button>`;

// What the page needs to know of a card. The words stay apart from the check, so a reader can compare them after an edit.
const cardHtml = ({ key, check, text, explains }, all) => ` data-key="${esc(key)}" data-check="${check}" data-text="${esc(JSON.stringify(text))}"${explains.length ? ` data-explains="${explains.map((k) => all.get(k).card).join(' ')}"` : ''}`;

// The card of a spec links to the visuals that explain it.
const FRAME = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M2 3h12v10H2zM2 11l4-4 3 3 2-2 3 3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
const seenHtml = (seen) => seen.map(({ title, index }) => `<a class="seen" href="#v-${index}">${FRAME}${esc(title)}</a>`).join('');

// The switch above the specs. The pressed button names the view that is open.
const VIEW = `<div id="view" role="group" aria-label="View"><button aria-pressed="true"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M2.5 4h11M2.5 8h11M2.5 12h11" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>List</button><button aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4.4 4.3l7.8 2.4-5.4 5.5z" fill="none" stroke="currentColor" stroke-width="1.3"/><g fill="currentColor"><circle cx="4.4" cy="4.3" r="2.6"/><circle cx="12.2" cy="6.7" r="2"/><circle cx="6.8" cy="12.2" r="2"/></g></svg>Map</button></div>`;

// One visual explains several specs and topics. A confirmation of the visual confirms them too, as they stand now.
function visualHtml(visual, index, item, all, data) {
  const { title, explains } = visual;
  const targets = explains.map((link) => ({ ...link, spec: data[link.kind === 'specs' ? 'features' : 'architecture'][link.index], card: link.kind === 'specs' ? `s-${link.index}` : `a-topic-${link.index}` })).filter(({ spec, title: name }) => spec?.title === name);
  const chosen = targets.filter(({ spec }) => spec.chosen?.length);
  // A spec that cannot be confirmed yet holds back every visual that explains it.
  const waiting = targets.filter(({ spec }) => !isReady(spec));
  const count = chosen.reduce((sum, { spec }) => sum + spec.chosen.filter((line) => /^(?:[-*+]|\d+\.) \S/.test(line)).length, 0);
  return `<article id="v-${index}"${cardHtml(item, all)} class="visual" aria-labelledby="name-v-${index}">
    <div class="head"><span class="title" id="name-v-${index}">${esc(title)}</span></div>
    <div class="show">${showHtml(visual)}</div>
    <ul class="explains"><li>Confirms</li>${targets.map((t) => `<li data-card="${t.card}"><a href="#${t.card}">${MARK}${esc(t.title)}</a></li>`).join('')}</ul>${count ? `
    <details class="files" open><summary>Chosen by the agent · ${count}</summary>${chosen.map(({ title: name, spec }) => `<b>${esc(name)}</b>${detailsHtml(spec.chosen)}`).join('')}</details>` : ''}
    ${waiting.length ? `<aside>${waiting.map((t) => `<p>${esc(t.title)} · ${t.spec.question ? md(t.spec.questions.map(capital).join(' ')) : 'Incomplete. Ask your agent to finish it.'}</p>`).join('')}</aside>` : item.ready ? confirmHtml(`${title} and what it explains`) : ''}
  </article>`;
}

// `kids` is the number of specs directly under this one: a spec group has some, a spec item has none.
function specHtml(f, index, item, kids, seen = []) {
  const topic = item.kind === 'architecture';
  const group = kids > 0;
  const summary = f.summary.join(' ').trim();
  const details = group ? [] : f.details;
  // What the agent chose stands on the card, so the reader sees it before a confirmation.
  const chosen = group ? [] : (f.chosen ?? []);
  const questions = f.questions.map(q => `<p class="box open">${md(capital(q))}</p>`).join('');
  const code = f.code && f.code !== '-' ? ` · ${md(f.code)}` : '';
  const test = f.e2eTest ? ` · ${md(f.e2eTest)}` : '';
  // Who built it and whether a test covers it. A spec group shows neither: its spec items do.
  const effort = f.builtBy?.effort && f.builtBy.effort !== '?' ? ` · ${esc(f.builtBy.effort)} effort` : '';
  const by = f.builtBy ? `<span>Built by <b>${esc(f.builtBy.model)}</b>${effort}</span>` : '';
  const e2e = f.e2eTest ? `<span class="e2e on" title="${esc(f.e2eTest)}">✓ E2E</span>` : '<span class="e2e">No E2E</span>';
  // The title of a spec group is a button: it folds the spec items under the group.
  // The name of the file stands beside a spec item only when it says more than its title and its group.
  const title = `<span class="title" id="name-${index}">${esc(f.title)}</span>`;
  const label = group ? `<span class="count">${plural(kids, 'spec')}</span>` : topic || [f.parent, f.title].includes(f.area) ? '' : `<span class="area">${esc(f.area)}</span>`;
  const head = `${group ? `<button class="fold" aria-expanded="true" aria-controls="kids-${index}">${title}</button>` : title}${label}
        <span class="teaser">${md(summary) || 'No summary yet.'}</span>${chosen.length ? `
        <div class="chosen"><b>Chosen by the agent</b>${detailsHtml(chosen)}</div>` : ''}${group || topic ? (seen.length ? `
        <span class="meta">${seenHtml(seen)}</span>` : '') : `
        <span class="meta">${by}${e2e}${seenHtml(seen)}</span>`}`;
  return `<article id="${item.card}"${cardHtml(item)} aria-labelledby="name-${index}">
    ${group ? `<div class="head">
        ${head}
      </div>` : `<details class="spec">
      <summary>
        ${head}
      </summary>
      <div class="body">${detailsHtml(details)}
        <details class="files"><summary>Files</summary>${topic ? 'ARCHITECTURE.md' : `specs/${esc(f.spec)}${code}${test}`}</details>
      </div>
    </details>`}
    ${item.ready ? confirmHtml(f.title) : `<aside>${questions || (topic ? 'Topic' : 'Spec') + ' incomplete. Ask your agent to finish it.'}</aside>`}
  </article>`;
}

// Which specs stand directly under which. The parser detaches invalid links. Index order stays within each branch.
function family(features) {
  const children = features.map(() => []);
  const roots = [];
  features.forEach((f, index) => (children[f.parentIndex] ?? roots).push(index));
  return { children, roots };
}

function treeHtml(features, items, { children, roots }, seen) {
  function branch(indices, id) {
    return `<ul class="tree"${id ? ` id="${id}"` : ''}>${indices.map(i => {
      const kids = children[i].length;
      return `<li>${specHtml(features[i], i, items[i], kids, seen(i))}${kids ? branch(children[i], `kids-${i}`) : ''}</li>`;
    }).join('\n')}</ul>`;
  }
  return branch(roots);
}

// The row above the tabs: how many specs you confirmed, how many spec items an end-to-end test covers,
// and which models built the spec items. The last one reads like the language bar of a repository.
function statsHtml(features, { children }) {
  const share = (n, of) => `${Math.round((100 * n) / of)}%`;
  const confirmed = `<div class="stat"><i class="ring" id="ring" aria-hidden="true"></i><span aria-live="polite"><b id="confirmed">0</b> of ${plural(features.length, 'spec')} confirmed</span></div>`;
  const items = features.filter((f, i) => children[i].length === 0);
  if (!items.length) return confirmed;
  const covered = items.filter((f) => f.e2eTest).length;
  const e2e = `<div class="stat"><i class="ring" style="--part:${share(covered, items.length)}" aria-hidden="true"></i><span><b>${covered}</b> of ${items.length} with E2E</span></div>`;
  const tally = new Map();
  for (const f of items) {
    const model = f.builtBy?.model && f.builtBy.model !== '?' ? f.builtBy.model : '';
    tally.set(model, (tally.get(model) ?? 0) + 1);
  }
  // The most used model first. Five get a colour of their own.
  const named = [...tally].filter(([model]) => model).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  if (!named.length) return confirmed + e2e;
  const parts = named.slice(0, 5).map(([name, count], i) => ({ name, count, color: `var(--m${i + 1})` }));
  const rest = named.slice(5).reduce((sum, [, count]) => sum + count, 0);
  if (rest) parts.push({ name: 'Other', count: rest, color: 'var(--m0)' });
  if (tally.get('')) parts.push({ name: 'Not recorded', count: tally.get(''), color: 'var(--line)' });
  const models = `<div class="stat models">
    <div class="bar" aria-hidden="true">${parts.map((p) => `<i style="flex:${p.count};background:${p.color}"></i>`).join('')}</div>
    <ul><li>Built by</li>${parts.map((p) => `<li title="${plural(p.count, 'spec')}"><i style="background:${p.color}" aria-hidden="true"></i><b>${esc(p.name)}</b> ${share(p.count, items.length)}</li>`).join('')}</ul>
  </div>`;
  return confirmed + e2e + models;
}

const icon = (path) => `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${path}"/></svg>`;
const PAPER = icon('M3.5 1.5h5.6l3.4 3.4v9.6h-9zM9 1.7v3.4h3.3');
const PENCIL = icon('M2.5 13.5l.7-3.2 7.8-7.8 2.5 2.5-7.8 7.8zM9.4 4.1l2.5 2.5');
const BIN = icon('M2.5 4.2h11M6 4V2.3h4V4M4 4.4l.6 9.1h6.8l.6-9.1M6.7 7v4M9.3 7v4');

// `example` is the name to show for a project from examples/: "Pet Store". `entries` are the confirmations from the files.
// With a `token` the page belongs to lib/server.mjs, and a click is saved in the files. Without one it is a copy: a click lasts until you close it.
export function render(data, { example = '', entries = [], token = '', project = '', since = '' } = {}) {
  const { features, rules, problems, architecture = [], visuals = [], constitutionDetails } = data;
  const total = features.length;
  const tree = family(features);
  const items = cards(data);
  const all = new Map(items.map((item) => [item.key, item]));
  const topicItems = items.slice(total);
  const visualItems = topicItems.slice(architecture.length);
  // The visuals that explain one spec or one topic.
  const seenIn = (kind) => (index) => visuals.flatMap((v, i) => (v.explains.some((l) => l.kind === kind && l.index === index) ? [{ title: v.title, index: i }] : []));
  const explained = new Set(visuals.flatMap((v) => v.explains.filter((l) => l.kind === 'specs').map((l) => l.index))).size;
  const name = esc(example || data.name);
  const linked = linker(data);
  const ruleItems = rules.map((r) => `<li data-n="${r.n}" data-words="${esc(r.words)}"><b>${r.n}</b><span>${r.title ? `<strong>${esc(r.title)}.</strong> ` : ''}${md(r.text)}</span><div class="tools"><button data-rule="edit" aria-label="Edit rule ${r.n}" title="Edit">${PENCIL}</button><button data-rule="remove" aria-label="Remove rule ${r.n}" title="Remove">${BIN}</button></div></li>`).join('');
  // Data for the script of the page. "<" could end the script.
  const json = (value) => JSON.stringify(value).replace(/</g, '\\u003c');

  const errors = problems.filter((p) => p.level === 'error');
  const warnings = problems.filter((p) => p.level !== 'error');
  const problemList = (list) => `<ul class="problems">${list.map((p) => `<li><code>${esc(p.where)}</code> ${md(p.text)}</li>`).join('')}</ul>`;
  const format = `<p>Ask your agent to run <code>npx @simplesdd/cli check</code> and fix what it finds.</p>${errors.length ? `<h3>${plural(errors.length, 'problem')}</h3>${problemList(errors)}` : ''}${warnings.length ? `<h3>${plural(warnings.length, 'warning')}</h3>${problemList(warnings)}` : ''}`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${name} · SimpleSDD</title>
<style>
html{scrollbar-gutter:stable}
:root{color-scheme:light;--bg:#f6f8f8;--card:white;--ink:#132e32;--muted:#55666d;--line:#dce4e5;--guide:#c7d4d7;--good:#087354;--mint:#e2f5ee;--brand:#3353c5;--amber:#914407;--tick:#687078;--disc:#edf0f1;--sun:#ffdf8e;--m1:#3f5fd0;--m2:#8b5cf6;--m3:#d97706;--m4:#d6457a;--m5:#0e9aa7;--m0:#8a979b}
@media(prefers-color-scheme:dark){:root{color-scheme:dark;--bg:#101819;--card:#192526;--ink:#edf8f7;--muted:#aec2c3;--line:#344546;--guide:#456061;--good:#79e3bc;--mint:#153f35;--brand:#a7bcff;--amber:#fed192;--tick:#bcc0c3;--disc:#303839;--sun:#6b5320;--m1:#8fa6ff;--m2:#b79bff;--m3:#f2a93b;--m4:#f07aa5;--m5:#4fc7d3;--m0:#6f8083}}
*{box-sizing:border-box}
body{margin:0;color:var(--ink);background:var(--bg);font:16px/1.5 system-ui,sans-serif;overflow-wrap:anywhere}
main{max-width:980px;padding:27px 32px;margin:auto}
header,.brand,.stat{display:flex;align-items:center;gap:12px}
header{justify-content:space-between}
header,#note,.files{font-size:14px;color:var(--muted)}
.brand{font-size:17px;font-weight:700;letter-spacing:-.4px;color:var(--ink);gap:8px}
.brand :last-child{margin-left:-3px;font-weight:400;color:var(--muted)}
.logo{background:#087354;color:white;border-radius:7px;display:grid;place-items:center;width:26px;height:26px}
h1{font-size:36px;line-height:1.15;letter-spacing:-1.3px;margin:20px 0 14px}
.stats{display:flex;flex-wrap:wrap;align-items:center;gap:14px 34px;margin:18px 0;font-weight:600;font-variant-numeric:tabular-nums}
.stat{gap:10px}
.ring{flex:none;width:37px;height:37px;border-radius:50%;background:conic-gradient(var(--good) var(--part,0%),var(--line) 0);display:grid;place-items:center}
.ring:after{content:'';width:26px;height:26px;border-radius:50%;background:var(--bg)}
.models{display:block;flex:1 1 280px;min-width:0}
.bar{display:flex;gap:2px;height:8px;border-radius:5px;overflow:hidden;margin-bottom:7px}
.bar i{min-width:5px}
.models ul{list-style:none;display:flex;flex-wrap:wrap;gap:2px 16px;margin:0;padding:0;font-size:13px;font-weight:500;color:var(--muted)}
.models li{display:flex;align-items:center;gap:6px}
.models li i{width:8px;height:8px;border-radius:50%}
.models b{font-weight:600;color:var(--ink)}
.tabs{display:flex;gap:4px;border-bottom:1px solid var(--line);margin-bottom:4px}
.tabs button{font:600 15px system-ui;color:var(--muted);background:none;border:0;border-bottom:3px solid transparent;border-radius:8px 8px 0 0;padding:8px 14px;margin-bottom:-1px}
.tabs button:hover{color:var(--ink)}
.tabs [aria-selected=true]{color:var(--ink);border-bottom-color:var(--good)}
.rules{list-style:none;padding:0;margin:12px 0 0}
.rules li{display:flex;flex-wrap:wrap;gap:0 14px;align-items:baseline;border:1px solid var(--line);border-radius:14px;background:var(--card);padding:14px 20px;margin-bottom:10px}
.rules li>b{color:var(--good);font-variant-numeric:tabular-nums}
.rules li>span{flex:1;min-width:0}
.paper svg,.tools svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.4;stroke-linejoin:round;stroke-linecap:round}
.guide .paper{display:flex;align-items:center;gap:6px;margin-bottom:10px;font:14px ui-monospace,Consolas,monospace}
.tools{display:flex;align-self:flex-start;margin:-4px -8px -4px 0}
.tools button{display:grid;place-items:center;width:34px;height:32px;padding:0;border:0;border-radius:8px;background:none;color:var(--muted)}
.tools button:hover{color:var(--brand);background:var(--disc)}
#add-rule{width:100%;padding:12px;border:1.5px dashed var(--tick);border-radius:14px;background:none;font:600 15px system-ui;color:var(--brand)}
#add-rule:hover{background:var(--disc)}
#edit{flex:1 0 100%;padding:12px 0 2px}
#edit textarea{display:block;width:100%;min-height:76px;padding:10px 12px;border:1px solid var(--tick);border-radius:10px;background:var(--bg);color:var(--ink);font:inherit;resize:vertical;field-sizing:content}
#edit textarea[hidden],#edit p:empty{display:none}
#edit textarea:focus{outline:2px solid var(--brand);outline-offset:0;border-color:transparent}
#edit p{margin:8px 0 0}
#edit .wrong{color:var(--amber)}
#edit button{margin:10px 8px 0 0;padding:7px 16px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink);font:600 14px system-ui}
#edit .save{border-color:transparent;background:#087354;color:white}
.rules+div #edit,#add-rule+#edit{border:1px solid var(--line);border-radius:14px;background:var(--card);padding:14px 20px}
.guide{margin:16px 0 4px;color:var(--muted)}
.guide b{color:var(--ink)}
.guide p{margin:4px 0;text-wrap:pretty}
.guide a{color:var(--brand);font-weight:600}
.topics{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;margin-top:12px}
.again{display:none}
.new .who{color:var(--ink)}
.changed,#peek:has(.changed){background:#fff8dc}
.changed{border-color:var(--amber)}
.changed>button .tick{display:none}
.changed>button .again{display:block}
.changed>button svg{color:var(--amber);fill:transparent;opacity:1}
.changed .who{color:var(--amber)}
.diff{margin:0 20px 16px 46px;font-size:15px}
.diff summary,.removed summary{font-weight:600;color:var(--amber)}
.diff p,.removed p{white-space:pre-wrap;margin:6px 0}
.diff ins{color:var(--good);background:var(--mint);font-weight:600}
.diff del,.was{color:#982b35;background:#fce1df}
.was+*,td:has(.was),th:has(.was){font-weight:600}
.diff .edit{display:inline-block}
.removed{margin-top:12px;border:1px dashed var(--amber);padding:12px 18px;border-radius:14px}
.removed button{font:inherit;background:var(--card);border:1px solid var(--line);border-radius:8px;color:var(--ink);padding:5px 12px}
.jump{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:14px;margin:12px 0 0}
.jump a{color:var(--brand)}
@media(prefers-color-scheme:dark){.changed,#peek:has(.changed){background:#332c19}.diff del,.was{background:#5b2b30;color:#ffd9de}}
.tree{list-style:none;padding:0;margin:0;--step:42px}
.tree li{position:relative;padding-top:12px}
.tree .tree{padding-left:var(--step)}
.tree .tree>li:before,.tree .tree>li:not(:last-child):after{content:'';position:absolute;left:calc(var(--step) / -2);border-left:2px solid var(--guide)}
.tree .tree>li:before{top:0;width:calc(var(--step) / 2);height:44px;border-bottom:2px solid var(--guide);border-bottom-left-radius:11px}
.tree .tree>li:not(:last-child):after{top:30px;bottom:0}
.tree .tree .tree .tree{--step:20px}
.tree .tree .tree .tree .tree .tree{--step:0px}
article{position:relative;border:1px solid var(--line);border-radius:16px;background:var(--card);box-shadow:0 2px 3px #142b3504;scroll-margin-top:16px}
summary,button{cursor:pointer}
summary:focus-visible,button:focus-visible{outline:3px solid var(--brand);outline-offset:3px}
summary::marker{color:var(--muted)}
.spec>summary{list-style:none;position:relative;padding:16px 138px 17px 46px;border-radius:16px}
.head{padding:16px 138px 17px 46px}
.fold{font:inherit;letter-spacing:inherit;color:inherit;text-align:left;background:none;border:0;border-radius:6px;padding:0}
.spec>summary::-webkit-details-marker{display:none}
.spec>summary:before,.fold:before{content:'';position:absolute;left:21px;top:27px;width:7px;height:7px;border:solid var(--muted);border-width:0 2px 2px 0;transform:rotate(-45deg)}
.spec[open]>summary:before,.fold[aria-expanded=true]:before{transform:rotate(45deg);top:25px}
.title{font-size:19px;font-weight:660;letter-spacing:-.4px}
.spec>summary:hover .title,.fold:hover .title,.files summary:hover{color:var(--brand)}
.area,.count{display:inline-block;margin-left:7px;vertical-align:2px;font-size:13px;font-weight:500;color:var(--muted)}
.teaser{display:block;color:var(--muted);margin-top:4px}
.chosen{margin-top:10px}
.chosen b{font-size:13px;font-weight:600;color:var(--muted)}
.chosen p,.chosen ul,.chosen ol{margin:2px 0 0}
.chosen ul{padding-left:19px;list-style:disc}
.chosen li{padding-top:0;margin-bottom:2px}
.chosen .sub{margin-left:18px}
.meta{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin-top:10px;font-size:13px;color:var(--muted)}
.meta b{font-weight:600;color:var(--ink)}
.e2e{border:1px solid var(--line);border-radius:6px;padding:1px 8px;font-weight:600}
.e2e.on{border-color:transparent;background:var(--mint);color:var(--good)}
.body{margin:0 26px 18px 46px;padding:1px 0 0 16px;border-left:3px solid var(--line)}
.body p,.body ul,.body ol,aside p{margin:0 0 8px}
.body ul{padding-left:19px;list-style:disc}
.chosen ol,.body ol{padding-left:22px}
ol>.sub{list-style:disc;counter-increment:list-item 0}
ul>.step,ol>.step{list-style:none}
.body li{padding-top:0;margin-bottom:4px}
.body .sub{margin-left:18px}
.chain p{display:flex;flex-wrap:wrap;align-items:center;gap:6px 9px;margin:0 0 9px}
.chain em{display:flex;align-items:center;gap:9px;font-style:normal;min-width:0}
.chain span{border:1px solid var(--guide);border-radius:9px;background:var(--card);color:var(--ink);padding:4px 11px}
.chain i{font-style:normal;color:var(--muted)}
.seen{display:inline-flex;align-items:center;gap:5px;color:var(--brand);font-weight:600;text-decoration:none}
.see{color:var(--brand);text-decoration:none}
.see:hover,.seen:hover,.explains a:hover{text-decoration:underline}
.visual{padding:0 22px 18px}
.visual .head{padding:16px 121px 12px 0}
.visual>button{right:18px}
.show>*{margin:0 0 12px}
.show ul,.show ol{padding-left:22px}
.show .chain span{padding:9px 15px}
.table{overflow-x:auto;overflow-wrap:normal}
table{border-collapse:collapse;width:100%}
.table th,.table td{text-align:left;vertical-align:top;padding:9px 12px;border-bottom:1px solid var(--line)}
.table tr>:first-child{padding-left:0}
.table thead th{color:var(--muted);font-size:14px}
.table tbody th{font-weight:600}
.table .yes{color:var(--good);font-weight:700}
.table .no{color:var(--tick)}
figure{background:white;color:#132e32;border:1px solid var(--line);border-radius:12px;padding:14px;text-align:center;overflow-x:auto}
figure img{max-width:100%;height:auto;vertical-align:top}
figcaption{min-height:1.5em;margin:10px 0}
.steps button{min-width:104px;font:600 14px system-ui;color:#3353c5;background:#f6f8f8;border:1px solid #dce4e5;border-radius:8px;padding:7px 13px}
.steps .on{background:linear-gradient(90deg,#dfe5fb calc(var(--at,0)*100%),transparent 0) #f6f8f8}
.steps small{color:#55666d;font-weight:500}
.explains{list-style:none;display:flex;flex-wrap:wrap;gap:7px 18px;margin:0;padding:0;font-size:15px}
.explains li{display:flex;align-items:center;gap:7px}
.explains a{display:flex;align-items:center;gap:7px;color:var(--brand);text-decoration:none}
.explains svg,#map a svg{flex:none;width:20px;height:20px;fill:var(--disc);color:var(--tick)}
.explains .ok svg,#map .ok svg{fill:var(--good);color:var(--card)}
.explains .stale svg{fill:none;color:var(--amber)}
/* Only a confirmed spec has a checkmark here. An empty dot waits for its first confirmation. */
.explains li:not(.ok) .tick,#map a:not(.ok) .tick{display:none}
.explains li:not(.ok,.stale) svg,#map a:not(.ok,.stale) svg{fill:none;border-radius:50%;box-shadow:inset 0 0 0 2px var(--tick)}
.explains .stale .again,#map .stale .again{display:block}
.views{display:flex;flex-wrap:wrap;align-items:center;gap:10px 18px;margin:16px 0}
.views .guide{margin:0}
#view{display:flex;gap:3px;padding:3px;border:1px solid var(--line);border-radius:10px;background:var(--disc)}
#view button{display:flex;align-items:center;gap:7px;padding:6px 14px;border:0;border-radius:7px;background:none;color:var(--ink);font:600 14px/20px system-ui}
#view [aria-pressed=false]:hover{background:var(--line)}
#view [aria-pressed=true]{background:var(--card);box-shadow:0 1px 3px #0003}
@media(prefers-color-scheme:dark){#view{background:var(--card)}#view [aria-pressed=true]{background:var(--guide)}}
#specs:has(#map:not([hidden])) :is(#quicker,.jump){display:none}
#map{position:relative;z-index:0;height:clamp(420px,100vh - 210px,860px);margin:0 calc(50% - min(50vw - 24px,780px));overflow:clip;border:1px solid var(--line);border-radius:16px;background:radial-gradient(circle,var(--line) 1.2px,transparent 1.3px);cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}
#map.drag,#map.drag a{cursor:grabbing}
#world{position:absolute;left:0;top:0;width:calc(var(--columns,1)*400px + 48px);padding:24px;transform-origin:0 0}
#map .groups{columns:var(--columns,1);column-gap:0}
#map .loose{display:flex;flex-wrap:wrap;justify-content:center;gap:24px 40px;padding:20px 0 12px}
#world>svg,#tip{position:absolute;z-index:-1;inset:0;overflow:visible;width:100%;height:100%;fill:none;stroke:var(--guide);stroke-width:1.5}
#tip{z-index:auto;pointer-events:none}
#zoom{position:absolute;right:14px;bottom:14px;display:flex;border:1px solid var(--line);border-radius:10px;background:var(--card);box-shadow:0 2px 8px #0b1e231f;cursor:default}
#zoom button{min-width:40px;height:38px;padding:0 8px;border:0;border-radius:9px;background:none;color:var(--ink);font:600 14px system-ui;font-variant-numeric:tabular-nums}
#zoom button:not(:nth-child(2)){font-size:21px;line-height:1}
#zoom button:nth-child(2){min-width:58px;border-inline:1px solid var(--line);border-radius:0}
#zoom button:hover{color:var(--brand)}
#map .see{stroke:var(--brand);opacity:.4}
#world>svg .near{stroke-width:2;opacity:1}
#map.on a:not(.near) svg{opacity:.3}
#map.on #world>svg path:not(.near){opacity:.12}
#map.on a:not(.near) i{color:color-mix(in srgb,currentColor 35%,var(--bg))}
@media(prefers-reduced-motion:no-preference){#map a svg,#world>svg path,#map i{transition:opacity .2s .12s,color .2s .12s}}
@media print{#zoom,#tip,#peek{display:none}}
#map a{position:relative;display:flex;align-items:center;gap:5px;color:var(--ink);text-decoration:none;font-size:13px;line-height:1.4;text-wrap:balance;pointer-events:auto}
#map a>span{max-width:112px}
#map i{padding-bottom:2px;font-style:normal;background:var(--bg);box-decoration-break:clone;-webkit-box-decoration-break:clone}
#map a svg{position:relative;z-index:1;border-radius:50%;background:var(--bg)}
#map .stale svg{fill:var(--sun);color:var(--amber)}
#map .stale,#map .ask{color:var(--amber)}
#map .alone,#map .group{flex-direction:column;gap:2px;text-align:center}
#map .group{display:grid;grid-template-rows:1fr auto 1fr;justify-items:center;font-size:15px;font-weight:660;pointer-events:none}
#map .group>*{grid-row:3;pointer-events:auto}
#map .group i{padding:0 4px 2px}
#map .group svg{grid-row:2;width:28px;height:28px}
#map a:hover i{color:var(--brand)}
#map a:focus-visible{outline:0}
#map a:focus-visible svg{outline:2px solid var(--brand);outline-offset:2px}
#map .open:before{content:'';position:absolute;z-index:-1;inset:-5px -9px;border:2px solid var(--brand);border-radius:17px;background:var(--card)}
#map .group.open:before{top:calc(50% - 19px);left:0;right:0}
#map .open i{background:none}
#map .arrow{fill:var(--brand);stroke:none}
.round{break-inside:avoid;padding:14px 0 22px;display:grid;grid-template-columns:1fr 1fr;align-items:center;--r:62px}
.round .group{grid-area:1/1/2/3;justify-self:center}
.round ul{grid-area:1/1;list-style:none;margin:0;padding:0;pointer-events:none}
.round ul:last-child{grid-area:1/2}
.round li{display:flex;align-items:center;justify-content:end;min-height:38px;padding-right:calc(var(--r)*var(--out))}
.round ul:not(:has(li:nth-child(4))) li{min-height:50px}
.round ul:last-child li{justify-content:start;padding:0 0 0 calc(var(--r)*var(--out))}
.round ul:not(:last-child) a{flex-direction:row-reverse;text-align:right}
#peek{position:absolute;inset:0 auto auto 0;margin:0;width:min(100% - 24px,440px);max-height:70vh;padding:0;border:2px solid var(--brand);border-radius:16px;overflow:hidden auto;scrollbar-width:thin;scrollbar-color:var(--muted) transparent;background:var(--card);color:inherit;box-shadow:0 10px 34px #0b1e2338}
#peek article{border:0;box-shadow:none;background:none}
#peek article>button{right:50px}
#peek .spec>summary,#peek .head{padding-right:20px}
#peek .title,#peek .fold{display:block}
#peek .title{margin-right:150px}
#peek .area,#peek .count{margin:2px 0 0}
#peek .fold{pointer-events:none;visibility:hidden}
#peek .title{visibility:visible}
#peek .close{position:sticky;z-index:1;top:11px;float:right;width:36px;height:36px;margin:0 9px -36px 0;padding:0;border:0;border-radius:50%;background:none;color:var(--muted);font:400 25px/1 system-ui}
#peek .close:hover{background:var(--disc);color:var(--ink)}
.visual .files b{color:var(--ink);font-weight:600}
.visual .files ul{margin:2px 0 8px;padding-left:19px}
.visual .diff{margin:14px 0 0}
.files{margin-top:12px}
.files summary{width:fit-content}
article>button{position:absolute;right:13px;top:10px;padding:3px;background:none;border:0;display:flex;align-items:center;gap:7px;font:600 14px system-ui;color:var(--good);border-radius:24px}
article>button svg{fill:var(--disc);color:var(--tick);opacity:.64}
article>button:hover svg,article>button:focus-visible svg{opacity:1;outline:2px solid var(--good);outline-offset:1px;border-radius:50%}
article>button[aria-pressed=true] svg{fill:var(--good);color:var(--card);opacity:1}
aside{margin:0 22px 14px 46px;color:var(--amber)}
#note{position:sticky;z-index:3;bottom:16px;width:fit-content;max-width:100%;margin:18px auto 0;padding:9px 16px;border-radius:12px;background:var(--ink);color:var(--bg);text-align:center}
#note:empty{display:none}
#note code{user-select:all}
.panel{border-top:1px solid var(--line);padding:14px 0;margin-top:22px}
.panel summary{font-weight:600}
pre{white-space:pre-wrap}
code,pre{font: .92em ui-monospace,Consolas,monospace}
@media(max-width:620px){
  main{padding:18px 13px}header{font-size:13px}
  .tabs button{font-size:clamp(12px,3.8vw,14px);padding:8px 6px}
  .diff{margin:0 14px 14px 30px}
  .changed .who{font-size:11px}
  .changed .title{margin-right:60px}
  h1{font-size:28px;margin:16px 0 10px}.rules li{padding:12px 14px;gap:0 11px}
  .stats{gap:10px 20px;margin:14px 0;font-size:14px}.stat{gap:7px}.ring{width:27px;height:27px}.ring:after{width:19px;height:19px}
  .tree{--step:18px}.tree .tree .tree{--step:12px}.tree .tree .tree .tree{--step:0px}
  .spec>summary,.head{padding:13px 15px 15px 30px}.fold{display:block}
  .spec>summary:before,.fold:before{left:12px;top:22px;width:6px;height:6px}.spec[open]>summary:before,.fold[aria-expanded=true]:before{top:20px}
  .title{display:block;font-size:17px;margin-right:49px}.area,.count{margin:3px 0 0;font-size:12px}
  .teaser,.chosen,.body{font-size:15px}.teaser{margin-top:10px}.title+.teaser{margin-top:20px}
  .body,aside{margin:0 14px 14px 30px}.body{padding-left:9px}
  .visual{padding:0 14px 14px}.visual>button{right:7px}.visual .head{padding:13px 62px 24px 0}.visual .title{margin-right:0}
  figure{padding:8px}
  #map{margin:0 -8px;height:clamp(380px,100vh - 220px,640px)}#peek article>button{right:42px}#peek .title{margin-right:92px}#peek .close{top:8px;margin-right:4px}#view button{padding:9px 16px}
  .table th,.table td{padding:7px 8px;font-size:14px}
  article>button{right:7px;top:5px;flex-direction:column-reverse;gap:0;min-width:44px;min-height:44px;font-size:12px}
  article>button svg{width:34px;height:34px}
}
</style>
</head>
<body><main>
<header><div class="brand"><span class="logo" aria-hidden="true">✓</span>SimpleSDD <span>dashboard</span></div>
<span>${example ? 'Example' : token ? 'Updates by itself' : 'Copy'}</span></header>
<h1>${name}</h1>
<div class="tabs" role="tablist" aria-label="Dashboard">
  <button role="tab" id="tab-specs" aria-controls="specs" aria-selected="true">Specs</button>
${visuals.length ? `  <button role="tab" id="tab-visuals" aria-controls="visuals" aria-selected="false" tabindex="-1">Visuals</button>
` : ''}  <button role="tab" id="tab-architecture" aria-controls="architecture" aria-selected="false" tabindex="-1">Architecture</button>
  <button role="tab" id="tab-constitution" aria-controls="constitution" aria-selected="false" tabindex="-1">Constitution</button>
</div>
<section id="specs" role="tabpanel" aria-labelledby="tab-specs">
${total ? `<div class="stats">${statsHtml(features, tree)}</div>` : ''}
${total > 1 ? `<div class="views">${VIEW}${explained > visuals.length ? `<p class="guide" id="quicker"><a href="#visuals">${plural(visuals.length, 'visual')}</a> ${visuals.length === 1 ? 'confirms' : 'confirm'} ${explained} of these specs${visuals.length === 1 ? ' with one click' : ', one click each'}</p>` : ''}</div>
` : ''}<div id="review-specs"></div>
${total > 1 ? `<div id="map" hidden>${mapHtml(features, tree, esc, (f) => (isReady(f) ? MARK : ASK))}</div>
<div id="peek" popover><button class="close" popovertarget="peek" popovertargetaction="hide" aria-label="Close">×</button></div>
` : ''}<div id="list">
${total ? linked(treeHtml(features, items, tree, seenIn('specs'))) : `<p>${errors.length ? 'Check the format issues below.' : 'No specs yet. Start a new chat and vibe code as usual. Your agent writes the specs, and they show up here.'}</p>`}
</div>
</section>
<section id="architecture" role="tabpanel" aria-labelledby="tab-architecture" hidden="until-found">
<p class="guide">${architecture.length ? `Topics confirmed · <b id="topics-confirmed">0</b> of ${architecture.length}` : 'No topics yet. As you build, your agent writes down where your app runs, what it is built with, what is saved, who can log in and what it costs.'}</p>
<div id="review-architecture"></div>
<div class="topics">${linked(architecture.map((topic, i) => specHtml(topic, 'topic-' + i, topicItems[i], 0, seenIn('architecture')(i))).join(''))}</div>
</section>
${visuals.length ? `<section id="visuals" role="tabpanel" aria-labelledby="tab-visuals" hidden="until-found">
<p class="guide">Visuals confirmed · <b id="visuals-confirmed">0</b> of ${visuals.length}</p>
<div id="review-visuals"></div>
<div class="topics">${linked(visuals.map((visual, i) => visualHtml(visual, i, visualItems[i], all, data)).join('\n'))}</div>
</section>
` : '<div id="review-visuals"></div>'}<section id="constitution" role="tabpanel" aria-labelledby="tab-constitution" hidden="until-found">
<div class="guide">
<p class="paper">${PAPER}simplesdd/CONSTITUTION.md</p>
<p>${ruleItems ? '<b>Your agent must follow these rules.</b> Only you can change them, here or in the file.' : '<b>No rules yet.</b> You decide which rules your agent must follow. Write them here or in the file.'}</p>
</div>
${ruleItems ? `<ol class="rules">${ruleItems}</ol>` : ''}
<div><button id="add-rule" data-rule="add">+ Add a rule</button></div>
<div id="edit" hidden><textarea aria-label="The rule" rows="3" placeholder="Never ask people for personal data that the app does not need."></textarea><p></p><button class="save">Save</button><button>Cancel</button></div>
${constitutionDetails ? `<details class="panel"><summary>Details from CONSTITUTION.md</summary><pre>${esc(constitutionDetails)}</pre></details>` : ''}
</section>
<p id="note" role="status"></p>
${problems.length ? `<details class="panel" ${errors.length ? 'open' : ''}><summary>Format issues · ${problems.length}</summary>${format}</details>` : ''}
</main>
<script>
// With a token, lib/server.mjs saves each click in the files. Nothing is kept in the browser.
let token = ${json(token)};
const say = text => { document.getElementById('note').textContent = text ?? ${json(example ? 'This is an example: your click is not saved.' : 'This page is a copy: your click is not saved.')}; };
let since = ${json(since)};
// Where the reader was before the page loaded again.
const kept = token ? history.state?.kept : null;
const tabs = [...document.querySelectorAll('[role=tab]')];
const open = () => tabs.findIndex(t => t.getAttribute('aria-selected') === 'true');
const editor = document.getElementById('edit');
let late = false;
function refresh(now) {
  // The rule that the reader writes now comes first. The page loads again after that, or when the reader opens another tab.
  if (!now && !editor.hidden && open() === tabs.length - 1) return late = true;
  const cards = selector => [...document.querySelectorAll(selector)].map(el => el.closest('article'));
  const first = scrollY && cards('article').find(card => card.checkVisibility?.() && !card.closest('#peek') && card.getBoundingClientRect().bottom > 0);
  const spot = document.activeElement?.matches(':focus-visible') ? document.activeElement : null;
  const box = spot?.closest('article,.rules li');
  const dot = spot?.closest('#map a');
  history.replaceState({ kept: {
    tab: tabs[open()].id, map: peek.at(), top: scrollY, first: first && [first.dataset.key, first.getBoundingClientRect().top],
    open: cards('.spec[open]').map(card => card.dataset.key), removed: [...document.querySelectorAll('.removed[open]>summary')].map(s => s.textContent), folded: cards('.fold[aria-expanded=false]').map(card => card.dataset.key),
    focus: spot && { id: spot.id, key: box?.dataset.key, dot: dot && document.getElementById(dot.hash.slice(1)).dataset.key, n: box?.dataset.n, at: box ? [...box.querySelectorAll('a,button,summary')].indexOf(spot) : -1 },
    rule: editor.hidden ? null : { n: asked.closest('li')?.dataset.n, was: asked.closest('li')?.dataset.words, all: [...document.querySelectorAll('.rules li')].map(li => li.dataset.words), kind: asked.dataset.rule, text: editor.children[0].value },
  } }, '');
  location.reload();
}
// Asks the program whether a file changed. A program that started again has a new token.
let missed = 0;
let saving = false;
let saves = 0;
async function look() {
  const at = saves;
  try {
    const now = await (await fetch('/alive', { signal: AbortSignal.timeout(5000) })).json();
    if (now.project !== ${json(project)}) throw now;
    if (missed > 1) state('Updates by itself', '');
    missed = 0;
    token = now.token;
    // A click that is being saved changes a file too.
    if (!saving && at === saves && now.since !== since) refresh();
    return true;
  } catch {
    if (++missed > 1) state('Stopped', 'The dashboard stopped. To open it again, run: npx @simplesdd/cli dashboard');
    return false;
  }
}
function state(word, text) {
  document.querySelector('header').lastElementChild.textContent = word;
  say(text);
}
async function send(path, body, tell = say) {
  if (saving) return null;
  saving = true;
  try {
    const post = () => fetch(path, { method: 'POST', headers: { 'x-simplesdd': token }, body: JSON.stringify({ ...body, since }), signal: AbortSignal.timeout(10000) });
    let answer = await post();
    if (answer.status === 403 && await look()) answer = await post();
    const result = await answer.json();
    if (result.since) since = result.since;
    if (answer.ok) return say(''), result;
    if (result.stale) {
      tell('The words changed a moment ago. Read them again.');
      setTimeout(refresh, 1500);
    } else tell(result.error);
  } catch {
    tell('Not saved: the dashboard does not answer. To open it again, run: npx @simplesdd/cli dashboard');
  } finally {
    saving = false;
    saves++;
  }
  return null;
}
if (token) {
  let timer;
  const next = () => {
    clearTimeout(timer);
    timer = setTimeout(() => look().then(next), document.hidden ? 60000 : 1000);
  };
  document.addEventListener('visibilitychange', () => document.hidden || look().then(next));
  next();
}
(${review.toString().replace(/\r\n/g, '\n')})({ valid: ${errors.length === 0}, entries: ${json(entries)}, toggle: ${toggle.toString().replace(/\r\n/g, '\n')}, send: token && send, say });
const peek = (${map.toString().replace(/\r\n/g, '\n')})(kept?.map);
// The rules: the pencil and the bin open one small editor under the rule. It saves straight into CONSTITUTION.md.
let asked = null;
// A copy without the program adds a rule only on the page: it looks like this one.
const pattern = token ? null : document.querySelector('.rules li')?.cloneNode(true);
function closeRule() {
  editor.hidden = true;
  asked?.focus();
  asked = null;
  if (late) refresh();
}
function openRule(button) {
  if (asked === button) return closeRule();
  asked = button;
  const rule = button.closest('li');
  const [area, hint, save] = editor.children;
  const remove = button.dataset.rule === 'remove';
  (rule ?? button.parentElement).append(editor);
  area.hidden = remove;
  area.value = button.dataset.rule === 'edit' ? rule.dataset.words : '';
  hint.className = '';
  hint.textContent = remove ? 'Remove this rule?' : '';
  save.textContent = remove ? 'Remove' : 'Save';
  editor.hidden = false;
  (remove ? save : area).focus();
}
async function saveRule() {
  const rule = asked.closest('li');
  const [area, hint] = editor.children;
  const wrong = text => { hint.className = 'wrong'; hint.textContent = text; };
  const text = asked.dataset.rule === 'remove' ? '' : area.value.trim();
  if (!text && asked.dataset.rule !== 'remove') return wrong('Write the rule first.');
  if (token) {
    if (!await send('/rule', { n: rule ? Number(rule.dataset.n) : null, was: rule?.dataset.words, text }, wrong)) return hint.textContent.startsWith('This rule changed') && refresh(true);
    late = true;
  } else {
    const list = document.querySelector('.rules');
    if (rule && !text) {
      document.getElementById('constitution').append(editor);
      rule.remove();
    } else if (list) {
      const n = Number(list.lastElementChild?.dataset.n ?? 0) + 1;
      const to = rule ?? list.appendChild(pattern.cloneNode(true));
      if (!rule) to.dataset.n = to.firstElementChild.textContent = n;
      to.children[1].textContent = to.dataset.words = text;
    }
    say();
  }
  closeRule();
}
if (editor) {
  document.getElementById('constitution').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button?.dataset.rule) openRule(button);
    else if (button?.parentElement === editor) button.className === 'save' ? saveRule() : closeRule();
  });
  // A rule is one line: Enter saves it.
  editor.onkeydown = event => {
    // Enter and Esc also end a word in Japanese, Chinese or Korean.
    if (event.isComposing) return;
    if (event.key === 'Escape') closeRule();
    if (event.key !== 'Enter' || event.target.tagName !== 'TEXTAREA') return;
    event.preventDefault();
    saveRule();
  };
}
// A spec group folds: its title hides and shows the spec items under it.
function fold(button, open) {
  button.setAttribute('aria-expanded', open);
  document.getElementById(button.getAttribute('aria-controls')).hidden = open ? false : 'until-found';
}
for (const button of document.querySelectorAll('.fold')) {
  button.onclick = () => fold(button, button.getAttribute('aria-expanded') !== 'true');
}
// An animation shows one picture at a time. It ends on the last one. The button stops it and goes on from there.
for (const figure of document.querySelectorAll('.steps')) {
  const steps = [...figure.querySelectorAll('img')];
  const play = figure.querySelector('button');
  let at = steps.length - 1;
  let timer = 0;
  const go = to => {
    steps[at].hidden = true;
    at = to;
    steps[at].hidden = false;
    figure.querySelector('figcaption').textContent = steps[at].alt;
    play.style.setProperty('--at', at / (steps.length - 1));
  };
  const stop = () => {
    clearInterval(timer);
    timer = 0;
    play.className = '';
    play.firstChild.textContent = 'Play';
  };
  play.onclick = () => {
    if (timer) return stop();
    go(at === steps.length - 1 ? 0 : at);
    play.className = 'on';
    play.firstChild.textContent = 'Stop';
    timer = setInterval(() => {
      go(at + 1);
      if (at === steps.length - 1) stop();
    }, 2500);
  };
}
function show(tab, focus) {
  for (const other of tabs) {
    const on = other === tab;
    other.setAttribute('aria-selected', on);
    other.tabIndex = on ? 0 : -1;
    document.getElementById(other.getAttribute('aria-controls')).hidden = on ? false : 'until-found';
  }
  if (focus) tab.focus();
  if (late) refresh();
}
tabs.forEach((tab, i) => {
  tab.onclick = () => show(tab);
  tab.onkeydown = event => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (step) show(tabs[(i + step + tabs.length) % tabs.length], true);
  };
});
// The search of the browser, Ctrl+F, also finds text in the other tabs and in folded groups. This opens the place.
window.addEventListener('beforematch', ({ target }) => {
  const opener = document.querySelector('[aria-controls="' + target.id + '"]');
  if (tabs.includes(opener)) show(opener);
  else if (opener) fold(opener, true);
});
// The Back button of the browser leads from a card to the link that opened it.
[...document.querySelectorAll('article a')].forEach((link, i) => {
  link.id = 'link-' + i;
  link.onclick = () => history.replaceState(null, '', '#' + link.id);
});
// Links to topics, specs, visuals and tabs can also be opened directly.
function reveal() {
  const target = document.getElementById(location.hash.slice(1));
  const tab = tabs.find(t => t.getAttribute('aria-controls') === target?.id);
  if (tab) return peek(), show(tab);
  if (location.hash === '#specs-map') return show(tabs[0]), peek.turn(true);
  const card = target?.closest('article');
  if (!card) return peek();
  const panel = { s: 'specs', a: 'architecture', v: 'visuals' }[card.id[0]];
  show(tabs.find(t => t.getAttribute('aria-controls') === panel));
  // On the map the card opens there, and its details stay as they were.
  const shown = peek(card);
  const spec = target === card ? !shown && card.querySelector('.spec') : target.closest('.body')?.parentElement;
  if (spec) spec.open = true;
  if (shown) return;
  // A spec item in a folded group: open every group above it.
  for (const list of document.querySelectorAll('.tree[hidden]')) {
    if (list.contains(target)) fold(document.querySelector('[aria-controls="' + list.id + '"]'), true);
  }
  target.scrollIntoView({block: target === card ? 'start' : 'center'});
}
window.addEventListener('hashchange', reveal);
// A second click on the same link changes no address.
window.addEventListener('click', event => { if (event.target.closest('a')?.hash === location.hash) reveal(); });
if (kept) {
  // The page loaded again because a file changed: everything stands where the reader left it.
  const find = key => document.querySelector('article[data-key="' + CSS.escape(key) + '"]');
  history.replaceState(null, '');
  history.scrollRestoration = 'manual';
  for (const key of kept.open) find(key)?.querySelector('.spec')?.setAttribute('open', '');
  for (const s of document.querySelectorAll('.removed>summary')) if (kept.removed.includes(s.textContent)) s.parentElement.open = true;
  for (const key of kept.folded) if (find(key)?.querySelector('.fold')) fold(find(key).querySelector('.fold'), false);
  show(document.getElementById(kept.tab) ?? tabs[0]);
  if (kept.map?.card && find(kept.map.card)) peek(find(kept.map.card)), document.getElementById('peek').scrollTop = kept.map.read;
  // The card that the reader looks at stays in its place, also when a card above it got longer.
  const [key, top] = kept.first || [];
  scrollTo(0, key && find(key)?.checkVisibility() ? scrollY + find(key).getBoundingClientRect().top - top : kept.top);
  const { rule, focus } = kept;
  const lines = [...document.querySelectorAll('.rules li')];
  const line = n => lines.find(li => li.dataset.n === n);
  const at = rule && (lines.find(li => li.dataset.words === rule.was) ?? (rule.all.includes(line(rule.n)?.dataset.words) ? null : line(rule.n)));
  if (rule && (rule.kind !== 'remove' || at?.dataset.words === rule.was)) {
    openRule(at?.querySelector('[data-rule=' + rule.kind + ']') ?? document.getElementById('add-rule'));
    editor.children[0].value = rule.text;
    if (rule.n && at?.dataset.words !== rule.was) editor.children[1].textContent = 'This rule changed a moment ago. Read it again.';
  }
  if (focus && (editor.hidden || open() !== tabs.length - 1)) {
    const box = focus.key ? find(focus.key) : focus.n && line(focus.n);
    ((focus.dot ? document.getElementById('dot-' + find(focus.dot)?.id) : box?.querySelectorAll('a,button,summary')[focus.at] ?? document.getElementById(focus.id)) ?? (focus.n ? document.getElementById('add-rule') : null))?.focus({ preventScroll: true });
  }
  addEventListener('load', () => setTimeout(() => { history.scrollRestoration = 'auto'; }));
} else reveal();
</script>
</body></html>`;
}
