import { Resvg } from "@resvg/resvg-js";
import { type CollectionEntry } from "astro:content";
import postOgImage from "./og-templates/post";
import siteOgImage from "./og-templates/site";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import sharp from "sharp";

function svgBufferToPngBuffer(svg: string) {
  const resvg = new Resvg(svg);
  const pngData = resvg.render();
  return pngData.asPng();
}

export async function generateOgImageForPost(post: CollectionEntry<"blog">) {
  try {
    const svg = await postOgImage(post);
    return svgBufferToPngBuffer(svg);
  } catch (error) {
    process.emitWarning(
      `OG image generation failed for ${post.id}: ${String(error)}`
    );
    return getFallbackPng();
  }
}

export async function generateOgImageForSite() {
  try {
    const svg = await siteOgImage();
    return svgBufferToPngBuffer(svg);
  } catch (error) {
    process.emitWarning(`Site OG image generation failed: ${String(error)}`);
    return getFallbackPng();
  }
}

let fallbackPng: Promise<Buffer> | undefined;

function getFallbackPng() {
  fallbackPng ??= readFile(resolve("public/astropaper-og.jpg")).then(image =>
    sharp(image).png().toBuffer()
  );
  return fallbackPng;
}
