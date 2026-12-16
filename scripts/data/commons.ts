import { isReusableLicence } from "../../src/domain/landmarks/photos.ts";

export const COMMONS_API = "https://commons.wikimedia.org/w/api.php";
export const DOWNLOAD_WIDTH = 1600;

export type CommonsImage = {
  readonly file: string;
  readonly download: string;
  readonly author: string;
  readonly licence: string;
  readonly licenceUrl: string | null;
  readonly page: string;
};

export function imageInfoUrl(files: readonly string[], width: number | null = DOWNLOAD_WIDTH): string {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    prop: "imageinfo",
    iiprop: "url|extmetadata",
    ...(width === null ? {} : { iiurlwidth: String(width) }),
    iiextmetadatafilter: "Artist|LicenseShortName|LicenseUrl",
    titles: files.map((file) => `File:${file}`).join("|"),
  });
  return `${COMMONS_API}?${params.toString()}`;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function plainText(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity: string, code: string) => {
      if (code.startsWith("#x") || code.startsWith("#X"))
        return String.fromCodePoint(parseInt(code.slice(2), 16));
      if (code.startsWith("#")) return String.fromCodePoint(Number(code.slice(1)));
      return ENTITIES[code.toLowerCase()] ?? entity;
    })
    .replace(/\s+/g, " ")
    .trim();
}

type Metadata = Partial<Record<"Artist" | "LicenseShortName" | "LicenseUrl", { value: string }>>;

export type ImageInfoResponse = {
  query?: {
    normalized?: { from: string; to: string }[];
    pages: {
      title: string;
      missing?: boolean;
      imageinfo?: { thumburl?: string; url: string; descriptionurl: string; extmetadata: Metadata }[];
    }[];
  };
};

export function parseImageInfo(response: ImageInfoResponse, files: readonly string[]): CommonsImage[] {
  const query = response.query;
  if (query === undefined) throw new Error("Commons answered without a query result");
  const renamed = new Map((query.normalized ?? []).map(({ from, to }) => [from, to]));
  const pages = new Map(query.pages.map((page) => [page.title, page]));
  return files.map((file) => {
    const title = `File:${file}`;
    const page = pages.get(renamed.get(title) ?? title);
    const info = page?.imageinfo?.[0];
    if (page === undefined || page.missing === true || info === undefined)
      throw new Error(`Commons has no file named ${file}`);
    const author = plainText(info.extmetadata.Artist?.value ?? "");
    const licence = plainText(info.extmetadata.LicenseShortName?.value ?? "");
    if (author === "") throw new Error(`${file} has no author`);
    if (!isReusableLicence(licence))
      throw new Error(`${file} has a licence that does not allow reuse: ${licence}`);
    const licenceUrl = info.extmetadata.LicenseUrl?.value ?? "";
    return {
      file,
      download: info.thumburl ?? info.url,
      author,
      licence,
      licenceUrl: licenceUrl === "" ? null : licenceUrl.replace(/^\/\//, "https://"),
      page: info.descriptionurl,
    };
  });
}
