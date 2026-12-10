import { describe, expect, it } from "vitest";
import { GROUND_TEXTURE_MAX_PX, paintGround, textureSize, type GroundCanvas } from "./groundTexture.ts";

const rect = { minX: -100, maxX: 100, minZ: -200, maxZ: 200 };

function recorder() {
  const calls: string[] = [];
  const canvas: GroundCanvas = {
    fillStyle: "",
    fillRect: (...args) => calls.push(`fillRect ${args.join(",")}`),
    beginPath: () => calls.push("beginPath"),
    moveTo: (...args) => calls.push(`moveTo ${args.join(",")}`),
    lineTo: (...args) => calls.push(`lineTo ${args.join(",")}`),
    closePath: () => calls.push("closePath"),
    fill: () => calls.push(`fill ${typeof canvas.fillStyle === "string" ? canvas.fillStyle : "pattern"}`),
  };
  return { canvas, calls };
}

describe("textureSize", () => {
  it("keeps the proportions of the model with the longest side at the maximum size", () => {
    expect(textureSize(rect)).toEqual({ width: GROUND_TEXTURE_MAX_PX / 2, height: GROUND_TEXTURE_MAX_PX });
  });
});

describe("paintGround", () => {
  it("fills the paper, then the green areas, then the water on top, in pixel coordinates", () => {
    const { canvas, calls } = recorder();
    const square = [
      [-100, -200],
      [0, -200],
      [0, 0],
    ] as const;
    paintGround(
      canvas,
      rect,
      { width: 200, height: 400 },
      { green: [square], water: [square] },
      { paper: "paper", green: "green", water: "water" },
    );
    expect(calls).toEqual([
      "fillRect 0,0,200,400",
      "beginPath",
      "moveTo 0,0",
      "lineTo 100,0",
      "lineTo 100,200",
      "closePath",
      "fill green",
      "beginPath",
      "moveTo 0,0",
      "lineTo 100,0",
      "lineTo 100,200",
      "closePath",
      "fill water",
    ]);
  });
});
