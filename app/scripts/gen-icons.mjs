// Genera los PNG de la PWA a partir del icono Tambo: 192, 512, 512 maskable
// (glifo dentro del 80% central) y 180 para Apple. Uso: bun run icons
import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, "..", "public", "icons");

const MODULE =
  "M238 96H350C386 96 416 126 416 162V210H368V180C368 164 356 152 340 152H252C236 152 224 140 224 124V110C224 102 230 96 238 96Z";

function iconSvg({ rounded = true, glyph = 0.93 }) {
  const box = 512 * glyph;
  const off = (512 - box) / 2;
  const scale = box / 512;
  const modules = [0, 90, 180, 270]
    .map(
      (rotation) =>
        `<path d="${MODULE}"${rotation ? ` transform="rotate(${rotation} 256 256)"` : ""}/>`,
    )
    .join("");
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">`,
    `<rect width="512" height="512"${rounded ? ' rx="113"' : ""} fill="#101513"/>`,
    `<g transform="translate(${off} ${off}) scale(${scale})" fill="#64D8AE">${modules}</g>`,
    `</svg>`,
  ].join("");
}

const targets = [
  ["icon-192.png", iconSvg({}), 192],
  ["icon-512.png", iconSvg({}), 512],
  ["icon-512-maskable.png", iconSvg({ rounded: false, glyph: 0.8 }), 512],
  ["icon-180.png", iconSvg({}), 180],
];

await mkdir(outDir, { recursive: true });
for (const [name, svg, size] of targets) {
  await sharp(Buffer.from(svg)).resize(size, size).png().toFile(join(outDir, name));
  console.log(`generado ${name}`);
}
