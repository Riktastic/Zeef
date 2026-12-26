// Is the optional text model still at the makers' address, unchanged? Runs weekly on GitHub, downloads nothing large.
import { readFileSync } from 'node:fs';

const code = readFileSync(new URL('../src/checks/text/model.js', import.meta.url), 'utf8');
const version = code.match(/VERSION = '(\w+)'/)[1];
const files = [...code.matchAll(/name: '(.+?)', size: (\d+), sha256: '(\w+)'/g)];
if (files.length !== 2) throw new Error('src/checks/text/model.js looks different than expected.');
for (const [, name, size, sha256] of files) {
  const url = `https://huggingface.co/sloptotal/multilingual-fast-ai-detector-small/resolve/${version}/${name}`;
  const r = await fetch(url, { method: 'HEAD', redirect: 'manual' });
  const found = [r.headers.get('x-linked-size'), r.headers.get('x-linked-etag')?.replaceAll('"', '')];
  if (r.status >= 400 || found[0] !== size || found[1] !== sha256) throw new Error(`${name}: status ${r.status}, found ${found.join(', ')}`);
  console.log(`${name} is still there`);
}
