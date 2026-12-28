import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import { extname, join, relative, resolve } from "node:path";
import { describe, it } from "node:test";
import sharp from "sharp";

const dist = resolve("dist");
const canonicalOrigin = "https://4beshinji.com";

async function filesBelow(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  return (
    await Promise.all(
      entries.map(entry => {
        const path = join(directory, entry.name);
        return entry.isDirectory() ? filesBelow(path) : [path];
      })
    )
  ).flat();
}

const files = await filesBelow(dist);
const htmlFiles = files.filter(file => extname(file) === ".html");

function localTargetExists(url, sourceFile) {
  if (
    url.startsWith("#") ||
    url.startsWith("mailto:") ||
    url.startsWith("tel:") ||
    url.startsWith("data:") ||
    url.startsWith("javascript:")
  ) {
    return true;
  }

  const parsed = new URL(url, `${canonicalOrigin}/${relative(dist, sourceFile)}`);
  if (parsed.origin !== canonicalOrigin) return true;
  const pathname = decodeURIComponent(parsed.pathname);
  const assetPath = resolve(dist, `.${pathname}`);
  return (
    existsSync(assetPath) ||
    existsSync(join(assetPath, "index.html")) ||
    existsSync(`${assetPath}.html`)
  );
}

describe("generated site", () => {
  it("uses the canonical identity and valid structured data", async () => {
    for (const file of htmlFiles) {
      const html = await readFile(file, "utf8");
      assert.match(html, /<html[^>]+lang="ja"/);
      assert.doesNotMatch(html, /pages\.dev|satnaing\.dev|"undefined"/);

      const canonical = html.match(/<link rel="canonical" href="([^"]+)"/);
      assert.ok(canonical, `missing canonical: ${relative(dist, file)}`);
      assert.equal(new URL(canonical[1]).origin, canonicalOrigin);

      const jsonLd = [
        ...html.matchAll(
          /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g
        ),
      ];
      for (const match of jsonLd) assert.doesNotThrow(() => JSON.parse(match[1]));

      const isArticle = html.includes('id="article"');
      if (isArticle) assert.match(html, /"@type":"BlogPosting"/);
      else assert.doesNotMatch(html, /"@type":"BlogPosting"/);
    }
  });

  it("has no broken internal links or images", async () => {
    for (const file of htmlFiles) {
      const html = await readFile(file, "utf8");
      const references = [
        ...html.matchAll(/(?:href|src)="([^"]+)"/g),
      ].map(match => match[1]);
      for (const reference of references) {
        assert.ok(
          localTargetExists(reference, file),
          `${relative(dist, file)} -> ${reference}`
        );
      }
    }
  });

  it("publishes RSS, robots, sitemap, search, and OG images", async () => {
    for (const path of [
      "rss.xml",
      "robots.txt",
      "sitemap-index.xml",
      "search/index.html",
      "pagefind/pagefind.js",
      "og.png",
    ]) {
      assert.ok(existsSync(join(dist, path)), `missing ${path}`);
    }

    const outputs = await Promise.all(
      files
        .filter(file => [".html", ".xml", ".txt"].includes(extname(file)))
        .map(file => readFile(file, "utf8"))
    );
    const output = outputs.join("\n");
    assert.doesNotMatch(output, /pages\.dev|satnaing\.dev/);
    assert.doesNotMatch(output, /\/posts\/(?:osint\/swimmer\/writeup|soms\/AI_chang2)/i);
    assert.match(await readFile(join(dist, "robots.txt"), "utf8"), /https:\/\/4beshinji\.com\/sitemap-index\.xml/);
  });

  // A missing glyph or a wrong stacking order still yields a valid PNG, so look
  // for dark text pixels where the site title, description, and hostname sit.
  it("renders readable Latin and Japanese text in the site OG image", async () => {
    const image = join(dist, "og.png");
    const { width, height } = await sharp(image).metadata();
    assert.deepEqual({ width, height }, { width: 1200, height: 630 });

    for (const [label, region] of Object.entries({
      title: { left: 330, top: 215, width: 540, height: 90 },
      description: { left: 160, top: 335, width: 870, height: 45 },
      hostname: { left: 860, top: 485, width: 215, height: 45 },
    })) {
      const pixels = await sharp(image)
        .extract(region)
        .greyscale()
        .raw()
        .toBuffer();
      const dark = pixels.filter(value => value < 64).length;
      assert.ok(dark / pixels.length > 0.02, `${label} text is not visible`);
    }
  });
});
