import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { render } from '../lib/dashboard.mjs';
import { map } from '../lib/map.mjs';
import { load } from '../lib/parse.mjs';

const petStore = () => load(fileURLToPath(new URL('./fixtures/pet-store', import.meta.url)));
const mapOf = (data) => render(data).match(/<div id="map" hidden>([\s\S]*?)\n<div id="peek"/)?.[1];
const dotsOf = (html) => [...html.matchAll(/<a(?: class="(\w+)")? id="dot-s-(\d+)" href="#s-(\d+)"(?: data-group="s-(\d+)")?>[\s\S]*?<i>([^<]*)<\/i>/g)].map((m) => m.slice(1, 6));

test('the map has one dot for each spec: the items stand around their group, a spec without a group stands below', () => {
  const data = petStore();
  const html = mapOf(data);
  assert.deepEqual(dotsOf(html), [
    ['group', '0', '0', undefined, 'Shopping for pet food'],
    [undefined, '1', '1', '0', 'Pet food filters'],
    [undefined, '2', '2', '0', 'Store pickup'],
    ['alone', '3', '3', undefined, 'Low stock alerts'],
  ]);
  const [around, below] = html.split('<div class="loose">');
  assert.equal(dotsOf(around).length, 3);
  assert.equal(dotsOf(below).length, 1);
  // Topics and visuals have no dot, so the dots match the number of specs above the tabs.
  assert.doesNotMatch(html, /#a-topic|#v-/);
});

test('a group inside a group has its own circle and a line to the group above it', () => {
  const data = petStore();
  const [top, item] = data.features;
  data.features.push({ ...top, title: 'Inner group', parentIndex: 0 }, { ...item, title: 'Inner item', parentIndex: 4 });
  const html = mapOf(data);
  assert.equal(html.match(/<div class="round">/g).length, 2);
  assert.deepEqual(dotsOf(html).filter((dot) => /Inner/.test(dot[4])), [['group', '4', '4', '0', 'Inner group'], [undefined, '5', '5', '4', 'Inner item']]);
  assert.equal(dotsOf(html).length, 6);
});

test('the map draws a blue line for the line `Related:`, not for a mention in the text', () => {
  const data = petStore();
  data.features[1].details.push('- Sold out food stays on the list (see Low stock alerts).');
  assert.doesNotMatch(mapOf(data), /data-related/);
  data.features[1].related = [{ title: 'Low stock alerts', index: 3 }, { title: 'Store pickup', index: 2 }];
  assert.match(mapOf(data), /id="dot-s-1" href="#s-1" data-group="s-0" data-related="s-3 s-2"/);
  assert.match(render(data), /<br>Related: <a class="see" href="#s-3">Low stock alerts<\/a>, <a class="see" href="#s-2">Store pickup<\/a><\/details>/);
});

test('the map escapes titles, marks a spec that cannot be confirmed yet and needs two specs', () => {
  const data = petStore();
  data.features[1].title = '"><img src=x>';
  Object.assign(data.features[2], { question: true, questions: ['Who pays?'] });
  const html = mapOf(data);
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /<i>&quot;&gt;&lt;img src=x&gt;<\/i>/);
  assert.equal(html.match(/class="ask"/g).length, 1);
  assert.match(html, /id="dot-s-2"[\s\S]*?class="ask"[\s\S]*?<i>Store pickup<\/i>/);
  data.features = [{ ...data.features[3] }];
  data.visuals = [];
  assert.doesNotMatch(render(data), /id="map"|id="view"|id="peek"/);
});

// The parts of a page, as far as map() uses them. at: left, top, right, bottom.
const node = (id, extra, at = [0, 0, 20, 20]) => ({
  id, style: {}, children: [], classList: { toggle(name, on) { this[name] = on; }, add(name) { this[name] = true; }, remove(...names) { for (const name of names) this[name] = false; }, contains(name) { return !!this[name]; } },
  addEventListener() {}, setAttribute(name, value) { this['@' + name] = value; }, focus() {}, scrollIntoView() {}, matches: () => false,
  getBoundingClientRect: () => ({ x: at[0], y: at[1], left: at[0], top: at[1], right: at[2], bottom: at[3], width: at[2] - at[0], height: at[3] - at[1] }), append(el) { this.children.push(el); }, prepend(el) { this.children.unshift(el); el.parentElement = this; },
  get lastElementChild() { return this.children.pop(); }, ...extra,
});
// The frame, the sheet in it with its lines, the layer of the arrow and the three zoom buttons.
const board = (dots, extra = {}, at) => [
  node('map', { querySelectorAll: () => dots, clientWidth: 1000, clientHeight: 756, setPointerCapture() {}, on: {}, addEventListener(name, fn) { (this.on[name] ??= []).push(fn); }, ...extra }, at),
  node('world', { firstElementChild: node(), offsetWidth: 800, offsetHeight: 500, querySelectorAll: () => [], style: { setProperty() {} } }),
  node('tip'), node('zoom', { children: [node(), node(), node()] }),
];
const run = (parts, kept, more = {}) => runInNewContext(`(${map})(kept)`, {
  kept, history: { replaceState: (state, _, hash) => { parts.address = hash; } },
  document: { getElementById: (id) => parts[id] ?? null, querySelectorAll: () => [], createElementNS: () => node(), body: node('', {}, [0, 0, 1000, 800]) },
  ResizeObserver: class { observe() {} }, matchMedia: () => ({}), location: { hash: '' }, scrollX: 0, scrollY: 0, innerWidth: 1000, devicePixelRatio: 1.25, addEventListener() {}, ...more,
});

