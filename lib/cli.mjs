// The simplesdd command: init, dashboard, check, update, version.
// No dependencies. It sends nothing to the internet and never commits.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { cards } from './confirm.mjs';
import { render } from './dashboard.mjs';
import { inside } from './files.mjs';
import { migrate } from './migrate.mjs';
import { load, readTable, readText } from './parse.mjs';
import { createDashboard, listen, portOf, projectId } from './server.mjs';
import { withOldWords } from './words.mjs';

const PACKAGE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEMPLATE = path.join(PACKAGE, 'simplesdd');
export const VERSION = JSON.parse(fs.readFileSync(path.join(PACKAGE, 'package.json'), 'utf8')).version;

const AGENT_LINES = ['## SimpleSDD', 'Before answering a project request, read `simplesdd/WORKFLOW.md` and follow it.'];
const COMMANDS = ['init', 'dashboard', 'check', 'update', 'version'];
// The files of the template that belong to the user. `update` only adds one that is missing.
// The rules for visuals stand beside them. `update` replaces this file together with WORKFLOW.md.
const GUIDE = 'visuals/README.md';
const STARTERS = ['CONSTITUTION.md', 'ARCHITECTURE.md', 'specs/INDEX.md', 'decisions/INDEX.md'];
const OLD_INTRO = /^You choose the rules that future changes must respect\. Your agent asks before making an exception\.\r?\nType `simplesdd-constitution` in chat to review the rules or add your first one\.(?=\r?$)/m;
const NEW_INTRO = 'The rules that your agent must follow in the whole app. Change them here or in the dashboard.';
// "@AGENTS.md", "@./AGENTS.md", "@../AGENTS.md": a file with this line already gets the two lines.
const IMPORTS_AGENTS = /(^|\s)@(\.{1,2}\/)*AGENTS\.md\b/m;

const HELP = `simplesdd ${VERSION}

  npx @simplesdd/cli init         Add simplesdd/ to this project, and two lines to AGENTS.md
  npx @simplesdd/cli dashboard    Open the dashboard in your browser

You need no other command. Your agent keeps the specs up to date by itself.

Rarely needed
  npx @simplesdd/cli check        Check the format of simplesdd/
  npx @simplesdd/cli update       Replace WORKFLOW.md and visuals/README.md with version ${VERSION}
  npx @simplesdd/cli version      Show this version and the version in this project
  npx @simplesdd/cli help         Show this list

Options
  --dir <folder>   The project folder. Default: the current folder.
  --out <file>     dashboard: write a copy of the page to this file, to show it to others.
  --no-open        dashboard: do not open the browser.

https://simplesdd.dev`;

function parseArgs(argv) {
  const opts = { words: [], open: true, flag: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dir' || a === '--out') {
      if (argv[i + 1] === undefined || argv[i + 1] === '') throw new Error(`${a} needs a value.`);
      opts[a.slice(2)] = argv[++i];
    } else if (a.startsWith('--dir=') || a.startsWith('--out=')) {
      if (a.length === 6) throw new Error(`${a.slice(0, 5)} needs a value.`);
      opts[a.slice(2, 5)] = a.slice(6);
    } else if (a === '--no-open') {
      opts.open = false;
    } else if (a === '--serve') {
      opts.serve = true;
    } else if (a === '-h' || a === '--help') {
      opts.flag = 'help';
    } else if (a === '-v' || a === '--version') {
      opts.flag = opts.flag ?? 'version';
    } else if (a.startsWith('-')) {
      throw new Error(`Unknown option: ${a}`);
    } else {
      opts.words.push(a);
    }
  }
  return opts;
}

// True when `dir` holds a SimpleSDD folder, not just any folder named simplesdd.
const isInstall = (dir) => ['WORKFLOW.md', 'CONSTITUTION.md', 'specs'].some((f) => fs.existsSync(path.join(dir, 'simplesdd', f)));

// The nearest folder, from `start` upwards, that holds simplesdd/. `start` itself when there is none.
function findRoot(start) {
  let dir = path.resolve(start);
  for (;;) {
    if (isInstall(dir)) return dir;
    const up = path.dirname(dir);
    if (up === dir) return path.resolve(start);
    dir = up;
  }
}

