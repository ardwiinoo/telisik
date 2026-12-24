// Browsers offer no MD5, because it is broken. It is still needed to compare old checksums (RFC 1321).

const SHIFTS = [[7, 12, 17, 22], [5, 9, 14, 20], [4, 11, 16, 23], [6, 10, 15, 21]].flatMap((row) => [...row, ...row, ...row, ...row]);
const CONSTANTS = Int32Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) | 0);
/** Which word of the block each step takes. */
const WORDS = Uint8Array.from({ length: 64 }, (_, i) => [i, 5 * i + 1, 3 * i + 5, 7 * i][i >> 4] % 16);

function addBlocks(state: Int32Array, view: DataView) {
  const words = new Int32Array(16);
  for (let block = 0; block + 64 <= view.byteLength; block += 64) {
    for (let i = 0; i < 16; i++) words[i] = view.getInt32(block + i * 4, true);
    let a = state[0], b = state[1], c = state[2], d = state[3];
    // Plain variables instead of arrays, because this runs millions of times for a large file.
    for (let i = 0; i < 64; i++) {
      const mixed = i < 16 ? (b & c) | (~b & d) : i < 32 ? (d & b) | (~d & c) : i < 48 ? b ^ c ^ d : c ^ (b | ~d);
      const sum = (a + mixed + CONSTANTS[i] + words[WORDS[i]]) | 0;
      const shift = SHIFTS[i];
      a = d;
      d = c;
      c = b;
      b = (b + ((sum << shift) | (sum >>> (32 - shift)))) | 0;
    }
    state[0] += a;
    state[1] += b;
    state[2] += c;
    state[3] += d;
  }
}

export function md5(bytes: Uint8Array): Uint8Array {
  const state = Int32Array.of(0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476);
  const whole = bytes.length - (bytes.length % 64);
  addBlocks(state, new DataView(bytes.buffer, bytes.byteOffset, whole));

  // The rest of the message, a 1 bit, zeros, and the length in bits.
  const rest = bytes.subarray(whole);
  const last = new DataView(new ArrayBuffer(rest.length < 56 ? 64 : 128));
  new Uint8Array(last.buffer).set(rest);
  last.setUint8(rest.length, 0x80);
  last.setUint32(last.byteLength - 8, bytes.length << 3, true);
  last.setUint32(last.byteLength - 4, bytes.length >>> 29, true);
  addBlocks(state, last);

  const digest = new DataView(new ArrayBuffer(16));
  state.forEach((value, i) => digest.setInt32(i * 4, value, true));
  return new Uint8Array(digest.buffer);
}
