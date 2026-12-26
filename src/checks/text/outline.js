/* Zeef - halves the memory that the text model needs.
 *
 * An ONNX file holds a small description of the model and very large blocks of numbers. When ONNX Runtime gets the file
 * as one piece, it keeps all numbers twice. The ONNX format also allows numbers to stay in another file ("external
 * data"). So we make a copy of only the description, which says at what place in the original file each block is.
 *
 * The file format is protobuf: a row of fields, each a number (field * 8 + kind) and a value.
 * Names and numbers of the fields: https://github.com/onnx/onnx/blob/main/onnx/onnx.proto */
(function (root) {
  const GRAPH = 7, // in the model
    TENSOR = 5, // in the graph: one block of numbers with its name
    RAW = 9, // in the tensor: the numbers
    EXTERNAL = 13, // in the tensor: where the numbers are instead
    LOCATION = 14; // in the tensor: 1 means "somewhere else"
  const BIG = 1024; // smaller blocks may stay in the description

  function varint(n) {
    const out = [];
    for (; n > 127; n = Math.floor(n / 128)) out.push((n % 128) | 128);
    return Uint8Array.from([...out, n]);
  }
  const join = parts => {
    const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let at = 0;
    for (const p of parts) {
      out.set(p, at);
      at += p.length;
    }
    return out;
  };
  /** A field that holds bytes. */
  const field = (number, bytes) => join([varint(number * 8 + 2), varint(bytes.length), bytes]);
  const word = text => new TextEncoder().encode(text);
  const entry = (key, value) => field(EXTERNAL, join([field(1, word(key)), field(2, word(String(value)))]));

  /** Every field between two places: its number, where it starts, and where its value starts and ends. */
  function* fields(bytes, from, to) {
    const read = () => {
      let n = 0;
      for (let step = 1, b = 128; b & 128; step *= 128) {
        b = bytes[from++];
        n += (b & 127) * step;
      }
      return n;
    };
    while (from < to) {
      const start = from,
        tag = read(),
        kind = tag % 8;
      if (kind === 0) read();
      const length = kind === 2 ? read() : kind === 1 ? 8 : kind === 5 ? 4 : 0,
        value = from;
      from += length;
      if (![0, 1, 2, 5].includes(kind) || from > to) throw new Error('This is not an ONNX model.');
      yield { number: tag >> 3, start, value, end: from };
    }
  }

  /** The description of a model without its large blocks. "path" is the name under which the original file is given. */
  function modelOutline(bytes, path) {
    /** Copies all fields, except where "change" gives something else. */
    const copy = (from, to, change) => join([...fields(bytes, from, to)].map(f => change(f) ?? bytes.subarray(f.start, f.end)));
    const tensor = t =>
      copy(t.value, t.end, f =>
        f.number === RAW && f.end - f.value >= BIG
          ? join([entry('location', path), entry('offset', f.value), entry('length', f.end - f.value), Uint8Array.from([LOCATION * 8, 1])])
          : null
      );
    const graph = g => copy(g.value, g.end, f => (f.number === TENSOR ? field(TENSOR, tensor(f)) : null));
    return copy(0, bytes.length, f => (f.number === GRAPH ? field(GRAPH, graph(f)) : null));
  }

  root.Zeef = Object.assign(root.Zeef || {}, { modelOutline });
})(globalThis);
