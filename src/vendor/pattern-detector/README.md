# Pattern detector

An unchanged copy of the browser version of [Rinne414/SynthID-detector](https://github.com/Rinne414/SynthID-detector),
version `1ea506e` of 25 December 2026, MIT licence. Don't edit these files; copy a newer version over them.

Files come from its `docs/` folder. `kernel.ts` is the source of `kernel.wasm`. We built it again and got exactly the same file:

```bash
npm install --no-save assemblyscript@0.28.21
npx asc kernel.ts -o kernel.wasm -O3 --noAssert --runtime stub --enable simd --initialMemory 32 --use abort=
```

The files expect to be next to the page that uses them. `ui/synthid.html` arranges that with a `<base>` line.
