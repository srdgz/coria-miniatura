import { afterEach, describe, expect, it } from "vitest";
import { render } from "vitest-browser-react";
import { ui } from "../../content/es/ui.ts";
import { useAppStore } from "../../state/store.ts";
import { Loading } from "./Loading.tsx";
import { NoWebGL } from "./NoWebGL.tsx";
import { SceneBoundary } from "./SceneBoundary.tsx";

afterEach(() => {
  useAppStore.setState({ sceneStatus: "loading" });
});

function Broken(): never {
  throw new Error("WebGL context could not be created");
}

describe("Loading", () => {
  it("announces the loading message while the scene is loading", async () => {
    const screen = await render(<Loading />);
    await expect.element(screen.getByRole("status")).toHaveTextContent(ui.loading);
  });

  it("disappears once the scene is ready", async () => {
    const screen = await render(<Loading />);
    useAppStore.getState().setSceneStatus("ready");
    await expect.element(screen.getByRole("status")).not.toBeInTheDocument();
  });
});

describe("NoWebGL", () => {
  it("explains why the model cannot be shown", async () => {
    const screen = await render(<NoWebGL />);
    await expect.element(screen.getByRole("alert")).toBeVisible();
    await expect.element(screen.getByRole("heading", { name: ui.noWebgl.title })).toBeVisible();
  });
});

describe("SceneBoundary", () => {
  it("falls back to the no WebGL message and marks the scene as failed", async () => {
    const screen = await render(
      <SceneBoundary>
        <Broken />
      </SceneBoundary>,
    );
    await expect.element(screen.getByRole("alert")).toBeVisible();
    expect(useAppStore.getState().sceneStatus).toBe("failed");
  });
});
