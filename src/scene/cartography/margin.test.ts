import { describe, expect, it } from "vitest";
import { paintMargin, titleLines, type MarginCanvas, type MarginStyle } from "./margin.ts";

const style: MarginStyle = {
  ink: "ink",
  paper: "paper",
  family: "Fell",
  pxPerM: 2,
  varaM: 0.8359,
  scaleStepM: 50,
  scaleSteps: 4,
  scaleStepVaras: 50,
};

function recorder() {
  const texts: string[] = [];
  const bars: number[][] = [];
  let arcs = 0;
  const canvas: MarginCanvas = {
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    font: "",
    textAlign: "left",
    textBaseline: "alphabetic",
    clearRect: () => undefined,
    fillRect: (...args) => bars.push(args),
    strokeRect: () => undefined,
    fillText: (text) => texts.push(text),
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
  return { canvas, texts, bars, arcs: () => arcs };
}

describe("titleLines", () => {
  it("splits the title after the first comma, or keeps it whole", () => {
    expect(titleLines("Coria, la ciudad amurallada, en miniatura")).toEqual([
      "Coria,",
      "la ciudad amurallada, en miniatura",
    ]);
    expect(titleLines("Coria")).toEqual(["Coria", ""]);
  });
});

describe("paintMargin", () => {
  it("writes the cartouche, both scales with their numbers and the north of the compass rose", () => {
    const { canvas, texts, bars, arcs } = recorder();
    paintMargin(
      canvas,
      { width: 1600, height: 260 },
      { title: "Coria, en miniatura", metres: "Metros", varas: "Varas castellanas", north: "N" },
      style,
    );
    expect(texts).toEqual([
      "Metros",
      "0",
      "50",
      "100",
      "150",
      "200",
      "Varas castellanas",
      "0",
      "50",
      "100",
      "150",
      "200",
      "Coria,",
      "en miniatura",
      "N",
    ]);
    const metreBars = bars.slice(0, 2);
    expect(metreBars.map((bar) => bar[2])).toEqual([100, 100]);
    const varaBar = bars[2] ?? [];
    expect(varaBar[2]).toBeCloseTo(50 * 0.8359 * 2, 6);
    expect(arcs()).toBe(2);
  });
});
