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
    catch { warn(); }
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
    const same = (t) => JSON.stringify([t.title, t.summary, t.chosen ?? [], t.details]);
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

  // Mark the changed words. Skip matching lines at either end of long detail lists.
  function compare(container, label, before, after) {
    if (before === after) return;
    // Keep separate edits on separate lines, especially in a long constitution.
    const oldLines = before.split('\n'), newLines = after.split('\n');
    if (oldLines.length > 1 && oldLines.length === newLines.length) {
      oldLines.forEach((line, i) => compare(container, label, line, newLines[i]));
      return;
    }
    const words = s => s.split(/(\s+)/);
    const a = words(before);
    const b = words(after);
    let start = 0;
    while (start < a.length && a[start] === b[start]) start++;
    let left = a.length, right = b.length;
    while (left > start && right > start && a[left - 1] === b[right - 1]) { left--; right--; }
    const p = node('p', '');
    const prefix = a.slice(0, start).join('').split('\n').at(-1);
    p.append(node('b', label + ' · '), prefix.replace(/^(\d+\. )\*\*(.+?)\*\*/, '$1$2').replace(/^- /, ''));
    const removed = a.slice(start, left).join('');
    const added = b.slice(start, right).join('');
    const pair = removed && added && removed.length + added.length < 24;
    const edit = pair ? node('span', '', 'edit') : p;
    if (removed) edit.append(node('del', removed));
    if (removed && added) edit.append(' ');
    if (added) edit.append(node('ins', added));
    if (pair) p.append(edit);
    p.append(a.slice(left).join('').split('\n')[0]);
    container.append(p);
  }
  function changes(card, entry, text) {
    const diff = node('details', '', 'diff');
    diff.open = true;
    diff.append(node('summary', 'Changes since you confirmed · ' + entry.date));
    const old = entry.text;
    compare(diff, 'Title', old.title, text.title);
    compare(diff, 'Group', old.parent, text.parent);
    compare(diff, 'Summary', old.summary, text.summary);
    compare(diff, 'Chosen by the agent', (old.chosen ?? []).join('\n'), text.chosen.join('\n'));
    compare(diff, 'Details', old.details.join('\n'), text.details.join('\n'));
    if (diff.childElementCount === 1) diff.append(node('p', 'The text changed and now matches your last confirmation again.'));
    card.append(diff);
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
  function watchRules() {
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
          watchRules();
        } catch { warn(); }
      };
    } catch {
      label.textContent = 'Browser storage is unavailable. You can still read your rules.';
      button.hidden = true;
    }
  }

  function paint() {
    const counts = { specs: 0, architecture: 0 };
    const jumps = new Map();
    for (const kind of Object.keys(counts)) {
      byId('review-' + kind)?.replaceChildren();
    }
    for (const { id, card, text, revision, button } of items) {
      const entry = saved.get(id);
      const changed = entry && (entry.changed || entry.revision !== revision);
      const confirmed = entry && !changed && button;
      card.classList.toggle('changed', !!changed);
      card.classList.toggle('new', !entry);
      card.querySelector('.diff')?.remove();
      if (changed) {
        changes(card, entry, text);
        if (!jumps.has(text.kind)) {
          const jump = node('p', 'Changed since confirmation', 'jump');
          byId('review-' + text.kind).append(jump);
          jumps.set(text.kind, jump);
        }
        const link = node('a', text.title);
        link.href = '#' + card.id;
        jumps.get(text.kind).append(link);
      }
      if (!button) continue;
      if (confirmed) counts[text.kind]++;
      const action = confirmed ? 'Undo confirmation for ' : changed ? 'Confirm changes to ' : 'Confirm ';
      button.setAttribute('aria-pressed', !!confirmed);
      button.setAttribute('aria-label', action + text.title);
      button.title = confirmed ? 'Confirmed by you · ' + entry.date + ' · Click to undo' : action + text.title;
      button.querySelector('.who').textContent = confirmed ? 'You' : changed ? 'Changed' : 'New';
      button.onclick = () => {
        if (confirmed) saved.delete(id);
        else saved.set(id, { text, revision, date: new Date().toLocaleDateString() });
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
