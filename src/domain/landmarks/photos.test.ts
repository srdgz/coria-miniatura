import { describe, expect, it } from "vitest";
import { isReusableLicence, photoCreditSchema, photoImageName } from "./photos.ts";

describe("isReusableLicence", () => {
  it("accepts public domain, CC0, CC BY and CC BY-SA, ported versions included", () => {
    for (const name of [
      "CC0",
      "CC0 1.0",
      "Public domain",
      "CC BY 2.0",
      "CC BY-SA 4.0",
      "CC BY-SA 3.0 es",
      " cc by 3.0 ",
    ])
      expect(isReusableLicence(name)).toBe(true);
  });

  it("rejects non-commercial, no-derivatives and unknown licences", () => {
    for (const name of ["CC BY-NC 2.0", "CC BY-NC-SA 4.0", "CC BY-ND 4.0", "GFDL", "", "Fair use"])
      expect(isReusableLicence(name)).toBe(false);
  });
});

describe("photoCreditSchema", () => {
  const credit = {
    file: "Coria - Murallas 1.jpg",
    image: "walls-1.webp",
    width: 800,
    height: 600,
    author: "Zarateman",
    licence: "CC0",
    licenceUrl: null,
    page: "https://commons.wikimedia.org/wiki/File:Coria_-_Murallas_1.jpg",
  };

  it("keeps a photo with a reusable licence", () => {
    expect(photoCreditSchema.parse(credit)).toEqual(credit);
  });

  it("refuses a photo whose licence does not allow reuse", () => {
    expect(photoCreditSchema.safeParse({ ...credit, licence: "CC BY-NC 2.0" }).success).toBe(false);
  });
});

describe("photoImageName", () => {
  it("numbers the photos of a place from one", () => {
    expect(photoImageName("medieval-bridge", 0)).toBe("medieval-bridge-1.webp");
  });
});
