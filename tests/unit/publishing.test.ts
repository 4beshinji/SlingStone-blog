import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { CollectionEntry } from "astro:content";
import { isPublishedPost } from "../../src/utils/postFilter";
import getSortedPosts from "../../src/utils/getSortedPosts";

const boundary = new Date("2026-08-31T00:00:00.000Z");

function post(
  id: string,
  pubDatetime: Date,
  options: { draft?: boolean; modDatetime?: Date } = {}
): CollectionEntry<"blog"> {
  return {
    id,
    collection: "blog",
    filePath: `src/data/blog/${id}.md`,
    data: {
      title: id,
      author: "Shinji",
      description: id,
      featured: false,
      draft: options.draft ?? false,
      tags: ["test"],
      pubDatetime,
      modDatetime: options.modDatetime,
    },
  } as CollectionEntry<"blog">;
}

describe("isPublishedPost", () => {
  it("always excludes drafts", () => {
    assert.equal(
      isPublishedPost(post("draft", new Date(0), { draft: true }), boundary),
      false
    );
  });

  it("excludes a future non-draft post", () => {
    assert.equal(
      isPublishedPost(post("future", new Date(boundary.getTime() + 1)), boundary),
      false
    );
  });

  it("switches at the exact publication boundary", () => {
    const candidate = post("boundary", boundary);
    assert.equal(
      isPublishedPost(candidate, new Date(boundary.getTime() - 1)),
      false
    );
    assert.equal(isPublishedPost(candidate, boundary), true);
  });

  it("does not use modDatetime for publication eligibility", () => {
    const candidate = post("modified", new Date(boundary.getTime() + 1), {
      modDatetime: new Date(0),
    });
    assert.equal(isPublishedPost(candidate, boundary), false);
  });
});

describe("getSortedPosts", () => {
  it("keeps unpublished posts out of navigation collections", () => {
    const published = post("published", new Date(boundary.getTime() - 1));
    const draft = post("draft", new Date(0), { draft: true });
    const future = post("future", new Date(boundary.getTime() + 1));
    assert.deepEqual(getSortedPosts([draft, future, published], boundary), [
      published,
    ]);
  });
});