function filesUnder(dir, base = dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...filesUnder(full, base));
    else out.push(path.relative(base, full).split(path.sep).join('/'));
  }
  return out;
}

// Adds the two lines to an agent file. Returns '+', '~', a text that starts with '!', or null when they are already there.
// The lines are added at the end: the bytes that are in the file stay as they are.
function addAgentLines(file, root) {
  const old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  if (old !== null && old.includes('simplesdd/WORKFLOW.md')) return null;
  if (!inside(root, file)) return '! not changed, it is a link to a place outside this folder:';
  if (old !== null && old.includes('\u0000')) return '! not changed, it is not UTF-8 text. Add the two lines by hand:';
  const eol = old !== null && old.includes('\r\n') ? '\r\n' : '\n';
  const block = AGENT_LINES.join(eol) + eol;
  if (old === null || old.trim() === '') {
    fs.writeFileSync(file, block);
    return old === null ? '+' : '~';
  }
  const gap = /\r?\n\r?\n$/.test(old) ? '' : /\n$/.test(old) ? eol : eol + eol;
  fs.appendFileSync(file, gap + block);
  return '~';
}

// `named` is true when the user gave the folder with --dir.
function init(root, io, named) {
  const target = path.join(root, 'simplesdd');
  if (fs.lstatSync(target, { throwIfNoEntry: false })) {
    io.error('simplesdd/ already exists here. Nothing was changed.');
    io.error(isInstall(root) ? 'To update it: npx @simplesdd/cli@latest update' : 'It is not a SimpleSDD folder. Rename or remove it. Then run: npx @simplesdd/cli init');
    return 1;
  }
  const above = findRoot(root);
  if (!named && above !== path.resolve(root)) {
    io.error(`simplesdd/ already exists in ${above}. Nothing was changed.`);
    io.error('To add a second one in this folder: npx @simplesdd/cli init --dir .');
    return 1;
  }

  // The agent files first. When one cannot be written, nothing is changed and a second run works.
  for (const name of ['AGENTS.md', 'CLAUDE.md', '.claude/CLAUDE.md', 'GEMINI.md']) {
    const file = path.join(root, name);
    if (!fs.existsSync(file)) continue;
    const text = fs.readFileSync(file, 'utf8');
    if (text.includes('simplesdd/WORKFLOW.md') || (name !== 'AGENTS.md' && IMPORTS_AGENTS.test(text))) continue;
    fs.accessSync(file, fs.constants.W_OK);
  }
  const notes = [];
  const agents = addAgentLines(path.join(root, 'AGENTS.md'), root);
  if (agents) notes.push(`${agents} AGENTS.md`);
  for (const name of ['CLAUDE.md', '.claude/CLAUDE.md', 'GEMINI.md']) {
    const file = path.join(root, name);
    if (!fs.existsSync(file) || IMPORTS_AGENTS.test(fs.readFileSync(file, 'utf8'))) continue;
    const mark = addAgentLines(file, root);
    if (mark) notes.push(`${mark} ${name}`);
  }
  fs.cpSync(TEMPLATE, target, { recursive: true });
  const changed = filesUnder(target)
    .map((f) => `+ simplesdd/${f}`)
    .concat(notes);

  io.log(`SimpleSDD ${VERSION} is in this project.\n`);
  io.log(changed.join('\n'));
  io.log(`
Next
Start a new chat with your agent and vibe code as usual. Your agent writes the specs by itself.
If you already have an app, your agent describes it after your first task.

To see the specs: npx @simplesdd/cli dashboard
Nothing was committed.`);
  return 0;
}

