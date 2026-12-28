// Checks the rules of this repo that AGENTS.md lists under "Change these together" and "Limits".
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from '../lib/parse.mjs';
import { releaseNotes } from '../.github/release-notes.mjs';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (...parts) => fs.readFileSync(path.join(repo, ...parts), 'utf8').replace(/\r\n/g, '\n');
const version = JSON.parse(read('package.json')).version;
const pets = load(path.join(repo, 'examples', 'pet-store'));

test('WORKFLOW.md stays under 120 lines', () => {
  const lines = read('simplesdd', 'WORKFLOW.md').replace(/\n$/, '').split('\n').length;
  assert.ok(lines < 120, `${lines} lines`);
});

test('the version is the same everywhere', () => {
  assert.equal(read('simplesdd', 'WORKFLOW.md').split('\n')[2], `Version ${version} · https://simplesdd.dev`);
  assert.match(read('CHANGELOG.md'), new RegExp(`^## ${version.replace(/\./g, '\\.')} `, 'm'));
  assert.ok(read('README.md').includes(`[Version ${version}](CHANGELOG.md)`), 'README.md');
  assert.ok(read('docs', 'index.html').includes(version), 'docs/index.html');
});

test('the example holds the same WORKFLOW.md as the template', () => {
  for (const project of ['examples/invoice-app', 'examples/pet-store', 'examples/chat', 'examples/sample', 'test/fixtures/pet-store']) {
    for (const file of ['WORKFLOW.md', 'visuals/README.md']) assert.equal(read(...project.split('/'), 'simplesdd', ...file.split('/')), read('simplesdd', ...file.split('/')), `${project}: ${file}`);
  }
});

test('the docs show one way to install, the command, and only the skill has the steps without it', () => {
  assert.match(read('skills', 'simplesdd-init', 'SKILL.md'), /```text\nInstall SimpleSDD in this project\.[\s\S]*?\n```/);
  for (const file of ['README.md', 'INSTALL.md', 'docs/index.html']) assert.doesNotMatch(read(...file.split('/')), /Install SimpleSDD in this project\.|(?:without|no) Node\.js|install from chat/i, file);
});

test('the version in INSTALL.md is the version of the package', () => {
  const text = read('INSTALL.md');
  assert.ok(text.includes(`SimpleSDD ${version} is in this project.`));
  assert.ok(text.includes(`simplesdd ${version}\n`));
});

test('the package has no dependencies', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.devDependencies, undefined);
});

test('the package has the name that the docs use, and a new version goes to npm only after the tests', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.name, '@simplesdd/cli');
  assert.deepEqual(Object.keys(pkg.bin), ['simplesdd']);
  assert.equal(pkg.publishConfig.access, 'public');
  // npm compares this address with the GitHub repo that publishes.
  assert.equal(pkg.repository.url, 'git+https://github.com/simplesdd/simplesdd.git');
  const job = read('.github', 'workflows', 'publish.yml');
  assert.ok(job.indexOf('run: npm test') > 0 && job.indexOf('run: npm test') < job.indexOf('|| npm publish'));
  assert.match(job, /branches: \[main\]/);
  assert.match(job, /id-token: write/);
  assert.doesNotMatch(job, /secrets\./);
  // `npx simplesdd` is not our package.
  for (const file of ['README.md', 'INSTALL.md', 'CHANGELOG.md', 'docs/index.html', 'docs/dashboard.html', 'simplesdd/WORKFLOW.md', 'simplesdd/visuals/README.md', 'skills/simplesdd-init/SKILL.md', 'lib/cli.mjs', 'lib/confirm.mjs', 'lib/rules.mjs', 'lib/server.mjs', 'lib/dashboard.mjs', 'lib/parse.mjs']) {
    assert.doesNotMatch(read(...file.split('/')).replace(/<[^>]+>/g, ''), /(npx|dlx|bunx) simplesdd/, file);
  }
});

