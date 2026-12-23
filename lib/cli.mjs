// The simplesdd command: init, dashboard, constitution, check, update, version.
// No dependencies. It never calls a server and never commits.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { load, missingColumns, readTable, readText } from './parse.mjs';
import { render } from './dashboard.mjs';
import { constitution } from './constitution.mjs';

const PACKAGE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEMPLATE = path.join(PACKAGE, 'simplesdd');
export const VERSION = JSON.parse(fs.readFileSync(path.join(PACKAGE, 'package.json'), 'utf8')).version;

const AGENT_LINES = ['## SimpleSDD', 'Before answering a project request, including `simplesdd-constitution`, read `simplesdd/WORKFLOW.md` and follow it.'];
const COMMANDS = ['init', 'dashboard', 'constitution', 'check', 'update', 'version'];
// The files of the template that belong to the user. `update` only adds one that is missing.
// The rules for visuals stand beside them. `update` replaces this file together with WORKFLOW.md.
const GUIDE = 'visuals/README.md';
const STARTERS = ['CONSTITUTION.md', 'ARCHITECTURE.md', 'specs/INDEX.md', 'decisions/INDEX.md'];
// "@AGENTS.md", "@./AGENTS.md", "@../AGENTS.md": a file with this line already gets the two lines.
const IMPORTS_AGENTS = /(^|\s)@(\.{1,2}\/)*AGENTS\.md\b/m;

const HELP = `simplesdd ${VERSION}

  npx @simplesdd/cli init         Add simplesdd/ to this project, and two lines to AGENTS.md
  npx @simplesdd/cli dashboard    Build the dashboard from simplesdd/ and open it
  npx @simplesdd/cli constitution Change the constitution in the terminal: add, edit or remove a rule
  npx @simplesdd/cli check        Check the format of simplesdd/
  npx @simplesdd/cli update       Replace WORKFLOW.md and visuals/README.md with version ${VERSION}
  npx @simplesdd/cli version      Show this version and the version in this project
  npx @simplesdd/cli help         Show this list

Options
  --dir <folder>   The project folder. Default: the current folder.
  --out <file>     dashboard: write the page to this file.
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

// True when `file`, with every link followed, is still inside `root`.
function inside(root, file) {
  try {
    // On Linux and Mac a path below a file is an error of its own: ENOTDIR.
    const missing = (at) => { try { fs.lstatSync(at); } catch ({ code }) { return code === 'ENOENT' || code === 'ENOTDIR'; } };
    let at = file;
    while (missing(at)) at = path.dirname(at);
    const rel = path.relative(fs.realpathSync(root), fs.realpathSync(at));
    return rel.split(path.sep)[0] !== '..' && !path.isAbsolute(rel);
  } catch {
    return false;
  }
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
1. Start a new chat and give your coding agent a task as usual.
2. Try the result. Your agent keeps the spec up to date as you make changes.
3. When you want, say in chat: Open my SimpleSDD dashboard
Optional: type simplesdd-constitution in chat. Your agent suggests rules for your constitution.

The dashboard is included. There is nothing more to install.
Nothing was committed.`);
  return 0;
}

