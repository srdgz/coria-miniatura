import { BoxGeometry, BufferAttribute, BufferGeometry, EdgesGeometry, IcosahedronGeometry } from "three";
import { describe, expect, it } from "vitest";
import { edgesGeometry } from "./edges.ts";

const linesOf = (geometry: BufferGeometry) => [...geometry.getAttribute("position").array];

function expectSameAsThree(geometry: BufferGeometry, thresholdDeg: number) {
  const expected = linesOf(new EdgesGeometry(geometry, thresholdDeg));
  expect(expected.length).toBeGreaterThan(0);
  expect(linesOf(edgesGeometry(geometry, thresholdDeg))).toEqual(expected);
}

describe("edgesGeometry", () => {
  it("draws the same lines as three, with and without shared corners", () => {
    expectSameAsThree(new BoxGeometry(3, 1, 2), 30);
    expectSameAsThree(new BoxGeometry(3, 1, 2).toNonIndexed(), 30);
    expectSameAsThree(new IcosahedronGeometry(40, 2), 1);
  });

  it("draws the open edges of a sheet and skips triangles with no area", () => {
    const sheet = new BufferGeometry();
    const corners = [0, 0, 0, 4, 0, 0, 0, 0, 4, 1, 1, 1, 1, 1, 1, 2, 2, 2];
    sheet.setAttribute("position", new BufferAttribute(new Float32Array(corners), 3));
    expectSameAsThree(sheet, 30);
    expect(edgesGeometry(sheet, 30).getAttribute("position").count).toBe(6);
  });
});
