import { describe, expect, it } from "vitest";
import { COMMONS_API, imageInfoUrl, parseImageInfo, plainText } from "./commons.ts";

describe("imageInfoUrl", () => {
  const url = new URL(imageInfoUrl(["Coria - Murallas 1.jpg", "Río Alagón, puente seco.jpg"]));

  it("asks Commons for the image URL and the author and licence of every file at once", () => {
    expect(url.origin + url.pathname).toBe(COMMONS_API);
    expect(url.searchParams.get("titles")).toBe(
      "File:Coria - Murallas 1.jpg|File:Río Alagón, puente seco.jpg",
    );
    expect(url.searchParams.get("iiprop")).toBe("url|extmetadata");
    expect(url.searchParams.get("iiextmetadatafilter")).toBe("Artist|LicenseShortName|LicenseUrl");
    expect(url.searchParams.get("iiurlwidth")).toBe("1600");
  });
});

describe("plainText", () => {
  it("drops the markup and decodes the entities of a Commons author field", () => {
    expect(plainText('<a href="//commons.wikimedia.org/wiki/User:Ana">Ana &amp; Luis</a>\n')).toBe(
      "Ana & Luis",
    );
    expect(plainText("Jos&#233; &#xE1;ngel&nbsp;P&eacute;rez")).toBe("José ángel P&eacute;rez");
  });
});

describe("parseImageInfo", () => {
  const page = (title: string, artist: string, licence: string, licenceUrl?: string) => ({
    title,
    imageinfo: [
      {
        thumburl: `https://upload.wikimedia.org/thumb/${title}`,
        url: `https://upload.wikimedia.org/${title}`,
        descriptionurl: `https://commons.wikimedia.org/wiki/${title.replaceAll(" ", "_")}`,
        extmetadata: {
          Artist: { value: artist },
          LicenseShortName: { value: licence },
          ...(licenceUrl === undefined ? {} : { LicenseUrl: { value: licenceUrl } }),
        },
      },
    ],
  });

  it("returns the credits in the order asked, following the names Commons normalised", () => {
    const response = {
      query: {
        normalized: [{ from: "File:Puente seco.JPG", to: "File:Puente seco.JPG" }],
        pages: [
          page(
            "File:Puente seco.JPG",
            "<span>Miguel</span>",
            "CC BY-SA 4.0",
            "//creativecommons.org/licenses/by-sa/4.0",
          ),
          page("File:Murallas 1.jpg", "Zarateman", "CC0"),
        ],
      },
    };
    expect(parseImageInfo(response, ["Murallas 1.jpg", "Puente seco.JPG"])).toEqual([
      {
        file: "Murallas 1.jpg",
        download: "https://upload.wikimedia.org/thumb/File:Murallas 1.jpg",
        author: "Zarateman",
        licence: "CC0",
        licenceUrl: null,
        page: "https://commons.wikimedia.org/wiki/File:Murallas_1.jpg",
      },
      {
        file: "Puente seco.JPG",
        download: "https://upload.wikimedia.org/thumb/File:Puente seco.JPG",
        author: "Miguel",
        licence: "CC BY-SA 4.0",
        licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
        page: "https://commons.wikimedia.org/wiki/File:Puente_seco.JPG",
      },
    ]);
  });

  it("falls back to the original image when Commons gives no thumbnail", () => {
    const small = page("File:Small.jpg", "Ana", "CC0");
    const [info] = small.imageinfo;
    const response = { query: { pages: [{ ...small, imageinfo: [{ ...info, thumburl: undefined }] }] } };
    expect(parseImageInfo(response as never, ["Small.jpg"])[0]?.download).toBe(
      "https://upload.wikimedia.org/File:Small.jpg",
    );
  });

  it("refuses missing files, photos without author and licences that do not allow reuse", () => {
    expect(() => parseImageInfo({}, ["A.jpg"])).toThrow("without a query result");
    expect(() =>
      parseImageInfo({ query: { pages: [{ title: "File:A.jpg", missing: true }] } }, ["A.jpg"]),
    ).toThrow("no file named A.jpg");
    expect(() => parseImageInfo({ query: { pages: [page("File:A.jpg", "", "CC0")] } }, ["A.jpg"])).toThrow(
      "A.jpg has no author",
    );
    expect(() =>
      parseImageInfo({ query: { pages: [page("File:A.jpg", "Ana", "CC BY-NC 2.0")] } }, ["A.jpg"]),
    ).toThrow("does not allow reuse: CC BY-NC 2.0");
  });
});
