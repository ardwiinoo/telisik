export type Metadata = {
  location: { latitude: number; longitude: number; altitude?: number } | null;
  groups: { name: string; tags: { name: string; value: string }[] }[];
};

const GROUPS = { exif: "EXIF", iptc: "IPTC", xmp: "XMP", pngText: "Text", photoshop: "Photoshop", makerNotes: "Camera maker" } as const;
// Internal offsets, raw blocks and markup that mean nothing to a reader.
const HIDDEN = /^(_raw|MakerNote|PaddingLength|.*IFD.*Pointer|JPEGInterchangeFormat.*|xmlns:.*)$/;

// Repeats the location in a less readable form.
const RAW_LOCATION = /^GPS(Latitude|Longitude|Altitude)(Ref)?$/;

/** Reads the metadata of a supported photo. The library is only downloaded when first used. */
export async function readMetadata(bytes: Uint8Array<ArrayBuffer>): Promise<Metadata> {
  const { default: ExifReader } = await import("exifreader");
  let tags;
  try {
    tags = await ExifReader.load(bytes.buffer, { expanded: true, async: true });
  } catch (error) {
    if ((error as Error).name === "MetadataMissingError") return { location: null, groups: [] };
    throw error;
  }

  const { Latitude: latitude, Longitude: longitude, Altitude: altitude } = tags.gps ?? {};
  const hasLocation = Number.isFinite(latitude) && Number.isFinite(longitude);

  const groups = Object.entries(GROUPS).flatMap(([key, name]) => {
    const group = (tags[key as keyof typeof GROUPS] ?? {}) as Record<string, { description?: unknown }>;
    const list = Object.entries(group).flatMap(([tag, content]) => {
      const value = typeof content === "object" ? String(content?.description ?? "").trim() : "";
      return value && !HIDDEN.test(tag) && !(hasLocation && RAW_LOCATION.test(tag)) ? [{ name: tag, value }] : [];
    });
    return list.length > 0 ? [{ name, tags: list }] : [];
  });

  return {
    location: hasLocation ? { latitude: latitude!, longitude: longitude!, altitude } : null,
    groups,
  };
}
