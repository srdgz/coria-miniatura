import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const BUDGET_BYTES = 1.5 * 1024 * 1024;
const directory = join(process.argv[2] ?? "dist", "assets");

const COUNTED = [".js", ".css", ".json", ".bin"];

const files = readdirSync(directory).filter((file) => COUNTED.some((extension) => file.endsWith(extension)));
const sizes = files.map((file) => ({ file, gzip: gzipSync(readFileSync(join(directory, file))).length }));
const total = sizes.reduce((sum, { gzip }) => sum + gzip, 0);

for (const { file, gzip } of sizes.sort((a, b) => b.gzip - a.gzip)) {
  console.log(`${(gzip / 1024).toFixed(1).padStart(8)} KB  ${file}`);
}
console.log(
  `${(total / 1024).toFixed(1).padStart(8)} KB  total (budget ${(BUDGET_BYTES / 1024).toFixed(0)} KB)`,
);

if (total > BUDGET_BYTES) {
  console.error("The build is over the size budget.");
  process.exit(1);
}
