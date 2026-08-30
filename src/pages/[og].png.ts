import type { APIRoute, GetStaticPaths } from "astro";
import { SITE } from "@/config";
import { generateOgImageForSite } from "@/utils/generateOgImages";

export const getStaticPaths = (() =>
  SITE.dynamicOgImage
    ? [{ params: { og: "og" } }]
    : []) satisfies GetStaticPaths;

export const GET: APIRoute = async () => {
  const buffer = await generateOgImageForSite();
  return new Response(new Uint8Array(buffer), {
    headers: { "Content-Type": "image/png" },
  });
};
