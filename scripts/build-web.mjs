import { cp, mkdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, "www");
const files = [
  "index.html",
  "get-cadei.html",
  "sitemap.xml",
  "robots.txt",
  "style.css",
  "assistant-boot.js",
  "script.js",
  "android-updates.js",
  "pwa.js",
  "service-worker.js",
  "firebase.js",
  "android-capacitor.mjs",
  "manifest.webmanifest",
  "cadencea-mark.png",
  "icons",
  "fonts",
  "pwa-icons",
  "image.png",
  "icons8-copy-96.png",
  "GOOGLE TRANSPARENT ICON.webp",
  "Black White Minimalist Professional Initial Logo(1).jpg",
];

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const file of files) {
  await cp(path.join(root, file), path.join(output, file), { recursive: true });
}
await cp(
  path.join(root, "node_modules/@capacitor/core/dist/index.js"),
  path.join(output, "capacitor-core.mjs")
);
console.log(`Prepared ${files.length} web assets in www/`);
