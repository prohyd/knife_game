import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// Pages can serve the same artifact at / or under any repository name.
const html = readFileSync("dist/index.html", "utf8");
const assets = new Set();
for (const [, path] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  if (path.startsWith("data:")) continue;
  if (!/^\.\/assets\/[\w.-]+$/.test(path)) {
    throw new Error("Expected a relative Pages asset: " + path);
  }
  const file = path.slice(2);
  if (!statSync(join("dist", file)).size) throw new Error("Empty asset: " + file);
  assets.add(file);
}
for (const ext of [".css", ".js"]) {
  if (![...assets].some((file) => file.endsWith(ext))) {
    throw new Error("Missing entry asset: " + ext);
  }
}
for (const file of readdirSync("dist", { recursive: true })) {
  const path = file.replaceAll("\\", "/");
  if (path !== "index.html" && path !== "assets" && !assets.has(path)) {
    throw new Error("Unexpected file in Pages artifact: " + path);
  }
}
console.log("Pages artifact verified:", "index.html", ...assets);