// Two dots with a line between them and one card, as far as map() uses them.
test('the switch shows the map or the list, and a card opens over the map and goes back to the list', () => {
  const dots = ['s-0', 's-1'].map((id) => node('dot-' + id, { dataset: id === 's-1' ? { group: 's-0' } : {}, firstElementChild: node() }));
  const place = node();
  const card = node('s-1', { parentElement: place });
  const peek = node('peek', { showPopover() { this.open = true; }, hidePopover() { this.open = false; } });
  const button = () => node('', { attrs: {}, setAttribute(name, value) { this.attrs[name] = String(value); } });
  const [asList, asMap] = [button(), button()];
  const pressed = () => [asList, asMap].map((el) => el.attrs['aria-pressed']);
  const parts = Object.fromEntries([...dots, peek, node('view', { children: [asList, asMap] }), node('list'), ...board(dots, { hidden: true })].map((el) => [el.id, el]));
  const open = run(parts);
  assert.equal(open(card), false);
  assert.deepEqual(pressed(), ['true', 'false']);
  asMap.onclick();
  assert.deepEqual([parts.map.hidden, parts.list.hidden, parts.address], [false, true, '#specs-map']);
  assert.deepEqual(pressed(), ['false', 'true']);
  assert.equal(open(card), true);
  assert.deepEqual([peek.open, peek.children[0], dots[1].classList.open, dots[0].classList.near], [true, card, true, true]);
  open();
  assert.deepEqual([peek.open, peek.children.length, card.parentElement], [false, 0, place]);
  // A second click on the same button changes nothing.
  asMap.onclick();
  assert.equal(parts.map.hidden, false);
  asList.onclick();
  assert.deepEqual([parts.map.hidden, parts.list.hidden, parts.address, ...pressed()], [true, false, '#specs', 'true', 'false']);
  // Without the map there is no place to keep.
  assert.equal(open.at(), null);
});

test('the card stands beside its dot, on the side where it hides the least', () => {
  // A row of two dots, and a row of two dots under it.
  const places = { 's-0': [300, 400], 's-1': [860, 400], 's-2': [300, 440], 's-3': [860, 440] };
  const dots = Object.entries(places).map(([id, [x, y]]) => node('dot-' + id, { dataset: {}, children: [node('', {}, [x, y, x + 90, y + 20])], firstElementChild: node() }));
  const peek = node('peek', { offsetWidth: 400, offsetHeight: 200, showPopover() {}, hidePopover() {} });
  const view = node('view', { children: [node(), node()] }, [40, 100, 180, 140]);
  const parts = Object.fromEntries([...dots, peek, view, node('list'), ...board(dots, {}, [0, 380, 1000, 500])].map((el) => [el.id, el]));
  const open = run(parts, {});
  const arrow = parts.tip.children[0];
  const toList = view.children[0].onclick;
  // Where the card stands, and the arrow on its edge, seen from the map.
  const where = (id) => {
    open(node(id, { parentElement: node() }));
    return [peek.style.left, peek.style.top, arrow['@d']];
  };
  assert.deepEqual(where('s-0'), ['145px', '180px', 'M337 0l8 8 8 -8z']);
  // A card above its dot cannot grow past the top of the page.
  assert.equal(peek.style.maxHeight, 'min(70vh, 372px)');
  assert.deepEqual(where('s-2'), ['145px', '480px', 'M337 100l8 -8 8 8z']);
  assert.equal(peek.style.maxHeight, '');
  // Near the edge it stays inside the window.
  assert.deepEqual(where('s-3'), ['588px', '480px', 'M897 100l8 -8 8 8z']);
  // The map makes room for a card that ends below it.
  assert.equal(parts.map.style.marginBottom, '196px');
  // A dot that belongs to the picked one counts more: with a line to the dot under it, the card goes up.
  // Near the top there is no room above, so it goes down again. Between two rows it goes to the side.
  const side = (places, tie) => {
    const row = Object.entries(places).map(([id, [x, y]]) => node('dot-' + id, { dataset: tie === id ? { group: 's-0' } : {}, children: [node('', {}, [x, y, x + 90, y + 20])], firstElementChild: node() }));
    const all = { ...parts, ...Object.fromEntries(row.map((dot) => [dot.id, dot])), ...Object.fromEntries(board(row, {}, [0, 100, 1000, 500]).map((el) => [el.id, el])) };
    run(all, {})(node('s-0', { parentElement: node() }));
    const [[x, y], left, top] = [places['s-0'], parseFloat(peek.style.left), parseFloat(peek.style.top)];
    return top >= y + 20 ? 'under' : top + 200 <= y ? 'over' : left >= x + 90 ? 'right' : left + 400 <= x ? 'left' : 'on the dot';
  };
  const around = { 's-0': [450, 400], 's-1': [450, 360], 's-2': [330, 360], 's-3': [450, 440] };
  assert.equal(side({ 's-0': [450, 400], 's-1': [450, 360], 's-2': [450, 440] }), 'right');
  assert.equal(side({ ...around, 's-4': [700, 400], 's-5': [700, 420], 's-6': [150, 400], 's-7': [150, 420] }), 'under');
  assert.equal(side({ ...around, 's-4': [700, 400], 's-5': [700, 420], 's-6': [150, 400], 's-7': [150, 420] }, 's-3'), 'over');
  assert.equal(side({ 's-0': [450, 150], 's-1': [450, 190], 's-2': [700, 150], 's-3': [150, 150] }), 'under');
  // A closed card leaves no arrow behind.
  open();
  assert.equal(arrow['@d'], '');
  // The room under the map stays, so the page does not move under a finger that taps the next dot. It goes with the map.
  assert.equal(parts.map.style.marginBottom, '196px');
  toList();
  assert.equal(parts.map.style.marginBottom, '');
  assert.ok(dots.every(({ classList }) => !classList.open));
});

