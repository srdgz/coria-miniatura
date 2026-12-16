import { page } from "vitest/browser";
import { beforeEach, describe, expect, it } from "vitest";
import type { Photo } from "../../domain/landmarks/photos.ts";
import type { Recording } from "../../domain/sound/credits.ts";
import { inLocale } from "../i18n/inLocale.tsx";
import { AboutView } from "./AboutView.tsx";

const photo: Photo = {
  file: "File:Coria.jpg",
  image: "catedral-1.webp",
  src: "/catedral-1.webp",
  width: 800,
  height: 600,
  author: "Zarateman",
  licence: "CC0",
  licenceUrl: null,
  page: "https://commons.wikimedia.org/wiki/File:Coria.jpg",
};

const photosOf = (id: string) =>
  id === "cathedral"
    ? [
        photo,
        {
          ...photo,
          image: "b.webp",
          licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
          licence: "CC BY-SA 4.0",
        },
      ]
    : [];

const bells = {
  file: "Bells.wav",
  clip: "strike.mp3",
  author: "Aike 1942",
  licence: "CC0",
  licenceUrl: null,
  page: "https://commons.wikimedia.org/wiki/File:Bells.wav",
};

const recordings: Recording[] = [
  { credit: bells, names: ["strike", "peal"] },
  {
    credit: {
      ...bells,
      file: "Storks.ogg",
      clip: "storks.mp3",
      author: "felix.blume",
      licence: "CC BY-SA 3.0",
      licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    },
    names: ["storks"],
  },
];

beforeEach(async () => {
  await page.viewport(1280, 900);
});

describe("AboutView", () => {
  it("tells how the model was made and focuses its title", async () => {
    const screen = await inLocale("es", "/acerca", <AboutView photosOf={photosOf} recordings={recordings} />);
    const title = screen.getByRole("heading", { level: 2, name: "Acerca de la maqueta" });
    await expect.element(title).toHaveFocus();
    for (const name of ["El plano y el relieve", "Los diez lugares", "El estilo", "Lo que no es"])
      await expect.element(screen.getByRole("heading", { level: 3, name })).toBeInTheDocument();
    await expect
      .element(screen.getByRole("link", { name: /Ver el código en GitHub/ }))
      .toHaveAttribute("href", "https://github.com/srdgz/coria-miniatura");
  });

  it("credits the map, the terrain, the code, the typefaces and every photo with its licence", async () => {
    const screen = await inLocale(
      "en",
      "/en/about",
      <AboutView photosOf={photosOf} recordings={recordings} />,
    );
    const credits = screen.getByRole("region", { name: "Credits and licences" });
    await expect.element(credits.getByText(/© OpenStreetMap contributors/)).toBeInTheDocument();
    await expect
      .element(credits.getByRole("link", { name: /ODbL 1.0/ }))
      .toHaveAttribute("rel", "noreferrer license");
    await expect.element(credits.getByRole("link", { name: /CC BY 4.0/ })).toBeInTheDocument();
    await expect.element(credits.getByRole("link", { name: /MIT/ })).toBeInTheDocument();
    await expect.element(credits.getByRole("link", { name: /SIL OFL 1.1/ })).toBeInTheDocument();
    await expect.element(credits.getByText(/Photo: Zarateman/).first()).toBeInTheDocument();
    expect(credits.getByRole("listitem").elements()).toHaveLength(4);
    await expect.element(credits.getByText(/Bell strokes, Peal/)).toBeInTheDocument();
    await expect.element(credits.getByText(/Recording: felix.blume/)).toBeInTheDocument();
    await expect.element(credits.getByRole("link", { name: /CC BY-SA 3.0/ })).toBeInTheDocument();
    await expect.element(credits.getByRole("link", { name: /CC BY-SA 4.0/ })).toBeInTheDocument();
    await expect
      .element(credits.getByRole("link", { name: /Back to the town/ }))
      .toHaveAttribute("href", "/en");
  });
});
