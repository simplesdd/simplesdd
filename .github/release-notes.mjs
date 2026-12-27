// Writes the text of a GitHub release: the part of CHANGELOG.md about one version, and how to get it.
// publish.yml runs it: node .github/release-notes.mjs 0.3.1
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const repo = 'https://github.com/simplesdd/simplesdd';

export function releaseNotes(changelog, version) {
  const part = changelog.replace(/\r\n/g, '\n').split(/^## /m).find((text) => text.startsWith(`${version} `));
  if (!part) throw new Error(`CHANGELOG.md has no part about ${version}.`);
  // A release page stands outside the files, so a link to a file needs its whole address.
  const news = part.slice(part.indexOf('\n')).trim()
    .replace(/\]\((?!https?:)([^)]+)\)/g, `](${repo}/tree/v${version}/$1)`);
  return `## What is new

${news}

## Get it

**Install:** \`npx @simplesdd/cli init\`<br>
**Update:** \`npx @simplesdd/cli@latest update\`

[Version ${version} on npm](https://www.npmjs.com/package/@simplesdd/cli/v/${version}) · [simplesdd.dev](https://simplesdd.dev)
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const changelog = fs.readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8');
  process.stdout.write(releaseNotes(changelog, process.argv[2]));
}
