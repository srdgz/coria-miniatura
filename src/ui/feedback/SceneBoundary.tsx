import { Component, type ReactNode } from "react";
import { useAppStore } from "../../state/store.ts";
import { NoWebGL } from "./NoWebGL.tsx";

type Props = { children: ReactNode };
type State = { failed: boolean };

export class SceneBoundary extends Component<Props, State> {
  override state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  override componentDidCatch(): void {
    useAppStore.getState().setSceneStatus("failed");
  }

  override render(): ReactNode {
    return this.state.failed ? <NoWebGL /> : this.props.children;
  }
}