// Adds the column Why to an older table of decisions. Existing cells stay as they are.
function addWhy(file) {
  const raw = fs.readFileSync(file, 'utf8');
  const parts = raw.split(/(\r\n?|\n)/); // a line, its line end, a line, its line end ...
  const lines = parts.filter((_, i) => i % 2 === 0);
  const table = readTable(lines.join('\n'), 'Decision');
  if (!table || table.header.some((name) => name.toLowerCase() === 'why')) return false;
  const extend = (line, cell) => {
    const t = line.trimEnd();
    return `${t.endsWith('|') && !t.endsWith('\\|') ? t : `${t} |`} ${cell} |`;
  };
  lines[table.line - 1] = extend(lines[table.line - 1], 'Why');
  lines[table.line] = extend(lines[table.line], ':---');
  for (const row of table.rows) lines[row.line - 1] = extend(lines[row.line - 1], '-');
  fs.writeFileSync(file, lines.map((line, i) => line + (parts[2 * i + 1] ?? '')).join(''));
  return true;
}

const versionIn = (text) => (text ? (text.match(/^Version\s+(\S+)/m) || [])[1] ?? null : null);

// "0.10.0" is newer than "0.9.0".
function isNewer(a, b) {
  const parts = (v) => v.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const [x, y] = [parts(a), parts(b)];
  for (let i = 0; i < 3; i++) {
    if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0);
  }
  return false;
}

async function update(root, io) {
  const target = path.join(root, 'simplesdd');
  if (!fs.existsSync(target)) {
    io.error('simplesdd/ is not in this folder. To add it: npx @simplesdd/cli init');
    return 1;
  }
  if (!isInstall(root)) {
    io.error('simplesdd/ in this folder is not a SimpleSDD folder. Nothing was changed.');
    io.error('Rename or remove it. Then run: npx @simplesdd/cli init');
    return 1;
  }
  const file = path.join(target, 'WORKFLOW.md');
  if (![file, path.join(target, GUIDE), ...STARTERS.map((f) => path.join(target, f))].every((f) => inside(root, f))) {
    io.error('simplesdd/ holds a link to a place outside this folder. Nothing was changed.');
    return 1;
  }
  if (fs.statSync(path.join(target, 'visuals'), { throwIfNoEntry: false })?.isDirectory() === false) {
    io.error('simplesdd/visuals must be a folder. Rename or remove the file. Nothing was changed.');
    return 1;
  }
  const fresh = fs.readFileSync(path.join(TEMPLATE, 'WORKFLOW.md'), 'utf8');
  const old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  const oldVersion = versionIn(old);
  if (oldVersion && isNewer(oldVersion, VERSION)) {
    io.error(`simplesdd/WORKFLOW.md is version ${oldVersion}. This command is the older version ${VERSION}. Nothing was changed.`);
    io.error('Run: npx @simplesdd/cli@latest update');
    return 1;
  }

  // An open dashboard of another version cannot read the new files, and it would save clicks in the old format.
  const project = projectId(root);
  if (oldVersion !== VERSION) await runs(portOf(project), project);
  // First, because it can refuse: then nothing is changed.
  const { files: moved, changed, related } = migrate(root, fs.readFileSync(path.join(TEMPLATE, 'specs/INDEX.md'), 'utf8'), Boolean(oldVersion && isNewer('0.4.0', oldVersion)));
  for (const name of moved) io.log(`${name === 'CONFIRMED.md' ? '-' : '~'} simplesdd/${name}`);
  if (moved.includes('specs/INDEX.md')) io.log('  The code, the model and the test of each spec stand beside its title now.');
  if (moved.includes('CONFIRMED.md')) io.log('  Your confirmations stand beside the titles now.');
  if (related) io.log('  The related specs stand beside the titles now, in lines like `Related: Pay`. The map draws its blue lines from them.');
  for (const { title, date, words } of changed) io.log(`\n! "${title}" changed after you confirmed it on ${date}. These words you confirmed:\n${words}\n`);

  if (old !== null && old.replace(/\r\n/g, '\n') === fresh.replace(/\r\n/g, '\n')) {
    io.log(`simplesdd/WORKFLOW.md is already version ${VERSION}.`);
  } else {
    fs.writeFileSync(file, fresh);
    if (old === null) {
      io.log(`+ simplesdd/WORKFLOW.md      version ${VERSION}`);
    } else if (oldVersion === VERSION) {
      io.log(`~ simplesdd/WORKFLOW.md      replaced with the file of version ${VERSION}`);
      io.log('  Your own changes in this file are gone. To see them: git diff simplesdd/WORKFLOW.md');
    } else {
      io.log(`~ simplesdd/WORKFLOW.md      ${oldVersion ?? 'unknown version'} -> ${VERSION}`);
    }
  }

  const guide = readText(path.join(target, GUIDE));
  if (guide !== readText(path.join(TEMPLATE, GUIDE))) {
    fs.mkdirSync(path.join(target, 'visuals'), { recursive: true });
    fs.copyFileSync(path.join(TEMPLATE, GUIDE), path.join(target, GUIDE));
    io.log(guide === null ? `+ simplesdd/${GUIDE}   how your agent makes tables and diagrams` : `~ simplesdd/${GUIDE}   replaced with the file of version ${VERSION}`);
    if (guide !== null && oldVersion === VERSION) io.log(`  Your own changes in this file are gone. To see them: git diff simplesdd/${GUIDE}`);
  }

  for (const f of STARTERS) {
    const to = path.join(target, f);
    if (fs.existsSync(to)) continue;
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(path.join(TEMPLATE, f), to);
    io.log(`+ simplesdd/${f}      it was missing: this is the starter file`);
  }

  // The starter text of 0.1 names a command that is gone. Only these two lines change, byte for byte beside them.
  const rules = path.join(target, 'CONSTITUTION.md');
  const was = fs.readFileSync(rules, 'latin1');
  const now = was.replace(OLD_INTRO, () => NEW_INTRO);
  if (now !== was) {
    fs.writeFileSync(rules, now, 'latin1');
    io.log('~ simplesdd/CONSTITUTION.md   new text above your rules. The rules did not change');
  }

  const decisions = path.join(target, 'decisions/INDEX.md');
  const bytes = fs.readFileSync(decisions);
  if (!Buffer.from(bytes.toString('utf8')).equals(bytes)) io.log('! simplesdd/decisions/INDEX.md   not changed: it is not saved as UTF-8');
  else if (addWhy(decisions)) io.log('~ simplesdd/decisions/INDEX.md   new column: Why');

  io.log('\nNo other file was changed. Nothing was committed.');
  if (oldVersion !== VERSION) io.log('Start a new chat, so that your agent reads the new instructions. If the dashboard was open, open it again: npx @simplesdd/cli dashboard');
  if (oldVersion?.startsWith('0.1.')) io.log('Version 0.1 kept your confirmations only in your browser. Open the dashboard and click Confirm once more: npx @simplesdd/cli dashboard');
  return 0;
}

