// The map: every spec as a dot with its title. The spec items stand in a circle around their spec group.
// CSS alone places the titles, so none covers another.
// A dot links to its card. lib/review.mjs gives the dot the state of the card.
export function mapHtml(features, { children }, esc, mark) {
  const dot = (i, kind) => `<a${kind ? ` class="${kind}"` : ''} id="dot-s-${i}" href="#s-${i}"${features[i].parentIndex == null ? '' : ` data-group="s-${features[i].parentIndex}"`}>${mark(features[i])}<span><i>${esc(features[i].title)}</i></span></a>`;
  // One half of the circle. --out: how far a dot stands from the middle line, from 0 to 1.
  const half = (items) => `<ul>${items.map((i, at) => `<li style="--out:${Math.sqrt(1 - ((2 * at + 1) / items.length - 1) ** 4).toFixed(2)}">${dot(i)}</li>`).join('')}</ul>`;
  const groups = [];
  const alone = [];
  features.forEach((f, i) => {
    // A spec group inside a group has its own circle.
    const items = children[i].filter((kid) => !children[kid].length);
    const middle = Math.ceil(items.length / 2);
    if (children[i].length) groups.push(`<div class="round">${dot(i, 'group')}${half(items.slice(0, middle))}${half(items.slice(middle))}</div>`);
    else if (f.parentIndex == null) alone.push(dot(i, 'alone'));
  });
  return `${groups.length ? `<div class="groups" style="--groups:${groups.length}">${groups.join('')}</div>` : ''}${alone.length ? `<div class="loose">${alone.join('')}</div>` : ''}`;
}

// Runs in the page. It draws the lines, shows what belongs to the spec under the mouse and opens its card over the map.
// Returns a function that opens one card. It says whether the map shows it: in the list nothing opens.
export function map() {
  const byId = id => document.getElementById(id);
  const cloud = byId('map');
  const panel = byId('peek');
  if (!cloud?.querySelectorAll) return () => false;
  const [asList, asMap] = byId('view').children;
  const dots = [...cloud.querySelectorAll('a')];
  const lines = [];
  let chosen = null;
  let home = null;

  function join(a, b, kind, bent) {
    if (!a || !b || a === b || lines.some(({ ends }) => ends.includes(a) && ends.includes(b))) return;
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('class', kind);
    cloud.firstElementChild.append(path);
    lines.push({ ends: [a, b], path, bent });
  }
  // Inside a circle the lines are straight. A "(see Title)" line bends, to get around the dots of other specs.
  for (const dot of dots) join(byId('dot-' + dot.dataset.group), dot, 'tie', dot.matches('.group'));
  for (const link of document.querySelectorAll('#list .see')) join(byId('dot-' + link.closest('article').id), byId('dot-' + link.hash.slice(1)), 'see', true);
  function draw() {
    const { x, y } = cloud.getBoundingClientRect();
    const middle = new Map(dots.map(dot => {
      const box = dot.firstElementChild.getBoundingClientRect();
      return [dot, [box.x + box.width / 2 - x, box.y + box.height / 2 - y]];
    }));
    for (const { ends, path, bent } of lines) {
      const [[ax, ay], [bx, by]] = ends.map(dot => middle.get(dot)).sort((a, b) => a[0] - b[0]);
      const others = dots.filter(dot => bent && !ends.includes(dot)).map(dot => middle.get(dot));
      const bend = bent ? Math.min(.2, 80 / Math.hypot(bx - ax, by - ay)) : 0;
      // Of a few curves inside the map, the one that passes the fewest dots of other specs.
      const passed = ([cx, cy]) => others.filter(([ox, oy]) => {
        for (let t = 0; t < 1; t += .025) {
          if (Math.hypot((1 - t) ** 2 * ax + 2 * t * (1 - t) * cx + t * t * bx - ox, (1 - t) ** 2 * ay + 2 * t * (1 - t) * cy + t * t * by - oy) < 18) return true;
        }
      }).length;
      const [[, best]] = [1, -1, .4, -.4, 1.7, -1.7, 2.6, -2.6].map(side => [(ax + bx) / 2 + (by - ay) * bend * side, (ay + by) / 2 - (bx - ax) * bend * side])
        .filter(([, cy]) => ay + 2 * cy + by >= 0).map(curve => [passed(curve), curve]).sort((a, b) => a[0] - b[0]);
      path.setAttribute('d', `M${ax} ${ay}Q${best} ${bx} ${by}`);
    }
  }
  new ResizeObserver(draw).observe(cloud);

  // The spec under the mouse and its relations stay strong, the rest fades. An open card alone fades nothing.
  function light(dot) {
    const at = dot ?? chosen;
    const near = new Set([at]);
    for (const { ends, path } of lines) {
      path.classList.toggle('near', ends.includes(at));
      if (ends.includes(at)) ends.forEach(end => near.add(end));
    }
    for (const other of dots) {
      other.classList.toggle('near', near.has(other));
      other.classList.toggle('open', other === chosen);
    }
    cloud.classList.toggle('on', !!dot && dot !== chosen);
  }
  cloud.onmouseover = event => light(event.target.closest('a'));
  cloud.onmouseleave = () => light();
  cloud.addEventListener('focusin', ({ target }) => { if (target.matches(':focus-visible')) light(target); });
  cloud.addEventListener('focusout', () => light());

  // The real card moves into the panel, with its button and its links, and later back to its place in the list.
  function back() {
    if (home) home.prepend(panel.lastElementChild);
    home = chosen = null;
    panel.style.minHeight = '';
  }
  function peek(card) {
    const dot = !cloud.hidden && card && byId('dot-' + card.id);
    if (dot && dot === chosen) return true;
    back();
    chosen = dot || null;
    if (dot) {
      home = card.parentElement;
      panel.append(card);
      // Esc leads back to the dot.
      dot.focus({ preventScroll: true });
      panel.showPopover?.({ source: dot });
      panel.scrollTop = 0;
      // The list of changes goes away with the click on Confirm. The card keeps its height, so the button stays under the mouse.
      panel.style.minHeight = `min(48vh, ${panel.offsetHeight}px)`;
      // When the card opens, it does not cover its dot.
      cloud.style.marginBottom = panel.offsetHeight + 'px';
      dot.style.scrollMargin = `20px 0 ${panel.offsetHeight + 32}px`;
      dot.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
    } else panel.hidePopover?.();
    light();
    return !!dot;
  }
  // A click beside the card, Esc and the close button all end here.
  panel.addEventListener('toggle', ({ newState }) => {
    if (newState !== 'closed' || !chosen) return;
    if (panel.contains(byId(location.hash.slice(1)))) history.replaceState(null, '', '#specs');
    peek();
  });

  function turn(on) {
    peek();
    cloud.hidden = !on;
    cloud.style.marginBottom = '';
    byId('list').hidden = on;
    asList.setAttribute('aria-pressed', !on);
    asMap.setAttribute('aria-pressed', on);
  }
  // The browser remembers the view.
  const pick = (on) => () => {
    turn(on);
    try { localStorage.setItem('simplesdd:view', on ? 'map' : 'list'); } catch {}
  };
  asList.onclick = pick(false);
  asMap.onclick = pick(true);
  try { turn(localStorage.getItem('simplesdd:view') === 'map'); } catch {}
  return peek;
}
