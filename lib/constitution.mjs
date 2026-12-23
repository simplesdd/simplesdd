// A local editor for the numbered rules. The person at the terminal chooses every change.
import fs from 'node:fs';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { randomUUID } from 'node:crypto';
import { parseConstitution, withoutComments } from './parse.mjs';

const starters = [
  '**Privacy.** Ask me before sharing user data with a new service.',
  '**Costs.** Ask me before adding a service that can charge me.',
  '**Data loss.** Ask me before permanently deleting user data.',
  '**Releases.** Ask me before publishing a new version.',
];

const unsafe = /[\p{Cc}\p{Bidi_Control}\u2028\u2029]|<!--|-->/u;

// Keep the original bytes outside the selected line, including comments and line endings.
// Decline edits if we cannot match each displayed rule to exactly one line.
function locate(raw, rules) {
  const lines = raw.split(/(\r\n?|\n)/);
  const visible = withoutComments(raw, true).split(/(\r\n?|\n)/);
  const rows = new Map();
  let start = -1;
  let hasDetails = false;
  for (let i = 0; i < lines.length; i += 2) {
    const line = visible[i];
    if (/^## Details(\s+#+)?\s*$/i.test(line)) {
      hasDetails = true;
      break;
    }
    if (/^## Rules(\s+#+)?\s*$/i.test(line)) {
      if (start !== -1 || lines[i] !== line) return null;
      start = i;
    } else if (start >= 0 && line.trim()) {
      const n = Number(line.match(/^([1-9]\d*)\.\s+\S/)?.[1]);
      if (!Number.isSafeInteger(n + 1) || rows.has(n) || unsafe.test(lines[i])) return null;
      rows.set(n, i);
    } else if (/^\s*(```|~~~)|<!--/.test(line)) return null;
  }
  if (start === -1 || rows.size !== rules.length || rules.some(r => !rows.has(r.n))) return null;
  return { lines, start, hasDetails, rows };
}

async function propose(ask, io, rules, layout) {
  const { lines, rows, start, hasDetails } = layout;
  const choices = starters.filter(s => !rules.some(r => s.toLowerCase().startsWith(`**${r.title?.toLowerCase()}.**`)));
  if (choices.length) {
    io.log('\nPick a rule to add');
    choices.forEach((s, i) => io.log(`  ${i + 1}. ${s.replaceAll('**', '')}`));
  }
  io.log('  A. Add your own rule' + (rules.length ? '\n  E. Edit a rule\n  R. Remove a rule' : ''));
  const action = (await ask('Your choice (Enter to cancel) > ')).toLowerCase();
  if (!action) return;
  let old;
  if (action === 'e' || action === 'r') {
    const number = await ask('Which rule number? ');
    if (!number) return;
    old = rules.find(r => String(r.n) === number);
    if (!old) return void io.log('No such rule.');
  }

  let body = choices[Number(action) - 1];
  if (action === 'a' || action === 'e') {
    const title = (await ask('Short title > ', old?.title)).replace(/\.$/, '');
    if (!title) return;
    const text = await ask('Rule in one sentence > ', old?.text);
    if (!text) return;
    if (unsafe.test(title + text) || title.includes('**')) return void io.log('Use plain text on one line.');
    body = `**${title}.** ${text}`;
  } else if (action !== 'r' && !body) return void io.log('Choose a number or one of the letters.');

  const n = old?.n ?? rules.reduce((max, r) => Math.max(max, r.n), 0) + 1;
  const next = body ? `${n}. ${body}` : '';
  const i = rows.get(n);
  if (next === lines[i]) return;
  if (old) {
    io.log(`- ${lines[i]}`);
    if (next) lines[i] = next;
    else lines.splice(i, 2);
  } else {
    const eol = lines[1] || '\n';
    const last = [...rows.values()].at(-1) ?? start;
    lines[last] += eol + (last === start ? eol : '') + next;
  }
  if (next) io.log(`+ ${next}`);
  if (old && hasDetails) io.log('The Details section stays as written. Check any references to this rule.');
  if ((await ask('Save this change? Type yes to save > ')).toLowerCase() === 'yes') return lines.join('');
}

export async function constitution(root, io) {
  const file = path.join(root, 'simplesdd', 'CONSTITUTION.md');
  if (!fs.existsSync(file)) {
    io.error('No simplesdd/CONSTITUTION.md here. Run npx @simplesdd/cli init for a new project or update an existing installation.');
    return 1;
  }
  const real = fs.realpathSync(file);
  const bytes = fs.readFileSync(real);
  const raw = bytes.toString('utf8');
  const rules = parseConstitution(raw.replace(/\r\n?/g, '\n'));
  io.log(`Constitution · ${root}`);
  if (!rules.length) io.log('No numbered rules yet.');
  for (const r of rules) io.log(`${r.n}. ${r.title ? r.title + '. ' : ''}${r.text}`);
  io.log('\nFor suggestions from your agent, type simplesdd-constitution in chat.');
  const input = io.input ?? process.stdin;
  const output = io.output ?? process.stdout;
  if (!input.isTTY || !output.isTTY) {
    io.log('To edit these rules, run npx @simplesdd/cli constitution in a terminal.');
    return 0;
  }
  const layout = locate(raw, rules);
  if (!layout || raw.includes('\0') || !bytes.equals(Buffer.from(raw))) {
    io.error('Cannot safely edit this format. Use one numbered line per rule under ## Rules. Nothing was changed.');
    return 1;
  }

  const rl = createInterface({ input, output });
  rl.on('SIGINT', () => rl.close());
  const ask = (prompt, initial) => new Promise(resolve => {
    if (rl.closed) return resolve('');
    const cancel = () => resolve('');
    rl.once('close', cancel);
    // Terminals without line editing cannot erase a pre-filled value.
    const keep = initial && process.env.TERM === 'dumb';
    rl.question(keep ? `${prompt}[Enter to keep: ${initial}] ` : prompt, answer => {
      rl.off('close', cancel);
      resolve(keep && !answer ? initial : answer.trim());
    });
    if (initial && !keep) rl.write(initial);
  });
  let next;
  try {
    next = await propose(ask, io, rules, layout);
  } finally {
    rl.close();
  }
  if (!next) {
    io.log('Nothing was changed.');
    return 0;
  }
  if (fs.realpathSync(file) !== real || !fs.readFileSync(real).equals(bytes)) {
    io.error('CONSTITUTION.md changed while you were editing. Run the command again.');
    return 1;
  }
  const temp = real + '.' + randomUUID();
  fs.writeFileSync(temp, next, { flag: 'wx', mode: fs.statSync(real).mode });
  try {
    fs.renameSync(temp, real);
  } finally {
    fs.rmSync(temp, { force: true });
  }
  io.log('Saved simplesdd/CONSTITUTION.md. Run npx @simplesdd/cli dashboard to see it.');
  return 0;
}
