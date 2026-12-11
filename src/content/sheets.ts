import type { LandmarkId } from "../domain/landmarks/catalogue.ts";

export type Sheet = {
  readonly era: string;
  readonly text: string;
  readonly facts: readonly [string, string, string];
  readonly photos: readonly string[];
};

export type Sheets = Readonly<Record<LandmarkId, Sheet>>;
