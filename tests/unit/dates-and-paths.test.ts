import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getArchiveDateParts } from "../../src/utils/archiveDate";
import { getPath } from "../../src/utils/getPath";
import { slugifyAll, slugifyStr } from "../../src/utils/slugify";
import { serializeJsonLd } from "../../src/utils/structuredData";

describe("archive dates", () => {
  it("groups dates by Asia/Tokyo rather than UTC", () => {
    assert.deepEqual(
      getArchiveDateParts(new Date("2026-01-31T15:30:00.000Z")),
      { year: 2026, month: 2 }
    );
  });
});

describe("structured data", () => {
  it("cannot break out of its script element", () => {
    const serialized = serializeJsonLd({ title: "</script><script>alert(1)" });
    assert.doesNotMatch(serialized, /</);
    assert.deepEqual(JSON.parse(serialized), {
      title: "</script><script>alert(1)",
    });
  });
});

describe("paths and tag slugs", () => {
  it("preserves the established nested post URL shape", () => {
    assert.equal(
      getPath("SOMS/AI_chang", "src/data/blog/SOMS/AI_chang.md"),
      "/posts/soms/AI_chang"
    );
  });

  it("normalizes tag names deterministically", () => {
    assert.equal(slugifyStr("Machine Learning"), "machine-learning");
    assert.deepEqual(slugifyAll(["PWS_CUP", "機械 学習"]), [
      "pws-cup",
      "機械-学習",
    ]);
  });
});
