export const REPOSITORY_URL = "https://github.com/srdgz/coria-miniatura";

export type LicensedWork = "map" | "terrain" | "code" | "fonts";

export const LICENCES: Record<LicensedWork, { readonly name: string; readonly url: string }> = {
  map: { name: "ODbL 1.0", url: "https://opendatacommons.org/licenses/odbl/1-0/" },
  terrain: { name: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/" },
  code: { name: "MIT", url: `${REPOSITORY_URL}/blob/main/LICENSE` },
  fonts: { name: "SIL OFL 1.1", url: "https://openfontlicense.org/" },
};
