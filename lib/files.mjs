// Safe writes: only inside the project, never half a file, and never over an edit that somebody else just made.
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

// True when `file`, with every link followed, is still inside `root`.
export function inside(root, file) {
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

const HELD = ['EPERM', 'EBUSY', 'EACCES'];
// An editor or a virus scanner can hold a file for a moment: tries again for half a second.
function patient(act, file) {
  for (let tries = 0; ; tries++) {
    try {
      return act();
    } catch (error) {
      if (!HELD.includes(error.code)) throw error;
      if (tries === 20) throw new Error(`${path.basename(file)} is read-only, or another program holds it.`);
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25);
    }
  }
}

function read(file) {
  let bytes;
  try {
    bytes = fs.readFileSync(file);
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
  const text = bytes.toString('utf8');
  if (text.includes('\0') || !Buffer.from(text).equals(bytes)) throw new Error(`${path.basename(file)} is not saved as UTF-8.`);
  return text;
}

// The text of a file exactly as it stands there, or null when there is no file. A file in another encoding is an error: it would lose letters.
export const readExact = (file) => patient(() => read(file), file);

export const sizeAndTime = (file) => { const stat = fs.statSync(file, { throwIfNoEntry: false }); return stat ? `${stat.size}:${stat.mtimeMs}` : null; };
export const changed = (name) => Object.assign(new Error(`${name} changed a moment ago.`), { code: 'CHANGED' });

// Puts `text` in the place of `was` in one step. null means: no file. Returns the size and the time of the new file.
function swap(file, was, text) {
  const temp = `${file}.${randomUUID()}`;
  const old = `${temp}.old`;
  try {
    if (text !== null) fs.writeFileSync(temp, text, { flag: 'wx', ...(was !== null && { mode: fs.statSync(file).mode }) });
    const made = sizeAndTime(temp);
    patient(() => {
      // Somebody can save the file while this waits for it.
      if (read(file) !== was) throw changed(path.basename(file));
      // The old file keeps a second name for a moment: an edit during the swap lands there. A disk without links goes on without it.
      try { fs.linkSync(file, old); } catch {}
      if (text === null) fs.unlinkSync(file);
      else fs.renameSync(temp, file);
    }, file);
    if (was !== null && fs.existsSync(old) && fs.readFileSync(old, 'utf8') !== was) {
      patient(() => fs.renameSync(old, file), file);
      throw changed(path.basename(file));
    }
    return made;
  } finally {
    // Only cleaning up: a virus scanner that holds one of them does not make the save fail.
    for (const rest of [old, temp]) try { patient(() => fs.rmSync(rest, { force: true }), rest); } catch {}
  }
}

// Saves several files together: all of them or none. `was` is the text that the caller read, `text` is the new one.
// An error with the code CHANGED means that a file has another text by now: read it again. Returns each file with its new size and time.
export function saveAll(root, changes) {
  const done = [];
  try {
    const all = changes.filter(({ was, text }) => was !== text).map(({ file, was, text }) => {
      if (!inside(root, file)) throw new Error(`${path.basename(file)} is a link to a place outside this project.`);
      if (was === null) return { name: file, file, was, text };
      try { fs.accessSync(file, fs.constants.W_OK); } catch { throw new Error(`${path.basename(file)} is read-only.`); }
      return { name: file, file: fs.realpathSync(file), was, text };
    });
    for (const one of all) {
      one.made = swap(one.file, one.was, one.text);
      done.push(one);
    }
    return done.map(({ name, made }) => [name, made]);
  } catch (error) {
    const stuck = done.reverse().filter((one) => { try { swap(one.file, one.text, one.was); } catch { return true; } });
    error.message += stuck.length ? ` But this did change: ${stuck.map(({ file }) => path.basename(file)).join(', ')}.` : ' Nothing was changed.';
    throw error;
  }
}
