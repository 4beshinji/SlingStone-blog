import type { CollectionEntry } from "astro:content";
import { BUILD_TIME, isPublishedPost } from "./postFilter";

const getSortedPosts = (
  posts: CollectionEntry<"blog">[],
  now: Date = BUILD_TIME
) => {
  return posts
    .filter(post => isPublishedPost(post, now))
    .sort(
      (a, b) =>
        Math.floor(
          new Date(b.data.modDatetime ?? b.data.pubDatetime).getTime() / 1000
        ) -
        Math.floor(
          new Date(a.data.modDatetime ?? a.data.pubDatetime).getTime() / 1000
        )
    );
};

export default getSortedPosts;
