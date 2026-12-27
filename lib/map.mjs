// The map: every spec as a dot with its title. The spec items stand in a circle around their spec group.
// It is one large sheet: the reader drags it, zooms in and zooms out. CSS alone places the titles, so none covers another.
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
  return `<div id="world"><svg aria-hidden="true"></svg>${groups.length ? `<div class="groups">${groups.join('')}</div>` : ''}${alone.length ? `<div class="loose">${alone.join('')}</div>` : ''}</div>
<svg id="tip" aria-hidden="true"></svg>
<div id="zoom" role="group" aria-label="Zoom"><button aria-label="Zoom out" title="Zoom out">−</button><button title="Show the whole map">100%</button><button aria-label="Zoom in" title="Zoom in">+</button></div>`;
}

// Runs in the page. It draws the lines, shows what belongs to the spec under the mouse and opens its card beside its dot.
// Returns a function that opens one card. It says whether the map shows it: in the list nothing opens.
// `kept` is the place on the map where the reader was before the page loaded again.
export function map(kept) {
  const byId = id => document.getElementById(id);
  const cloud = byId('map');
  const panel = byId('peek');
  if (!cloud?.querySelectorAll) return Object.assign(() => false, { turn() {}, at: () => null });
  const world = byId('world');
  const [asList, asMap] = byId('view').children;
  const dots = [...cloud.querySelectorAll('a')];
  const lines = [];
  let chosen = null;
  let home = null;
  let side = null;
  const arrow = shape('arrow', byId('tip'));

  function shape(kind, sheet = world.firstElementChild) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('class', kind);
    sheet.append(path);
    return path;
  }
  function join(a, b, kind, bent) {
    if (!a || !b || a === b || lines.some(({ ends }) => ends.includes(a) && ends.includes(b))) return;
    lines.push({ ends: [a, b], path: shape(kind), bent });
  }
  // Inside a circle the lines are straight. A "(see Title)" line bends, to get around the dots of other specs.
  for (const dot of dots) join(byId('dot-' + dot.dataset.group), dot, 'tie', dot.matches('.group'));
  for (const link of document.querySelectorAll('#list .see')) join(byId('dot-' + link.closest('article').id), byId('dot-' + link.hash.slice(1)), 'see', true);
  // Where the sheet stands: its left and top edge in the frame, and its size. 1 is the real size.
  let [x, y, size] = [0, 0, 1];
  let moved = false;
  function apply() {
    // Some of the sheet always stays in the frame.
    x = Math.min(cloud.clientWidth - 80, Math.max(80 - world.offsetWidth * size, x));
    y = Math.min(cloud.clientHeight - 80, Math.max(80 - world.offsetHeight * size, y));
    world.style.transform = `translate(${x}px,${y}px) scale(${size})`;
    const grid = 26 * size * (size < .55 ? 2 : 1);
    cloud.style.backgroundSize = `${grid}px ${grid}px`;
    cloud.style.backgroundPosition = `${x}px ${y}px`;
    byId('zoom').children[1].textContent = Math.round(100 * size) + '%';
    // A card closes when its dot leaves the frame.
    if (chosen) {
      const dot = chosen.firstElementChild.getBoundingClientRect(), frame = cloud.getBoundingClientRect();
      if (dot.right < frame.left || dot.left > frame.right || dot.bottom < frame.top || dot.top > frame.bottom) (panel.hidePopover ? panel.hidePopover() : peek());
    } else cloud.style.marginBottom = '';
    again();
  }
  // The whole sheet in the frame, above the zoom buttons. The groups stand in as many columns as make it largest.
  function fit() {
    const [width, height] = [cloud.clientWidth, cloud.clientHeight - 56];
    const groups = world.querySelectorAll('.round').length;
    const fits = Array.from({ length: Math.max(1, Math.min(groups, 6)) }, (_, at) => at + 1).map(columns => {
      world.style.setProperty('--columns', columns);
      return [Math.min(1.4, width / world.offsetWidth, height / world.offsetHeight), columns];
    });
    const [best, columns] = fits.reduce((a, b) => (b[0] > a[0] + .01 ? b : a));
    world.style.setProperty('--columns', columns);
    size = best;
    [x, y] = [(width - world.offsetWidth * size) / 2, (height - world.offsetHeight * size) / 2];
    moved = false;
    apply();
    draw();
  }
  // Zooms and keeps the point under the mouse or between the fingers in its place.
  function zoom(by, atX = cloud.clientWidth / 2, atY = cloud.clientHeight / 2) {
    const next = Math.min(2.5, Math.max(.15, size * by));
    [x, y] = [atX - (atX - x) * next / size, atY - (atY - y) * next / size];
    size = next;
    moved = true;
    apply();
  }
  const spot = ({ clientX, clientY }) => {
    const { left, top } = cloud.getBoundingClientRect();
    return [clientX - left, clientY - top];
  };
  // The wheel of a mouse zooms. Two fingers on a touchpad move the map, and a pinch zooms: the browser reports it with Ctrl.
  let [wheel, turned] = [false, 0];
  cloud.addEventListener('wheel', event => {
    event.preventDefault();
    // Firefox tells the lines of a mouse wheel only when deltaMode is read first.
    const { deltaMode, deltaX, deltaY, wheelDeltaY = 0, timeStamp } = event;
    // The first event of a move says what it is: one step of a mouse wheel is 120. In a browser that is zoomed the number is smaller.
    const step = [1, devicePixelRatio].some(scale => Math.round(wheelDeltaY * scale) % 120 === 0) || Math.abs(Math.abs(wheelDeltaY / deltaY) - 1.2) < .01;
    if (timeStamp - turned > 200) wheel = deltaMode || (!deltaX && wheelDeltaY && step);
    turned = timeStamp;
    if (wheel || event.ctrlKey) return zoom(Math.exp(-Math.sign(deltaY) * Math.min(.2, Math.abs(deltaY) * (deltaMode ? .06 : wheel ? .002 : .01))), ...spot(event));
    [x, y, moved] = [x - deltaX, y - deltaY, true];
    apply();
  }, { passive: false });
  const fingers = new Map();
  let dragged = false;
  cloud.addEventListener('pointerdown', event => {
    if (event.button || event.target.closest('#zoom')) return;
    if (!fingers.size) dragged = false;
    fingers.set(event.pointerId, spot(event));
  });
  addEventListener('pointermove', event => {
    const before = fingers.get(event.pointerId);
    if (!before) return;
    const now = spot(event);
    // A hand that shakes a little on a click does not move the map.
    if (!dragged && Math.hypot(now[0] - before[0], now[1] - before[1]) < 5) return;
    if (!dragged) cloud.setPointerCapture(event.pointerId);
    dragged = moved = true;
    cloud.classList.add('drag');
    const other = [...fingers].find(([id]) => id !== event.pointerId)?.[1];
    fingers.set(event.pointerId, now);
    const share = other ? 2 : 1;
    [x, y] = [x + (now[0] - before[0]) / share, y + (now[1] - before[1]) / share];
    if (!other) return apply();
    const far = at => Math.max(20, Math.hypot(at[0] - other[0], at[1] - other[1]));
    zoom(far(now) / far(before), (now[0] + other[0]) / 2, (now[1] + other[1]) / 2);
  });
  for (const name of ['pointerup', 'pointercancel']) addEventListener(name, event => {
    fingers.delete(event.pointerId);
    if (!fingers.size) cloud.classList.remove('drag');
  });
  cloud.addEventListener('dragstart', event => event.preventDefault());
  // The end of a drag is no click on a spec.
  cloud.addEventListener('click', event => {
    if (dragged && event.target.closest('a')) {
      event.preventDefault();
      event.stopPropagation();
    }
    dragged = false;
  }, true);
  const [less, whole, more] = byId('zoom').children;
  less.onclick = () => zoom(1 / 1.3);
  more.onclick = () => zoom(1.3);
  whole.onclick = fit;
  cloud.addEventListener('keydown', event => {
    const act = { '+': more, '=': more, '-': less, 0: whole }[event.key];
    if (!act || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    act.onclick();
  });
  // A spec outside the frame comes to the middle.
  function bring(dot) {
    const box = dot.getBoundingClientRect(), frame = cloud.getBoundingClientRect();
    if (box.left > frame.left + 8 && box.right < frame.right - 8 && box.top > frame.top + 8 && box.bottom < frame.bottom - 8) return;
    x += frame.left + frame.width / 2 - (box.left + box.right) / 2;
    y += frame.top + frame.height / 3 - (box.top + box.bottom) / 2;
    moved = true;
    apply();
  }

  function draw() {
    const { x, y } = world.getBoundingClientRect();
    const real = value => value / size;
    const places = new Map(dots.map(dot => {
      const box = dot.firstElementChild.getBoundingClientRect();
      const title = dot.children[1]?.firstElementChild.getBoundingClientRect();
      return [dot, { at: [real(box.x + box.width / 2 - x), real(box.y + box.height / 2 - y)], title: title && { left: real(title.left - x), right: real(title.right - x), top: real(title.top - y), bottom: real(title.bottom - y) } }];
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
  // The map fills its frame again when the window changes, until the reader moves it.
  new ResizeObserver(() => {
    if (!cloud.clientWidth) return;
    if (moved) apply();
    else fit();
  }).observe(cloud);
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
  cloud.addEventListener('focusin', ({ target }) => {
    if (!dots.includes(target) || !target.matches(':focus-visible')) return;
    bring(target);
    light(target);
  });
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
    if (dot) bring(dot);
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
    if (panel.contains(byId(location.hash.slice(1)))) history.replaceState(null, '', cloud.hidden ? '#specs' : '#specs-map');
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
  // The address names the view, so a bookmark opens the map.
  const pick = (on) => () => {
    turn(on);
    history.replaceState(null, '', on ? '#specs-map' : '#specs');
  };
  asList.onclick = pick(false);
  asMap.onclick = pick(true);
  turn(!!kept);
  if (kept) fit();
  if (kept?.moved) {
    [x, y, size, moved] = [kept.x, kept.y, kept.size, true];
    apply();
  }
  return Object.assign(peek, { turn, at: () => (cloud.hidden ? null : { x, y, size, moved, read: panel.scrollTop, card: chosen && home ? panel.lastElementChild.dataset.key : '' }) });
}