test('the map fits its frame, zooms around the mouse, moves with a drag and keeps its place', () => {
  const dots = ['s-0', 's-1'].map((id) => node('dot-' + id, { dataset: {}, firstElementChild: node() }));
  const page = {};
  let frame;
  const start = (kept) => {
    const parts = Object.fromEntries([...dots, node('peek'), node('view', { children: [node(), node()] }), node('list'), ...board(dots)].map((el) => [el.id, el]));
    const open = run(parts, kept, { addEventListener: (name, fn) => { page[name] = fn; }, ResizeObserver: class { constructor(fn) { frame ??= fn; } observe() {} } });
    return { parts, open, sheet: () => parts.world.style.transform, send: (name, event) => parts.map.on[name].forEach((fn) => fn(event)) };
  };
  const { parts, open, sheet, send } = start({});
  frame();
  // 756 - 56 for the buttons leaves 700: 500 high goes in 1.4 times, but 800 wide only 1.25 times.
  assert.equal(sheet(), 'translate(0px,37.5px) scale(1.25)');
  assert.equal(parts.zoom.children[1].textContent, '125%');
  // One turn of the wheel at the point 400, 300. The same point of the sheet stays there.
  const under = ({ x, y, size }) => [(400 - x) / size, (300 - y) / size].map((n) => Math.round(n * 1000) / 1000);
  const before = under(open.at());
  const wheel = { clientX: 400, clientY: 300, deltaX: 0, deltaY: -120, deltaMode: 0, wheelDeltaY: 120, timeStamp: 1000, preventDefault() { this.held = true; } };
  send('wheel', wheel);
  assert.ok(open.at().size > 1.25 && wheel.held);
  assert.deepEqual(under(open.at()), before);
  // Two fingers on a touchpad move the map and do not zoom.
  const { x, y, size } = open.at();
  send('wheel', { ...wheel, deltaX: 3, deltaY: 7, wheelDeltaY: -21, timeStamp: 2000 });
  assert.deepEqual([open.at().x, open.at().y, open.at().size], [x - 3, y - 7, size]);
  // Also when one of its steps looks like a wheel.
  send('wheel', { ...wheel, deltaY: 40, wheelDeltaY: -120, timeStamp: 2016 });
  send('wheel', { ...wheel, deltaY: -40, wheelDeltaY: 120, timeStamp: 2032 });
  assert.deepEqual([open.at().y, open.at().size], [y - 7, size]);
  // The wheel of a mouse in a browser at 125 %, with 1, 3 and 5 lines for each step.
  for (const [i, deltaY] of [26.7, 80, 133.3].entries()) {
    const was = open.at().size;
    for (const turn of [1, -1]) {
      send('wheel', { ...wheel, deltaY: deltaY * turn, wheelDeltaY: -96 * turn, timeStamp: 3000 + 1000 * i });
      assert.equal(open.at().size < was, turn === 1);
    }
  }
  [open.at().x, open.at().y].forEach((value, i) => assert.ok(Math.abs(value - [x - 3, y - 7][i]) < 1e-6));
  const place = open.at();
  // A drag moves the map, and its end is no click on the spec under the mouse.
  const dot = { closest: (selector) => (selector === 'a' ? {} : null) };
  const click = () => {
    const event = { target: dot, preventDefault() { this.stopped = true; }, stopPropagation() {} };
    send('click', event);
    return Boolean(event.stopped);
  };
  send('pointerdown', { pointerId: 1, button: 0, target: dot, clientX: 100, clientY: 100 });
  page.pointermove({ pointerId: 1, clientX: 102, clientY: 101 });
  page.pointerup({ pointerId: 1 });
  assert.equal(click(), false, 'a hand that shakes still clicks');
  assert.equal(open.at().x, place.x);
  send('pointerdown', { pointerId: 1, button: 0, target: dot, clientX: 100, clientY: 100 });
  page.pointermove({ pointerId: 1, clientX: 130, clientY: 90 });
  page.pointerup({ pointerId: 1 });
  assert.equal(click(), true);
  assert.deepEqual([open.at().x, open.at().y], [place.x + 30, place.y - 10]);
  // The window changes: a map that the reader moved stays, and the button in the middle shows all of it again.
  const kept = open.at();
  frame();
  assert.deepEqual(open.at(), kept);
  // The page loads again, and the map stands where it was.
  assert.deepEqual({ ...start({ ...kept }).open.at() }, { ...kept });
  parts.zoom.children[1].onclick();
  assert.equal(sheet(), 'translate(0px,37.5px) scale(1.25)');
  // Keys: + and - zoom, 0 shows the whole map.
  const key = (name) => send('keydown', { key: name, preventDefault() {} });
  key('+');
  assert.ok(open.at().size > 1.25);
  key('0');
  assert.equal(open.at().size, 1.25);
});

