// The small program behind the dashboard. It runs only on this computer, shows the files as they are now
// and saves a click straight into them. It stops by itself when no page is open.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { cards, entryOf, readConfirmed, saveConfirmed, stateOf, toggle } from './confirm.mjs';
import { render } from './dashboard.mjs';
import { changed, saveAll, sizeAndTime } from './files.mjs';
import { load } from './parse.mjs';
import { changeRule } from './rules.mjs';

export const projectId = (root) => createHash('sha256').update(fs.realpathSync.native(root)).digest('hex').slice(0, 20);
// The same project gets the same address each time, as long as no other program uses it.
export const portOf = (project) => 47000 + (parseInt(project.slice(0, 8), 16) % 1000);

// All files in simplesdd/ with their size and time.
function filesOf(dir) {
  const out = new Map();
  const walk = (at) => {
    for (const entry of fs.readdirSync(at, { withFileTypes: true })) {
      const full = path.join(at, entry.name);
      if (entry.isDirectory()) walk(full);
      else out.set(full, sizeAndTime(full));
    }
  };
  try { walk(dir); } catch { out.clear(); }
  return out;
}
// The same as one short text. When it changes, the page loads the files again.
const stampOf = (files) => createHash('sha256').update([...files].map((file) => file.join(':')).sort().join('\n')).digest('hex').slice(0, 16);

const today = () => {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
};

