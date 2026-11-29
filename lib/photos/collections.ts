export type PhotoCollection = "gallery" | "conferences";

/** Where each collection keeps its data (`content/`) and its served JPEGs (`public/`). */
export const photoCollections: Record<
  PhotoCollection,
  { json: string; publicSubdir: string }
> = {
  gallery: { json: "photos.json", publicSubdir: "photos" },
  conferences: { json: "conference-photos.json", publicSubdir: "conferences" },
};
