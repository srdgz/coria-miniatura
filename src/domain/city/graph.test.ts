import { describe, expect, it } from "vitest";
import type { Vec2 } from "../geo/polygon.ts";
import {
  buildStreetGraph,
  connectedComponents,
  largestComponent,
  pointKey,
  splitAtJunctions,
} from "./graph.ts";

describe("splitAtJunctions", () => {
  it("cuts a street where another one joins it", () => {
    const main: Vec2[] = [
      [0, 0],
      [5, 0],
      [10, 0],
    ];
    const side: Vec2[] = [
      [5, 0],
      [5, 8],
    ];
    expect(splitAtJunctions([main, side])).toEqual([
      [
        [
          [0, 0],
          [5, 0],
        ],
        [
          [5, 0],
          [10, 0],
        ],
      ],
      [side],
    ]);
  });

  it("does not count a closed street as joining itself and drops single points", () => {
    const loop: Vec2[] = [
      [0, 0],
      [4, 0],
      [4, 4],
      [0, 0],
    ];
    expect(splitAtJunctions([loop, [[9, 9]]])).toEqual([[loop], []]);
  });
});

describe("buildStreetGraph", () => {
  it("links the ends of every piece with its length and kind", () => {
    const graph = buildStreetGraph([
      {
        kind: "residential",
        line: [
          [0, 0],
          [3, 4],
          [6, 0],
        ],
      },
      {
        kind: "steps",
        line: [
          [6, 0],
          [6, 2],
        ],
      },
    ]);
    expect(graph.nodes).toEqual([
      [0, 0],
      [6, 0],
      [6, 2],
    ]);
    expect(graph.edges).toEqual([
      [0, 1, 10, "residential"],
      [1, 2, 2, "steps"],
    ]);
  });

  it("skips empty pieces and pieces that end where they start", () => {
    const graph = buildStreetGraph([
      { kind: "living", line: [] },
      {
        kind: "living",
        line: [
          [0, 0],
          [4, 0],
          [0, 0],
        ],
      },
    ]);
    expect(graph.edges).toHaveLength(0);
  });

  it("uses centimetre keys so tiny rounding differences meet", () => {
    expect(pointKey([1.001, 2.004])).toBe(pointKey([1.0004, 2.0001]));
  });
});

describe("connectedComponents", () => {
  it("lists separate pieces, biggest first", () => {
    const graph = buildStreetGraph([
      {
        kind: "residential",
        line: [
          [100, 0],
          [110, 0],
        ],
      },
      {
        kind: "residential",
        line: [
          [0, 0],
          [10, 0],
        ],
      },
      {
        kind: "residential",
        line: [
          [10, 0],
          [10, 10],
        ],
      },
    ]);
    expect(connectedComponents(graph).map((component) => component.length)).toEqual([3, 2]);
  });
});

describe("largestComponent", () => {
  it("keeps only the biggest network and renumbers its nodes", () => {
    const graph = buildStreetGraph([
      {
        kind: "steps",
        line: [
          [100, 0],
          [110, 0],
        ],
      },
      {
        kind: "residential",
        line: [
          [0, 0],
          [10, 0],
        ],
      },
      {
        kind: "residential",
        line: [
          [10, 0],
          [10, 10],
        ],
      },
    ]);
    const kept = largestComponent(graph);
    expect(kept.nodes).toEqual([
      [0, 0],
      [10, 0],
      [10, 10],
    ]);
    expect(kept.edges).toEqual([
      [0, 1, 10, "residential"],
      [1, 2, 10, "residential"],
    ]);
  });

  it("returns an empty network for an empty graph", () => {
    expect(largestComponent({ nodes: [], edges: [] })).toEqual({ nodes: [], edges: [] });
  });
});