export function createDashboard(root, { version, example = '', idle = 30 * 60_000, onIdle = () => {} } = {}) {
  const project = projectId(root);
  const token = randomBytes(24).toString('hex');
  const folder = path.join(root, 'simplesdd');
  let undo = new Map(); // what a second click brings back
  // An open page asks every second, a hidden one every minute. The program counts 30 parts of the time with no request:
  // while the computer sleeps nothing counts, so the dashboard is still there after that.
  let quiet = 0;
  const timer = setInterval(() => {
    if (++quiet < 30) return;
    clearInterval(timer);
    onIdle();
  }, idle / 30);
  timer.unref();

  let files; // as one click finds them, with its own changes in them
  // Saves only when nobody else changed a file after the click read them: the reader did not see that text.
  function save(changes) {
    if (stampOf(filesOf(folder)) !== stampOf(files)) throw changed('A file');
    for (const [file, made] of saveAll(root, changes)) made ? files.set(file, made) : files.delete(file);
  }
  // When somebody else saves a file at the same moment, this reads everything again and tries once more.
  // The page knows its own click. When something else changed too, it keeps its old stamp and loads again.
  function answer(asked, act) {
    for (let tries = 0; ; tries++) {
      files = filesOf(folder);
      const known = asked.since === stampOf(files);
      try {
        const result = act(asked);
        return { result, since: known ? stampOf(files) : asked.since };
      } catch (error) {
        if (error.code !== 'CHANGED' || tries === 2) throw error;
      }
    }
  }

  // `seen` holds the check of each text that the reader saw. Another text gets no confirmation.
  function confirm({ key, seen = {} }) {
    const items = cards(load(root));
    const item = items.find((one) => one.key === key);
    const parts = item && [item, ...item.explains.map((k) => items.find((one) => one.key === k))];
    if (!item?.ready || parts.some((part) => seen[part.key] !== part.check)) return null;
    const entries = readConfirmed(root, items);
    const before = new Map(entries);
    const next = structuredClone(undo);
    toggle(items, entries, next, key, (part) => entryOf(part, today()));
    saveConfirmed(root, items, before, entries, save);
    undo = next;
    return entries;
  }
  // The user read that a confirmed spec is gone.
  function forget({ key }) {
    const items = cards(load(root));
    const entries = readConfirmed(root, items);
    const before = new Map(entries);
    if (!items.some((one) => one.key === key) && entries.delete(key)) saveConfirmed(root, items, before, entries, save);
    return entries;
  }

  const server = http.createServer((request, response) => {
    const { port } = server.address();
    const hosts = [`127.0.0.1:${port}`, `localhost:${port}`];
    const end = (status, body, type = 'application/json') => {
      response.writeHead(status, {
        'content-type': `${type}; charset=utf-8`, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY',
        'referrer-policy': 'no-referrer', 'cross-origin-resource-policy': 'same-origin', 'cross-origin-opener-policy': 'same-origin',
        // The page runs only its own script, and talks only to this program.
        ...(type === 'text/html' && { 'content-security-policy': `default-src 'none'; style-src 'unsafe-inline'; img-src data:; connect-src 'self'; script-src 'sha256-${createHash('sha256').update(body.match(/<script>([^]*?)<\/script>/)?.[1] ?? '').digest('base64')}'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'` }),
      });
      response.end(typeof body === 'string' ? body : JSON.stringify(body));
    };
    // Another website can send requests to this computer. It cannot use this name and cannot read an answer.
    if (!hosts.includes(request.headers.host)) return end(403, { error: 'Unknown host.' });
    const [pathname] = request.url.split('?');
    // A link on another site may open the dashboard. Nothing else there may use it.
    const site = request.headers['sec-fetch-site'] ?? 'none';
    if (!['same-origin', 'none'].includes(site) && !(pathname === '/' && request.headers['sec-fetch-dest'] === 'document')) return end(403, { error: 'Open the dashboard itself.' });
    quiet = 0;
    if (request.method === 'GET') {
      if (pathname === '/') {
        let page;
        try {
          // The stamp first: a change while the page is built shows up as a new one.
          const since = stampOf(filesOf(folder));
          const data = load(root);
          page = render(data, { example, entries: stateOf(readConfirmed(root, cards(data))), token, project, since });
        } catch (error) {
          return end(500, `The dashboard cannot read simplesdd/. ${error.message}`, 'text/plain');
        }
        return end(200, page, 'text/html');
      }
      // The page asks this again and again: another `since` means that a file changed.
      if (pathname === '/alive') return end(200, { project, version, token, since: stampOf(filesOf(folder)) });
      return end(404, { error: 'Not found.' });
    }
    // Only the page of this program knows the token, and only a page from this address may send it.
    const sent = Buffer.from(String(request.headers['x-simplesdd'] ?? ''));
    const origin = request.headers.origin;
    if (request.method !== 'POST' || sent.length !== token.length || !timingSafeEqual(sent, Buffer.from(token)) || (origin !== undefined && !hosts.includes(origin.replace(/^http:\/\//, '')))) return end(403, { error: 'Open the dashboard again.' });
    let body = '';
    request.setEncoding('utf8');
    request.on('data', (chunk) => {
      body += chunk;
      if (body.length > 200_000) request.destroy();
    });
    request.on('end', () => {
      try {
        const asked = JSON.parse(body || '{}');
        if (pathname === '/stop') {
          end(200, {});
          return onIdle();
        }
        if (pathname === '/rule') {
          const { result: error, since } = answer(asked, () => changeRule(root, { n: asked.n ?? null, was: String(asked.was ?? ''), text: String(asked.text ?? '') }, save));
          return error ? end(409, { error }) : end(200, { since });
        }
        if (pathname === '/confirm' || pathname === '/forget') {
          const { result: entries, since } = answer(asked, pathname === '/confirm' ? confirm : forget);
          if (!entries) return end(409, { stale: true });
          return end(200, { entries: stateOf(entries), since });
        }
        end(404, { error: 'Not found.' });
      } catch (error) {
        end(500, { error: `Not saved. ${error.message}` });
      }
    });
  });
  server.on('close', () => clearInterval(timer));
  return { server, project, token };
}

// Listens on the address of the project, or on the next free one. `runs` says whether the program of this project is already at a taken address:
// then the answer is that address, and this program is not needed.
export async function listen(server, port, runs = async () => false) {
  for (let at = port, left = 20; ; at++, left--) {
    const error = await new Promise((resolve) => {
      server.once('error', resolve);
      server.listen(left ? at : 0, '127.0.0.1', () => {
        server.off('error', resolve);
        resolve(null);
      });
    });
    if (!error) return server.address().port;
    // Windows says EACCES when another program keeps the address for itself.
    if (!left || !['EADDRINUSE', 'EACCES'].includes(error.code)) throw error;
    if (await runs(at)) return at;
  }
}
