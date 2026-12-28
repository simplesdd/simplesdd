// The words that stood there before, to show what changed since a confirmation. They stand in no file of their own:
// the program remembers the texts that it read, and Git has the versions that were committed.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { readConfirmed, wordsOf, wordsOfVisual } from './confirm.mjs';
import { parseSpecFile, parseVisual, plain } from './parse.mjs';

const COMMITS = 500; // the newest ones

// Runs a Git command that only reads. It starts outside the project: Windows would also look for git.exe in the current folder.
const git = (folder, args, input) => execFileSync('git', ['-C', folder, ...args], {
  cwd: path.dirname(process.execPath), input, maxBuffer: 2 ** 28, timeout: 10_000, windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'],
  // A copy without all its files would load them from the internet.
  env: { ...process.env, GIT_NO_LAZY_FETCH: '1' },
});

// All words in one version of a file.
function wordsIn(file, text) {
  // The check of a visual with a picture needs the picture too: that one stays unknown.
  if (file.startsWith('visuals/')) return [wordsOfVisual({ ...parseVisual(text), pictures: {} })];
  const kind = file.startsWith('specs/') ? 'specs' : 'architecture';
  return parseSpecFile(text).blocks.flatMap((block) => [wordsOf(kind, block, false), wordsOf(kind, block, true)]);
}

// Gives the confirmations as the page needs them: the day and the check of each, and the old words when others stand there now.
export function withOldWords(root) {
  const folder = path.join(root, 'simplesdd');
  const known = new Map(); // the words of each check
  const learn = ({ check, text }) => known.set(check, text);
  let head;
  // Learns the committed versions of all files, also of a file that has another name now. No Git or no commit: nothing.
  function readGit() {
    try {
      const now = String(git(folder, ['rev-parse', 'HEAD']));
      if (now === head) return;
      head = now;
      const files = new Map();
      // ":100644 100644 <old> <new> M", the name, for each file of each commit.
      const log = String(git(folder, ['log', '-m', '--raw', '--no-abbrev', '--no-renames', '--format=', '-z', '--relative', `--max-count=${COMMITS}`, 'HEAD', '--', '.']));
      for (const [, id, file] of log.matchAll(/:\d+ \d+ [0-9a-f]+ ([0-9a-f]+) [AMT]\0((?:specs\/|visuals\/|ARCHITECTURE)[^\0]*\.md)\0/g)) files.set(id, file);
      const bytes = git(folder, ['cat-file', '--batch'], [...files.keys()].join('\n'));
      // "<id> blob <size>", the text, an empty line. For a text that is not on this computer: "<id> missing".
      for (let at = 0; at < bytes.length;) {
        const end = bytes.indexOf(10, at);
        const [id, , size] = bytes.toString('utf8', at, end).split(' ');
        if (size) wordsIn(files.get(id), plain(bytes.toString('utf8', end + 1, end + 1 + Number(size)))).forEach(learn);
        at = end + 1 + (size ? Number(size) + 1 : 0);
      }
    } catch {}
  }
  return (items, entries = readConfirmed(items)) => {
    items.forEach(learn);
    const mine = items.filter(({ key }) => entries.has(key)).map((item) => [item, entries.get(item.key)]);
    if (mine.some(([, { check }]) => !known.has(check))) readGit();
    return mine.map(([item, entry]) => [item.key, entry.check === item.check ? entry : { ...entry, text: known.get(entry.check) }]);
  };
}
