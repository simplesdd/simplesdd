// Checks the rules of this repo that AGENTS.md lists under "Change these together" and "Limits".
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (...parts) => fs.readFileSync(path.join(repo, ...parts), 'utf8').replace(/\r\n/g, '\n');
const version = JSON.parse(read('package.json')).version;

test('WORKFLOW.md stays under 120 lines', () => {
  const lines = read('simplesdd', 'WORKFLOW.md').replace(/\n$/, '').split('\n').length;
  assert.ok(lines < 120, `${lines} lines`);
});

test('the version is the same everywhere', () => {
  assert.equal(read('simplesdd', 'WORKFLOW.md').split('\n')[2], `Version ${version} · https://simplesdd.dev`);
  assert.match(read('CHANGELOG.md'), new RegExp(`^## ${version.replace(/\./g, '\\.')} `, 'm'));
  assert.ok(read('README.md').includes(`Version ${version}.`), 'README.md');
  assert.ok(read('docs', 'index.html').includes(version), 'docs/index.html');
});

test('the example holds the same WORKFLOW.md as the template', () => {
  for (const project of ['invoice-app', 'pet-store', 'sample']) {
    for (const file of ['WORKFLOW.md', 'visuals/README.md']) assert.equal(read('examples', project, 'simplesdd', ...file.split('/')), read('simplesdd', ...file.split('/')), file);
  }
});

