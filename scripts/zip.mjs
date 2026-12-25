// Writes a zip file with what Node.js already has, so packaging works on every computer without extra programs.
import { crc32, deflateRawSync } from 'node:zlib';

const DATE = 0x5c21; // 1 January 2026 for every file: the same source then always gives the same zip
const UTF8 = 0x0800;

/** @param {[string, Buffer][]} files  names with "/" and their contents  @returns {Buffer} */
export function zip(files) {
  const parts = [],
    index = [];
  let at = 0;
  for (const [name, data] of files) {
    const path = Buffer.from(name, 'utf8'),
      packed = deflateRawSync(data, { level: 9 }),
      crc = crc32(data);

    // These fields are the same in the header before each file and in the index at the end.
    const common = Buffer.alloc(26);
    common.writeUInt16LE(20, 0); // needs zip version 2.0
    common.writeUInt16LE(UTF8, 2);
    common.writeUInt16LE(8, 4); // method: deflate
    common.writeUInt16LE(DATE, 8);
    common.writeUInt32LE(crc, 10);
    common.writeUInt32LE(packed.length, 14);
    common.writeUInt32LE(data.length, 18);
    common.writeUInt16LE(path.length, 22);

    // Only in the index: comment, disk and attributes (all empty), and where the file starts.
    const entry = Buffer.alloc(14);
    entry.writeUInt32LE(at, 10);
    parts.push(Buffer.from('PK\x03\x04', 'latin1'), common, path, packed);
    index.push(Buffer.from('PK\x01\x02\x14\x00', 'latin1'), common, entry, path);
    at += 4 + common.length + path.length + packed.length;
  }
  const list = Buffer.concat(index),
    end = Buffer.alloc(22);
  end.write('PK\x05\x06', 0, 'latin1');
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(list.length, 12);
  end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, list, end]);
}
