import { afterEach, describe, expect, it, vi } from "vitest";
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

  it("says the model is coming back while the WebGL context is lost", async () => {
    useAppStore.getState().setSceneStatus("lost");
    const screen = await render(<Loading />);
    await expect.element(screen.getByRole("status")).toHaveTextContent(ui.recovering);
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
    await expect.element(screen.getByRole("button", { name: ui.noWebgl.retry })).not.toBeInTheDocument();
  });

  it("offers to try again when it can", async () => {
    const retry = vi.fn();
    const screen = await render(<NoWebGL onRetry={retry} />);
    await screen.getByRole("button", { name: ui.noWebgl.retry }).click();
    expect(retry).toHaveBeenCalledTimes(1);
  });
});

describe("SceneBoundary", () => {
  it("hides the broken scene and marks it as failed, so the page can offer the fallback", async () => {
    const screen = await render(
      <SceneBoundary>
        <Broken />
      </SceneBoundary>,
    );
    expect(screen.container.childElementCount).toBe(0);
    expect(useAppStore.getState().sceneStatus).toBe("failed");
  });
});