test('the install prompt is the same in README.md, INSTALL.md and on the site', () => {
  const prompt = (text) => (text.match(/```text\n(Install SimpleSDD in this repo\.[\s\S]*?)\n```/) || [])[1];
  assert.ok(prompt(read('README.md')), 'README.md has the prompt');
  assert.equal(prompt(read('INSTALL.md')), prompt(read('README.md')));
  assert.equal(prompt(read('skills', 'simplesdd-init', 'SKILL.md')), prompt(read('README.md')));
  const html = (read('docs', 'index.html').match(/<pre id="prompt">([\s\S]*?)<\/pre>/) || [])[1];
  const plain = (html ?? '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  assert.equal(plain, prompt(read('README.md')));
});

test('the version in INSTALL.md is the version of the package', () => {
  const text = read('INSTALL.md');
  assert.ok(text.includes(`SimpleSDD ${version} is in this repo.`));
  assert.ok(text.includes(`simplesdd ${version}\n`));
});

test('the comparison table is the same in README.md and on the site', () => {
  const strip = (s) => s.replace(/<[^>]+>/g, '').replace(/`/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();
  const readme = read('README.md')
    .split('\n')
    .filter((l) => l.startsWith('| ') && l.split('|').length === 6)
    .slice(2)
    .map((l) => l.split('|').slice(1, 5).map(strip));
  const site = [...read('docs', 'index.html').match(/<table class="cmp">[\s\S]*?<\/table>/)[0].matchAll(/<tr><th scope="row">([\s\S]*?)<\/th><td>([\s\S]*?)<\/td><td>([\s\S]*?)<\/td><td>([\s\S]*?)<\/td><\/tr>/g)].map((m) => m.slice(1, 5).map(strip));
  assert.ok(site.length >= 10, `${site.length} rows on the site`);
  assert.deepEqual(site, readme);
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
  for (const file of ['README.md', 'INSTALL.md', 'CHANGELOG.md', 'docs/index.html', 'docs/dashboard.html', 'simplesdd/WORKFLOW.md', 'simplesdd/visuals/README.md', 'skills/simplesdd-init/SKILL.md', 'lib/cli.mjs', 'lib/constitution.mjs', 'lib/dashboard.mjs', 'lib/parse.mjs']) {
    assert.doesNotMatch(read(...file.split('/')).replace(/<[^>]+>/g, ''), /(npx|dlx|bunx) simplesdd/, file);
  }
});

test('the name is never written with a hyphen', () => {
  const bad = /Simple-SDD|simple-sdd/;
  for (const file of ['README.md', 'INSTALL.md', 'CHANGELOG.md', 'AGENTS.md', 'docs/index.html', 'simplesdd/WORKFLOW.md']) {
    assert.doesNotMatch(read(...file.split('/')), bad, file);
  }
});

test('the user confirms a spec: no file says approve', () => {
  const files = ['README.md', 'INSTALL.md', 'CHANGELOG.md', 'AGENTS.md', 'package.json', 'simplesdd/WORKFLOW.md', 'simplesdd/visuals/README.md', 'lib/dashboard.mjs', 'lib/map.mjs', 'lib/cli.mjs',
    'docs/index.html', 'docs/dashboard.html', 'docs/daily.svg', 'docs/daily-mobile.svg', 'skills/simplesdd-init/SKILL.md'];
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

test('every guide links to the example dashboard, and it shows the sample project', () => {
  const site = read('docs', 'index.html');
  assert.match(site, /class="try" href="dashboard\.html"/);
  for (const file of ['README.md', 'INSTALL.md']) {
    assert.ok(read(file).includes('(https://simplesdd.dev/dashboard.html)'), file);
    assert.ok(read(file).includes('docs/daily.svg'), file);
  }
  // The texts of the sample are generic: each one names what it is.
  const page = read('docs', 'dashboard.html');
  assert.match(page, />Spec group<\/span><\/button>\s*<span class="count">3 spec items<\/span>\s*<span class="teaser">Spec group description<\/span>/);
  for (const letter of 'ABC') {
    assert.match(page, new RegExp(`>Spec item ${letter}</span>\\s*<span class="teaser">Spec item description</span>`));
  }
  assert.equal(page.match(/<div class="chosen"><b>Chosen by the agent<\/b><ul><li>A choice of the agent<\/li>/g).length, 2);
  for (const [, file] of site.matchAll(/(?:src|srcset)="([^"]+)"/g)) {
    assert.ok(fs.existsSync(path.join(repo, 'docs', file)), file);
  }
  // The page reserves the real size of each picture.
  for (const [, file, width, height] of site.matchAll(/(?:src|srcset)="(dashboard[^"]*\.png)" width="(\d+)" height="(\d+)"/g)) {
    const png = fs.readFileSync(path.join(repo, 'docs', file));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [+width, +height], file);
  }
});

test('the site shows the diagram first and the dashboard second', () => {
  const site = read('docs', 'index.html');
  const [diagram, dashboard, install] = ['src="daily.svg"', 'src="dashboard.png"', 'id="install"'].map((s) => site.indexOf(s));
  assert.ok(diagram > 0 && diagram < dashboard && dashboard < install);
});

test('one install covers the dashboard: the agent opens it on request', () => {
  assert.match(read('simplesdd', 'WORKFLOW.md'), /\*\*Open the dashboard on request\.\*\* .*`npx @simplesdd\/cli dashboard`/);
  for (const file of ['README.md', 'INSTALL.md', path.join('docs', 'index.html')]) {
    assert.ok(read(file).includes('The dashboard comes with it. There is nothing more to install.'), file);
    assert.ok(read(file).includes('“Open my SimpleSDD dashboard.”'), file);
  }
});

test('the diagram shows the daily loop, the automatic spec update and the confirmation', () => {
  const svg = read('docs', 'daily.svg');
  for (const words of ['TYPICAL DAILY USE', 'Spec updated', 'automatically', 'Confirm in the dashboard', '1 of 3 confirmed']) {
    assert.ok(svg.includes(`>${words}</text>`), words);
  }
  assert.doesNotMatch(svg, /Keep tweaking|special commands/);
});

test('the wide and the narrow diagram hold the same words', () => {
  const words = (file) => [...read('docs', file).matchAll(/<text[^>]*>([^<]+)<\/text>/g)].flatMap((m) => m[1].toLowerCase().match(/[\p{L}’]+/gu)).sort();
  assert.ok(words('daily.svg').includes('confirm'));
  assert.deepEqual(words('daily-mobile.svg'), words('daily.svg'));
});

test('the example dashboard page is built from the current code and the current sample project', async () => {
  const { load } = await import('../lib/parse.mjs');
  const { render } = await import('../lib/dashboard.mjs');
  // The project id, the keys and the time differ from one build to the next.
  const plain = (html) => html.replace(/data-(project|revision|older|key)="[^"]*"/g, '').replace(/made \d{4}-\d\d-\d\d \d\d:\d\d/, '');
  const fresh = render(load(path.join(repo, 'examples', 'sample')), { example: 'Sample project' });
  assert.equal(plain(read('docs', 'dashboard.html')), plain(fresh), 'build docs/dashboard.html again: see AGENTS.md');
});

test('README.md and the site give the same reasons against a spec-first tool', () => {
  const strip = (s) => s.replace(/<[^>]+>/g, '').replace(/\*\*|`/g, '').trim();
  const readme = read('README.md').split('## Why not Spec Kit or OpenSpec?\n')[1].split('<details>')[0].split('\n').filter((l) => l.trim()).map(strip);
  const site = [...read('docs', 'index.html').split('<section id="why">')[1].split('<details>')[0].matchAll(/<p>([\s\S]*?)<\/p>/g)].map((m) => strip(m[1]));
  assert.equal(readme.length, 4);
  assert.deepEqual(site, readme);
});

test('the index has the same five columns in the workflow, the template, the example and the docs', () => {
  const header = '| Feature | Spec | Code | Built by | E2E |';
  for (const file of ['simplesdd/WORKFLOW.md', 'simplesdd/specs/INDEX.md', 'examples/pet-store/simplesdd/specs/INDEX.md', 'examples/sample/simplesdd/specs/INDEX.md', 'README.md', 'INSTALL.md', 'docs/index.html']) {
    assert.ok(read(...file.split('/')).includes(header), file);
  }
  const workflow = read('simplesdd', 'WORKFLOW.md');
  assert.match(workflow, /\*\*Built by\.\*\* .*Never guess\./);
  assert.match(workflow, /\*\*E2E\.\*\* .*Write `-` if no test does\./);
  assert.match(workflow, /or says the spec text is wrong, write it into the spec/);
});

test('the docs show Store pickup as it stands in the Pet Store example, in the format of the workflow', () => {
  const plain = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  const pickup = read('examples', 'pet-store', 'simplesdd', 'specs', 'shopping.md').match(/## Store pickup\n[\s\S]*$/)[0].trim();
  assert.match(pickup, /\n### Chosen by the agent\n- [\s\S]*\n\n### Details\n- /);
  for (const file of ['README.md', 'INSTALL.md', path.join('docs', 'index.html')]) assert.ok(plain(read(file)).includes(pickup), file);
  const workflow = read('simplesdd', 'WORKFLOW.md');
  assert.match(workflow, /\n### Chosen by the agent\n- [^\n]+\n\n### Details\n- /);
  for (const rule of ['Files and groups', 'Group', 'Chosen by the agent', 'Details', 'One fact, one place']) assert.ok(workflow.includes(`\n**${rule}.** `), rule);
});

test('the docs say what confirmation gives you and what the dashboard shows', () => {
  for (const file of ['README.md', 'INSTALL.md', path.join('docs', 'index.html')]) {
    const text = read(file).replace(/<\/?strong>/g, '**');
    for (const words of [
      '**Confirm the specs and you control your project.** You do not read the code.',
      '**The specs are always live.** Your agent renews them with every change, so they never get old. A changed spec loses your confirmation.',
      '**The dashboard shows how many are confirmed.** To open it, ask in chat, “Open my SimpleSDD dashboard.”',
      '**The top row** shows how many specs you confirmed, how many spec items an end-to-end test covers, and which AI models built them.',
      '**A spec group is on top.** One sentence says what its spec items are for.',
      '**Chosen by the agent** lists what your agent decided and you did not ask for. To change one, say so in chat.',
      '**Under each spec item** you see which AI model built it and at which effort.',
      '**See the specs as a map.** Click **Map** above the list. Each spec is a dot: green is confirmed, gray is new, yellow has changed since you confirmed it.',
      '**A visual is the quickest to confirm.** One table, picture or animation shows what several specs say, like who can do what. One click confirms it and every spec listed under it, also the details that the visual leaves out.',
    ]) assert.ok(text.includes(words), `${file}: ${words}`);
    // The three notes that stood under the diagram are gone.
    assert.doesNotMatch(text, /Twenty prompts|You never type a spec|(Approval|Confirmation) is optional/);
  }
  // The text on confirmation stands between the animation and the dashboard.
  const site = read('docs', 'index.html');
  const [scene, words, picture] = ['<figure class="flow" id="how">', 'Confirm the specs and you control your project.', '<figure class="shot" id="dashboard">'].map((s) => site.indexOf(s));
  assert.ok(scene > 0 && scene < words && words < picture);
});

test('the animation on the site shows the chat, the page and the spec, and keeps the still diagram', () => {
  const site = read('docs', 'index.html');
  const how = site.split('<figure class="flow" id="how">')[1].split('</figure>')[0];
  // The still diagram comes first. The script shows the scene only when motion is allowed.
  assert.match(how, /<picture>[\s\S]*src="daily\.svg"[\s\S]*<\/picture>\s*<div class="demo" hidden role="img" aria-label="[^"]+">/);
  // Under the scene stands Play for the animation.
  assert.match(how, /<\/div>\n<button class="toggle" hidden><span>Play<\/span><small><\/small><\/button>\n/);
  assert.ok(site.includes('\n.demo[hidden],.toggle[hidden]{display:none}\n'), 'the [hidden] rule');
  assert.match(site, /\nif \(demo && !matchMedia\('\(prefers-reduced-motion: reduce\)'\)\.matches\) \{\n(?:  .*\n)*?  flow\.querySelector\('picture'\)\.hidden = true;\n  demo\.hidden = toggle\.hidden = false;\n/);
  // Three windows: the chat, the page, the spec.
  for (const part of ['<div class="win chat">', '<div class="win page">', '<div class="win dash">']) assert.ok(how.includes(part), part);
  // The page and the spec stand in one group, after the chat and an arrow.
  assert.match(how, /<div class="win chat">[\s\S]*<i class="link">[\s\S]*<div class="out">\s*<div class="win page">[\s\S]*<div class="win dash">/);
  // The bar of the spec window shows the file of the spec, named the way WORKFLOW.md names spec files. It has no other title.
  assert.match(how, /<div class="win dash">\s*<p class="bar"><span class="file"><svg .*<\/svg><span>\/specs\/button\.md<\/span><\/span><\/p>/);
  assert.match(site, /\n\.file\{[^}]*opacity:0/);
  assert.ok(read('simplesdd', 'WORKFLOW.md').includes('`specs/<area>.md`'), 'WORKFLOW.md');
  // Three short prompts. The chat shows nothing else: no answer of the agent.
  const prompts = [...how.matchAll(/<p class="me">([^<]+)<\/p>/g)].map((m) => m[1]);
  assert.deepEqual(prompts, ['Add a button', 'Make it bigger', 'Even bigger']);
  for (const prompt of prompts) assert.ok(prompt.split(' ').length <= 5, prompt);
  assert.match(how, /<div class="msgs">\s*(?:<p class="me">[^<]+<\/p>\s*){3}<\/div>/);
  // No prompt is pale, in the picture and in the animation. No prompt carries a mark: violet marks only what the agent changed.
  assert.doesNotMatch(site, /\.me(?![\w-])[^{}]*\{[^}]*opacity/);
  assert.doesNotMatch(site, /\.me\.new|'new'/);
  // The page is blank at the start: its one thing stays hidden until the first prompt is done.
  // It is a sample button: a bar stands in place of its label, and it carries no word.
  assert.match(how, /<div class="site">\s*<div class="btn"><i><\/i><\/div>\s*<\/div>/);
  assert.match(site, /\n\.btn\{[^}]*opacity:0/);
  assert.match(site, /\n\.spec\{[^}]*opacity:0/);
  // The spec is a title and one line. The word of the second prompt and the word of the third prompt stay hidden until then.
  assert.match(how, /<p class="name">Button<\/p>\s*<p class="sum">The page has a <mark class="spell">big<\/mark><mark class="spell later">huge<\/mark> button<\/p>/);
  assert.match(site, /\n\.spell\{display:none;/);
  // The scene shows no numbers, and none stand under it.
  assert.doesNotMatch(how.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace('localhost:3000', ''), /\d/);
  // The second prompt changes the page and the spec in one step.
  assert.match(site, /button\.classList\.add\('mid'\);\s*again\(word, 'on'\);/);
  // The third prompt comes after the first confirmation. In one step the button grows again,
  // the confirmed spec turns yellow and shows the change as a tracked change, and the confirmation is gone.
  assert.match(site, /await press\(\);[\s\S]*await round\(2, \(\) => \{\s*button\.classList\.add\('big'\);\s*spec\.classList\.add\('changed'\);\s*word\.classList\.add\('del'\);\s*next\.classList\.add\('ins'\);\s*again\(next, 'on'\);\s*check\.classList\.remove\('done'\);\s*\}\);/);
  assert.match(site, /\n\.spell\.del\{[^}]*text-decoration:line-through/);
  assert.match(site, /\n\.spell\.ins\{background:/);
  assert.match(site, /\n\.spec\.changed\{background:#fff8dc;/);
  // On the yellow spec a round arrow stands in place of the grey checkmark. A confirmation shows the checkmark again.
  assert.match(how, /<span class="check"><b>You<\/b><svg viewBox="0 0 24 24"><circle [^>]+\/><path d="[^"]+" [^>]+\/><path class="again" d="[^"]+" [^>]+\/><\/svg><\/span>/);
  assert.ok(site.includes('\n.check .again{opacity:0}\n'), 'the round arrow is hidden');
  assert.ok(site.includes('\n.spec.changed .check:not(.done) path{stroke:#6b4a00;opacity:0}\n.spec.changed .check:not(.done) .again{opacity:1}\n'), 'the round arrow shows');
  // The violet glow belongs to the first new word only. The second one shows the colours of the change.
  assert.match(site, /\n\.spell\.later\.on\{animation:cast \.6s cubic-bezier\([^)]*\) backwards\}\n\.spell\.later:before\{display:none\}/);
  // The second confirmation takes the yellow and the marks of the change away.
  assert.match(site, /await press\(\);\s*spec\.classList\.remove\('changed'\);\s*word\.classList\.add\('fade'\);\s*next\.classList\.remove\('ins'\);/);
  // A new word is bold while its mark shows. Then the bold fades into normal text.
  // A browser cannot fade a font from bold to normal, so the bold is a copy of the word that lies over the normal word.
  // The copy fades away while the normal word fades in. With no mark a word is normal text.
  assert.ok(site.includes('for (const el of [word, next]) el.dataset.bold = el.textContent;'), 'the bold copy');
  const copy = site.match(/\n\.spell:after\{content:attr\(data-bold\);position:absolute;[^}]*font-weight:650;opacity:0;transition:opacity (\.\d+s)\}\n/);
  const plain = site.match(/\n\.spell\{[^}]*\}/)[0];
  assert.doesNotMatch(plain, /font-weight/);
  assert.match(plain, /;color:inherit;/);
  // The first word: its mark is the violet glow and the star. All parts of the mark run on one clock.
  // The bold, the glow and the star fade in the same time, from the same moment.
  const glow = site.match(/\n\.spell\.on\{display:inline-block;animation:cast (\.\d+s cubic-bezier\([^)]*\)) backwards,ink ([\d.]+s),shine ([\d.]+s)\}\n/);
  const pace = glow[1];
  assert.equal(glow[2], glow[3]);
  assert.ok(site.includes(`\n.spell.on:after{animation:thick ${glow[2]}}\n`), 'the bold of the first word');
  // The star comes one time. It appears at the pace of the word, and so does the new part of the button on the page.
  assert.ok(site.includes(`\n.spell.on:before{animation:twinkle ${pace} backwards,thick ${glow[2]}}\n`), 'the star');
  assert.ok(site.includes('\n@keyframes twinkle{from{transform:scale(0) rotate(-45deg)}}\n'), 'the star appears');
  assert.ok(site.match(/\n\.btn\{[^}]*\}/)[0].endsWith(`,width ${pace},margin-right ${pace}}`), 'the button grows at the pace of the word');
  for (const frames of ['ink{0%,45%{color:transparent}}', 'shine{0%,45%{background:#ebe4ff;', 'thick{0%,45%{opacity:1}}']) assert.ok(site.includes(`\n@keyframes ${frames}`), frames);
  // The second word: its mark is the green of the tracked change. The bold shows with it and fades with it, in the same time.
  assert.ok(site.includes('\n.spell.ins{background:#dcf2e8;color:transparent;margin:0 0 0 3px}\n.spell.ins:after{opacity:1}\n'), 'the bold of the second word');
  assert.ok(plain.includes(`transition:color ${copy[1]},background ${copy[1]},`), 'one time for the mark and the bold');
  assert.ok(site.includes('\n.spell.later.on:after{animation:none}\n'), 'no glow on the second word');
  // The arrow, the button and the spec stand on one line: the middle of the spec card.
  // The card is as high as its border, its padding, its name and its one line of text.
  const bar = +site.match(/\n\.bar\{[^}]*height:(\d+)px/)[1];
  const [, top, bottom] = site.match(/\n\.spec\{[^}]*padding:(\d+)px \d+px (\d+)px/);
  const name = +site.match(/\n\.name\{min-height:(\d+)px/)[1];
  const [, gapAbove, size] = site.match(/\n\.sum\{margin-top:(\d+)px;font-size:(\d+)px/);
  const lineHeight = +site.match(/\n\.demo\{[^}]*line-height:([\d.]+)\}/)[1];
  const card = 2 + +top + name + +gapAbove + size * lineHeight + +bottom;
  const specLine = bar + +site.match(/\n\.list\{[^}]*padding:(\d+)px\}/)[1] + card / 2;
  const above = +site.match(/\n\.site\{display:flex;align-items:flex-start;[^}]*padding:(\d+)px \d+px 0;/)[1];
  const tall = +site.match(/\n\.btn\{[^}]*height:(\d+)px/)[1];
  assert.ok(Math.abs(bar + above + tall / 2 - specLine) < 1, 'the button stands on the line of the spec');
  // The arrow counts from the top of the group. Above the bar stand the border and the padding of the group, and the border of the window.
  const around = +site.match(/\n\.out\{[^}]*padding:(\d+)px;/)[1] + 2;
  const arrowTop = +site.match(/\n\.link\{display:grid;justify-items:center;align-content:start;padding-top:(\d+)px;/)[1];
  const arrowTall = +site.match(/\n\.link svg\{width:\d+px;height:(\d+)px\}/)[1];
  assert.ok(Math.abs(arrowTop + arrowTall / 2 - (around + specLine)) < 1, 'the arrow stands on the line of the spec');
  // The windows are as low as the chat allows: three prompts fit in. On a narrow screen the chat has the same height.
  const win = +site.match(/\n\.win\{[^}]*height:(\d+)px;/)[1];
  // The group is as high as a window, plus its own border and padding above and under it.
  const group = win + 2 * (around - 1);
  assert.match(site, new RegExp(`@media\\(max-width:780px\\)\\{[^@]*\\n\\.chat\\{height:${group}px\\}`));
  // On a narrow screen the windows stand one under another: the arrow and the button stand in the middle again.
  assert.match(site, /@media\(max-width:780px\)\{[^@]*\n\.link\{height:\d+px;padding-top:0;align-content:center\}\n/);
  assert.match(site, /@media\(max-width:780px\)\{[^@]*\n\.site\{align-items:center;min-height:\d+px;padding:\d+px \d+px \d+px\}\n/);
  // The button grows in one direction: its width and its right margin swap, so its left edge and its height stay.
  const [, small, gap] = site.match(/\n\.btn\{[^}]*width:(\d+)px;height:\d+px;margin-right:(\d+)px/);
  // Three sizes: small, middle, big. The middle one stands half way.
  assert.ok(site.includes(`\n.btn.mid{width:${+small + gap / 2}px;margin-right:${gap / 2}px}\n`), 'the middle button');
  assert.ok(site.includes(`\n.btn.big{width:${+small + +gap}px;margin-right:0}\n`), 'the big button');
  // The new words carry no yellow marker of the browser.
  assert.match(site, /\n\.spell\{[^}]*background:none/);
  // The script takes off every class that it put on.
  const script = site.split('<script>')[1];
  const names = (calls) => new Set(calls.flatMap((m) => m[1].match(/'[\w-]+'/g) ?? []));
  const added = names([...script.matchAll(/(?:classList\.add|again)\(([^)]*)\)/g)]);
  const removed = names([...script.matchAll(/classList\.remove\(([^)]*)\)/g)]);
  assert.ok(added.size >= 10, `${added.size} class names`);
  for (const name of added) assert.ok(removed.has(name), `the script never removes ${name}`);
  // The scene starts as one still picture: the state after the second prompt. Nothing is confirmed, and nothing moves.
  assert.match(site, /\n  start\(show\);\n\}\n/);
  const show = script.split('async function show() {')[1].split('\n  }\n')[0];
  assert.doesNotMatch(show, /wait\(|done|changed|cursor/);
  assert.ok(show.includes("turns.forEach((turn, i) => turn.classList.toggle('on', i < 2));"), 'two prompts');
  assert.ok(show.includes("for (const el of [button, file, spec, word]) el.classList.add('on');"), 'the picture');
  assert.ok(show.includes("button.classList.add('mid');"), 'the bigger button');
  assert.match(site, /\n\.demo\.still \*[^{]*\{transition:none!important;animation:none!important\}/);
  // A violet dashed line marks what the second prompt changed: the new part of the button and the new word in the spec.
  // Nothing has a violet fill.
  // The new part of the button is empty, like the page. Its line stands on three sides: none between the old part and the new part.
  const grown = site.match(/\n\.demo\.still \.btn:after\{[^}]*width:(\d+)px[^}]*border:2px dashed (#\w+);border-left:0;[^}]*background:white\}/);
  assert.equal(+grown[1], gap / 2);
  // The frame of the new word is a box of its own, so the word keeps the same room on all four sides.
  const frame = site.match(new RegExp(`\\n\\.demo\\.still \\.spell\\.on:after\\{content:'';inset:(-?\\d+)px (-?\\d+)px (-?\\d+)px;border:2px dashed ${grown[2]};border-radius:\\d+px;opacity:1\\}\\n`));
  assert.ok(frame, 'the frame of the new word');
  // The star stands at the top left corner of the frame: near its line, and not on it.
  assert.match(site, /\n\.demo\.still \.spell\.on:before\{left:-1[2-5]px;top:-1[0-3]px;opacity:1\}\n/);
  // The same star stands at the start of the dashed line of the button. It shows only in the picture.
  assert.match(site, /\n\.spell:before,\.btn:before\{[^}]*clip-path:polygon\([^}]*opacity:0\}\n/);
  assert.match(site, /\n\.demo\.still \.btn:before\{left:auto;right:\d+px;top:-\d+px;opacity:1\}\n/);
  for (const rule of site.match(/\n\.demo\.still [^{]*\{[^}]*\}/g)) assert.doesNotMatch(rule, /background:#|outline/, rule);
  // The bar of the button stays in the middle of the old part.
  assert.ok(site.includes(`\n.demo.still .btn i{margin-right:${gap / 2}px}\n`), 'the bar');
  // Play shows the animation, and the same button stops it.
  assert.ok(site.includes('toggle.onclick = () => start(filming ? show : film);'), 'play');
  // The animation starts with one cut. The page and the spec are pale before anything can fade:
  // the scene gets "ask" while it is still a picture, and only then it starts to move.
  assert.match(site, /async function film\(\) \{\s*filming = true;\s*label\.textContent = 'Stop';\s*toggle\.classList\.add\('on'\);\s*clock = 0;\s*(?:\/\/.*\s*)*clear\(\);\s*demo\.classList\.add\('ask'\);\s*void demo\.offsetWidth;\s*demo\.classList\.remove\('still'\);/);
  assert.match(site, /\n\.demo\.ask :is\(\.link,\.out\)\{opacity:\.\d+\}/);
  // They stay pale only until the first result appears. After that no window gets pale: not the chat, not the page, not the spec.
  assert.equal(script.split("classList.add('ask')").length - 1, 1);
  assert.doesNotMatch(site, /\.demo\.confirm|'confirm'/);
  assert.doesNotMatch(site, /\.(?:chat|win|page|dash)[^{}]*\{opacity:\.\d/);
  // No mouse pointer and no mark show the click. The checkmark gets a short press and turns green.
  assert.doesNotMatch(site, /class="cursor"|\.cursor[.{> ]|moveTo|\.check:before|'tap'|@keyframes tap/);
  const press = script.split('async function press() {')[1].split('\n  }\n')[0];
  assert.match(press, /^\s*await wait\(\d+\);\s*check\.classList\.add\('press'\);\s*await wait\(\d+\);\s*check\.classList\.remove\('press'\);\s*check\.classList\.add\('done'\);$/);
  // The mark of the new word is gone before the click: one thing moves at a time.
  const rest = +script.match(/change\(\);\s*await wait\((\d+)\);/)[1] + +press.match(/await wait\((\d+)\);/)[1];
  assert.ok(parseFloat(glow[2]) * 1000 <= rest, 'the mark ends before the click');
  // The end: the last frame stays for 5 seconds. Then a copy of it lies over the scene and fades away,
  // while the scene under it is the still picture already. The scene is never empty.
  const film = script.split('async function film() {')[1].split('\n  }\n')[0];
  assert.match(film, /await wait\(5000\);\s*const last = demo\.cloneNode\(true\);\s*start\(show\);\s*fade\(last\);$/);
  assert.match(site, /\n\.demo\.last\{position:absolute;[^}]*transition:opacity \.\d+s\}\n/);
  assert.match(site, /\n\.demo\.still \*[^{]*,\.demo\.last \*[^{]*\{transition:none!important;animation:none!important\}/);
  assert.doesNotMatch(site, /wipe|blank\(/);
  // Play shows how long the animation takes, in seconds, and fills up while it plays.
  // The length is the sum of the waits of the film. A wait ends on a tick of 40 ms.
  // The time the last frame stays does not count: the button is full while it stays.
  const hold = +film.match(/await wait\((\d+)\);\s*const last = /)[1];
  // While the last frame stays, the button says Back, with an arrow to the left and without the seconds. The picture brings Play back.
  assert.match(film, /label\.textContent = 'Back';\s*toggle\.classList\.add\('end'\);\s*(?:\/\/.*\s*)*await wait\(\d+\);\s*const last = /);
  assert.ok(site.includes('\n.toggle.end small{display:none}\n'), 'no seconds beside Back');
  assert.ok(show.includes("label.textContent = 'Play';\n    toggle.classList.remove('on', 'end');"), 'Play is back');
  const ticks = (body) => [...body.matchAll(/await wait\((\d+)\)/g)].reduce((sum, m) => sum + Math.ceil(m[1] / 40) * 40, 0);
  const round = script.split('async function round(n, change) {')[1].split('\n  }\n')[0];
  // A round types two letters per tick. Its other waits are the same for each prompt.
  assert.match(round, /for \(let i = 2; i < me\.textContent\.length \+ 2; i \+= 2\) \{[^}]*await wait\(40\);\s*\}/);
  const typing = prompts.reduce((sum, prompt) => sum + Math.ceil(prompt.length / 2) * 40, 0);
  const length = ticks(film) - hold + 2 * ticks(press) + prompts.length * (ticks(round) - 40) + typing;
  assert.equal(+script.match(/\n  const LENGTH = (\d+);\n/)[1], length);
  // A tick takes about 2 % longer than 40 ms, so the film takes about 2 % longer than the sum. The seconds on the button are right for both.
  assert.equal(Math.round(length / 1000), Math.round(length * 1.02 / 1000));
  assert.ok(script.includes('time.textContent = `${Math.round(LENGTH / 1000)} s`;'), 'the seconds');
  assert.ok(script.includes("clock += 40;\n        toggle.style.setProperty('--at', Math.min(1, clock / LENGTH));"), 'the progress');
  assert.match(site, /\n\.toggle,\.toggle:hover\{background:linear-gradient\(90deg,[^;}]* calc\(var\(--at,0\)\*100%\),transparent 0\) var\(--bg\)\}\n/);
  // Play stands under the scene, in the middle, with a gap between them.
  assert.match(site, /\n\.toggle\{display:flex;[^}]*width:fit-content;margin:\d+px auto 0;/);
  // The button keeps one width for Play, Stop and Back: its words stand in its middle.
  assert.match(site, /\n\.toggle\{display:flex;align-items:center;justify-content:center;[^}]*min-width:\d+px;/);
  assert.doesNotMatch(site, /\n\.toggle\{[^}]*margin(?:-top)?:-/);
  assert.match(show, /toggle\.style\.removeProperty\('--at'\);/);
  // The label for screen readers tells the same story.
  const label = how.match(/<div class="demo" hidden role="img" aria-label="([^"]+)">/)[1];
  for (const words of [...prompts, 'The page has a button', 'The page has a big button', 'big', 'huge', 'The page has a huge button']) assert.ok(label.includes(`“${words}”`), words);
  // The site loads nothing from another server.
  assert.doesNotMatch(site, /<script[^>]+src=|<link[^>]+stylesheet|@import|url\(/);
});

test('the site and the docs name the same AI coding agents', () => {
  const site = read('docs', 'index.html');
  // The line stands under the animation, in one block with the three lines and the text on confirmation.
  // The block is as wide as the scene and has two columns: the three lines and the agents at the left, the three notes at the right.
  // On a narrow screen they stand one under another.
  assert.match(site, /\n\.under\{max-width:900px;[^}]*display:grid;grid-template-columns:minmax\(0,1\.3fr\) minmax\(0,1fr\);/);
  assert.ok(site.includes('\n.compat{grid-area:2/1;'), 'the agents stand under the three lines');
  assert.ok(site.includes('\n.under .notes{grid-area:1/2/3/3;'), 'the notes stand at the right');
  assert.equal(site.split('<section class="notes">')[1].split('</section>')[0].split('<p><strong>').length - 1, 3);
  assert.match(site, /@media\(max-width:780px\)\{[^@]*\n\.under\{display:block;/);
  assert.match(site, /<\/section>\n<\/div>\n<figure class="shot" id="dashboard">/);
  const [, lead, list] = site.match(/<\/ul>\n<div class="compat">\n<p>([^<]+)<\/p>\n<ul>(.+)<\/ul>\n<\/div>\n<section class="notes">/);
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
  // The words "spec-driven" stand in <b>, so the title never breaks at their hyphen.
  const [, head, second] = site.match(/<h1>(.+)<span>([^<]+)<\/span><\/h1>/);
  assert.match(head, /<b>spec-driven<\/b>/);
  assert.match(site, /h1 b\{font-weight:inherit;white-space:nowrap\}/);
  const title = `${head.replace(/<[^>]+>/g, '')} ${second}`;
  // The subtitle is three lines, each with a check mark. The descriptions join them into three sentences.
  const parts = [...site.match(/<ul class="intro">([\s\S]*?)<\/ul>/)[1].matchAll(/<li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="[^"]+"\/><\/svg>([^<]+)<\/li>/g)].map((m) => m[1]);
  assert.equal(parts.length, 3);
  // On the site the three lines stand under the scene, as the first part of the block under it. All three show in full colour.
  assert.match(site, /<button class="toggle" hidden><span>Play<\/span><small><\/small><\/button>\n<\/figure>\n<div class="under">\n<ul class="intro">\n(?:<li>.+<\/li>\n){3}<\/ul>\n/);
  assert.doesNotMatch(site.split('<figure class="flow"')[0], /class="intro"/);
  assert.doesNotMatch(site, /\.intro[^{}]*\{[^}]*(?:opacity|grayscale|var\(--muted\))/);
  // The three lines are a list in a card at the left: one line per row, with a thin line between the rows.
  assert.match(site, /\n\.intro\{grid-area:1\/1;[^}]*border:1px solid var\(--line\);border-radius:\d+px\}\n\.intro li\{display:flex;gap:\.5em;padding:\d+px \d+px\}\n\.intro li\+li\{border-top:1px solid var\(--line\)\}\n/);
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
  assert.ok(read('README.md').startsWith(`# SimpleSDD · ${title}\n\n${sub}\n\n${lines}\n\n`), 'README.md');
  assert.ok(read('INSTALL.md').includes(`\n## ${title}\n\n${sub}\n\n${lines}\n\n`), 'INSTALL.md');
  // The title is one phrase and has no full stop. In the description of the package a full stop follows it.
  assert.doesNotMatch(title, /\.$/);
  assert.ok(JSON.parse(read('package.json')).description.startsWith(`${title}. `), 'package.json');
});

test('under the title the site shows the install command with a tab per package manager, and the update command', () => {
  const site = read('docs', 'index.html');
  const hero = site.split('<div class="hero">')[1].split('<figure class="flow"')[0];
  // The order: the title, the line on new and existing projects, the install box, the update line.
  const [title, sub, box, update] = ['</h1>', 'class="sub"', 'class="get"', 'class="update"'].map((s) => hero.indexOf(s));
  assert.ok(title > 0 && title < sub && sub < box && box < update);
  // Four tabs. Each one names its package manager and the start of its commands.
  const tabs = [...hero.matchAll(/<button role="tab" id="pm-(\w+)" aria-controls="get" aria-selected="(\w+)"(?: tabindex="-1")? data-run="([^"]+)">(\w+)<\/button>/g)].map((m) => m.slice(1, 5));
  assert.deepEqual(tabs, [
    ['npm', 'true', 'npx', 'npm'],
    ['pnpm', 'false', 'pnpm dlx', 'pnpm'],
    ['yarn', 'false', 'yarn dlx', 'yarn'],
    ['bun', 'false', 'bunx', 'bun'],
  ]);
  // Without a choice the page shows npm. A tab changes the start of both commands.
  assert.ok(hero.includes('<div class="command" id="get" role="tabpanel" aria-labelledby="pm-npm"><code><span class="run">npx</span> @simplesdd/cli init</code><button>Copy</button></div>'));
  assert.ok(hero.includes('<p class="update">Update: <span><code><span class="run">npx</span> @simplesdd/cli@latest update</code><button>Copy</button></span></p>'));
  assert.match(site, /for \(const run of document\.querySelectorAll\('\.hero \.run'\)\) run\.textContent = tab\.dataset\.run;/);
  // A tab is no copy button.
  assert.ok(site.includes("document.querySelectorAll('button:not(.toggle, [role=tab])')"));
  // The commands are the ones the docs give.
  assert.ok(read('README.md').includes('\nnpx @simplesdd/cli init\n'));
  assert.ok(read('README.md').includes('\nnpx @simplesdd/cli@latest update\n'));
});

test('the workflow and the guide for visuals say when to offer one, how to write it and how to keep it true', () => {
  const workflow = read('simplesdd', 'WORKFLOW.md');
  assert.match(workflow, /\n## Visuals\n\n\*\*Offer a visual when it is easier to check than the text\.\*\*/);
  assert.match(workflow, /Read `visuals\/README\.md` before you make or change a visual\./);
  const guide = read('simplesdd', 'visuals', 'README.md');
  for (const rule of ['One file per visual', 'Explain only what the user can check here', 'Few words', 'One meaning per colour, the same in every visual', 'Keep it true']) assert.ok(guide.includes(`\n**${rule}.**`), rule);
});
