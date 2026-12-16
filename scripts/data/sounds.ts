import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { SOUNDS, type SoundClip } from "../../src/content/sounds.ts";
import {
  SOUND_NAMES,
  soundClipName,
  type SoundCredit,
  type SoundName,
} from "../../src/domain/sound/credits.ts";
import { imageInfoUrl, parseImageInfo, type ImageInfoResponse } from "./commons.ts";

const SOUNDS_DIR = join(import.meta.dirname, "..", "..", "src", "data", "sounds");
const ORIGINALS_DIR = join(tmpdir(), "coria-sounds");
const USER_AGENT = "CommonsAudioFetcher/1.0";
const BITRATE = "64k";
const LOUDNESS = "loudnorm=I=-18:TP=-2:LRA=11";
const ATTEMPTS = 6;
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

function seconds(value: number): string {
  return value.toFixed(3);
}

const ECHO = "aecho=0.8:0.7:170|340|510:0.45|0.25|0.12";

function filterFor({ startS, lengthS, fadeS, loop, tailS }: SoundClip): string {
  const cut = `atrim=start=${seconds(startS)}:end=${seconds(startS + lengthS + (loop ? fadeS : 0))},asetpts=PTS-STARTPTS,aformat=channel_layouts=mono`;
  if (!loop)
    return `[0:a]${cut},afade=t=in:d=0.01,afade=t=out:st=${seconds(lengthS - fadeS)}:d=${seconds(fadeS)}${tailS > 0 ? `,apad=pad_dur=${seconds(tailS)},${ECHO}` : ""},${LOUDNESS}[out]`;
  return [
    `[0:a]${cut},asplit[a][b]`,
    `[a]atrim=start=${seconds(fadeS)},asetpts=PTS-STARTPTS,afade=t=out:st=${seconds(lengthS - fadeS)}:d=${seconds(fadeS)}[body]`,
    `[b]atrim=end=${seconds(fadeS)},asetpts=PTS-STARTPTS,afade=t=in:d=${seconds(fadeS)},adelay=${String(Math.round((lengthS - fadeS) * 1000))}:all=1[head]`,
    `[body][head]amix=inputs=2:normalize=0,atrim=end=${seconds(lengthS)},${LOUDNESS}[out]`,
  ].join(";");
}

const files = [...new Set(Object.values(SOUNDS).map(({ file }) => file))];
const response = JSON.parse(
  (await download(imageInfoUrl(files, null))).toString("utf8"),
) as ImageInfoResponse;
const byFile = new Map(parseImageInfo(response, files).map((info) => [info.file, info]));

mkdirSync(ORIGINALS_DIR, { recursive: true });
mkdirSync(SOUNDS_DIR, { recursive: true });
const originals = new Map<string, string>();
for (const file of files) {
  const info = byFile.get(file);
  if (info === undefined) throw new Error(`No credit for ${file}`);
  const local = join(ORIGINALS_DIR, file.replace(/[^\w.-]+/g, "_"));
  if (!existsSync(local)) writeFileSync(local, await download(info.download));
  originals.set(file, local);
}

const credits = {} as Record<SoundName, SoundCredit>;
const written = new Set<string>(["sounds.json"]);
for (const name of SOUND_NAMES) {
  const clip = SOUNDS[name];
  const info = byFile.get(clip.file);
  const input = originals.get(clip.file);
  if (info === undefined || input === undefined) throw new Error(`No original for ${name}`);
  const output = join(SOUNDS_DIR, soundClipName(name));
  execFileSync("ffmpeg", [
    "-v",
    "error",
    "-y",
    "-i",
    input,
    "-filter_complex",
    filterFor(clip),
    "-map",
    "[out]",
    "-ar",
    "44100",
    "-c:a",
    "libmp3lame",
    "-b:a",
    BITRATE,
    output,
  ]);
  written.add(soundClipName(name));
  credits[name] = {
    file: clip.file,
    clip: soundClipName(name),
    author: info.author,
    licence: info.licence,
    licenceUrl: info.licenceUrl,
    page: info.page,
  };
  console.log(
    `${soundClipName(name).padEnd(12)} ${(statSync(output).size / 1024).toFixed(0).padStart(4)} KB  ${info.licence}  ${info.author}`,
  );
}

for (const stale of readdirSync(SOUNDS_DIR).filter((file) => !written.has(file)))
  rmSync(join(SOUNDS_DIR, stale));
writeFileSync(join(SOUNDS_DIR, "sounds.json"), `${JSON.stringify(credits, null, 2)}\n`);