const plural = (n, one) => `${n} ${n === 1 ? one : `${one}s`}`;
const countsOf = (data) => `${plural(data.features.length, 'spec')}, ${plural(data.decisions.length, 'decision')}, ${plural(data.rules.length, 'rule')}, ${plural(data.architecture.length, 'architecture topic')}${data.visuals.length ? `, ${plural(data.visuals.length, 'visual')}` : ''}`;

function check(root, io) {
  const data = load(root);
  const errors = data.problems.filter((p) => p.level === 'error');
  const warnings = data.problems.filter((p) => p.level !== 'error');
  if (data.problems.length === 0) {
    io.log(`simplesdd check: no problems. ${countsOf(data)}.`);
    return 0;
  }
  io.log(`simplesdd check: ${plural(errors.length, 'problem')}, ${plural(warnings.length, 'warning')}. ${countsOf(data)}.\n`);
  const width = data.problems.reduce((w, p) => Math.max(w, p.where.length), 0);
  for (const p of [...errors, ...warnings]) io.log(`${p.level === 'error' ? 'problem' : 'warning'}  ${p.where.padEnd(width)}  ${p.text}`);
  return errors.length ? 1 : 0;
}

// `page` is a file or an address.
function openInBrowser(page) {
  // The full path of Explorer: a bare name would also be looked up in the current folder.
  const explorer = path.join(process.env.SystemRoot || 'C:\\Windows', 'explorer.exe');
  const [cmd, args] = process.platform === 'win32' ? [explorer, [page]] : process.platform === 'darwin' ? ['open', [page]] : ['xdg-open', [page]];
  try {
    const child = spawn(cmd, args, { stdio: 'ignore', detached: true });
    child.on('error', () => {});
    child.unref();
  } catch {
    // No browser on this machine. The path is printed.
  }
}

