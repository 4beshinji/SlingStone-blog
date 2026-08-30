import type { CollectionEntry } from "astro:content";

export const BUILD_TIME = new Date();

type PublishablePost = Pick<CollectionEntry<"blog">, "data">;

/** A post becomes public at its exact publication instant. */
export const isPublishedPost = (
  { data }: PublishablePost,
  now: Date = BUILD_TIME
) => !data.draft && data.pubDatetime.getTime() <= now.getTime();

export default isPublishedPost;
