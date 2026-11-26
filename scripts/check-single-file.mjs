import { readFile, stat } from "node:fs/promises";

const html = await readFile("dist/index.html", "utf8");
const externalAsset = /<(script|link)[^>]+(src|href)="https?:/i;
if (externalAsset.test(html)) {
  console.error("Single-file check failed: external asset reference found");
  process.exit(1);
}
const { size } = await stat("dist/index.html");
if (size > 5 * 1024 * 1024) {
  console.warn(`Warning: dist/index.html is ${(size / 1024 / 1024).toFixed(1)} MB`);
}
console.log("Single-file check passed");
