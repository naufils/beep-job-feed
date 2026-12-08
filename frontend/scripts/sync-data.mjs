import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const sourcePath = resolve(__dirname, "../../data/jobs.json");
const targetPath = resolve(__dirname, "../public/data/jobs.json");

if (!existsSync(sourcePath)) {
  console.warn(`[sync-data] Source file not found at ${sourcePath}; skipping copy.`);
  process.exit(0);
}

mkdirSync(dirname(targetPath), { recursive: true });
copyFileSync(sourcePath, targetPath);
console.log(`[sync-data] Synced ${sourcePath} -> ${targetPath}`);
