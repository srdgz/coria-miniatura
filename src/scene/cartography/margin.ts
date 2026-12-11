export type MarginCanvas = Pick<
  CanvasRenderingContext2D,
  | "fillStyle"
  | "strokeStyle"
  | "lineWidth"
  | "font"
  | "textAlign"
  | "textBaseline"
  | "clearRect"
  | "fillRect"
  | "strokeRect"
  | "fillText"
  | "beginPath"
  | "moveTo"
  | "lineTo"
  | "closePath"
  | "arc"
  | "bezierCurveTo"
  | "fill"
  | "stroke"
>;

export type MarginTexts = {
  readonly title: string;
  readonly metres: string;
  readonly varas: string;
  readonly north: string;
};

export type MarginStyle = {
  readonly ink: string;
  readonly paper: string;
  readonly family: string;
  readonly pxPerM: number;
  readonly varaM: number;
  readonly scaleStepM: number;
  readonly scaleSteps: number;
  readonly scaleStepVaras: number;
};

export function titleLines(title: string): [string, string] {
  const cut = title.indexOf(", ");
  return cut < 0 ? [title, ""] : [title.slice(0, cut + 1), title.slice(cut + 2)];
}

function scaleBar(
  canvas: MarginCanvas,
  x: number,
  y: number,
  stepPx: number,
  steps: number,
  stepValue: number,
  caption: string,
  style: MarginStyle,
  height: number,
) {
  canvas.lineWidth = Math.max(1, height * 0.08);
  canvas.strokeStyle = style.ink;
  canvas.fillStyle = style.ink;
  canvas.font = `italic ${String(Math.round(height * 1.1))}px ${style.family}`;
  canvas.textAlign = "left";
  canvas.textBaseline = "bottom";
  canvas.fillText(caption, x, y - height * 0.4);
  for (let step = 0; step < steps; step += 1) {
    const left = x + step * stepPx;
    if (step % 2 === 0) canvas.fillRect(left, y, stepPx, height);
    canvas.strokeRect(left, y, stepPx, height);
  }
  canvas.font = `${String(Math.round(height * 0.95))}px ${style.family}`;
  canvas.textAlign = "center";
  canvas.textBaseline = "top";
  for (let step = 0; step <= steps; step += 1) {
    canvas.fillText(String(step * stepValue), x + step * stepPx, y + height * 1.4);
  }
}

function volute(canvas: MarginCanvas, x: number, y: number, size: number, direction: 1 | -1) {
  canvas.beginPath();
  canvas.moveTo(x, y);
  canvas.bezierCurveTo(
    x + direction * size,
    y - size,
    x + direction * size * 1.6,
    y + size * 0.4,
    x + direction * size * 0.9,
    y + size * 0.6,
  );
  canvas.bezierCurveTo(
    x + direction * size * 0.4,
    y + size * 0.8,
    x + direction * size * 0.3,
    y + size * 0.2,
    x + direction * size * 0.7,
    y + size * 0.15,
  );
  canvas.stroke();
}

function cartouche(
  canvas: MarginCanvas,
  left: number,
  top: number,
  width: number,
  height: number,
  texts: MarginTexts,
  style: MarginStyle,
) {
  canvas.fillStyle = style.paper;
  canvas.fillRect(left, top, width, height);
  canvas.strokeStyle = style.ink;
  canvas.lineWidth = Math.max(1.5, height * 0.025);
  canvas.strokeRect(left, top, width, height);
  canvas.lineWidth = Math.max(1, height * 0.01);
  const inset = height * 0.07;
  canvas.strokeRect(left + inset, top + inset, width - inset * 2, height - inset * 2);
  volute(canvas, left, top + height / 2, height * 0.35, -1);
  volute(canvas, left + width, top + height / 2, height * 0.35, 1);
  const [first, second] = titleLines(texts.title);
  canvas.fillStyle = style.ink;
  canvas.textAlign = "center";
  canvas.textBaseline = "alphabetic";
  canvas.font = `${String(Math.round(height * 0.34))}px ${style.family}`;
  canvas.fillText(first, left + width / 2, top + height * 0.5);
  canvas.font = `italic ${String(Math.round(height * 0.2))}px ${style.family}`;
  canvas.fillText(second, left + width / 2, top + height * 0.78);
}

function compass(
  canvas: MarginCanvas,
  cx: number,
  cy: number,
  radius: number,
  north: string,
  style: MarginStyle,
) {
  canvas.strokeStyle = style.ink;
  canvas.lineWidth = Math.max(1, radius * 0.025);
  for (const ring of [0.78, 0.86]) {
    canvas.beginPath();
    canvas.arc(cx, cy, radius * ring, 0, Math.PI * 2);
    canvas.stroke();
  }
  for (let point = 0; point < 8; point += 1) {
    const angle = (point * Math.PI) / 4 - Math.PI / 2;
    const reach = point % 2 === 0 ? radius : radius * 0.58;
    const width = point % 2 === 0 ? radius * 0.13 : radius * 0.09;
    const tip: [number, number] = [cx + Math.cos(angle) * reach, cy + Math.sin(angle) * reach];
    for (const side of [-1, 1]) {
      const base: [number, number] = [
        cx + Math.cos(angle + (side * Math.PI) / 2) * width,
        cy + Math.sin(angle + (side * Math.PI) / 2) * width,
      ];
      canvas.beginPath();
      canvas.moveTo(cx, cy);
      canvas.lineTo(...tip);
      canvas.lineTo(...base);
      canvas.closePath();
      canvas.fillStyle = side === 1 ? style.ink : style.paper;
      canvas.fill();
      canvas.stroke();
    }
  }
  canvas.fillStyle = style.ink;
  canvas.font = `${String(Math.round(radius * 0.36))}px ${style.family}`;
  canvas.textAlign = "center";
  canvas.textBaseline = "bottom";
  canvas.fillText(north, cx, cy - radius * 1.02);
}

export function paintMargin(
  canvas: MarginCanvas,
  size: { width: number; height: number },
  texts: MarginTexts,
  style: MarginStyle,
): void {
  const { width, height } = size;
  canvas.clearRect(0, 0, width, height);
  const bar = height * 0.07;
  const metreStep = style.scaleStepM * style.pxPerM;
  const varaStep = style.scaleStepVaras * style.varaM * style.pxPerM;
  const scaleLeft = width * 0.025;
  scaleBar(
    canvas,
    scaleLeft,
    height * 0.3,
    metreStep,
    style.scaleSteps,
    style.scaleStepM,
    texts.metres,
    style,
    bar,
  );
  scaleBar(
    canvas,
    scaleLeft,
    height * 0.68,
    varaStep,
    style.scaleSteps,
    style.scaleStepVaras,
    texts.varas,
    style,
    bar,
  );
  const cartoucheWidth = Math.min(width * 0.36, height * 3.2);
  cartouche(
    canvas,
    width * 0.56 - cartoucheWidth / 2,
    height * 0.1,
    cartoucheWidth,
    height * 0.8,
    texts,
    style,
  );
  const radius = height * 0.34;
  compass(canvas, width - radius * 1.4, height * 0.56, radius, texts.north, style);
}