// A project from the examples of this package shows its name, not the name of its folder.
const exampleName = (root) => ({ 'pet-store': 'Pet Store', chat: 'Chat App', sample: 'Sample project' })[path.relative(path.join(PACKAGE, 'examples'), path.resolve(root))];

// Asks the program at `port` who it is. No answer means that another program or nothing is there.
async function ask(port, where, options = {}) {
  try {
    const answer = await fetch(`http://127.0.0.1:${port}${where}`, { ...options, signal: AbortSignal.timeout(1500) });
    return await answer.json();
  } catch {
    return null;
  }
}

// True when the program of this project runs at `port`. One of another version gives its place to the new one.
async function runs(port, project) {
  const alive = await ask(port, '/alive');
  if (alive?.project !== project) return false;
  if (alive.version === VERSION) return true;
  await ask(port, '/stop', { method: 'POST', headers: { 'x-simplesdd': alive.token } });
  return false;
}

// Starts the program of the dashboard apart from this command, so the terminal is free at once. Returns its port.
function launch(root) {
  return new Promise((resolve, reject) => {
    // Not in the project folder: on Windows a program keeps its folder from being moved.
    const child = spawn(process.execPath, [path.join(PACKAGE, 'bin', 'simplesdd.mjs'), 'dashboard', '--serve', '--dir', root], { cwd: os.homedir(), detached: true, windowsHide: true, stdio: ['ignore', 'ignore', 'ignore', 'ipc'] });
    const timer = setTimeout(() => done(new Error('The program did not start in time.')), 10_000);
    const done = (error, port) => {
      clearTimeout(timer);
      child.removeAllListeners();
      if (child.connected) child.disconnect();
      child.unref();
      if (error) reject(error);
      else resolve(port);
    };
    child.on('error', done);
    child.on('exit', () => done(new Error('The program stopped.')));
    child.on('message', ({ port, code }) => done(code && Object.assign(new Error(code), { code }), port));
  });
}

// This is the program itself. The dashboard command starts it with --serve.
async function serve(root) {
  const { server, project } = createDashboard(root, { version: VERSION, example: exampleName(root), onIdle: () => process.exit(0) });
  // Tells the command how it went. A program that is not needed ends, so none stays behind.
  const tell = (answer) => new Promise((resolve) => (process.send ? process.send(answer, resolve) : resolve()));
  try {
    await tell({ port: await listen(server, portOf(project), (port) => runs(port, project)) });
  } catch (error) {
    await tell({ code: error.code ?? error.message });
    process.exit(1);
  }
  if (!server.listening) process.exit(0);
  return new Promise(() => {});
}

// Inside the sandbox of an agent a page on this computer does not reach the browser.
const inSandbox = () => process.env.CODEX_SANDBOX_NETWORK_DISABLED === '1' || (process.platform === 'linux' && Boolean(process.env.SANDBOX_RUNTIME || process.env.CURSOR_SANDBOX));

