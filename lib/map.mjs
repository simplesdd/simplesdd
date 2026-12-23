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

// Runs in the page. It draws the lines, shows what belongs to the spec under the mouse and opens its card beside its dot.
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
  let side = null;
  const arrow = shape('arrow');

  function shape(kind) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('class', kind);
    cloud.firstElementChild.append(path);
    return path;
  }
  function join(a, b, kind, bent) {
    if (!a || !b || a === b || lines.some(({ ends }) => ends.includes(a) && ends.includes(b))) return;
    lines.push({ ends: [a, b], path: shape(kind), bent });
  }
  // Inside a circle the lines are straight. A "(see Title)" line bends, to get around the dots of other specs.
  for (const dot of dots) join(byId('dot-' + dot.dataset.group), dot, 'tie', dot.matches('.group'));
  for (const link of document.querySelectorAll('#list .see')) join(byId('dot-' + link.closest('article').id), byId('dot-' + link.hash.slice(1)), 'see', true);
  function draw() {
    const { x, y } = cloud.getBoundingClientRect();
    const places = new Map(dots.map(dot => {
      const box = dot.firstElementChild.getBoundingClientRect();
      const title = dot.children[1]?.firstElementChild.getBoundingClientRect();
      return [dot, { at: [box.x + box.width / 2 - x, box.y + box.height / 2 - y], title: title && { left: title.left - x, right: title.right - x, top: title.top - y, bottom: title.bottom - y } }];
    }));
    const titles = [...places.values()].flatMap(({ title }) => title ?? []);
    // A bent line ends at the mark, or beside the title when the title stands between the two marks.
    const tip = (dot, other) => {
      const { at, title } = places.get(dot);
      const [towards] = places.get(other).at;
      if (title && title.left > at[0] && towards > title.right) return [title.right + 4, at[1]];
      if (title && title.right < at[0] && towards < title.left) return [title.left - 4, at[1]];
      return at;
    };
    for (const { ends, path, bent } of lines) {
      const [[ax, ay], [bx, by]] = ends.map((dot, at) => (bent ? tip(dot, ends[1 - at]) : places.get(dot).at)).sort((a, b) => a[0] - b[0]);
      const others = dots.filter(dot => bent && !ends.includes(dot)).map(dot => places.get(dot).at);
      const bend = bent ? Math.min(.2, 80 / Math.hypot(bx - ax, by - ay)) : 0;
      // Of a few curves inside the map, the one that passes the fewest dots of other specs and the fewest titles.
      const passed = ([cx, cy]) => {
        const points = Array.from({ length: 40 }, (_, at) => at / 40).map(t => [(1 - t) ** 2 * ax + 2 * t * (1 - t) * cx + t * t * bx, (1 - t) ** 2 * ay + 2 * t * (1 - t) * cy + t * t * by]);
        return others.filter(([ox, oy]) => points.some(([px, py]) => Math.hypot(px - ox, py - oy) < 18)).length
          + titles.filter(({ left, right, top, bottom }) => bent && points.some(([px, py]) => px > left && px < right && py > top && py < bottom)).length;
      };
      const [[, best]] = [1, -1, .4, -.4, 1.7, -1.7, 2.6, -2.6].map(side => [(ax + bx) / 2 + (by - ay) * bend * side, (ay + by) / 2 - (bx - ax) * bend * side])
        .filter(([, cy]) => ay + 2 * cy + by >= 0).map(curve => [passed(curve), curve]).sort((a, b) => a[0] - b[0]);
      path.setAttribute('d', `M${ax} ${ay}Q${best} ${bx} ${by}`);
    }
  }
  const show = () => panel.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  const again = () => { side = null; place(); };
  new ResizeObserver(() => { draw(); again(); }).observe(cloud);
  // In a very wide window the map moves with the page and keeps its size.
  let width = innerWidth;
  addEventListener('resize', () => { if (width !== (width = innerWidth)) again(); });
  // A card that grows upwards out of the window comes back into it.
  new ResizeObserver(() => {
    const { top } = panel.getBoundingClientRect();
    place();
    if (chosen && top >= 0 && panel.getBoundingClientRect().top < 0) show();
  }).observe(panel);

  // The card stands beside its dot, on the side where it hides the least: a dot that belongs to it counts three times, the switch twice.
  function place() {
    if (!chosen || !panel.offsetHeight) return;
    if (!side) panel.style.maxHeight = '';
    const { offsetWidth: wide, offsetHeight: high } = panel;
    const boxes = el => [...el.children].map(part => part.getBoundingClientRect());
    const own = boxes(chosen);
    const [left, top] = ['left', 'top'].map(edge => Math.min(...own.map(box => box[edge])));
    const [right, bottom] = ['right', 'bottom'].map(edge => Math.max(...own.map(box => box[edge])));
    const [across, down] = [(left + right) / 2, (top + bottom) / 2];
    const end = document.body.getBoundingClientRect().right - wide - 12;
    const spots = [across - wide / 2, across - 48, across - wide + 48].map(x => Math.max(12, Math.min(x, end)))
      .flatMap(x => [['under', x, bottom + 20], ['over', x, top - high - 20]]);
    spots.push(['right', right + 24, down - 48], ['left', left - wide - 24, down - 48]);
    const cost = ([, x, y]) => {
      const covers = box => box.left < x + wide && box.right > x && box.top < y + high && box.bottom > y;
      const others = dots.filter(dot => dot !== chosen && boxes(dot).some(covers));
      return (x < 12 || x > end || y + scrollY < 8 ? 100 : 0) + (covers(byId('view').getBoundingClientRect()) ? 2 : 0)
        + others.reduce((sum, dot) => sum + (dot.classList.contains('near') ? 3 : 1), 0);
    };
    // A card that grows keeps its side and does not slide.
    if (side) spots.forEach(spot => { spot[1] = parseFloat(panel.style.left) - scrollX; });
    const [best] = spots.filter(([name]) => !side || name === side).map(spot => [cost(spot), spot]).sort((a, b) => a[0] - b[0]);
    let [name, x, y] = best[1];
    side = name;
    // A card above its dot grows to the top of the page and then scrolls inside.
    if (side === 'over') {
      panel.style.maxHeight = `min(70vh, ${top + scrollY - 28}px)`;
      y = top - 20 - panel.offsetHeight;
    }
    const foot = y + panel.offsetHeight;
    panel.style.left = x + scrollX + 'px';
    panel.style.top = y + scrollY + 'px';
    // The arrow stands on the edge of the card and points at the dot.
    const { left: fromX, top: fromY } = cloud.getBoundingClientRect();
    const [atX, atY, step] = { under: [across, y, 'l8 -8 8 8'], over: [across, foot, 'l8 8 8 -8'], right: [x, down, 'l-8 8 8 8'], left: [x + wide, down, 'l8 8 -8 8'] }[side];
    const flat = side === 'under' || side === 'over';
    arrow.setAttribute('d', `M${atX - fromX - (flat ? 8 : 0)} ${atY - fromY - (flat ? 0 : 8)}${step}z`);
    // Room for a card that ends below the page, and for the dot when the page scrolls to the card.
    cloud.style.marginBottom = Math.max(0, foot + 16 - cloud.getBoundingClientRect().bottom) + 'px';
    panel.style.scrollMargin = (flat ? bottom - top + 36 : 12) + 'px';
  }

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
    arrow.setAttribute('d', '');
    home = chosen = side = null;
    panel.style.minHeight = panel.style.maxHeight = '';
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
      panel.style.minHeight = `min(70vh, ${panel.offsetHeight}px)`;
      light();
      place();
      show();
    } else {
      panel.hidePopover?.();
      light();
    }
    return !!dot;
  }
  // A click beside the card, Esc and the close button all end here.
  panel.addEventListener('toggle', ({ newState }) => {
    if (newState !== 'closed' || !chosen) return;
    if (panel.contains(byId(location.hash.slice(1)))) history.replaceState(null, '', '#specs');
    peek();
  });

  // The room under the map stays when a card closes: a page that moves under the finger opens the wrong spec.
  function turn(on) {
    peek();
    cloud.style.marginBottom = '';
    cloud.hidden = !on;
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
