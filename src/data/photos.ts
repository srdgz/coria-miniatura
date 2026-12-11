import type { LandmarkId } from "../domain/landmarks/catalogue.ts";
import { photoCreditsSchema, type Photo } from "../domain/landmarks/photos.ts";

const CREDITS = "./photos/photos.json";

const credits = import.meta.glob<unknown>("./photos/photos.json", { eager: true, import: "default" });
const images = import.meta.glob<string>("./photos/*.webp", { eager: true, query: "?url", import: "default" });

const byLandmark = photoCreditsSchema.parse(credits[CREDITS]);

export function photosOf(id: LandmarkId): readonly Photo[] {
  return (byLandmark[id] ?? []).map((credit) => {
    const src = images[`./photos/${credit.image}`];
    if (src === undefined) throw new Error(`The photo ${credit.image} is missing`);
    return { ...credit, src };
  });
}
