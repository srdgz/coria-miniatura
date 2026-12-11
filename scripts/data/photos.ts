import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import sharp from "sharp";
import { PHOTOS } from "../../src/content/photos.ts";
import { photoImageName, type PhotoCredit } from "../../src/domain/landmarks/photos.ts";
import { imageInfoUrl, parseImageInfo, type ImageInfoResponse } from "./commons.ts";

const PHOTOS_DIR = join(import.meta.dirname, "..", "..", "src", "data", "photos");
const USER_AGENT = "CommonsThumbnailFetcher/1.0";
const SIZE_PX = 800;
const QUALITY = 74;
const ATTEMPTS = 6;
const PAUSE_MS = 6000;
const BACKOFF_MS = 20_000;

async function download(url: string): Promise<Buffer> {
  for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
    const response = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
    if (response.ok) return Buffer.from(await response.arrayBuffer());
    const retryAfter = Number(response.headers.get("retry-after") ?? "0") * 1000;
    console.warn(`${url}: ${String(response.status)}, retrying`);
    await wait(Math.max(retryAfter, attempt * BACKOFF_MS));
  }
  throw new Error(`Download failed: ${url}`);
}

const files = Object.values(PHOTOS).flat();
const response = JSON.parse((await download(imageInfoUrl(files))).toString("utf8")) as ImageInfoResponse;
const info = parseImageInfo(response, files);
const byFile = new Map(info.map((image) => [image.file, image]));

mkdirSync(PHOTOS_DIR, { recursive: true });
const credits: Record<string, PhotoCredit[]> = {};
const written = new Set<string>(["photos.json"]);

for (const [landmark, list] of Object.entries(PHOTOS)) {
  credits[landmark] = [];
  for (const [index, file] of list.entries()) {
    const image = byFile.get(file);
    if (image === undefined) throw new Error(`No credit for ${file}`);
    const name = photoImageName(landmark, index);
    const { data, info: output } = await sharp(await download(image.download))
      .rotate()
      .resize(SIZE_PX, SIZE_PX, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: QUALITY })
      .toBuffer({ resolveWithObject: true });
    writeFileSync(join(PHOTOS_DIR, name), data);
    written.add(name);
    credits[landmark].push({
      file,
      image: name,
      width: output.width,
      height: output.height,
      author: image.author,
      licence: image.licence,
      licenceUrl: image.licenceUrl,
      page: image.page,
    });
    console.log(
      `${name.padEnd(30)} ${(data.length / 1024).toFixed(0).padStart(4)} KB  ${image.licence}  ${image.author}`,
    );
    await wait(PAUSE_MS);
  }
}

for (const stale of readdirSync(PHOTOS_DIR).filter((file) => !written.has(file)))
  rmSync(join(PHOTOS_DIR, stale));
writeFileSync(join(PHOTOS_DIR, "photos.json"), `${JSON.stringify(credits, null, 2)}\n`);
