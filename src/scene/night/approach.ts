export function approach(current: number, target: number, delta: number, seconds: number): number {
  if (seconds <= 0) return target;
  const step = delta / seconds;
  return current < target ? Math.min(target, current + step) : Math.max(target, current - step);
}