// Adds the index columns that a newer version has. Existing cells stay as they are.
// `column` names a column of the table, `needs` picks the missing ones from its header.
function addMissingColumns(file, column, needs) {
  const raw = fs.readFileSync(file, 'utf8');
  const parts = raw.split(/(\r\n?|\n)/); // a line, its line end, a line, its line end ...
  const lines = parts.filter((_, i) => i % 2 === 0);
  const table = readTable(lines.join('\n'), column);
  if (!table) return [];
  const missing = needs(table.header);
  if (missing.length === 0) return [];
  const extend = (line, cells) => {
    const t = line.trimEnd();
    return (t.endsWith('|') && !t.endsWith('\\|') ? t : `${t} |`) + cells.map((c) => ` ${c} |`).join('');
  };
  lines[table.line - 1] = extend(lines[table.line - 1], missing);
  lines[table.line] = extend(lines[table.line], missing.map(() => ':---'));
  for (const row of table.rows) lines[row.line - 1] = extend(lines[row.line - 1], missing.map(() => '-'));
  fs.writeFileSync(file, lines.map((line, i) => line + (parts[2 * i + 1] ?? '')).join(''));
  return missing;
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

function update(root, io) {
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

  const noWhy = (header) => (header.some((h) => h.toLowerCase() === 'why') ? [] : ['Why']);
  for (const [name, column, needs] of [['specs', 'Feature', missingColumns], ['decisions', 'Decision', noWhy]]) {
    const index = path.join(target, name, 'INDEX.md');
    const bytes = fs.readFileSync(index);
    if (!Buffer.from(bytes.toString('utf8')).equals(bytes)) {
      io.log(`! simplesdd/${name}/INDEX.md   not changed: it is not saved as UTF-8`);
      continue;
    }
    const added = addMissingColumns(index, column, needs);
    if (added.length) io.log(`~ simplesdd/${name}/INDEX.md   new ${added.length === 1 ? 'column' : 'columns'}: ${added.join(', ')}`);
  }

  io.log('\nNo other file was changed. Nothing was committed.');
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

function openInBrowser(file) {
  // The full path of Explorer: a bare name would also be looked up in the current folder.
  const explorer = path.join(process.env.SystemRoot || 'C:\\Windows', 'explorer.exe');
  const [cmd, args] = process.platform === 'win32' ? [explorer, [file]] : process.platform === 'darwin' ? ['open', [file]] : ['xdg-open', [file]];
  try {
    const child = spawn(cmd, args, { stdio: 'ignore', detached: true });
    child.on('error', () => {});
    child.unref();
  } catch {
    // No browser on this machine. The path is printed.
  }
}

function dashboard(root, opts, io) {
  if (!fs.existsSync(path.join(root, 'simplesdd'))) {
    io.error('simplesdd/ is not in this folder. To add it: npx @simplesdd/cli init');
    return 1;
  }
  const data = load(root);
  const name = data.name.replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'project';
  // Keep the file URL stable so browsers can remember personal spec confirmations.
  const project = createHash('sha256').update(fs.realpathSync.native(root)).digest('hex').slice(0, 20);
  const out = opts.out ? path.resolve(io.cwd, opts.out) : path.join(os.homedir(), '.cache', 'simplesdd', `${name}-${project}.html`);
  fs.mkdirSync(path.dirname(out), { recursive: true, mode: 0o700 });
  // A project from the examples of this package shows its name, not the name of its folder.
  const example = { 'pet-store': 'Pet Store', chat: 'Chat App', sample: 'Sample project' }[path.relative(path.join(PACKAGE, 'examples'), path.resolve(root))];
  fs.writeFileSync(out, render(data, { project, example }), { mode: 0o600 });

  const errors = data.problems.filter((p) => p.level === 'error').length;
  io.log(`Dashboard: ${out}`);
  io.log(`${countsOf(data)}.`);
  if (errors) io.log(`${errors} format ${errors === 1 ? 'problem. It is' : 'problems. They are'} at the end of the page. Or run: npx @simplesdd/cli check`);
  if (opts.open && /\.html?$/i.test(out)) openInBrowser(out);
  else if (opts.open) io.log('Not opened: the file name does not end in .html.');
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
        return update(root, io);
      }
      case 'check':
        return check(findRoot(start), io);
      case 'constitution': {
        const root = findRoot(start);
        const file = path.join(root, 'simplesdd', 'CONSTITUTION.md');
        if (!fs.existsSync(file)) {
          io.error(`simplesdd/CONSTITUTION.md is missing. Run npx @simplesdd/cli ${isInstall(root) ? 'update' : 'init'}.`);
          return 1;
        }
        if (!inside(root, file) || fs.lstatSync(file).isSymbolicLink()) {
          io.error('Cannot edit rules through this link. Nothing was changed.');
          return 1;
        }
        return await constitution(root, io);
      }
      case 'dashboard':
        return dashboard(findRoot(start), opts, io);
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
