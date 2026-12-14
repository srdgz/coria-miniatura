import { Component, type ReactNode } from "react";
import { useAppStore } from "../../state/store.ts";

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
    return this.state.failed ? null : this.props.children;
  }
}
