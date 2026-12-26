// The standalone dashboard stores only the versions the reader chooses to remember.
export function review(valid) {
  const project = document.querySelector('main').dataset.project;
  const key = 'simplesdd:reviews:' + project;
  const cards = [...document.querySelectorAll('article')];
  const byId = id => document.getElementById(id);
  const items = cards.map(card => {
    const text = JSON.parse(card.dataset.snapshot);
    const id = text.kind + (text.id ? ':id:' + text.id : ':title:' + text.title);
    return { card, text, id, revision: card.dataset.revision, older: card.dataset.older, button: card.querySelector('[data-key]') };
  });
  // The specs and topics that a visual explains. The visual confirms the ones that can be confirmed.
  for (const item of items) {
    const named = (item.card.dataset.explains || '').split(' ');
    item.explains = items.filter(other => other.button && named.includes(other.card.id));
  }
  const ids = new Set(items.map(item => item.id));
  const node = (tag, text, className = '') => {
    const el = document.createElement(tag);
    el.textContent = text;
    el.className = className;
    return el;
  };
  let saved = new Map();
  function warn() {
    byId('note').textContent = 'Browser storage is unavailable or full. Changes may last only until you reload.';
  }
  function save() {
    try { localStorage.setItem(key, JSON.stringify([...saved])); }
    catch {
      // Old pictures take the most room. A confirmation matters more than a picture of what was there before.
      try { localStorage.setItem(key, JSON.stringify([...saved], (name, value) => name === 'images' ? undefined : value)); }
      catch { warn(); }
    }
  }
  function read() {
    try {
      const entries = JSON.parse(localStorage.getItem(key) || '[]');
      saved = new Map(entries.filter(([, entry]) => {
        const text = entry?.text;
        return text && [text.title, text.summary, text.parent, entry.date, entry.revision].every(s => typeof s === 'string') &&
          // A confirmation from before has no list of what the agent chose.
          [text.details, text.chosen ?? []].every(list => Array.isArray(list) && list.every(s => typeof s === 'string'));
      }));
    } catch { warn(); }
  }

  // Old pages saved dates by content hash. Only an exact match can supply the missing text.
  function migrate() {
    const old = 'simplesdd:revisions:' + project;
    const revisions = (localStorage.getItem(old) || '').split(',').filter(r => /^[0-9a-f]{64}$/.test(r));
    if (!revisions.length) return;
    for (const { id, text, revision, older } of items) {
      const date = localStorage.getItem('simplesdd:' + revision) ?? (older && localStorage.getItem('simplesdd:' + older));
      if (date && !saved.has(id)) saved.set(id, { revision, text, date });
    }
    localStorage.setItem(key, JSON.stringify([...saved]));
    for (const revision of revisions) localStorage.removeItem('simplesdd:' + revision);
    localStorage.removeItem(old);
  }

  // An older dashboard counted the parent too. The same text keeps its confirmation, also while the project has a format error.
  function keep() {
    const same = (t) => JSON.stringify([t.title, t.summary, t.chosen ?? [], t.details, t.explains ?? [], t.prints ?? []]);
    let dirty = false;
    for (const { id, text, revision } of items) {
      const entry = saved.get(id);
      if (!entry || entry.changed || entry.revision === revision || same(entry.text) !== same(text)) continue;
      entry.revision = revision;
      dirty = true;
    }
    if (dirty) save();
  }

  // Once a reader has seen a change, reverting the text still calls for a fresh confirmation.
  function reconcile() {
    if (!valid) return;
    let dirty = false;
    const current = new Map();
    for (const { id, text, revision } of items) {
      current.set(id, revision);
      const legacy = text.kind + ':title:' + text.title;
      if (text.id && !saved.has(id) && saved.has(legacy)) {
        saved.set(id, saved.get(legacy));
        saved.delete(legacy);
        for (const entry of saved.values()) if (entry.via === legacy) entry.via = id;
        dirty = true;
      }
    }
    keep();
    for (const [id, entry] of saved) {
      if (!entry.changed && current.get(id) !== entry.revision) {
        entry.changed = true;
        dirty = true;
      }
    }
    if (dirty) save();
  }

  // How much two lines are alike, from 0 to 1. Rows of a table belong together when they start with the same cell.
  function alike(a, b) {
    const cell = a.split(' · ')[0];
    if (cell !== a && cell === b.split(' · ')[0]) return 1;
    const words = s => s.split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w));
    const x = words(a), y = words(b);
    return x.filter(w => y.includes(w)).length / Math.max(x.length, y.length, 1);
  }
  // Show only the lines that changed: a new line does not mark the ones after it.
  function compare(container, label, before, after) {
    const a = before.split('\n');
    const b = after.split('\n');
    // same[i][j]: how many lines the rest of both texts have in common, in the same order.
    const same = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
    for (let i = a.length - 1; i >= 0; i--) {
      for (let j = b.length - 1; j >= 0; j--) same[i][j] = a[i] === b[j] ? same[i + 1][j + 1] + 1 : Math.max(same[i + 1][j], same[i][j + 1]);
    }
    let gone = [], come = [];
    const flush = () => {
      const single = gone.length === 1 && come.length === 1;
      for (const old of gone) {
        const best = come.reduce((top, line, k) => alike(old, line) > alike(old, come[top] ?? '') ? k : top, 0);
        const pair = single || alike(old, come[best] ?? '') >= .4;
        mark(container, label, old, pair ? come.splice(best, 1)[0] : '');
      }
      for (const line of come) mark(container, label, '', line);
      gone = [];
      come = [];
    };
    for (let i = 0, j = 0; i < a.length || j < b.length;) {
      if (i < a.length && j < b.length && a[i] === b[j]) { flush(); i++; j++; }
      else if (j === b.length || (i < a.length && same[i + 1][j] >= same[i][j + 1])) gone.push(a[i++]);
      else come.push(b[j++]);
    }
    flush();
  }
  // Mark the changed words of one line.
  function mark(container, label, before, after) {
    if (before === after) return;
    const words = s => s.split(/(\s+)/);
    const a = words(before);
    const b = words(after);
    let start = 0;
    while (start < a.length && a[start] === b[start]) start++;
    let left = a.length, right = b.length;
    while (left > start && right > start && a[left - 1] === b[right - 1]) { left--; right--; }
    const p = node('p', '');
    const prefix = a.slice(0, start).join('');
    p.append(node('b', label + ' · '), prefix.replace(/^(\d+\. )\*\*(.+?)\*\*/, '$1$2').replace(/^- /, ''));
    const removed = a.slice(start, left).join('');
    const added = b.slice(start, right).join('');
    const pair = removed && added && removed.length + added.length < 24;
    const edit = pair ? node('span', '', 'edit') : p;
    if (removed) edit.append(node('del', removed));
    if (removed && added) edit.append(' ');
    if (added) edit.append(node('ins', added));
    if (pair) p.append(edit);
    p.append(a.slice(left).join(''));
    container.append(p);
  }
  function changes(card, entry, text, name = '', open = true) {
    const diff = node('details', '', 'diff');
    diff.open = open;
    diff.append(node('summary', (name && name + ' · ') + 'Changes since you confirmed on ' + entry.date));
    const old = entry.text;
    compare(diff, 'Title', old.title, text.title);
    compare(diff, 'Group', old.parent, text.parent);
    compare(diff, 'Summary', old.summary, text.summary);
    compare(diff, 'Chosen by the agent', (old.chosen ?? []).join('\n'), text.chosen.join('\n'));
    compare(diff, text.prints ? 'Text' : 'Details', old.details.join('\n'), text.details.join('\n'));
    compare(diff, 'Explains', (old.explains ?? []).join(', '), (text.explains ?? []).join(', '));
    if (String(old.prints ?? '') !== String(text.prints ?? '')) {
      const was = (old.prints ?? []).map((print, i) => [print, i]).filter(([print]) => !text.prints.includes(print));
      if (!was.length) diff.append(node('p', 'The pictures changed.'));
      // The last picture of an animation shows everything.
      for (const [print, i] of was.slice(-1)) {
        const src = old.images?.[print];
        const name = old.prints.length > 1 ? 'Picture ' + (i + 1) : 'The picture';
        diff.append(node('p', name + (src ? ' before' : ' changed.')));
        if (!/^data:image\//.test(src)) continue;
        const image = node('img', '');
        image.src = src;
        image.alt = name + ' before';
        const figure = node('figure', '');
        figure.append(image);
        diff.append(figure);
      }
    }
    if (diff.childElementCount === 1) diff.append(node('p', 'The text changed and now matches your last confirmation again.'));
    card.append(diff);
  }
  // A changed cell shows its old text in the table itself. When two changed rows start with the same cell, only the list under the table shows them.
  function markCells(card, before) {
    const rows = [...card.querySelectorAll('.show tr')];
    const after = rows.map(row => row.dataset.row);
    const changed = (lines, others, cell) => lines.filter(line => !others.includes(line) && line.split(' · ')[0] === cell);
    for (const row of rows) {
      const now = row.dataset.row.split(' · ');
      const [was, ...more] = changed(before, after, now[0]);
      if (!was || more.length || before.includes(row.dataset.row) || changed(after, before, now[0]).length > 1) continue;
      const old = was.split(' · ');
      if (old.length !== now.length || now.length !== row.cells.length) continue;
      now.forEach((text, i) => { if (text !== old[i]) row.cells[i].prepend(node('del', old[i], 'was'), ' '); });
    }
  }
  function removal(container, id, { text, date }) {
    const box = node('details', '', 'removed');
    box.append(node('summary', 'Removed · ' + text.title));
    box.append(node('p', 'Last confirmed · ' + date));
    if (text.parent) box.append(node('p', 'Group · ' + text.parent));
    box.append(node('p', text.summary));
    if (text.chosen?.length) box.append(node('p', 'Chosen by the agent\n' + text.chosen.join('\n')));
    box.append(node('p', text.details.join('\n')));
    const dismiss = node('button', 'Confirm removal');
    dismiss.onclick = () => {
      saved.delete(id);
      save();
      paint();
    };
    box.append(dismiss);
    container.append(box);
  }

  // A personal reference copy can reveal edits made outside the guided workflow.
  // It never writes to the constitution or gives the agent permission to change it.
  const rulesKey = 'simplesdd:rules:' + project;
  function watchRules(clicked) {
    const button = byId('watch-rules');
    if (!button?.dataset) return;
    const current = button.dataset.rules;
    const label = byId('watch-label');
    const notice = byId('rules-notice');
    const diff = byId('rules-diff');
    try {
      const previous = localStorage.getItem(rulesKey);
      const changed = previous !== null && previous !== current;
      const same = previous === current;
      // The changes stand above the rules, with their button. Without a change the button stands below. After a click it stays where it is.
      const place = byId(changed ? 'rules-top' : 'rules-end');
      const watch = byId('rules-watch');
      if (!clicked && watch.parentElement !== place) place.append(watch);
      notice.hidden = !changed;
      diff.replaceChildren();
      if (current === undefined) {
        label.textContent = 'Cannot read CONSTITUTION.md. Check the format issues below.';
        button.hidden = true;
        return;
      }
      if (changed) compare(diff, 'Since your saved copy', previous, current);
      label.textContent = changed ? 'Review the edits before replacing your saved copy.'
        : same ? 'This file matches the copy saved in your browser.'
        : 'Save a copy in this browser to spot future changes.';
      button.textContent = changed ? 'Remember updated rules' : same ? 'Forget saved copy' : 'Remember these rules';
      button.onclick = () => {
        try {
          if (same) localStorage.removeItem(rulesKey);
          else localStorage.setItem(rulesKey, current);
          watchRules(true);
        } catch { warn(); }
      };
    } catch {
      label.textContent = 'Browser storage is unavailable. You can still read your rules.';
      button.hidden = true;
    }
  }

  // What the browser remembers of a visual: its pictures too, when they are small. They show what changed.
  function remember({ card, text }) {
    if (!text.prints?.length) return text;
    const images = {};
    [...card.querySelectorAll('.show img')].forEach((image, i) => {
      if (image.src.length < 150000) images[text.prints[i]] = image.src;
    });
    return { ...text, images };
  }

  function paint() {
    const counts = { specs: 0, architecture: 0, visuals: 0 };
    for (const item of items) {
      item.entry = saved.get(item.id);
      item.changed = !!item.entry && (item.entry.changed || item.entry.revision !== item.revision);
      item.confirmed = !!item.entry && !item.changed && !!item.button;
    }
    // A visual stays confirmed as long as everything that it explains does.
    for (const item of items) {
      item.own = item.changed;
      if (!item.explains.length || !item.entry) continue;
      item.changed ||= item.explains.some(other => other.changed);
      item.confirmed &&= item.explains.every(other => other.confirmed);
    }
    const jumps = new Map();
    for (const kind of Object.keys(counts)) {
      byId('review-' + kind)?.replaceChildren();
    }
    for (const item of items) {
      const { id, card, text, revision, button, entry, changed, confirmed, explains } = item;
      card.classList.toggle('changed', changed);
      card.classList.toggle('new', !changed && !confirmed);
      // The dot of the spec on the map.
      const dot = byId('dot-' + card.id);
      dot?.classList.toggle('ok', confirmed);
      dot?.classList.toggle('stale', changed);
      dot?.setAttribute('aria-label', text.title + ' · ' + (confirmed ? 'Confirmed' : changed ? 'Changed' : button ? 'New' : 'Not ready'));
      for (const old of card.querySelectorAll('.diff,.was')) old.remove();
      for (const mark of card.querySelectorAll('[data-card]')) {
        const other = explains.find(o => o.card.id === mark.dataset.card);
        mark.classList.toggle('ok', !!other?.confirmed);
        mark.classList.toggle('stale', !!other?.changed);
      }
      if (changed) {
        if (item.own && text.prints) markCells(card, entry.text.details);
        if (item.own) changes(card, entry, text);
        if (!jumps.has(text.kind)) {
          const jump = node('p', 'Changed since confirmation', 'jump');
          byId('review-' + text.kind).append(jump);
          jumps.set(text.kind, jump);
        }
        const link = node('a', text.title);
        link.href = '#' + card.id;
        jumps.get(text.kind).append(link);
      }
      // The visual shows the change itself. The words of its specs stand under it, folded.
      for (const other of explains) if (other.changed) changes(card, other.entry, other.text, other.text.title, !item.own);
      if (!button) continue;
      if (confirmed) counts[text.kind]++;
      const action = confirmed ? 'Undo confirmation for ' : changed ? 'Reconfirm ' : 'Confirm ';
      button.setAttribute('aria-pressed', !!confirmed);
      button.setAttribute('aria-label', action + text.title + (explains.length ? ' and what it explains' : ''));
      button.title = confirmed ? 'Confirmed by you · ' + entry.date + ' · Click to undo' : action + text.title;
      button.querySelector('.who').textContent = confirmed ? 'You' : changed ? 'Reconfirm' : 'Confirm';
      button.onclick = () => {
        // An undo brings back what stood there before the click, also the change that waited.
        const undo = (what) => what.entry.before ? saved.set(what.id, what.entry.before) : saved.delete(what.id);
        const date = new Date().toLocaleDateString();
        const confirm = (what, more) => saved.set(what.id, { text: remember(what), revision: what.revision, date, at: Date.now(), ...(what.changed && what.entry && { before: { ...what.entry, before: undefined } }), ...more });
        if (confirmed) {
          // An undo on a visual takes back what the click on the visual confirmed. What another confirmed visual explains stays.
          for (const other of explains) if (other.entry.via === id) {
            const next = items.find(v => v !== item && v.confirmed && v.entry.at >= other.entry.at && v.explains.includes(other));
            if (next) other.entry.via = next.id;
            else undo(other);
          }
          undo(item);
        } else {
          // What an earlier click on this visual confirmed stays: an undo belongs to the last click.
          for (const other of explains) {
            if (!other.confirmed) confirm(other, { via: id });
            else if (other.entry.via === id) delete other.entry.via;
          }
          confirm(item);
        }
        save();
        paint();
      };
    }
    if (valid) for (const [id, entry] of saved) {
      if (!ids.has(id) && Object.hasOwn(counts, entry.text.kind)) {
        removal(byId('review-' + entry.text.kind), id, entry);
      }
    }
    const specs = items.filter(item => item.text.kind === 'specs').length;
    if (specs) {
      byId('confirmed').textContent = counts.specs;
      byId('ring').style.setProperty('--part', 100 * counts.specs / specs + '%');
    }
    if (byId('topics-confirmed')) byId('topics-confirmed').textContent = counts.architecture;
    const visuals = items.filter(item => item.text.kind === 'visuals').length;
    if (byId('visuals-confirmed')) byId('visuals-confirmed').textContent = counts.visuals;
    if (byId('quicker')) byId('quicker').hidden = counts.visuals === visuals;
  }
  read();
  if (valid) {
    try { migrate(); } catch { warn(); }
    reconcile();
  } else keep();
  paint();
  watchRules();
  window.addEventListener('storage', event => {
    if (event.key === null || event.key === rulesKey) watchRules();
    if (event.key !== null && event.key !== key) return;
    read();
    paint();
  });
}
