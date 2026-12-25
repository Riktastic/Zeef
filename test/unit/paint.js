// Draws a small test picture: colour(x, y) returns [red, green, blue].
const paint = (w, h, colour) => {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data.set([...colour(x, y), 255], (y * w + x) * 4);
  return { data, width: w, height: h };
};
module.exports = { paint };
