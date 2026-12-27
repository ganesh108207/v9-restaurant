// Cache-busting: run `node tools/bump-version.mjs` before every push.
// Adds/updates ?v=<stamp> on CSS/JS links in HTML and on every JS import,
// so phones never mix an old cached file with a new page.
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "..");
const v = new Date().toISOString().replace(/\D/g, "").slice(0, 12);
const files = [
  ...fs.readdirSync(root).filter((f) => f.endsWith(".html")).map((f) => path.join(root, f)),
  ...fs.readdirSync(path.join(root, "assets/js")).map((f) => path.join(root, "assets/js", f)),
];
for (const f of files) {
  let s = fs.readFileSync(f, "utf8");
  const before = s;
  if (f.endsWith(".html")) s = s.replace(/((?:href|src)="assets\/[^"?]+\.(?:css|js))(?:\?v=\w+)?"/g, `$1?v=${v}"`);
  else s = s.replace(/(from\s+"\.\/[^"?]+\.js)(?:\?v=\w+)?"/g, `$1?v=${v}"`).replace(/(import\("\.\/[^"?]+\.js)(?:\?v=\w+)?"/g, `$1?v=${v}"`);
  if (s !== before) { fs.writeFileSync(f, s); console.log("updated", path.relative(root, f)); }
}
console.log("version", v);
