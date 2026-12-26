// The text of a release on GitHub: which file to take, and what changed. Used by .github/workflows/release.yml.
import { readFileSync } from 'node:fs';

const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const part = readFileSync('CHANGELOG.md', 'utf8')
  .split(/^## /m)
  .find(text => text.startsWith(`${version}\n`));
if (!part) throw new Error(`CHANGELOG.md says nothing about ${version}`);

console.log(`Zeef is in beta: it works, but you can still find mistakes. Please [report them](https://github.com/Riktastic/Zeef/issues/new/choose).

## Which file?

| Your browser | File |
|---|---|
| Chrome, Edge, Brave, Opera, Vivaldi | \`zeef-chromium-${version}.zip\` |
| Firefox | \`zeef-firefox-${version}.zip\` |

The files with \`without-voice\` are much smaller, but don't listen for AI voices. [How to install](https://github.com/Riktastic/Zeef#install)

## What's new

${part.slice(version.length).trim()}`);
