import assert from "node:assert/strict";
import { test } from "node:test";
import { readMetadata } from "./read";
import { DamagedPhotoError, detectFormat, stripMetadata } from "./strip";

const text = (s: string) => Buffer.from(s, "latin1");
const u16 = (n: number) => Buffer.from([n >> 8, n & 255]);
const u32 = (n: number, little = false) => {
  const b = Buffer.alloc(4);
  if (little) b.writeUInt32LE(n);
  else b.writeUInt32BE(n);
  return b;
};
const bytes = (...parts: Uint8Array[]) => new Uint8Array(Buffer.concat(parts));

/** A big-endian TIFF block with Make "SECRET", an orientation, and GPS 6°S 106°E. */
function tiff(orientation: number) {
  const entry = (tag: number, type: number, count: number, value: Buffer) =>
    Buffer.concat([u16(tag), u16(type), u32(count), Buffer.concat([value, Buffer.alloc(4)]).subarray(0, 4)]);
  const gpsAt = 8 + 2 + 3 * 12 + 4;
  const dataAt = gpsAt + 2 + 4 * 12 + 4;
  const degrees = (n: number) => Buffer.concat([u32(n), u32(1), u32(0), u32(1), u32(0), u32(1)]);
  return Buffer.concat([
    text("MM\0*"), u32(8),
    u16(3),
    entry(0x010f, 2, 7, u32(dataAt + 48)),
    entry(0x0112, 3, 1, u16(orientation)),
    entry(0x8825, 4, 1, u32(gpsAt)),
    u32(0),
    u16(4),
    entry(1, 2, 2, text("S\0")), entry(2, 5, 3, u32(dataAt)),
    entry(3, 2, 2, text("E\0")), entry(4, 5, 3, u32(dataAt + 24)),
    u32(0),
    degrees(6), degrees(106), text("SECRET\0"),
  ]);
}

const segment = (marker: number, data: Buffer) =>
  Buffer.concat([Buffer.from([0xff, marker]), u16(data.length + 2), data]);
const FRAME = segment(0xc0, Buffer.from([8, 0, 1, 0, 1, 1, 1, 0x11, 0]));
const SCAN = Buffer.concat([segment(0xda, Buffer.from([1, 1, 0, 0, 63, 0])), Buffer.from([0x12, 0xff, 0, 0x34, 0xff, 0xd0, 0x56])]);
const ICC = segment(0xe2, text("ICC_PROFILE\0\x01\x01profile"));
const SOI = Buffer.from([0xff, 0xd8]);
const EOI = Buffer.from([0xff, 0xd9]);
const JFIF = segment(0xe0, text("JFIF\0\x01\x02\0\0\x01\0\x01\0\0"));
const jpeg = (orientation: number) =>
  bytes(
    SOI, JFIF, segment(0xe1, Buffer.concat([text("Exif\0\0"), tiff(orientation)])),
    segment(0xe1, text("http://ns.adobe.com/xap/1.0/\0<x>SECRET</x>")), ICC,
    segment(0xe2, text("MPF\0SECRET")), segment(0xed, text("Photoshop 3.0\0SECRET")), segment(0xfe, text("SECRET")),
    FRAME, SCAN, segment(0xc4, Buffer.from([0])), SCAN, EOI, text("SECRET second photo"),
  );

const crc = Buffer.alloc(4);
const chunk = (type: string, data: Buffer) => Buffer.concat([u32(data.length), text(type), data, crc]);
const PNG_START = text("\x89PNG\r\n\x1a\n");
const IHDR = chunk("IHDR", Buffer.from([0, 0, 0, 1, 0, 0, 0, 1, 8, 0, 0, 0, 0]));
const IDAT = chunk("IDAT", text("pixels"));
const IEND = chunk("IEND", Buffer.alloc(0));
const png = (orientation: number) =>
  bytes(PNG_START, IHDR, chunk("tEXt", text("Author\0SECRET")), chunk("eXIf", tiff(orientation)), IDAT, chunk("prVt", text("SECRET")), IEND, text("SECRET"));

const riff = (type: string, data: Buffer) =>
  Buffer.concat([text(type), u32(data.length, true), data, Buffer.alloc(data.length % 2)]);
const VP8L = riff("VP8L", text("\x2fpixel"));
const webp = (orientation: number) => {
  const body = Buffer.concat([
    text("WEBP"), riff("VP8X", Buffer.from([0x2c, 0, 0, 0, 0, 0, 0, 0, 0, 0])), riff("ICCP", text("odd")), VP8L,
    riff("EXIF", tiff(orientation)), riff("XMP ", text("<x>SECRET</x>")),
  ]);
  return bytes(text("RIFF"), u32(body.length, true), body, text("SECRET"));
};

const samples = { jpeg, png, webp };

for (const format of ["jpeg", "png", "webp"] as const) {
  test(`${format}: the sample carries a location`, async () => {
    const { location, groups } = await readMetadata(samples[format](6));
    assert.deepEqual([location?.latitude, location?.longitude], [-6, 106]);
    assert.match(JSON.stringify(groups), /SECRET/);
  });

  test(`${format}: the clean copy keeps only the orientation`, async () => {
    const clean = stripMetadata(samples[format](6), format);
    assert.equal(detectFormat(clean), format);
    assert.doesNotMatch(Buffer.from(clean).toString("latin1"), /SECRET/);
    const { location, groups } = await readMetadata(clean);
    assert.equal(location, null);
    assert.deepEqual(groups.map((g) => g.tags.map((t) => t.name)), [["Orientation"]]);
    assert.deepEqual(stripMetadata(clean, format), clean);
  });

  test(`${format}: a default orientation is not written`, async () => {
    const clean = stripMetadata(samples[format](1), format);
    assert.deepEqual((await readMetadata(clean)).groups, []);
  });

  test(`${format}: every cut-off file is refused`, () => {
    const whole = stripMetadata(samples[format](6), format);
    for (let length = 0; length < whole.length; length++)
      assert.throws(() => stripMetadata(whole.slice(0, length), format), DamagedPhotoError, `length ${length}`);
  });
}

test("image data is copied byte for byte", () => {
  assert.deepEqual(stripMetadata(jpeg(1), "jpeg"), bytes(SOI, JFIF, ICC, FRAME, SCAN, segment(0xc4, Buffer.from([0])), SCAN, EOI));
  assert.deepEqual(stripMetadata(png(1), "png"), bytes(PNG_START, IHDR, IDAT, IEND));
  assert.ok(Buffer.from(stripMetadata(webp(1), "webp")).includes(VP8L));
});

test("drops the thumbnail inside JFIF", () => {
  const withThumbnail = segment(0xe0, Buffer.concat([text("JFIF\0\x01\x02\0\0\x01\0\x01\x01\x01"), text("RGB")]));
  assert.deepEqual(stripMetadata(bytes(SOI, withThumbnail, FRAME, SCAN, EOI), "jpeg"), bytes(SOI, JFIF, FRAME, SCAN, EOI));
});

test("recognises formats by content", () => {
  assert.equal(detectFormat(bytes(u32(24), text("ftypheic"))), "heic");
  assert.equal(detectFormat(bytes(u32(24), text("ftypisom"))), null);
  assert.equal(detectFormat(bytes(text("GIF89a"))), null);
  assert.equal(detectFormat(new Uint8Array()), null);
});

test("raw location tags are not repeated next to the location", async () =>
  assert.doesNotMatch(JSON.stringify((await readMetadata(jpeg(1))).groups), /GPSL/));
