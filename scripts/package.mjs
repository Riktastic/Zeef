// Makes the files for the stores: "npm run package" writes them to release/.
//
//   zeef-chromium-<version>.zip      for Chrome, Edge, Brave, Opera and Vivaldi, with and without the voice check
//   zeef-firefox-<version>.zip       for Firefox, idem
//   zeef-safari-<version>-without-voice.zip   for Apple's packager, only without
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zip } from './zip.mjs';

process.chdir(resolve(dirname(fileURLToPath(import.meta.url)), '..'));
const { version } = JSON.parse(readFileSync('package.json', 'utf8'));

const filesIn = dir =>
  readdirSync(dir, { recursive: true })
    .map(name => name.replaceAll('\\', '/')) // Windows
    .filter(name => statSync(`${dir}/${name}`).isFile())
    .sort();

rmSync('release', { recursive: true, force: true });
mkdirSync('release');
// The complete edition comes last, so that is what stays in dist/.
for (const [flag, suffix] of [
  ['--without-voice', '-without-voice'],
  ['', '']
]) {
  execFileSync(process.execPath, ['scripts/build.mjs', ...(flag ? [flag] : [])], { stdio: 'inherit' });
  for (const browser of ['chromium', 'firefox', ...(flag ? ['safari'] : [])]) {
    const dir = `dist/${browser}`,
      name = `release/zeef-${browser}-${version}${suffix}.zip`;
    const data = zip(filesIn(dir).map(file => [file, readFileSync(`${dir}/${file}`)]));
    writeFileSync(name, data);
    console.log(`${name}  ${(data.length / 1e6).toFixed(1)} MB`);
  }
}
