export function spotUnit(x: number, z: number, salt = 0): number {
  const a = Math.round(x * 10) | 0;
  const b = Math.round(z * 10) | 0;
  let hash = Math.imul(a ^ 0x2c1b3c6d, 0x297a2d39) ^ Math.imul(b ^ 0x5bd1e995, 0x68e31da4) ^ salt;
  hash = Math.imul(hash ^ (hash >>> 15), 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
}
