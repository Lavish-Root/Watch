// Licensed under Spatial Sites key SS-121-ZFPD67. Redistribution prohibited. https://spatialsites.co/licence
// Turns the renders in tools/render (made by tools/watches.py) into the pictures the page loads, and writes
// assets/geometry.js: where each watch's dial sits on each of its pictures, so the page can land one on another.
//
//   cd site && npm i sharp && node tools/prepare.mjs
//
// The canvases are kept exactly as rendered (never trimmed), because the measurements are shares of them.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const here = path.dirname(fileURLToPath(import.meta.url));
const render = process.env.RENDER_DIR || path.join(here, "render");
const out = path.join(here, "..", "assets", "img");
mkdirSync(out, { recursive: true });

// Each kind of picture: its full width and the smaller copy phones and cards ask for.
const SIZES = [
  [/_top(_nohands)?\.png$/, 1024, 512],
  [/_hand_\w+\.png$/, 768, 384],
  [/(_cushion|^cushion|^box)\.png$/, 1536, 768],
  [/^detail_\w+\.png$/, 1024, 512],
];

const files = readdirSync(render).filter((f) => f.endsWith(".png"));
for (const f of files) {
  const rule = SIZES.find(([re]) => re.test(f));
  if (!rule) { console.log("skipped", f); continue; }
  const [, full, small] = rule;
  const base = f.replace(/\.png$/, "");
  const src = path.join(render, f);
  await sharp(src).resize({ width: full }).webp({ quality: 84, alphaQuality: 90, effort: 6 }).toFile(path.join(out, `${base}.webp`));
  await sharp(src).resize({ width: small }).webp({ quality: 82, alphaQuality: 88, effort: 6 }).toFile(path.join(out, `${base}-${small}.webp`));
  console.log("wrote", base, full, small);
}

const geoFile = path.join(render, "geometry.json");
if (!existsSync(geoFile)) throw new Error("No tools/render/geometry.json: run tools/watches.py first.");
const geo = JSON.parse(readFileSync(geoFile, "utf8"));
writeFileSync(path.join(here, "..", "assets", "geometry.js"),
  `// Written by tools/prepare.mjs from tools/render/geometry.json. Shares of each picture, in percent:\n` +
  `// top and cushion are the bezel's circle (centre x, y and width d) on the top-down and cushion pictures, dial is\n` +
  `// where the hands turn on the top-down picture, hands.d the width of each hand's square, points where the zoom's\n` +
  `// callouts start on the signature watch's cushion picture, and box where its dial sits on the box picture.\n` +
  `export const GEO = ${JSON.stringify(geo, null, 1)};\n`);
console.log("wrote assets/geometry.js");
