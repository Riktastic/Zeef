// AI marks in picture files and in pixels.
const test = require('node:test');
const eq = require('node:assert').strictEqual;
require('../../src/checks/marks/file-marks.js');
require('../../src/anywhere/generators.js');
require('../../src/checks/marks/pixels.js');
const { paint } = require('./paint.js');
const Z = globalThis.Zeef;

test('image marks', () => {
  const k = s => Z.imageMarks(Uint8Array.from(s, c => c.charCodeAt(0))).kind,
    png = '\x89PNG\r\n';
  eq(k('..http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia..'), 'made');
  eq(k('..digitalsourcetype/compositeWithTrainedAlgorithmicMedia..'), 'edited');
  eq(k(png + 'tEXtparameters\0a cat\nSteps: 20, Sampler: Euler'), 'made');
  eq(k(png + 'tEXtprompt\0{"3":{"class_type":"KSampler"}}'), 'made');
  eq(k('digitalsourcetype/digitalCapture'), '');
  eq(k(png + 'tEXtComment\0Steps: 20'), '');
});

test('hidden watermark', () => {
  const m = '101100111110110010010000011110111011000110011110';
  const mark = msg => paint(512, 512, (x, y) => [0, 0, msg[((y >> 3) * 64 + (x >> 3)) % msg.length] === '1' ? 28 : 7]);
  eq(Z.hiddenMark(mark(m)), 'Stable Diffusion XL');
  eq(Z.hiddenMark(mark([...m].reverse().join(''))), '');
  eq(Z.hiddenMark(paint(512, 512, () => [90, 90, 90])), '');
});

test('star in the corner', () => {
  const pic = (cx, cy) =>
    paint(800, 800, (x, y) => {
      const u = Math.abs(x - cx) / 32,
        v = Math.abs(y - cy) / 32,
        back = 60 + x / 12; // a sloping background
      return Array(3).fill(Math.sqrt(u) + Math.sqrt(v) < 1 ? back + (255 - back) / 2 : back);
    });
  eq(Z.starLogo(pic(725, 725)), true);
  eq(Z.starLogo(pic(300, 300)), false);
  eq(Z.starLogo(paint(800, 800, (x, y) => (Math.hypot(x - 725, y - 725) < 24 ? [220, 220, 220] : [80, 80, 80]))), false); // a round light
});

test('websites for AI pictures', () => {
  eq(Z.generatorOf('https://hotpotmedia.hotpot.ai/a.png'), 'hotpot.ai');
  eq(Z.generatorOf('https://pictures.example/a.png', 'https://civitai.com/images/1'), 'civitai.com'); // the page counts too
  eq(Z.generatorOf('blob:x', undefined, 'https://civitai.com/'), 'civitai.com');
  eq(Z.generatorOf('https://nothotpot.ai/a.png'), '');
  eq(Z.generatorOf('x'), '');
  eq(Z.generatorOf(), '');
});

test('files signed with the official C2PA library', () => {
  const { readFileSync } = require('node:fs');
  const kind = name => Z.imageMarks(new Uint8Array(readFileSync(`${__dirname}/../fixtures/${name}`))).kind;
  eq(kind('c2pa-ai.jpg'), 'made');
  eq(kind('c2pa-mix.jpg'), 'edited');
  eq(kind('c2pa-photo.jpg'), ''); // signed by a camera: Content Credentials alone don't mean AI
});
