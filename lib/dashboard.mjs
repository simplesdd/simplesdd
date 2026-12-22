// Builds the dashboard: one HTML page with no outside files.
// Every text from the Markdown files is escaped before it goes into the page.
import { createHash } from 'node:crypto';
import { review } from './review.mjs';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Inline Markdown that specs use: `code` and **bold**.
// A code span wins over bold: `src/**` keeps its stars. Bold may hold code spans.
const codeSpans = (s) => s.replace(/`([^`]+)`/g, '<code>$1</code>');
const md = (s) => esc(s).replace(/`[^`]+`|\*\*((?:`[^`]+`|[^*`])+)\*\*/g, (m, bold) => (bold === undefined ? codeSpans(m) : `<strong>${codeSpans(bold)}</strong>`));

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// "keep the limit?" gets a capital letter. "e2e finding" and "iOS only?" stay as written.
const capital = (s) => (/^[a-z]+([\s,.?!:]|$)/.test(s) ? s.charAt(0).toUpperCase() + s.slice(1) : s);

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
        out.push(`<pre>${esc(fence.join('\n'))}</pre>`);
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

// No revision depends on a parent, sibling, child, code path or build record: moving a spec to a group keeps its confirmation.
// A spec group shows only its summary, so only its summary counts for its confirmation.
// `kids` is the number of specs directly under this one: a spec group has some, a spec item has none.
function specHtml(f, index, project, kids, kind = 'specs') {
  const topic = kind === 'architecture';
  const group = kids > 0;
  const summary = f.summary.join(' ').trim();
  const details = group ? [] : f.details;
  // What the agent chose stands on the card, so the reader sees it before a confirmation.
  const chosen = group ? [] : (f.chosen ?? []);
  const content = [project, f.title, summary, details];
  // A spec with no such list keeps the revision it always had.
  if (chosen.length) content.push({ chosen });
  if (topic) content.unshift('architecture');
  const hash = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
  const key = hash(content);
  // The oldest pages saved only a date and a revision that counted the parent.
  const older = f.parent && !topic && !chosen.length ? ` data-older="${hash([...content, f.parent])}"` : '';
  // Keep the text separate from the revision so a reader can compare it after an edit.
  const snapshot = { kind, id: f.id, title: f.title, parent: f.parent || '', summary, chosen, details };
  const ready = summary && !f.question;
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
  const label = group ? `<span class="count">${plural(kids, 'spec item')}</span>` : topic || [f.parent, f.title].includes(f.area) ? '' : `<span class="area">${esc(f.area)}</span>`;
  const head = `${group ? `<button class="fold" aria-expanded="true" aria-controls="kids-${index}">${title}</button>` : title}${label}
        <span class="teaser">${md(summary) || 'No summary yet.'}</span>${chosen.length ? `
        <div class="chosen"><b>Chosen by the agent</b>${detailsHtml(chosen)}</div>` : ''}${group || topic ? '' : `
        <span class="meta">${by}${e2e}</span>`}`;
  return `<article id="${topic ? 'a' : 's'}-${index}" data-revision="${key}" data-snapshot="${esc(JSON.stringify(snapshot))}"${older} aria-labelledby="name-${index}">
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
    ${ready ? `<button data-key="${key}" aria-label="Confirm ${esc(f.title)}" aria-pressed="false" title="Confirm ${esc(f.title)}">
      <span class="who"></span>
      <svg viewBox="0 0 24 24" width="38" height="38" aria-hidden="true">
        <circle cx="12" cy="12" r="11"/>
          <path class="tick" d="M6.8 12.2l3.4 3.5 7.2-7.5" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
          <path class="again" d="M18 10a6.3 6.3 0 1 0 .1 4M18 5.7V10h-4.3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    </button>` : `<aside>${questions || (topic ? 'Topic' : 'Spec') + ' incomplete. Ask your agent to finish it.'}</aside>`}
  </article>`;
}

// Which specs stand directly under which. The parser detaches invalid links. Index order stays within each branch.
function family(features) {
  const children = features.map(() => []);
  const roots = [];
  features.forEach((f, index) => (children[f.parentIndex] ?? roots).push(index));
  return { children, roots };
}

function treeHtml(features, project, { children, roots }) {
  function branch(indices, id) {
    return `<ul class="tree"${id ? ` id="${id}"` : ''}>${indices.map(i => {
      const kids = children[i].length;
      return `<li>${specHtml(features[i], i, project, kids)}${kids ? branch(children[i], `kids-${i}`) : ''}</li>`;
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
    <ul><li>Built by</li>${parts.map((p) => `<li title="${plural(p.count, 'spec item')}"><i style="background:${p.color}" aria-hidden="true"></i><b>${esc(p.name)}</b> ${share(p.count, items.length)}</li>`).join('')}</ul>
  </div>`;
  return confirmed + e2e + models;
}

// `example` is the name to show for a project from examples/: "Pet Store".
export function render(data, { now = new Date(), project = data.name, example = '' } = {}) {
  const { features, rules, problems, architecture = [], constitutionDetails } = data;
  const total = features.length;
  const tree = family(features);
  const name = esc(example || data.name);
  const pad = (n) => String(n).padStart(2, '0');
  const made = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const ruleItems = rules.map((r) => `<li><b>${r.n}</b><span>${r.title ? `<strong>${esc(r.title)}.</strong> ` : ''}${md(r.text)}</span></li>`).join('');

  const errors = problems.filter((p) => p.level === 'error');
  const warnings = problems.filter((p) => p.level !== 'error');
  const problemList = (list) => `<ul class="problems">${list.map((p) => `<li><code>${esc(p.where)}</code> ${md(p.text)}</li>`).join('')}</ul>`;
  const format = problems.length
    ? `${errors.length ? `<h3>${plural(errors.length, 'problem')}</h3>${problemList(errors)}` : ''}${warnings.length ? `<h3>${plural(warnings.length, 'warning')}</h3>${problemList(warnings)}` : ''}`
    : '<p class="quiet">No problems found in the format of <code>simplesdd/</code>.</p>';

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${name} · SimpleSDD</title>
<style>
:root{color-scheme:light;--bg:#f6f8f8;--card:white;--ink:#132e32;--muted:#55666d;--line:#dce4e5;--guide:#c7d4d7;--good:#087354;--mint:#e2f5ee;--brand:#3353c5;--amber:#914407;--tick:#687078;--disc:#edf0f1;--m1:#3f5fd0;--m2:#8b5cf6;--m3:#d97706;--m4:#d6457a;--m5:#0e9aa7;--m0:#8a979b}
@media(prefers-color-scheme:dark){:root{color-scheme:dark;--bg:#101819;--card:#192526;--ink:#edf8f7;--muted:#aec2c3;--line:#344546;--guide:#456061;--good:#79e3bc;--mint:#153f35;--brand:#a7bcff;--amber:#fed192;--tick:#bcc0c3;--disc:#303839;--m1:#8fa6ff;--m2:#b79bff;--m3:#f2a93b;--m4:#f07aa5;--m5:#4fc7d3;--m0:#6f8083}}
*{box-sizing:border-box}
body{margin:0;color:var(--ink);background:var(--bg);font:16px/1.5 system-ui,sans-serif;overflow-wrap:anywhere}
main{max-width:980px;padding:27px 32px;margin:auto}
header,.brand,.stat{display:flex;align-items:center;gap:12px}
header{justify-content:space-between}
header,#note,.files{font-size:14px;color:var(--muted)}
.brand{font-size:17px;font-weight:700;letter-spacing:-.4px;color:var(--ink);gap:8px}
.logo{background:#087354;color:white;border-radius:7px;display:grid;place-items:center;width:26px;height:26px}
h1{font-size:36px;line-height:1.15;letter-spacing:-1.3px;margin:20px 0 14px}
.stats{display:flex;flex-wrap:wrap;align-items:center;gap:14px 34px;margin-bottom:18px;font-weight:600;font-variant-numeric:tabular-nums}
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
.rules li{display:flex;gap:14px;align-items:baseline;border:1px solid var(--line);border-radius:14px;background:var(--card);padding:14px 20px;margin-bottom:10px}
.rules b{color:var(--good);font-variant-numeric:tabular-nums}
.watch{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin:12px 0;font-size:14px;color:var(--muted)}
.watch button,#rules-notice{border-radius:8px;border:1px solid var(--line);font:600 14px system-ui;color:var(--brand);background:var(--card);padding:8px 12px}
#rules-notice{width:100%;margin-top:12px;color:var(--amber);border-color:currentColor}
main:has(#tab-constitution[aria-selected=true]) #rules-notice{display:none}
.watch button:hover,#rules-notice:hover{background:var(--disc)}
#rules-diff:not(:empty){border-left:3px solid var(--amber);margin:12px 0;padding:4px 14px}
.guide{margin:16px 0 4px;color:var(--muted)}
.guide b{color:var(--ink)}
.guide p{margin:4px 0}
.actions{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:12px;margin:16px 0}
.actions section{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 18px;font-size:15px;min-width:0}
.command{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:12px;background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:6px 6px 6px 10px}
.command code{color:var(--ink);user-select:all;min-width:0}
.command button{font:600 13px system-ui;color:var(--brand);padding:6px 8px;border:0;border-radius:6px;background:var(--card)}
.command button:hover{color:var(--good)}
.topics{display:grid;gap:12px;margin-top:12px}
.again{display:none}
.new .who{color:var(--muted);font-size:12px;font-weight:500}
.changed{border-color:var(--amber);background:#fff8dc}
.changed .tick{display:none}
.changed .again{display:block}
.changed>button svg{color:var(--amber);fill:transparent;opacity:1}
.changed .who{color:var(--amber)}
.diff{margin:0 20px 16px 46px;font-size:15px}
.diff summary,.removed summary{font-weight:600;color:var(--amber)}
.diff p,.removed p{white-space:pre-wrap;margin:6px 0}
.diff ins{color:var(--good);background:var(--mint);font-weight:600}
.diff del{color:#982b35;background:#fce1df}
.diff .edit{display:inline-block}
.removed{margin-top:12px;border:1px dashed var(--amber);padding:12px 18px;border-radius:14px}
.removed button{font:inherit;background:var(--card);border:1px solid var(--line);border-radius:8px;color:var(--ink);padding:5px 12px}
.jump{font-size:14px;margin:12px 0 0}
.jump a{display:inline-block;color:var(--brand);margin:0 0 0 12px}
@media(prefers-color-scheme:dark){.changed{background:#332c19}.diff del{background:#5b2b30;color:#ffd9de}}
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
.spec>summary{list-style:none;position:relative;padding:16px 114px 17px 46px;border-radius:16px}
.head{padding:16px 114px 17px 46px}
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
.files{margin-top:12px}
.files summary{width:fit-content}
article>button{position:absolute;right:13px;top:10px;padding:3px;background:none;border:0;display:flex;align-items:center;gap:7px;font:600 14px system-ui;color:var(--good);border-radius:24px}
article>button svg{fill:var(--disc);color:var(--tick);opacity:.64}
article>button:hover svg,article>button:focus-visible svg{opacity:1;outline:2px solid var(--good);outline-offset:1px;border-radius:50%}
article>button[aria-pressed=true] svg{fill:var(--good);color:var(--card);opacity:1}
aside{margin:0 22px 14px 46px;color:var(--amber)}
#note{margin:18px 0 0}
#note:empty{display:none}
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
  h1{font-size:28px;margin:16px 0 10px}.rules li{padding:12px 14px;gap:11px}
  .stats{gap:10px 20px;margin-bottom:12px;font-size:14px}.stat{gap:7px}.ring{width:27px;height:27px}.ring:after{width:19px;height:19px}
  .tree{--step:18px}.tree .tree .tree{--step:12px}.tree .tree .tree .tree{--step:0px}
  .spec>summary,.head{padding:13px 15px 15px 30px}.fold{display:block}
  .spec>summary:before,.fold:before{left:12px;top:22px;width:6px;height:6px}.spec[open]>summary:before,.fold[aria-expanded=true]:before{top:20px}
  .title{display:block;font-size:17px;margin-right:49px}.area,.count{margin:3px 0 0;font-size:12px}
  .teaser,.chosen,.body{font-size:15px}.teaser{margin-top:10px}.title+.teaser{margin-top:20px}
  .body,aside{margin:0 14px 14px 30px}.body{padding-left:9px}
  article>button{right:7px;top:5px;flex-direction:column-reverse;gap:0;min-width:44px;min-height:44px;font-size:12px}
  article>button svg{width:34px;height:34px}
}
</style>
</head>
<body><main data-project="${esc(project)}">
<header><div class="brand"><span class="logo" aria-hidden="true">✓</span>SimpleSDD</div>
<span${example ? '' : ' title="Run npx simplesdd dashboard again to see changes."'}>${name} · ${example ? 'example' : `made ${made}`}</span></header>
<h1>Dashboard</h1>
${total ? `<div class="stats">${statsHtml(features, tree)}</div>` : ''}
<div class="tabs" role="tablist" aria-label="Dashboard">
  <button role="tab" id="tab-specs" aria-controls="specs" aria-selected="true">Specs</button>
  <button role="tab" id="tab-architecture" aria-controls="architecture" aria-selected="false" tabindex="-1">Architecture</button>
  <button role="tab" id="tab-constitution" aria-controls="constitution" aria-selected="false" tabindex="-1">Constitution</button>
</div>
<button id="rules-notice" hidden>Project rules changed · Review the changes</button>
<section id="specs" role="tabpanel" aria-labelledby="tab-specs">
<div id="review-specs"></div>
${total ? treeHtml(features, project, tree) : `<p>${errors.length ? 'Check the format issues below.' : 'No specs yet. Ask your agent for a feature in chat, then open the dashboard again.'}</p>`}
</section>
<section id="architecture" role="tabpanel" aria-labelledby="tab-architecture" hidden>
<p class="guide">${architecture.length ? `Topics confirmed · <b id="topics-confirmed">0</b> of ${architecture.length}` : 'No topics yet. As you build, your agent writes here where the product runs, what is kept, who can get in and what it costs.'}</p>
<div id="review-architecture"></div>
<div class="topics">${architecture.map((topic, i) => specHtml(topic, 'topic-' + i, project, 0, 'architecture')).join('')}</div>
</section>
<section id="constitution" role="tabpanel" aria-labelledby="tab-constitution" hidden>
<div class="guide">
<p><b>${ruleItems ? 'You control these rules.' : 'No rules yet.'}</b> Your agent must ask before changing a rule or making an exception.</p>
<div id="rules-diff" class="diff"></div>
<div class="watch"><span id="watch-label"></span><button id="watch-rules" ${data.constitutionText == null ? 'disabled' : `data-rules="${esc(data.constitutionText)}"`}>Remember these rules</button></div>
<div class="actions">
<section><b>Draft with your agent</b>
<p>Send this in your project chat. Your agent suggests rules based on the project. Pick the ones to save by number.</p>
<div class="command"><code>simplesdd-constitution</code><button aria-label="Copy chat shortcut">Copy</button></div></section>
<section><b>Choose rules in your terminal</b>
<p>Run this in your project folder. Pick a starter rule, add your own or edit an existing one. Preview before saving.</p>
<div class="command"><code>npx simplesdd constitution</code><button aria-label="Copy terminal command">Copy</button></div></section>
</div>
</div>
${ruleItems ? `<ol class="rules">${ruleItems}</ol>` : ''}
${constitutionDetails ? `<details class="panel"><summary>Details from CONSTITUTION.md</summary><pre>${esc(constitutionDetails)}</pre></details>` : ''}
</section>
<p id="note"></p>
${problems.length ? `<details class="panel" ${errors.length ? 'open' : ''}><summary>Format issues · ${problems.length}</summary>${format}</details>` : ''}
</main>
<script>
(${review.toString().replace(/\r\n/g, '\n')})(${errors.length === 0});
for (const button of document.querySelectorAll('.command button')) {
  button.onclick = async () => {
    const code = button.previousElementSibling;
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = 'Copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      button.textContent = 'Selected';
    }
    setTimeout(() => { button.textContent = 'Copy'; }, 1800);
  };
}
// A spec group folds: its title hides and shows the spec items under it.
function fold(button, open) {
  button.setAttribute('aria-expanded', open);
  document.getElementById(button.getAttribute('aria-controls')).hidden = !open;
}
for (const button of document.querySelectorAll('.fold')) {
  button.onclick = () => fold(button, button.getAttribute('aria-expanded') !== 'true');
}
const tabs = [...document.querySelectorAll('[role=tab]')];
const notice = document.getElementById('rules-notice');
if (notice) notice.onclick = () => show(tabs[2], true);
function show(tab, focus) {
  for (const other of tabs) {
    const on = other === tab;
    other.setAttribute('aria-selected', on);
    other.tabIndex = on ? 0 : -1;
    document.getElementById(other.getAttribute('aria-controls')).hidden = !on;
  }
  if (focus) tab.focus();
}
tabs.forEach((tab, i) => {
  tab.onclick = () => show(tab);
  tab.onkeydown = event => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (step) show(tabs[(i + step + tabs.length) % tabs.length], true);
  };
});
// Links to topics, specs and tabs can also be opened directly.
function reveal() {
  const target = document.getElementById(location.hash.slice(1));
  const tab = tabs.find(t => t.getAttribute('aria-controls') === target?.id);
  if (tab) return show(tab);
  if (target?.tagName !== 'ARTICLE') return;
  show(tabs[target.id.startsWith('a-') ? 1 : 0]);
  // A spec item in a folded group: open every group above it.
  for (const list of document.querySelectorAll('.tree[hidden]')) {
    if (list.contains(target)) fold(document.querySelector('[aria-controls="' + list.id + '"]'), true);
  }
  const spec = target.querySelector('.spec');
  if (spec) spec.open = true;
  target.scrollIntoView({block:'center'});
}
window.addEventListener('hashchange', reveal);
reveal();
</script>
</body></html>`;
}
