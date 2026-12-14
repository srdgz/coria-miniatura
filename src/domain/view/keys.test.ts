import { describe, expect, it } from "vitest";
import { cameraCommand } from "./keys.ts";

describe("cameraCommand", () => {
  it("moves with the arrows and with WASD in either case", () => {
    expect(cameraCommand("ArrowUp")).toEqual({ kind: "move", right: 0, forward: 1 });
    expect(cameraCommand("w")).toEqual(cameraCommand("ArrowUp"));
    expect(cameraCommand("S")).toEqual({ kind: "move", right: 0, forward: -1 });
    expect(cameraCommand("ArrowDown")).toEqual(cameraCommand("s"));
    expect(cameraCommand("a")).toEqual({ kind: "move", right: -1, forward: 0 });
    expect(cameraCommand("ArrowLeft")).toEqual(cameraCommand("A"));
    expect(cameraCommand("ArrowRight")).toEqual({ kind: "move", right: 1, forward: 0 });
    expect(cameraCommand("D")).toEqual(cameraCommand("ArrowRight"));
  });

  it("zooms with plus and minus, also where they share a key with equals and underscore", () => {
    expect(cameraCommand("+")).toEqual({ kind: "zoom-in" });
    expect(cameraCommand("=")).toEqual({ kind: "zoom-in" });
    expect(cameraCommand("-")).toEqual({ kind: "zoom-out" });
    expect(cameraCommand("_")).toEqual({ kind: "zoom-out" });
  });

  it("ignores every other key", () => {
    expect(cameraCommand("Enter")).toBeNull();
    expect(cameraCommand("Tab")).toBeNull();
    expect(cameraCommand("q")).toBeNull();
  });
});
