import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { findExternalAsset, findUnexpectedDistFiles } from "./singleFileCheck.mjs";

const distDir = fileURLToPath(new URL("../dist", import.meta.url));
const indexPath = join(distDir, "index.html");

async function main() {
  let html;
  try {
    html = await readFile(indexPath, "utf8");
  } catch {
    console.error("Single-file check failed: dist/index.html not found. Run npm run build first.");
    process.exitCode = 1;
    return;
  }

  const entries = await readdir(distDir, { recursive: true });
  const files = [];
  for (const entry of entries) {
    const entryStat = await stat(join(distDir, entry));
    if (entryStat.isFile()) files.push(entry);
  }

  const unexpectedFiles = findUnexpectedDistFiles(files);
  if (unexpectedFiles.length > 0) {
    console.error(
      `Single-file check failed: unexpected files in dist: ${unexpectedFiles.join(", ")}`,
    );
    process.exitCode = 1;
  }

  const externalAsset = findExternalAsset(html);
  if (externalAsset) {
    console.error(`Single-file check failed: external asset reference found: ${externalAsset}`);
    process.exitCode = 1;
  }

  const { size } = await stat(indexPath);
  if (size > 5 * 1024 * 1024) {
    console.warn(`Warning: dist/index.html is ${(size / 1024 / 1024).toFixed(1)} MB`);
  }

  if (process.exitCode === 1) return;
  console.log("Single-file check passed");
}

await main();
