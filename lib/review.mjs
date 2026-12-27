// Shows what is confirmed, what changed since then and what is gone. The confirmations come from the files:
// `entries` holds the date, the check and the words of each. `send` saves a click there. A copy of the page has no `send`: it uses `toggle` itself.
export function review({ valid, entries, toggle, send, say }) {
  const byId = id => document.getElementById(id);
  const items = [...document.querySelectorAll('article')].map(card => ({
    card, key: card.dataset.key, check: card.dataset.check, text: JSON.parse(card.dataset.text), button: card.querySelector('.confirm'),
  }));
  // The specs and topics that a visual explains. The visual confirms the ones that can be confirmed.
  for (const item of items) {
    const named = (item.card.dataset.explains || '').split(' ');
    item.parts = items.filter(other => other.button && named.includes(other.card.id));
    item.explains = item.parts.map(other => other.key);
    item.ready = !!item.button;
  }
  const keys = new Set(items.map(item => item.key));
  let saved = new Map(entries);
  const undo = new Map();
  const node = (tag, text, className = '') => {
    const el = document.createElement(tag);
    el.textContent = text;
    el.className = className;
    return el;
  };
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
    compare(diff, 'Summary', old.summary, text.summary);
    compare(diff, 'Chosen by the agent', old.chosen.join('\n'), text.chosen.join('\n'));
    compare(diff, text.prints ? 'Text' : 'Details', old.details.join('\n'), text.details.join('\n'));
    if (String(old.prints ?? '') !== String(text.prints ?? '')) {
      const other = text.prints.map((print, i) => (print === old.prints[i] ? 0 : i + 1)).filter(Boolean);
      diff.append(node('p', text.prints.length > 1 && other.length === 1 ? 'Picture ' + other[0] + ' changed.' : text.prints.length > 1 ? 'The pictures changed.' : 'The picture changed.'));
    }
    if (diff.childElementCount === 1) diff.append(node('p', 'The words changed. The old ones are not saved.'));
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
  function removal(container, key, { text, date }, open) {
    const box = node('details', '', 'removed');
    box.open = open;
    box.append(node('summary', 'Removed · ' + text.title));
    box.append(node('p', 'Last confirmed · ' + date));
    box.append(node('p', text.summary));
    if (text.chosen.length) box.append(node('p', 'Chosen by the agent\n' + text.chosen.join('\n')));
    box.append(node('p', text.details.join('\n')));
    const dismiss = node('button', 'Confirm removal');
    dismiss.onclick = () => click('/forget', { key }, () => saved.delete(key));
    box.append(dismiss);
    container.append(box);
  }

  // The page shows a click only after it is saved.
  let busy = false;
  async function click(path, body, alone) {
    if (!send) {
      alone();
      say();
      return paint();
    }
    if (busy) return;
    busy = true;
    const answer = await send(path, body);
    busy = false;
    if (!answer) return;
    saved = new Map(answer.entries);
    paint();
  }

  function paint() {
    const counts = { specs: 0, architecture: 0, visuals: 0 };
    for (const item of items) {
      item.entry = saved.get(item.key);
      item.changed = !!item.entry && item.entry.check !== item.check;
      item.confirmed = !!item.entry && !item.changed && item.ready;
    }
    // A visual stays confirmed as long as everything that it explains does.
    for (const item of items) {
      item.own = item.changed;
      if (!item.parts.length || !item.entry) continue;
      item.changed ||= item.parts.some(other => other.changed);
      item.confirmed &&= item.parts.every(other => other.confirmed);
    }
    const jumps = new Map();
    const read = [...document.querySelectorAll('.removed[open]>summary')].map(s => s.textContent);
    for (const kind of Object.keys(counts)) {
      byId('review-' + kind)?.replaceChildren();
    }
    for (const item of items) {
      const { key, card, text, button, entry, changed, confirmed, parts } = item;
      card.classList.toggle('changed', changed);
      card.classList.toggle('new', !changed && !confirmed);
      // The dot of the spec on the map.
      const dot = byId('dot-' + card.id);
      dot?.classList.toggle('ok', confirmed);
      dot?.classList.toggle('stale', changed);
      dot?.setAttribute('aria-label', text.title + ' · ' + (confirmed ? 'Confirmed' : changed ? 'Changed' : button ? 'New' : 'Not ready'));
      for (const old of card.querySelectorAll('.diff,.was')) old.remove();
      for (const mark of card.querySelectorAll('[data-card]')) {
        const other = parts.find(o => o.card.id === mark.dataset.card);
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
      for (const other of parts) if (other.changed) changes(card, other.entry, other.text, other.text.title, !item.own);
      if (!button) continue;
      if (confirmed) counts[text.kind]++;
      const action = confirmed ? 'Undo confirmation for ' : changed ? 'Reconfirm ' : 'Confirm ';
      button.setAttribute('aria-pressed', !!confirmed);
      button.setAttribute('aria-label', action + text.title + (parts.length ? ' and what it explains' : ''));
      button.title = confirmed ? 'Confirmed on ' + entry.date + ' · Click to undo' : action + text.title;
      button.querySelector('.who').textContent = confirmed ? 'Confirmed' : changed ? 'Reconfirm' : 'Confirm';
      button.onclick = () => {
        const seen = Object.fromEntries([item, ...parts].map(part => [part.key, part.check]));
        const date = new Date().toLocaleDateString('sv');
        click('/confirm', { key, seen }, () => toggle(items, saved, undo, key, part => ({ date, check: part.check, text: part.text })));
      };
    }
    if (valid) for (const [key, entry] of saved) {
      if (!keys.has(key) && Object.hasOwn(counts, entry.text.kind)) removal(byId('review-' + entry.text.kind), key, entry, read.includes('Removed · ' + entry.text.title));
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
  paint();
}