async function dashboard(root, opts, io) {
  if (!fs.existsSync(path.join(root, 'simplesdd'))) {
    io.error('simplesdd/ is not in this folder. To add it: npx @simplesdd/cli init');
    return 1;
  }
  const data = load(root);
  const errors = data.problems.filter((p) => p.level === 'error').length;
  const counts = () => {
    io.log(`${countsOf(data)}.`);
    if (data.version && isNewer(VERSION, data.version)) io.log(`The files in simplesdd/ are from version ${data.version}. To update them: npx @simplesdd/cli@latest update`);
    if (errors) io.log(`${errors} format ${errors === 1 ? 'problem. It is' : 'problems. They are'} at the end of the page. Or run: npx @simplesdd/cli check`);
  };
  if (opts.out) {
    const out = path.resolve(io.cwd, opts.out);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, render(data, { example: exampleName(root), entries: withOldWords(root)(cards(data)) }));
    io.log(`Copy of the dashboard: ${out}`);
    counts();
    if (opts.open && /\.html?$/i.test(out)) openInBrowser(out);
    else if (opts.open) io.log('Not opened: the file name does not end in .html.');
    return 0;
  }

  const project = projectId(root);
  let port = portOf(project);
  if (!await runs(port, project)) {
    try {
      if (inSandbox()) throw new Error('sandbox');
      port = await launch(root);
    } catch (error) {
      io.error(`The dashboard cannot start here: ${error.message === 'sandbox' ? 'the sandbox of the agent does not let it open a page' : error.message}.`);
      io.error('Run this in your own terminal, in the project folder: npx @simplesdd/cli dashboard');
      return 1;
    }
  }
  const address = `http://127.0.0.1:${port}`;
  io.log(`Dashboard: ${address}`);
  counts();
  io.log('It shows your files as they are now and saves each click in them. You can close this terminal.');
  if (opts.open) openInBrowser(address);
  return 0;
}

function version(root, io) {
  io.log(`simplesdd ${VERSION}`);
  const file = path.join(root, 'simplesdd', 'WORKFLOW.md');
  if (!fs.existsSync(file)) {
    io.log(isInstall(root) ? 'This project: simplesdd/WORKFLOW.md is missing. To add it: npx @simplesdd/cli update' : 'This folder: SimpleSDD is not installed. To add it: npx @simplesdd/cli init');
    return 0;
  }
  const here = versionIn(readText(file));
  io.log(`This project: simplesdd/WORKFLOW.md is version ${here ?? 'unknown'}`);
  if (here !== VERSION) io.log('They differ. To update: npx @simplesdd/cli@latest update');
  return 0;
}

export async function run(argv, io = {}) {
  io = { log: console.log, error: console.error, cwd: process.cwd(), ...io };
  // The command prints text from the Markdown files. Control characters in it must not reach the terminal.
  const { log, error } = io;
  const clean = (s) => String(s).replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/g, '?');
  io.log = (s) => log(clean(s));
  io.error = (s) => error(clean(s));

  let opts;
  try {
    opts = parseArgs(argv);
  } catch (e) {
    io.error(e.message);
    io.error('For the list of commands: npx @simplesdd/cli help');
    return 1;
  }
  const command = opts.flag ?? opts.words[0] ?? 'help';
  const start = opts.dir ? path.resolve(io.cwd, opts.dir) : io.cwd;

  if (COMMANDS.includes(command)) {
    if (!opts.flag && opts.words.length > 1) {
      io.error(`Unknown argument: ${opts.words[1]}. To name the project folder: --dir ${opts.words[1]}`);
      return 1;
    }
    if (!fs.statSync(start, { throwIfNoEntry: false })?.isDirectory()) {
      io.error(`The folder ${start} does not exist. Check the value of --dir.`);
      return 1;
    }
  }

  try {
    switch (command) {
      case 'help':
        io.log(HELP);
        return 0;
      case 'init':
        return init(start, io, Boolean(opts.dir));
      case 'update': {
        const root = findRoot(start);
        if (root !== path.resolve(start)) io.log(`Project folder: ${root}`);
        return await update(root, io);
      }
      case 'check':
        return check(findRoot(start), io);
      case 'constitution':
        io.error('The constitution has no command. Change it in the file simplesdd/CONSTITUTION.md or in the dashboard: npx @simplesdd/cli dashboard');
        return 1;
      case 'dashboard':
        return await (opts.serve ? serve(start) : dashboard(findRoot(start), opts, io));
      case 'version':
        return version(findRoot(start), io);
      default:
        io.error(`Unknown command: ${command}`);
        io.error('For the list of commands: npx @simplesdd/cli help');
        return 1;
    }
  } catch (e) {
    io.error(`simplesdd ${command} failed: ${e.message}`);
    return 1;
  }
}