test('related specs of two groups stand on the sides that face each other, and their lines do not cross', () => {
  const at = (x, y) => [x - 10, y - 10, x + 10, y + 10];
  const lines = { a0: 'b3', a1: 'b2' };
  const dots = [];
  // Two groups with four specs each. In the files the related ones stand on the sides that look away.
  const rounds = [['a', 200], ['b', 700]].map(([name, x]) => {
    const dot = (id, box, group) => {
      const [left, top, right, bottom] = box;
      const title = node('', {}, group ? [left, bottom, right, bottom + 10] : left < x ? [left - 60, top, left - 5, bottom] : [right + 5, top, right + 60, bottom]);
      const el = node('dot-' + id, { dataset: { ...(!group && { group: name }), ...(lines[id] && { related: lines[id] }) }, children: [node('', {}, box), { firstElementChild: title }], matches: (selector) => !!group && selector.includes('.group'), parentElement: { style: { setProperty() {} } } });
      Object.defineProperty(el, 'firstElementChild', { value: el.children[0] });
      el.parentElement.dot = el;
      dots.push(el);
      return el;
    };
    const group = dot(name, at(x, 200), true);
    const sides = [[0, 1], [2, 3]].map((half, i) => half.map((n, k) => dot(name + n, at(x + (i ? 70 : -70), 175 + 50 * k))));
    const halves = sides.map((half) => ({ now: half.map((el) => el.id), querySelectorAll: () => half, replaceChildren(...places) { this.now = places.map((place) => place.dot.id); } }));
    return { halves, firstElementChild: group, style: {}, offsetHeight: 120, querySelectorAll: (what) => (what === 'ul' ? halves : sides.flat()) };
  });
  const parts = Object.fromEntries([...dots, node('peek'), node('view', { children: [node(), node()] }), node('list'), ...board(dots)].map((el) => [el.id, el]));
  const drawn = [];
  Object.assign(parts.world, { offsetWidth: 900, querySelectorAll: (what) => (what === '.round' ? rounds : []), firstElementChild: node('', { append: (path) => drawn.push(path) }) });
  run(parts, {});
  const [a, b] = rounds.map(({ halves }) => halves.map(({ now }) => now.map((id) => id.slice(4))));
  assert.deepEqual([[...a[1]].sort(), [...b[0]].sort()], [['a0', 'a1'], ['b2', 'b3']]);
  assert.deepEqual(a[1].map((id) => lines[id]), b[0]);
  // The other specs keep the order of the files. The lines of the groups are straight, the blue ones are curves.
  assert.deepEqual([a[0], b[1]], [['a2', 'a3'], ['b0', 'b1']]);
  assert.deepEqual(drawn.map((path) => /C/.test(path['@d'])), [...Array(8).fill(false), true, true]);
});
