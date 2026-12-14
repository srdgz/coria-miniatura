import { describe, expect, it } from "vitest";
import { landmarkById } from "../../domain/landmarks/catalogue.ts";
import { block, combine } from "../../domain/landmarks/shapes.ts";
import type { PaintCanvas } from "../cartography/canvasTexture.ts";
import { markerPlacements, markerScale, paintGroup, paintMarker } from "./markers.ts";

const square = [
  [0, 0],
  [4, 0],
  [4, 4],
  [0, 4],
] as const;

describe("markerPlacements", () => {
  it("numbers the markers in tour order and floats them above the top of each place", () => {
    const tower = combine({ solids: [block(() => 100, 100, square, { to: 30, wall: "ashlar" })] });
    const paving = combine({ pavings: [{ outer: square, lift: 0.3, tone: "paving" }] });
    const placements = markerPlacements(
      [
        { landmark: landmarkById("cathedral"), model: tower },
        { landmark: landmarkById("san-pedro-square"), model: paving },
      ],
      () => 100,
      9,
    );
    expect(placements.map(({ number }) => number)).toEqual([1, 2]);
    expect(placements[0]?.position[1]).toBe(139);
    expect(placements[0]?.foot[1]).toBe(130);
    expect(placements[1]?.position[1]).toBe(109);
    expect(placements[1]?.category).toBe("squares");
    expect(placements[0]?.position[0]).toBe(landmarkById("cathedral").anchor[0]);
  });
});

describe("markerScale", () => {
  it("keeps the marker the same number of pixels high whatever the screen", () => {
    expect(markerScale(40, 800, 90)).toBeCloseTo(0.1, 9);
    expect(markerScale(40, 400, 90)).toBeCloseTo(0.2, 9);
  });
});

describe("paintGroup", () => {
  it("stacks three discs, the front one in ink, and writes how many places they hold in mono", () => {
    const texts: string[] = [];
    const counts = { arcs: 0, fills: 0, strokes: 0 };
    const canvas: PaintCanvas = {
      fillStyle: "",
      strokeStyle: "",
      lineWidth: 1,
      font: "",
      textAlign: "left",
      textBaseline: "alphabetic",
      clearRect: () => undefined,
      fillRect: () => undefined,
      strokeRect: () => undefined,
      fillText: (text) => texts.push(`${text}:${canvas.fillStyle as string}`),
      beginPath: () => undefined,
      moveTo: () => undefined,
      lineTo: () => undefined,
      closePath: () => undefined,
      arc: () => {
        counts.arcs += 1;
      },
      bezierCurveTo: () => undefined,
      fill: () => {
        counts.fills += 1;
      },
      stroke: () => {
        counts.strokes += 1;
      },
    };
    paintGroup(canvas, 128, "3", { ink: "ink", paper: "paper", rubric: "rubric", family: "Plex" });
    expect(counts).toEqual({ arcs: 3, fills: 3, strokes: 3 });
    expect(texts).toEqual(["3:paper"]);
    expect(canvas.font).toBe("500 38px Plex");
  });
});

describe("paintMarker", () => {
  it("draws a double ink ring on paper with the number in rubric", () => {
    const calls: string[] = [];
    let arcs = 0;
    const canvas: PaintCanvas = {
      fillStyle: "",
      strokeStyle: "",
      lineWidth: 1,
      font: "",
      textAlign: "left",
      textBaseline: "alphabetic",
      clearRect: () => undefined,
      fillRect: () => undefined,
      strokeRect: () => undefined,
      fillText: (text) => calls.push(`${text}:${canvas.fillStyle as string}`),
      beginPath: () => undefined,
      moveTo: () => undefined,
      lineTo: () => undefined,
      closePath: () => undefined,
      arc: () => {
        arcs += 1;
      },
      bezierCurveTo: () => undefined,
      fill: () => undefined,
      stroke: () => undefined,
    };
    paintMarker(canvas, 128, "3", { ink: "ink", paper: "paper", rubric: "rubric", family: "Fell" });
    expect(arcs).toBe(3);
    expect(calls).toEqual(["3:rubric"]);
    expect(canvas.font).toBe("54px Fell");
    expect(canvas.textAlign).toBe("center");
  });
});
