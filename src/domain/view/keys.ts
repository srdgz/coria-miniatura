export type CameraCommand =
  | { readonly kind: "move"; readonly right: number; readonly forward: number }
  | { readonly kind: "zoom-in" }
  | { readonly kind: "zoom-out" };

const COMMANDS: Readonly<Record<string, CameraCommand>> = {
  arrowup: { kind: "move", right: 0, forward: 1 },
  w: { kind: "move", right: 0, forward: 1 },
  arrowdown: { kind: "move", right: 0, forward: -1 },
  s: { kind: "move", right: 0, forward: -1 },
  arrowleft: { kind: "move", right: -1, forward: 0 },
  a: { kind: "move", right: -1, forward: 0 },
  arrowright: { kind: "move", right: 1, forward: 0 },
  d: { kind: "move", right: 1, forward: 0 },
  "+": { kind: "zoom-in" },
  "=": { kind: "zoom-in" },
  "-": { kind: "zoom-out" },
  _: { kind: "zoom-out" },
};

export function cameraCommand(key: string): CameraCommand | null {
  return COMMANDS[key.toLowerCase()] ?? null;
}
