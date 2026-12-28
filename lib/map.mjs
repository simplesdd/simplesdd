// The map: every spec as a dot with its title. The spec items stand in a circle around their spec group.
// It is one large sheet: the reader drags it, zooms in and zooms out. CSS alone places the titles, so none covers another.
// A dot links to its card. lib/review.mjs gives the dot the state of the card.
export function mapHtml(features, { children }, esc, mark) {
  const dot = (i, kind) => `<a${kind ? ` class="${kind}"` : ''} id="dot-s-${i}" href="#s-${i}"${features[i].parentIndex == null ? '' : ` data-group="s-${features[i].parentIndex}"`}${features[i].related?.length ? ` data-related="${features[i].related.map(({ index }) => `s-${index}`).join(' ')}"` : ''}>${mark(features[i])}<span><i>${esc(features[i].title)}</i></span></a>`;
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
  // Inside a circle the lines are straight. The line between two related specs bends, to get around other specs.
  for (const dot of dots) join(byId('dot-' + dot.dataset.group), dot, 'tie', dot.matches('.group'));
  for (const dot of dots) for (const id of (dot.dataset.related || '').split(' ')) join(dot, byId('dot-' + id), 'see', true);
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
  // One column leaves no room for the lines between two groups, so it must be much larger than two.
  let columnsNow = 0;
  function fit() {
    const [width, height] = [cloud.clientWidth, cloud.clientHeight - 56];
    const groups = world.querySelectorAll('.round').length;
    const fits = Array.from({ length: Math.max(1, Math.min(groups, 6)) }, (_, at) => at + 1).map(columns => {
      world.style.setProperty('--columns', columns);
      return [Math.min(1.4, width / world.offsetWidth, height / world.offsetHeight), columns];
    });
    const [, columns] = fits.reduce((a, b) => (b[0] > (a[1] === 1 ? a[0] * .75 : a[0] + .01) ? b : a));
    world.style.setProperty('--columns', columns);
    if (columnsNow !== (columnsNow = columns)) arrange();
    size = Math.min(1.4, width / world.offsetWidth, height / world.offsetHeight);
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

  // Where a spec stands on the sheet: its mark, the end of its title, and to which side it looks. A group in the middle looks to no side.
  function placeOf(dot) {
    const { x, y } = world.getBoundingClientRect();
    const real = value => value / size;
    const box = dot.firstElementChild.getBoundingClientRect();
    const words = dot.children[1]?.firstElementChild.getBoundingClientRect();
    const at = [real(box.x + box.width / 2 - x), real(box.y + box.height / 2 - y)];
    const title = words && { left: real(words.left - x), right: real(words.right - x), top: real(words.top - y), bottom: real(words.bottom - y) };
    const side = !title || dot.matches('.group,.alone') ? 0 : title.left > at[0] ? 1 : -1;
    return { at, title, side, end: side ? [side > 0 ? title.right + 4 : title.left - 4, at[1]] : at };
  }
  // A line as points, with the box around it and its length.
  function lineOf(points) {
    let [left, top, right, bottom, long] = [Infinity, Infinity, -Infinity, -Infinity, 0];
    points.forEach(([x, y], i) => {
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
      if (i) long += Math.hypot(x - points[i - 1][0], y - points[i - 1][1]);
    });
    return { points, left, top, right, bottom, long };
  }
  const apart = (a, b) => a.right < b.left || b.right < a.left || a.bottom < b.top || b.bottom < a.top;
  const leftOf = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  // How often two lines cross. Two lines of one spec start at the same point: that is no crossing.
  function crossings(one, two) {
    if (apart(one, two)) return 0;
    const [p, q] = [one.points, two.points];
    let count = 0;
    for (let i = 1; i < p.length; i++) for (let j = 1; j < q.length; j++) {
      if (leftOf(p[i - 1], p[i], q[j - 1]) * leftOf(p[i - 1], p[i], q[j]) < 0 && leftOf(q[j - 1], q[j], p[i - 1]) * leftOf(q[j - 1], q[j], p[i]) < 0) count++;
    }
    return count;
  }
  function crossed(line, others) {
    let count = 0;
    for (const other of others) count += crossings(line, other);
    return count;
  }
  // One way from a spec to another: a curve that leaves both to the side. It starts at the end of the title, or at the mark, through the circle.
  // `more` says how far it goes to the side.
  function wayOf(a, b, [inA, inB, more], steps) {
    const door = ({ at, end, side }, to, inner) => (!side ? [at, Math.sign(to.at[0] - at[0]) || 1] : inner ? [[at[0] - side * 11, at[1]], -side] : [end, side]);
    const [[from, one], [to, two]] = [door(a, b, inA), door(b, a, inB)];
    const reach = more * (one === two ? 30 + Math.min(70, Math.abs(to[1] - from[1]) / 5) : Math.max(36, Math.abs(to[0] - from[0]) / 2));
    const stops = [from, [from[0] + one * reach, from[1]], [to[0] + two * reach, to[1]], to];
    const points = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, u = 1 - t;
      const share = [u * u * u, 3 * t * u * u, 3 * t * t * u, t * t * t];
      points.push([0, 1].map(axis => share[0] * stops[0][axis] + share[1] * stops[1][axis] + share[2] * stops[2][axis] + share[3] * stops[3][axis]));
    }
    return { stops, ...lineOf(points) };
  }
  // The simplest way comes first. A way through a circle is the last choice.
  const WAYS = [[0, 0], [0, 1], [1, 0], [1, 1]].flatMap(([a, b]) => [1, 1.5, .6, 2.2].map((more, i) => ({ kind: [a, b, more], base: 3 * (a + b) + i * .2 })));

  // Each spec takes the place around its group where its lines are short and cross the least. Specs with no line keep the order of the files.
  const rounds = [...world.querySelectorAll('.round')].map(round => {
    const halves = [...round.querySelectorAll('ul')];
    return { round, group: round.firstElementChild, halves, items: [...round.querySelectorAll('li a')], sides: halves.map(half => [...half.querySelectorAll('a')]) };
  });
  const inFiles = rounds.map(({ sides }) => sides);
  // How far a spec stands from the middle line. mapHtml has the same numbers.
  const outOf = (at, count) => Math.sqrt(1 - ((2 * at + 1) / count - 1) ** 4);
  const put = ({ halves, sides }) => sides.forEach((half, i) => halves[i].replaceChildren(...half.map((dot, at) => {
    dot.parentElement.style.setProperty('--out', outOf(at, half.length).toFixed(2));
    return dot.parentElement;
  })));
  function arrange() {
    const seen = lines.filter(({ bent }) => bent);
    if (!rounds.length || !seen.length) return;
    const focus = document.activeElement;
    // It starts from the order of the files, so the same width always gives the same map.
    // A circle keeps its height, so the circles stay where they are.
    rounds.forEach((round, i) => {
      round.sides = inFiles[i];
      put(round);
      round.round.style.height = '';
    });
    const highs = rounds.map(({ round }) => round.offsetHeight);
    rounds.forEach(({ round }, i) => { round.style.height = highs[i] + 'px'; });
    const places = new Map(dots.map(dot => [dot, placeOf(dot)]));
    const wide = new Map(dots.map(dot => [dot, Math.abs(places.get(dot).end[0] - places.get(dot).at[0])]));
    const edge = world.offsetWidth;
    const others = dot => seen.flatMap(({ ends: [a, b] }) => (a === dot ? [b] : b === dot ? [a] : []));
    // Where the dots of a circle stand when its halves hold these specs. The CSS of .round has the same numbers.
    const highOf = count => count * (count > 3 ? 38 : 50);
    const seat = ({ group, sides }) => sides.forEach((half, i) => half.forEach((dot, at) => {
      const [x, y] = places.get(group).at, side = i ? 1 : -1;
      const here = [x + side * (62 * outOf(at, half.length) + 10), y + (at - (half.length - 1) / 2) * highOf(half.length) / half.length];
      places.set(dot, { at: here, side, end: [here[0] + side * wide.get(dot), here[1]] });
    }));
    const tiesOf = ({ group, items }) => items.map(dot => lineOf([places.get(group).at, places.get(dot).at]));
    const route = ({ ends: [a, b] }) => wayOf(places.get(a), places.get(b), WAYS[0].kind, 6);
    // What the lines of one circle cost: their length, what they cross and whether they leave the sheet. It stops at `limit`: then another order is better.
    const costOf = (mine, others, own, limit) => {
      let sum = 0;
      for (const [at, line] of mine.entries()) {
        const way = line.way = route(line);
        sum += way.long / 60 + (way.left < 0 || way.right > edge ? 3 : 0);
        for (let i = 0; i < at; i++) sum += 3 * crossings(way, mine[i].way);
        sum += 2 * crossed(way, own);
        if (sum < limit) sum += 3 * crossed(way, others.ways);
        if (sum < limit) sum += 2 * crossed(way, others.ties);
        if (sum >= limit) return Infinity;
      }
      return sum;
    };
    // The first guess: a spec looks to the side of the specs that it is related to, and stands as high as they do.
    for (const round of rounds) {
      const [x, y] = places.get(round.group).at;
      const pull = dot => others(dot).reduce((sum, other) => sum + (Math.sign(Math.round((places.get(other).at[0] - x) / 200)) || Math.sign(edge / 2 - x) / 2), 0);
      const high = dot => others(dot).reduce((sum, other) => sum + places.get(other).at[1], 0) / (others(dot).length || 1) || y;
      const count = round.items.length;
      // One half can hold more specs than the other as long as the circle does not get higher.
      let least = Math.floor(count / 2);
      if (least > 1 && highOf(count - least + 1) < highOf(Math.ceil(count / 2)) + 3 && count % 2 === 0) least--;
      const right = Math.min(count - least, Math.max(least, round.items.filter(dot => pull(dot) > 0).length));
      const sorted = [...round.items].sort((a, b) => pull(a) - pull(b));
      round.least = least;
      round.sides = [sorted.slice(0, count - right), sorted.slice(count - right)].map(half => half.sort((a, b) => high(a) - high(b)));
      seat(round);
    }
    for (const line of seen) line.way = route(line);
    for (const round of rounds) round.ties = tiesOf(round);
    // Then it tries each change of two specs and each move to the other side, and keeps what is better.
    // A map with very many lines gets fewer turns, so that it opens fast.
    for (let left = Math.max(1, Math.min(8, Math.round(160 / seen.length))), better = true; better && left; left--) {
      better = false;
      for (const round of rounds) {
        const mine = seen.filter(({ ends }) => ends.some(dot => round.items.includes(dot)));
        if (!mine.length) continue;
        const others = { ways: seen.filter(line => !mine.includes(line)).map(({ way }) => way), ties: rounds.flatMap(other => (other === round ? [] : other.ties)) };
        let best = costOf(mine, others, tiesOf(round), Infinity), kept = round.sides;
        const [left, right] = kept, all = [...left, ...right];
        const tries = [];
        for (let i = 0; i < all.length; i++) {
          for (let k = i + 1; k < all.length; k++) {
            if (!mine.some(({ ends }) => ends.includes(all[i]) || ends.includes(all[k]))) continue;
            const next = [...all];
            [next[i], next[k]] = [next[k], next[i]];
            tries.push([next.slice(0, left.length), next.slice(left.length)]);
          }
          const from = i < left.length ? 0 : 1;
          if (kept[from].length <= round.least) continue;
          for (let at = 0; at <= kept[1 - from].length; at++) {
            const next = kept.map(half => half.filter(dot => dot !== all[i]));
            next[1 - from].splice(at, 0, all[i]);
            tries.push(next);
          }
        }
        for (const sides of tries) {
          round.sides = sides;
          seat(round);
          const cost = costOf(mine, others, tiesOf(round), best - .01);
          if (cost < best) [best, kept, better] = [cost, sides, true];
        }
        round.sides = kept;
        seat(round);
        round.ties = tiesOf(round);
        for (const line of mine) line.way = route(line);
      }
    }
    rounds.forEach(put);
    if (dots.includes(focus)) focus.focus({ preventScroll: true });
  }

  function draw() {
    const places = new Map(dots.map(dot => [dot, placeOf(dot)]));
    const drawn = new Map();
    for (const line of lines) if (!line.bent) {
      const tie = lineOf(line.ends.map(dot => places.get(dot).at));
      drawn.set(line, tie);
      line.path.setAttribute('d', `M${tie.points.join('L')}`);
    }
    // Of a few ways the one that crosses the fewest lines, dots and titles. The second turn knows all lines.
    const seen = lines.filter(({ bent }) => bent);
    // A box, and the line through its middle: a way can pass a title between two of its points.
    const boxOf = (left, top, right, bottom) => ({ left, top, right, bottom, points: [[left, (top + bottom) / 2], [right, (top + bottom) / 2]] });
    const hides = (way, box) => !apart(way, box) && (crossings(way, box) || way.points.some(([x, y]) => x > box.left && x < box.right && y > box.top && y < box.bottom));
    const things = [...places].flatMap(([dot, { at: [x, y], title }]) => [{ dot, box: boxOf(x - 14, y - 14, x + 14, y + 14) }, ...(title ? [{ dot, box: boxOf(title.left - 2, title.top, title.right + 2, title.bottom) }] : [])]);
    const rounds = seen.length > 60 ? 1 : 2;
    for (let round = 1; round <= rounds; round++) for (const line of seen) {
      const [a, b] = line.ends.map(dot => places.get(dot));
      let best = null, least = Infinity;
      for (const { kind, base } of WAYS) {
        if (base >= least) continue;
        const way = wayOf(a, b, kind, 14);
        let cost = base + way.long / 150 + (way.left < 0 || way.right > world.offsetWidth ? 1 : 0);
        for (const [other, there] of drawn) if (cost < least && other !== line) cost += (other.bent ? 3 : 1) * crossings(way, there);
        for (const { dot, box } of things) if (cost < least && !line.ends.includes(dot) && hides(way, box)) cost += 6;
        if (cost < least - .001) [best, least] = [way, cost];
      }
      drawn.set(line, best);
      const [from, ...stops] = best.stops;
      if (round === rounds) line.path.setAttribute('d', `M${from}C${stops}`);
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
