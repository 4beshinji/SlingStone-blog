import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

// Fontsource 6 ships Latin glyphs only in the `latin` subset. Satori falls back
// to the next font in this list for characters the previous one lacks.
const fontFiles = [
  {
    name: "Noto Sans JP Latin",
    file: "noto-sans-jp-latin-400-normal.woff2",
    weight: 400,
    style: "normal",
  },
  {
    name: "Noto Sans JP Latin",
    file: "noto-sans-jp-latin-700-normal.woff2",
    weight: 700,
    style: "normal",
  },
  {
    name: "Noto Sans JP",
    file: "noto-sans-jp-japanese-400-normal.woff2",
    weight: 400,
    style: "normal",
  },
  {
    name: "Noto Sans JP",
    file: "noto-sans-jp-japanese-700-normal.woff2",
    weight: 700,
    style: "normal",
  },
] as const;

export interface OgFont {
  name: string;
  data: ArrayBuffer;
  weight: 400 | 700;
  style: "normal";
}

function toArrayBuffer(buffer: Buffer): ArrayBuffer {
  return buffer.buffer.slice(
    buffer.byteOffset,
    buffer.byteOffset + buffer.byteLength
  ) as ArrayBuffer;
}

const fontPromise: Promise<OgFont[]> = Promise.all(
  fontFiles.map(async ({ name, file, weight, style }) => {
    const path = require.resolve(`@fontsource/noto-sans-jp/files/${file}`);
    const data = toArrayBuffer(await readFile(path));
    return { name, data, weight, style };
  })
);

/** Load the repository-locked OFL fonts once per build process. */
export default function loadLocalFonts(): Promise<OgFont[]> {
  return fontPromise;
}
