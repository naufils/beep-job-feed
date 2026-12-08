import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const files = ["jobs.json", "live_jobs.json"];

for (const filename of files) {
  const sourcePath = resolve(__dirname, "../../data", filename);
  const targetPath = resolve(__dirname, "../public/data", filename);
  if (!existsSync(sourcePath)) {
    console.warn(`[sync-data] Source file not found at ${sourcePath}; skipping copy.`);
    continue;
  }
  mkdirSync(dirname(targetPath), { recursive: true });
  copyFileSync(sourcePath, targetPath);
  console.log(`[sync-data] Synced ${sourcePath} -> ${targetPath}`);
}