test('a new version gets a release on GitHub after npm, with its part of the changelog', () => {
  const job = read('.github', 'workflows', 'publish.yml');
  assert.match(job, /\n  release:\n    needs: publish\n/);
  assert.ok(job.indexOf('|| npm publish') < job.indexOf('gh release create'));
  // Only the job that makes the release can write to the repo.
  assert.equal(job.match(/contents: write/g).length, 1);
  assert.ok(job.indexOf('contents: write') > job.indexOf('\n  release:\n'));
  const changelog = read('CHANGELOG.md');
  const versions = [...changelog.matchAll(/^## (\S+) /gm)].map((m) => m[1]);
  assert.ok(versions.includes(version));
  for (const one of versions) {
    const notes = releaseNotes(changelog, one);
    assert.ok(notes.includes(`/v/${one})`), one);
    assert.doesNotMatch(notes, /\]\((?!https:)/, `${one}: a link with no whole address`);
    for (const other of versions) if (other !== one) assert.ok(!notes.includes(`## ${other} `), `${one} holds ${other}`);
  }
  assert.throws(() => releaseNotes(changelog, '9.9.9'), /no part about 9\.9\.9/);
});

test('the README has three badges, for npm, the build and the license, and the site has none', () => {
  const badges = [...read('README.md').matchAll(/\[!\[[^\]]+\]\((https:\/\/badgen\.net\/[^)]+)\)\]\(([^)]+)\)/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(badges, [
    ['https://badgen.net/npm/v/@simplesdd/cli', 'https://www.npmjs.com/package/@simplesdd/cli'],
    ['https://badgen.net/github/checks/simplesdd/simplesdd/main?label=build', 'https://github.com/simplesdd/simplesdd/actions'],
    ['https://badgen.net/npm/license/@simplesdd/cli', 'LICENSE'],
  ]);
  assert.ok(fs.existsSync(path.join(repo, 'LICENSE')));
  assert.doesNotMatch(read('docs', 'index.html'), /badgen\.net|shields\.io/);
});

test('a push to main puts docs/ on the website, only after the tests and with no stored key', () => {
  const job = read('.github', 'workflows', 'website.yml');
  assert.match(job, /branches: \[main\]/);
  assert.match(job, /app_location: docs\n/);
  assert.match(job, /id-token: write/);
  assert.ok(job.indexOf('run: npm test') > 0 && job.indexOf('run: npm test') < job.indexOf('static-web-apps-deploy'));
  // The only secrets are the names of the Azure account.
  assert.deepEqual([...job.matchAll(/secrets\.(\w+)/g)].map((m) => m[1]), ['AZURE_CLIENT_ID', 'AZURE_TENANT_ID', 'AZURE_SUBSCRIPTION_ID']);
});

test('the name is never written with a hyphen', () => {
  const bad = /Simple-SDD|simple-sdd/;
  for (const file of ['README.md', 'INSTALL.md', 'CHANGELOG.md', 'AGENTS.md', 'docs/index.html', 'simplesdd/WORKFLOW.md']) {
    assert.doesNotMatch(read(...file.split('/')), bad, file);
  }
});

test('the user confirms a spec: no file says approve', () => {
  const files = ['README.md', 'INSTALL.md', 'CHANGELOG.md', 'AGENTS.md', 'package.json', 'simplesdd/WORKFLOW.md', 'simplesdd/visuals/README.md', 'lib/dashboard.mjs', 'lib/map.mjs', 'lib/cli.mjs',
    'docs/index.html', 'docs/dashboard.html', 'docs/daily.svg', 'skills/simplesdd-init/SKILL.md'];
  for (const file of files) {
    // AGENTS.md names the word once, in the rule that forbids it.
    const text = read(...file.split('/')).replace('Never write “approve”.', '');
    assert.doesNotMatch(text, /approv/i, file);
  }
  assert.ok(read('AGENTS.md').includes('- The user confirms a spec. Never write “approve”.'));
  // The dashboard and the diagram count with the same word.
  assert.match(read('lib', 'dashboard.mjs'), /of \$\{plural\(features\.length, 'spec'\)\} confirmed</);
  assert.match(read('docs', 'daily.svg'), />1 of 3 confirmed</);
});

test('every guide links to the example dashboard, and it shows the pet store', () => {
  const site = read('docs', 'index.html');
  assert.ok(site.includes('Example project: <b>Pet Store</b>'));
  assert.match(site, /class="try" href="dashboard\.html"/);
  for (const file of ['README.md', 'INSTALL.md']) {
    assert.ok(read(file).includes('(https://simplesdd.dev/dashboard.html)'), file);
  }
  assert.ok(read('INSTALL.md').includes('docs/daily.svg'));
  assert.match(read('docs', 'dashboard.html'), /<span>Example<\/span><\/header>\n<h1>Pet Store<\/h1>/);
});

test('the pictures of the dashboard are there, in their real size, and nothing in docs/ is left over', () => {
  const site = read('docs', 'index.html');
  const used = [...site.matchAll(/(?:src|srcset)="([^"]+)"/g)].map((m) => m[1]);
  for (const file of used) assert.ok(fs.existsSync(path.join(repo, 'docs', file)), file);
  // The viewer is always dark: the light background of a file name would hide its white letters.
  assert.ok(site.includes('.viewer code{padding:0;background:none}'));
  // Each small screenshot is a link to the full one. A narrow screen may open a picture of its own.
  const links = [...site.matchAll(/<li(?: style="[^"]*")?><a href="(shot-[^"]*\.png)" data-narrow="([^"]*)">(?:<picture><source [^>]*srcset="([^"]*)"[^>]*>)?<img src="([^"]*)"[^>]*>(?:<\/picture>)?([^<]+)<\/a><p hidden>(.+)<\/p><\/li>/g)];
  assert.deepEqual(links.map((m) => m[5]), ['Specs', 'Map', 'Confirm a spec', 'Changed spec', 'Constitution', 'Architecture']);
  for (const [, full, narrow, phone = '', small, label, words] of links) {
    assert.ok([full, narrow].includes(small), small);
    assert.ok(fs.existsSync(path.join(repo, 'docs', narrow)), narrow);
    // On a phone the small picture is a part of the one that opens. The map is zoomed in there.
    assert.ok([narrow, narrow.replace('mobile', 'part')].includes(phone || small), full);
    assert.ok(label.trim() && words.trim(), full);
  }
  // The page reserves the real size of each picture.
  const shots = [...site.matchAll(/(?:src|srcset)="(shot-[^"]*\.png)" width="(\d+)" height="(\d+)"/g)];
  assert.ok(shots.length >= 6, `${shots.length} pictures`);
  for (const [, file, width, height] of shots) {
    const png = fs.readFileSync(path.join(repo, 'docs', file));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [+width, +height], file);
  }
  // Each picture says in words what it shows.
  for (const [, alt] of site.matchAll(/<img src="shot-[^>]* alt="([^"]*)"/g)) assert.ok(alt.length > 40, alt);
  const docs = [site, read('README.md'), read('INSTALL.md')].join('\n');
  for (const file of fs.readdirSync(path.join(repo, 'docs')).filter((name) => /\.(png|svg)$/.test(name))) assert.ok(docs.includes(file), `nothing uses docs/${file}`);
});

test('the pictures stop at both ends, and no question of the docs starts with a problem', () => {
  const site = read('docs', 'index.html');
  assert.match(site, /const end = !shots\[index \+ \(i \? 1 : -1\)\];[^]*arrow\.ariaHidden = end;/);
  assert.doesNotMatch(site, /% shots\.length/);
  // All of them stand in one row that a finger moves. When a reader zooms in, a finger moves inside the picture.
  assert.match(site, /\n\.row\{[^}]*scroll-snap-type:x mandatory/);
  assert.match(site, /\n\.still\{overflow:hidden\}\n/);
  for (const file of ['README.md', 'INSTALL.md', 'docs/index.html']) {
    assert.doesNotMatch(read(...file.split('/')), /<summary>What if |Run the commands in a terminal, in your project folder/, file);
  }
});

test('the site shows the scene, the pictures of the dashboard, the commands and the questions, in this order', () => {
  const site = read('docs', 'index.html');
  const places = ['id="idea"', 'class="compat"', 'id="screenshots"', 'id="commands"', 'id="questions"'].map((s) => site.indexOf(s));
  assert.ok(places[0] > 0);
  assert.deepEqual(places, [...places].sort((a, b) => a - b));
  // Each link in the menu leads to a part of the page.
  for (const [, id] of site.split('<nav>')[1].split('</nav>')[0].matchAll(/href="#([^"]+)"/g)) assert.ok(site.includes(` id="${id}"`), id);
  // On a phone the menu shows only its last link, GitHub.
  assert.match(site, /<a href="https:\/\/github\.com\/simplesdd\/simplesdd">GitHub ↗<\/a><\/nav>/);
  assert.ok(site.includes('\nnav a:not(:last-child){display:none}\n'));
});

test('README.md has the parts of the site, in the same order, with pictures of the site', () => {
  const site = read('docs', 'index.html');
  const readme = read('README.md');
  const parts = [...site.matchAll(/<h2>([^<]+)<\/h2>/g)].map((m) => m[1]);
  assert.deepEqual([...readme.matchAll(/<h2 align="center">([^<]+)<\/h2>/g)].map((m) => m[1]), parts);
  // Each picture exists, and each file in docs/readme/ is in use.
  const used = [...readme.matchAll(/(?:src|srcset|href)="(docs\/[^"]+)"/g)].map((m) => m[1]);
  for (const file of used) assert.ok(fs.existsSync(path.join(repo, file)), file);
  for (const file of fs.readdirSync(path.join(repo, 'docs', 'readme'))) assert.ok(used.includes(`docs/readme/${file}`), `nothing uses docs/readme/${file}`);
  // The same screenshots, with the same words for screen readers.
  const shots = [...site.matchAll(/<a href="(shot-[^"]+)"[^>]*>(?:<picture><source [^>]*>)?<img [^>]*alt="([^"]*)">(?:<\/picture>)?([^<]+)<\/a>/g)];
  assert.ok(shots.length >= 6, `${shots.length} pictures`);
  for (const [, file, alt, name] of shots) {
    const small = readme.split(`<a href="docs/${file}"><img src="docs/readme/small-`)[1]?.split('</a>')[0];
    assert.ok(small?.includes(` alt="${name}. ${alt}">`), file);
  }
  // README.md has the questions of the site, in the same order, and no more. INSTALL.md holds the others.
  const questions = (text) => [...text.matchAll(/<summary>([^<]+)<\/summary>/g)].map((m) => m[1]);
  assert.deepEqual(questions(readme), questions(site.split('id="questions"')[1]));
  assert.ok(readme.includes('<a href="INSTALL.md">More in the installation guide →</a>'));
  assert.ok(site.includes('<a href="https://github.com/simplesdd/simplesdd/blob/main/INSTALL.md">More in the installation guide →</a>'));
});

test('the answer on the specs, the architecture and the constitution shows a sentence of Pet Store for each', () => {
  const answer = read('docs', 'index.html').split('<summary>What are the specs, the architecture and the constitution?</summary>')[1].split('</details>')[0];
  const examples = [...answer.matchAll(/<blockquote>([^<]+)<\/blockquote>/g)].map((m) => m[1]);
  assert.equal(examples.length, 3);
  for (const [i, file] of ['specs/shopping.md', 'ARCHITECTURE.md', 'CONSTITUTION.md'].entries()) {
    assert.ok(read('examples', 'pet-store', 'simplesdd', ...file.split('/')).includes(examples[i]), `${file}: ${examples[i]}`);
  }
});

test('the answers stay easy to read: at most 90 words, and a sample from Pet Store is true', () => {
  const answers = (file) => [...read(file).matchAll(/<summary>([^<]+)<\/summary>([\s\S]*?)<\/details>/g)].map((m) => [m[1], m[2]]);
  const readme = answers('README.md');
  const guide = new Map(answers('INSTALL.md'));
  const more = ['What do the marks in the dashboard mean?', 'What does the map show?', 'How do I change the constitution?', 'What are visuals and decisions?'].map((question) => [question, guide.get(question)]);
  assert.ok(readme.length >= 5);
  for (const [question, answer] of [...readme, ...more]) {
    // A table, a picture and a command are quick to look at.
    const words = answer.replace(/^\|.*$/gm, '').replace(/<picture>[\s\S]*?<\/picture>/g, '').replace(/```[\s\S]*?```/g, '').replace(/\]\([^)]+\)|<[^>]+>/g, '').split(/\s+/).filter((w) => /\p{L}|\d/u.test(w)).length;
    assert.ok(words <= 90, `${question} ${words} words`);
  }
  // INSTALL.md gives the same answer to the same question.
  const shared = readme.filter(([question]) => guide.has(question));
  assert.ok(shared.length >= 3);
  for (const [question, answer] of shared) assert.equal(guide.get(question), answer, question);
  // The rule, the decision and the changed words are the ones of Pet Store.
  const text = new Map([...readme, ...more]);
  const pet = (...parts) => read('examples', 'pet-store', 'simplesdd', ...parts);
  assert.ok(pet('CONSTITUTION.md').includes(text.get('How do I change the constitution?').match(/^> (.+)$/m)[1]));
  assert.ok(text.get('What are visuals and decisions?').includes('30 days to send an order back, not 14. People on holiday asked for more time.'));
  assert.match(pet('decisions', 'INDEX.md'), /\| Days to send an order back \| 30 days \| 14 days \| People on holiday asked for more time\. \|/);
  const changed = text.get('What happens when I confirm a spec?').match(/^> (.+)$/m)[1];
  assert.ok(pet('specs', 'shopping.md').includes(changed.replace(/<del>.*?<\/del> /, '').replace(/<[^>]+>/g, '').replace(/\.$/, '')), changed);
});

test('one install covers the dashboard: the agent opens it on request', () => {
  assert.match(read('simplesdd', 'WORKFLOW.md'), /\*\*Open the dashboard on request\.\*\* .*`npx @simplesdd\/cli dashboard`/);
  assert.ok(read('INSTALL.md').includes('**The dashboard is included.** It needs only [Node.js](https://nodejs.org) 18 or newer.'));
  assert.ok(read('INSTALL.md').includes('“Open my SimpleSDD dashboard.”'));
});

test('the diagram shows the daily loop, the automatic spec update and the confirmation', () => {
  const svg = read('docs', 'daily.svg');
  for (const words of ['TYPICAL DAILY USE', 'Spec updated', 'automatically', 'Confirm in the dashboard', '1 of 3 confirmed']) {
    assert.ok(svg.includes(`>${words}</text>`), words);
  }
  assert.doesNotMatch(svg, /Keep tweaking|special commands/);
});

test('the example dashboard page is built from the current code and the current pet store', async () => {
  const { render } = await import('../lib/dashboard.mjs');
  assert.deepEqual(pets.problems, []);
  const fresh = render(pets, { example: 'Pet Store' });
  assert.equal(read('docs', 'dashboard.html'), fresh, 'build docs/dashboard.html again: see AGENTS.md');
});

test('the answer on Spec Kit and OpenSpec holds one idea: here you see the result first, and then you change it', () => {
  const site = read('docs', 'index.html').split('<summary>Why not Spec Kit or OpenSpec?</summary>')[1].split('</details>')[0];
  assert.deepEqual([...site.matchAll(/<p><strong>([\s\S]*?)<\/strong>/g)].map((m) => m[1].replace(/<[^>]+>/g, '')), ['With Spec Kit and OpenSpec, you describe first.', 'With SimpleSDD, you see first.', 'This is how vibe coding works.']);
  for (const file of ['README.md', 'docs/index.html']) assert.doesNotMatch(read(...file.split('/')), /Checked on|class="cmp"|\| SimpleSDD \d/, file);
});

test('README.md, INSTALL.md and the site name two commands and say that the rest happens by itself', () => {
  const plain = (s) => s.replace(/<button[\s\S]*?<\/button>|<[^>]+>|\*\*/g, ' ').replace(/\s+/g, ' ').trim();
  const page = read('docs', 'index.html');
  const part = page.split('<section id="commands">')[1].split('</section>')[0];
  const site = [...part.matchAll(/<li><h3>([^<]+)<\/h3>\n<div class="command">([\s\S]*?)<\/div>\n<p>([^<]+)<\/p><\/li>/g)].map((m) => m.slice(1).map(plain));
  assert.deepEqual(site.map((row) => row[1]), ['npx @simplesdd/cli init', 'npx @simplesdd/cli dashboard']);
  const rest = plain(part.match(/<p class="auto">([\s\S]*?)<\/p>/)[1]);
  assert.match(rest, /^Everything else happens by itself\. /);
  assert.match(page, /<h2>You need only two commands<\/h2>/);
  const [, words, command] = part.match(/<div class="update"><p>([\s\S]*?)<\/p>\n<div class="command">([\s\S]*?)<\/div><\/div>/);
  const update = plain(words).replace(/ \./g, '.');
  assert.equal(plain(command), 'npx @simplesdd/cli@latest update');
  for (const file of ['README.md', 'INSTALL.md']) {
    const text = read(file).split('You need only two commands</h2>').at(-1).split('## You need only two commands').at(-1);
    assert.deepEqual([...text.matchAll(/^<tr><td><b>(.+?)<\/b><br>(.+?)<br>(.+)<\/td><\/tr>$/gm)].map((m) => m.slice(1).map(plain)), site, file);
    assert.ok(plain(text).includes(rest), file);
    // Under them stands how to update SimpleSDD, with the same words.
    assert.ok(text.replace(/\*\*/g, '').includes(`${update}\n\n\`\`\`sh\nnpx @simplesdd/cli@latest update\n\`\`\`\n`), file);
    // Nobody has to say anything special in chat.
    assert.doesNotMatch(read(file), /simplesdd-constitution|cli constitution|Write specs for what/, file);
  }
  assert.doesNotMatch(page, /simplesdd-constitution|cli constitution|Write specs for what/);
  // The boxes at the top of both pages show the same two commands.
  const top = [...page.split('id="get"')[1].split('</div>\n</div>')[0].matchAll(/<code>([\s\S]*?)<\/code>/g)].map((m) => plain(m[1]).replace(/ +/g, ' '));
  assert.deepEqual(top, site.map((row) => row[1]));
  assert.deepEqual([...read('README.md').split('<h2')[0].matchAll(/```sh\n(.+)\n```/g)].map((m) => m[1]), top);
  const help = read('lib', 'cli.mjs');
  for (const command of ['init', 'dashboard', 'update', 'version']) assert.match(help, new RegExp(`npx @simplesdd/cli ${command} `), command);
});

test('every page says that SimpleSDD stays free', () => {
  const words = 'ree and open source, forever. No paid version.';
  assert.ok(read('docs', 'index.html').includes(`<p class="need">F${words}</p>`));
  assert.ok(read('README.md').includes(`\nF${words}\n`));
  assert.ok(read('INSTALL.md').includes(`SimpleSDD is f${words}`));
});

test('the docs show what the install adds: two lines and one folder, and all data stands in its files', () => {
  const site = read('docs', 'index.html');
  const figure = site.split('<figure class="adds">')[1].split('</figure>')[0];
  const line = read('lib', 'cli.mjs').match(/Before answering a project request, read [^'\n]*?follow it\./)[0].replaceAll('\\`', '`');
  assert.deepEqual([...figure.matchAll(/<p class="plus">([^<]+)<\/p>/g)].map((m) => m[1]), ['## SimpleSDD', line]);
  // The words before the picture name the place.
  assert.match(site, /<summary>What does SimpleSDD change in my project\?<\/summary>\n<p><strong>It adds two things to the root folder of your project:<\/strong><\/p>\n<ul>/);
  for (const file of ['README.md', 'INSTALL.md']) assert.ok(read(file).includes('\n**It adds two things to the root folder of your project:**\n\n- **Two lines in the file `AGENTS.md`.** They tell your agent to use SimpleSDD.\n- **The folder `simplesdd/`.** It holds your constitution, specs and architecture, as `.md` files.\n\nYour app stays as it is.\n'), file);
  assert.match(figure, /<strong>All data is in these text files\.<\/strong> No database, no cloud, no account\./);
  // The examples are sentences from Pet Store, and each file is there.
  for (const [, file, words] of figure.matchAll(/<dt>([^<]+)<\/dt><dd>([^<]+)<\/dd>/g)) {
    const text = read('examples', 'pet-store', 'simplesdd', ...file.split('/'));
    if (words.startsWith('“')) assert.ok(text.includes(words.slice(1, -1)), `${file}: ${words}`);
  }
  for (const file of ['README.md', 'INSTALL.md']) assert.ok(read(file).includes('<img src="docs/readme/files.png" alt="The install adds 2 lines to AGENTS.md and 1 folder, simplesdd/.'), file);
});

test('everything about a spec stands beside it: the workflow names the lines, and no file has a table of specs', () => {
  const workflow = read('simplesdd', 'WORKFLOW.md');
  const { features } = pets;
  for (const name of ['Parent', 'Code', 'Built by', 'E2E', 'Review', 'Related']) {
    assert.ok(workflow.includes(`\n- \`${name}:\` `), name);
    assert.ok(features.some((f) => f.facts.some((fact) => fact.name === name)), name);
  }
  assert.match(workflow, /\n- `Built by:` .*Never guess\./);
  // The skills write the same two lines as the workflow.
  assert.match(workflow, /\n- `Review:` and `Simplify:` .*`Review: 2 found, 2 fixed` and `Simplify: 3 applied`/);
  assert.ok(read('skills', 'simplesdd-review', 'SKILL.md').includes('`Review: 2 found, 2 fixed`'));
  assert.ok(read('skills', 'simplesdd-simplify', 'SKILL.md').includes('`Simplify: 3 applied`'));
  assert.match(workflow, /Only the dashboard writes the line `Confirmed: /);
  for (const project of ['.', 'examples/invoice-app', 'examples/pet-store', 'examples/chat', 'examples/sample', 'test/fixtures/pet-store']) {
    assert.doesNotMatch(read(...project.split('/'), 'simplesdd', 'specs', 'INDEX.md'), /^\|/m, project);
  }
  assert.match(workflow, /or says the spec text is wrong, write it into the spec/);
});

test('the docs show Return as it stands in the Pet Store example, in the format of the workflow', () => {
  const spec = read('examples', 'pet-store', 'simplesdd', 'specs', 'shopping.md').match(/## Return\n[\s\S]*$/)[0].trim();
  assert.match(spec, /\n### Chosen by the agent\n- [\s\S]*\n\n### Details\n- /);
  // INSTALL.md shows the spec as it stands in the file, and the line of its confirmation.
  const install = read('INSTALL.md');
  assert.ok(install.includes(`\n${spec}\n`));
  assert.ok(install.includes(`A confirmed spec has a line like \`${spec.match(/^Confirmed: .+$/m)[0]}\``));
  // README.md and the site show it as a reader sees it: what people can do, and what the agent chose.
  const chosen = [...spec.split('### Chosen by the agent\n')[1].split('\n\n')[0].matchAll(/^- (.+)$/gm)].map((m) => m[1]);
  assert.equal(chosen.length, 2);
  for (const file of ['README.md', 'INSTALL.md', 'docs/index.html']) {
    const answer = read(...file.split('/')).split('<summary>What does a spec look like?</summary>')[1].split('</details>')[0];
    for (const words of [spec.match(/^> (.+)$/m)[1], ...chosen]) assert.ok(answer.includes(words), `${file}: ${words}`);
  }
  const workflow = read('simplesdd', 'WORKFLOW.md');
  assert.match(workflow, /\n### Chosen by the agent\n- [^\n]+\n\n### Details\n- /);
  for (const rule of ['Files and groups', 'Group', 'Chosen by the agent', 'Details', 'One fact, one place']) assert.ok(workflow.includes(`\n**${rule}.** `), rule);
});

test('the docs say what confirming does and what the dashboard shows, in the words of the dashboard', () => {
  for (const file of ['README.md', 'INSTALL.md']) {
    const text = read(file);
    for (const words of [
      '**Its checkmark turns green.**',
      '**If the spec changes later, it turns yellow.** You see the old and the new words:',
      'Click **Reconfirm**.',
      '**You do not have to confirm.**',
      ...(file === 'README.md' ? [] : [
        'you see the new words right away.',
        'say in chat: “Open my SimpleSDD dashboard.”',
        '| Green, **Confirmed** | You read it, and you agree |',
        '| Gray, **Confirm** | You have not confirmed it yet |',
        '| Yellow, **Reconfirm** | It changed after you confirmed it |',
        '| **Chosen by the agent** | Your agent decided this. If you want something else, say so in chat |',
        '| **Built by** | The AI model that last changed this part of the app |',
        'Click **Map** in the dashboard, above the specs.',
        'When you confirm a visual in the dashboard, all specs that it explains turn green too.',
        'Open the tab **Constitution** in the dashboard and click “Add a rule”. You can edit and remove rules there too, or in the file `simplesdd/CONSTITUTION.md`.',
      ]),
    ]) assert.ok(text.includes(words), `${file}: ${words}`);
    // The three notes that stood under the diagram are gone.
    assert.doesNotMatch(text, /Twenty prompts|You never type a spec|(Approval|Confirmation) is optional/);
    // Nothing stands in the browser, and nobody opens the page again to see a change.
    assert.doesNotMatch(text, /browser data|remembers it|also after a reload/, file);
  }
  // The dashboard uses the same words for the three states and for the parts of a card.
  const page = read('docs', 'dashboard.html');
  for (const [docs, dashboard] of [['**Confirmed** |', "'Confirmed'"], ['**Confirm** |', "'Confirm'"], ['**Reconfirm** |', "'Reconfirm'"], ['| **E2E** |', 'E2E<'], ['**Chosen by the agent** |', '>Chosen by the agent'], ['**Built by** |', 'Built by '], ['**Map**', '>Map<'], ['tab **Constitution**', '>Constitution<'], ['“Add a rule”', '+ Add a rule<']]) {
    assert.ok(page.includes(dashboard), dashboard);
    assert.ok(read('INSTALL.md').includes(docs), docs);
  }
  // The numbers are the numbers of Pet Store.
  const all = pets.features.length;
  const groups = new Set(pets.features.map((f) => f.parentIndex).filter((i) => i !== null)).size;
  assert.equal(groups, 5, 'the map of the example is big');
  // A confirmed spec has a line for it in its file. Pay and Delivery wait for theirs.
  const confirmed = pets.features.filter((f) => f.confirmed).length;
  for (const file of ['README.md', 'INSTALL.md']) assert.ok(read(file).includes(`${confirmed} of ${all} specs are confirmed`), file);
});

test('every link inside README.md and INSTALL.md leads to a title or an id', () => {
  for (const file of ['README.md', 'INSTALL.md']) {
    const text = read(file).replace(/```[\s\S]*?```/g, '');
    const titles = [...text.matchAll(/^#+ (.+)$|<h\d[^>]*>([^<]+)<\/h\d>/gm)].map((m) => (m[1] ?? m[2]).toLowerCase().replace(/[^\p{L}\p{N} -]/gu, '').replaceAll(' ', '-'));
    const ids = [...text.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    for (const [, name] of text.matchAll(/(?:\]\(|href=")#([^)"]+)/g)) assert.ok([...titles, ...ids].includes(name), `${file}: #${name}`);
  }
});

test('one thing has one name: the list of rules is the constitution, and a question asks with the word of its answer', () => {
  const site = read('docs', 'index.html');
  for (const file of ['README.md', 'INSTALL.md', 'docs/index.html', 'lib/cli.mjs', 'lib/confirm.mjs', 'lib/rules.mjs', 'lib/server.mjs', 'lib/dashboard.mjs', 'lib/review.mjs', 'lib/parse.mjs']) {
    // The comments in the code are for developers.
    const texts = read(...file.split('/')).replace(/^\s*\/\/.*$/gm, '');
    assert.equal(texts.match(/project rules|your promises|newest rules|this repo\b|spec items?\b/i)?.[0], undefined, file);
  }
  // Both pages answer a question of the site with the same words.
  const plain = (s) => s.replace(/^(?:> ?)?(?:- |\d\. )?/gm, '').replace(/<div class="scroll">[\s\S]*?<\/div>/g, '').replace(/\n\|.*$/gm, '').replace(/```\w*/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/<button>[^<]*<\/button>/g, '').replace(/<(?:figure|picture)[\s\S]*?<\/(?:figure|picture)>/g, '').replace(/<[^>]+>|\*\*|`/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  const answers = (text) => new Map([...text.matchAll(/<summary>([^<]+)<\/summary>([\s\S]*?)<\/details>/g)].map((m) => [m[1], plain(m[2])]));
  const readme = answers(read('README.md'));
  const questions = answers(site.split('id="questions"')[1]);
  assert.ok(questions.size >= 5);
  for (const [question, answer] of questions) assert.equal(readme.get(question), answer, question);
  // The question says “the constitution”, like its answer, and not “a rule”.
  assert.match(answers(read('INSTALL.md')).get('How do I change the constitution?') ?? '', /The constitution is the list of your rules\./);
});

test('the scene on the site is one still picture of the chat, the page and the spec', () => {
  const site = read('docs', 'index.html');
  const how = site.split('<figure class="flow">')[1].split('</figure>')[0];
  // Three windows: the chat, then an arrow, then the page and the spec in one group.
  assert.match(how, /<div class="demo" role="img" aria-label="[^"]+">\n<div class="win chat">[\s\S]*<i class="link">[\s\S]*<div class="out">\s*<div class="win page">[\s\S]*<div class="win dash">/);
  // Nothing moves, and the scene needs no script.
  assert.doesNotMatch(site, /@keyframes|animation:|transition:|class="toggle"|\.demo'/);
  // Two short prompts. The chat shows nothing else: no answer of the agent.
  const prompts = [...how.matchAll(/<p class="me">([^<]+)<\/p>/g)].map((m) => m[1]);
  assert.deepEqual(prompts, ['Add a button', 'Make it bigger']);
  assert.match(how, /<div class="msgs">\s*(?:<p class="me">[^<]+<\/p>\s*){2}<\/div>/);
  // The page shows a sample button: a bar stands in place of its label, and it carries no word.
  assert.match(how, /<div class="site"><div class="btn"><i><\/i><\/div><\/div>/);
  // The bar of the spec window shows the file of the spec, named the way WORKFLOW.md names spec files.
  assert.match(how, /<p class="bar file"><svg .*<\/svg>\/specs\/button\.md<\/p>/);
  assert.ok(read('simplesdd', 'WORKFLOW.md').includes('`specs/<area>.md`'), 'WORKFLOW.md');
  // The spec is a title and one line. Nobody confirmed it yet: its checkmark is gray.
  assert.match(how, /<p class="name">Button<\/p>\s*<p class="sum">The page has a <mark class="new">big<\/mark> button<\/p>\s*<svg class="check" viewBox="0 0 24 24"><circle [^>]*fill="#e9eded"\/>/);
  // The scene shows no numbers.
  assert.doesNotMatch(how.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace('localhost:3000', ''), /\d/);
  // One mark says what the second prompt changed: a violet dashed line with a star, on the new part of the button and on the new word.
  // The new part of the button is empty, like the page. Its line stands on three sides: none between the old part and the new part.
  assert.match(site, /\n\.btn:after\{[^}]*border:2px dashed #7c3aed;border-left:0;[^}]*background:white\}\n/);
  assert.match(site, /\n\.new:after\{[^}]*border:2px dashed #7c3aed;[^}]*\}\n\.new:before,\.btn:before\{[^}]*background:#8b5cf6;clip-path:polygon\(/);
  assert.doesNotMatch(site.match(/\n\.intro\{[\s\S]*?\n\.pen \.slim/)[0], /#7c3aed|#8b5cf6/);
  // The arrow, the button and the spec stand on one line: the middle of the spec card.
  // The card is as high as its border, its padding, its name and its one line of text.
  const bar = +site.match(/\n\.bar\{[^}]*height:(\d+)px/)[1];
  const [, top, bottom] = site.match(/\n\.spec\{[^}]*padding:(\d+)px \d+px (\d+)px/);
  const name = +site.match(/\n\.name\{min-height:(\d+)px/)[1];
  const [, gapAbove, size] = site.match(/\n\.sum\{margin-top:(\d+)px;font-size:(\d+)px/);
  const lineHeight = +site.match(/\n\.demo\{[^}]*line-height:([\d.]+)\}/)[1];
  const card = 2 + +top + name + +gapAbove + size * lineHeight + +bottom;
  const specLine = bar + +site.match(/\n\.list\{[^}]*padding:(\d+)px\}/)[1] + card / 2;
  const above = +site.match(/\n\.site\{display:flex;align-items:flex-start;[^}]*padding:(\d+)px \d+px 0\}/)[1];
  const tall = +site.match(/\n\.btn\{[^}]*height:(\d+)px/)[1];
  assert.ok(Math.abs(bar + above + tall / 2 - specLine) < 1, 'the button stands on the line of the spec');
  // The arrow counts from the top of the group. Above the bar stand the border and the padding of the group, and the border of the window.
  const around = +site.match(/\n\.out\{[^}]*padding:(\d+)px;/)[1] + 2;
  const arrowTop = +site.match(/\n\.link\{display:grid;justify-items:center;align-content:start;padding-top:(\d+)px;/)[1];
  const arrowTall = +site.match(/\n\.link svg\{width:\d+px;height:(\d+)px\}/)[1];
  assert.ok(Math.abs(arrowTop + arrowTall / 2 - (around + specLine)) < 1, 'the arrow stands on the line of the spec');
  // The label for screen readers tells the same.
  const label = how.match(/aria-label="([^"]+)"/)[1];
  for (const words of [...prompts, 'The page has a big button', 'big']) assert.ok(label.includes(`“${words}”`), words);
  // The site loads nothing from another server.
  assert.doesNotMatch(site, /<script[^>]+src=|<link[^>]+stylesheet|@import|url\(/);
});

test('the site and the docs name the same AI coding agents', () => {
  const site = read('docs', 'index.html');
  // The line stands under the scene, in the middle of the page.
  assert.match(site, /\n\.compat\{[^}]*text-align:center\}\n/);
  const [, lead, list] = site.match(/<\/figure>\n<div class="compat">\n<p>([^<]+)<\/p>\n<ul>(.+)<\/ul>\n<\/div>\n<\/section>\n<section id="screenshots">/);
  assert.equal(lead, 'Works with any AI coding agent');
  const names = [...list.matchAll(/<li>([^<]+)<\/li>/g)].map((m) => m[1]);
  assert.equal(names.pop(), 'and others');
  assert.ok(names.length >= 3);
  assert.doesNotMatch(site.match(/<div class="hero">[\s\S]*?<\/div>/)[0], /Works with/);
  for (const file of ['README.md', 'INSTALL.md']) {
    assert.ok(read(file).includes(`\n${lead}: **${names.join(', ')}** and any other that follows project instructions and edits files.\n`), file);
  }
});

test('the title and the subtitle are the same on the site and in the docs', () => {
  const site = read('docs', 'index.html');
  // The words "spec driven" stand in <b>, so the title never breaks between them. They have no hyphen.
  const [, head, second] = site.match(/<h1>(.+)<span>([^<]+)<\/span><\/h1>/);
  assert.match(head, /<b>spec driven<\/b>/);
  assert.match(site, /h1 b\{font-weight:inherit;white-space:nowrap\}/);
  const title = `${head.replace(/<[^>]+>/g, '')} ${second}`;
  // The subtitle is three lines. The descriptions join them into three sentences.
  // On the site the three lines stand around the scene as notes. An arrow leads from each note to its thing.
  const notes = site.match(/<section id="idea">\n<h2>[^<]+<\/h2>\n<p class="app">[^<]+<\/p>\n<figure class="flow">\n<ul class="intro">\n([\s\S]*?)\n<\/ul>\n<div class="demo"/)[1].split('\n');
  assert.equal(notes.length, 3);
  for (const note of notes) assert.match(note, /^<li>[^<]+<br>[^<]+<svg class="pen" aria-hidden="true"><path [\s\S]+<\/svg><\/li>$/);
  const parts = notes.map((note) => note.replace(/<svg[\s\S]*<\/svg>|<[^>]+>/g, ''));
  assert.equal(site.split('class="intro"').length - 1, 1);
  // The arrows show on the dark page and on the light scene: the pen has its own colour for each.
  assert.equal(site.match(/--pen:#[0-9a-f]{6}/g).length, 2);
  for (const part of parts) assert.doesNotMatch(part, /\.$/, part);
  const subtitle = parts.map((part) => `${part}.`).join(' ');
  const lines = parts.map((part) => `✓ ${part}`).join('<br>\n');
  assert.ok(site.includes(`<title>SimpleSDD · ${title}</title>`), 'title');
  assert.ok(site.includes(`<meta property="og:title" content="SimpleSDD · ${title}">`), 'og:title');
  assert.ok(site.includes(`<meta name="description" content="${subtitle}">`), 'description');
  assert.ok(site.includes(`<meta property="og:description" content="${subtitle}">`), 'og:description');
  // Right under the title stands one line on new and existing projects.
  const [, sub] = site.match(/<\/h1>\n<p class="sub">([^<]+)<\/p>\n/);
  assert.equal(sub, 'For new and existing projects');
  // The title over the scene and the line under it are the same on both pages.
  const [, over, under] = site.match(/<section id="idea">\n<h2>([^<]+)<\/h2>\n<p class="app">([^<]+)<\/p>\n/);
  assert.ok(read('README.md').includes(`\n<h2 align="center">${over}</h2>\n\n<p align="center">${under}</p>\n`), over);
  // README.md shows the picture of the scene. Its text for screen readers starts with the subtitle.
  const readme = read('README.md');
  assert.ok(readme.includes(`<h1>${title.replace(` ${second}`, `<br>${second}`)}</h1>\n\n${sub}\n\n`), 'README.md');
  assert.ok(readme.includes(`<img src="docs/readme/scene.png" alt="${subtitle} `), 'README.md');
  assert.ok(read('INSTALL.md').includes(`\n## ${title}\n\n${sub}\n\n${lines}\n\n`), 'INSTALL.md');
  // The title is one phrase and has no full stop. In the description of the package a full stop follows it.
  assert.doesNotMatch(title, /\.$/);
  assert.ok(JSON.parse(read('package.json')).description.startsWith(`${title}. `), 'package.json');
});

test('under the title the site shows the commands to install and to open the dashboard, with a tab per package manager', () => {
  const site = read('docs', 'index.html');
  const hero = site.split('<div class="hero">')[1].split('<section id="idea">')[0];
  // The order: the title, the line on new and existing projects, the box with two commands: install, and open the dashboard.
  const [title, sub, box, init, dashboard] = ['</h1>', 'class="sub"', 'class="get"', '@simplesdd/cli init', '@simplesdd/cli dashboard'].map((s) => hero.indexOf(s));
  assert.ok(title > 0 && title < sub && sub < box && box < init && init < dashboard);
  // Four tabs. Each one names its package manager and the start of its commands.
  const tabs = [...hero.matchAll(/<button role="tab" id="pm-(\w+)" aria-controls="get" aria-selected="(\w+)"(?: tabindex="-1")? data-run="([^"]+)">([^<]+)<\/button>/g)].map((m) => m.slice(1, 5));
  assert.deepEqual(tabs, [
    ['npm', 'true', 'npx', 'npm'],
    ['pnpm', 'false', 'pnpm dlx', 'pnpm'],
    ['yarn', 'false', 'yarn dlx', 'yarn 2+'],
    ['bun', 'false', 'bunx', 'bun'],
  ]);
  // Without a choice the page shows npm. A tab changes the start of both commands.
  assert.ok(hero.includes('<div id="get" role="tabpanel" aria-labelledby="pm-npm">'));
  // The box holds the two commands and no other words.
  const commands = hero.split('aria-labelledby="pm-npm">\n')[1].split('\n</div>\n</div>')[0].split('\n');
  // The copy button is a small picture, so a command fits on one line on a phone.
  assert.deepEqual(commands.map((line) => line.replace(/<svg[\s\S]*?<\/svg>/, '')), ['init', 'dashboard'].map((command) => `<div class="command"><code><span class="run">npx</span> @simplesdd/cli ${command}</code><button class="copy" aria-label="Copy" title="Copy"></button></div>`));
  // README.md shows the same two commands, and the same line under them.
  const readme = read('README.md');
  const [, need] = hero.match(/<p class="need">([^<]+)<\/p>/);
  assert.ok(readme.includes(`<table align="center"><tr><td>\n\n\`\`\`sh\nnpx @simplesdd/cli init\n\`\`\`\n\n\`\`\`sh\nnpx @simplesdd/cli dashboard\n\`\`\`\n\n</td></tr></table>\n\n${need}\n`), need);
  // INSTALL.md gives the steps in words and says what SimpleSDD needs.
  const install = read('INSTALL.md');
  assert.ok(install.includes('It needs Node.js 18 or newer. The first time, npx asks'));
  for (const step of ['**1. Run this in a terminal, in your project folder.**', '**2. Start a new chat**', '**3. Open the dashboard any time.**']) assert.ok(install.includes(`\n${step} `), step);
  assert.match(site, /for \(const run of document\.querySelectorAll\('\.run'\)\) run\.textContent = tab\.dataset\.run;/);
  // A tab is no copy button.
  assert.ok(site.includes("document.querySelectorAll('main button:not([role=tab],.copy)')"));
  // The commands are the ones the docs give.
  assert.ok(read('README.md').includes('\nnpx @simplesdd/cli init\n'));
  assert.ok(read('README.md').includes('\nnpx @simplesdd/cli@latest update\n'));
});

test('the workflow keeps the whole plan in the specs, the architecture and the visuals', () => {
  const workflow = read('simplesdd', 'WORKFLOW.md');
  assert.match(workflow, /\n\*\*Write the whole plan here\.\*\* .*Write it on no page of its own, also not on one “for the agent”\./);
  // No other rule sends such a fact away from the specs.
  assert.match(workflow, /A name that another system or a saved file relies on, like `order_id`, stands in Details\./);
  assert.doesNotMatch(workflow, /where the rest is written/);
});

test('the workflow and the guide for visuals say when to offer one, how to write it and how to keep it true', () => {
  const workflow = read('simplesdd', 'WORKFLOW.md');
  assert.match(workflow, /\n## Visuals\n\n\*\*Offer a visual when it is easier to check than the text\.\*\*/);
  assert.match(workflow, /Read `visuals\/README\.md` before you make or change a visual\./);
  const guide = read('simplesdd', 'visuals', 'README.md');
  for (const rule of ['One file per visual', 'Explain only what the user can check here', 'Few words', 'One meaning per colour, the same in every visual', 'Keep it true']) assert.ok(guide.includes(`\n**${rule}.**`), rule);
});
