import { describe, expect, it } from "vitest";
import {
  GROUND_TEXTURE_MAX_PX,
  paintGround,
  textureSize,
  type GroundCanvas,
  type GroundStyle,
} from "./groundTexture.ts";

const rect = { minX: -100, maxX: 100, minZ: -200, maxZ: 200 };

const style: GroundStyle = {
  paper: "paper",
  ink: "ink",
  green: "green",
  greenEdge: "green-edge",
  water: "water",
  waterEdge: "water-edge",
  washOpacity: 0.8,
  washEdgeOpacity: 0.5,
  washEdgePx: 3,
  washBlurPx: 1.5,
  casingPx: 1,
  casingOpacity: 0.5,
  pathWidthPx: 1.2,
  pathDashPx: [4, 3],
};

const paint = (value: unknown) => (typeof value === "string" ? value : "pattern");

function recorder() {
  const calls: string[] = [];
  const canvas: GroundCanvas = {
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    lineCap: "butt",
    lineJoin: "miter",
    globalAlpha: 1,
    filter: "none",
    fillRect: (...args) => calls.push(`fillRect ${args.join(",")} ${paint(canvas.fillStyle)}`),
    beginPath: () => calls.push("beginPath"),
    moveTo: (...args) => calls.push(`moveTo ${args.join(",")}`),
    lineTo: (...args) => calls.push(`lineTo ${args.join(",")}`),
    closePath: () => calls.push("closePath"),
    fill: () => calls.push(`fill ${paint(canvas.fillStyle)} ${String(canvas.globalAlpha)}`),
    stroke: () =>
      calls.push(
        `stroke ${paint(canvas.strokeStyle)} ${String(canvas.lineWidth)} ${String(canvas.globalAlpha)} ${canvas.filter}`,
      ),
    setLineDash: (segments) => calls.push(`dash ${[...segments].join(",")}`),
  };
  return { canvas, calls };
}

const triangle = [
  [-100, -200],
  [0, -200],
  [0, 0],
] as const;

describe("textureSize", () => {
  it("keeps the proportions of the model with the longest side at the maximum size", () => {
    expect(textureSize(rect)).toEqual({ width: GROUND_TEXTURE_MAX_PX / 2, height: GROUND_TEXTURE_MAX_PX });
  });
});

describe("paintGround", () => {
  it("lays the paper, then each wash with a soft darker edge, in pixel coordinates", () => {
    const { canvas, calls } = recorder();
    paintGround(
      canvas,
      rect,
      { width: 200, height: 400 },
      { green: [triangle], water: [triangle], streets: [] },
      style,
    );
    const ring = ["beginPath", "moveTo 0,0", "lineTo 100,0", "lineTo 100,200", "closePath"];
    expect(calls).toEqual([
      "dash ",
      "fillRect 0,0,200,400 paper",
      ...ring,
      "fill green 0.8",
      ...ring,
      "stroke green-edge 3 0.5 blur(1.5px)",
      ...ring,
      "fill water 0.8",
      ...ring,
      "stroke water-edge 3 0.5 blur(1.5px)",
      "dash 4,3",
      "dash ",
    ]);
  });

  it("draws roads as paper between two ink lines and paths as a dashed ink line", () => {
    const { canvas, calls } = recorder();
    const line = [
      [0, 0],
      [50, 0],
    ] as const;
    paintGround(
      canvas,
      rect,
      { width: 200, height: 400 },
      {
        green: [],
        water: [],
        streets: [
          { line, width: 6, path: false },
          { line, width: 2, path: true },
        ],
      },
      style,
    );
    const strokes = calls.filter((call) => call.startsWith("stroke") || call.startsWith("dash"));
    expect(strokes).toEqual([
      "dash ",
      "stroke ink 8 0.5 none",
      "stroke paper 6 1 none",
      "dash 4,3",
      "stroke ink 1.2 1 none",
      "dash ",
    ]);
  });
});
