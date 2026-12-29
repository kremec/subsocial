import { useMemo } from "react";

import type { FeedItem } from "@/types/feed-item";
import type { FeedPost } from "@/types/feed-post";

// Hermes can skip the Unicode lookup for word characters, which never include marks.
const combiningMarks = /(?!\w)\p{Mark}/gu;
const normalize = (text: string) =>
  text.toLowerCase().normalize("NFD").replace(combiningMarks, "");
const postText = (post: FeedPost): string =>
  [
    post.title,
    post.text,
    post.authorName,
    post.authorHandle,
    post.context,
    post.attachment?.title,
    post.attachment?.description,
    post.attachment?.startsAtText,
    post.quote && postText(post.quote),
  ].join(" ");
const searchText = (item: FeedItem) =>
  [item.platform, ...item.rows.map((row) => postText(row.post))].join(" ");

export function useFeedSearch(items: FeedItem[], query = "") {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  const source = terms.length ? items : undefined;
  const index = useMemo(
    () => source?.map((item) => ({ item, text: normalize(searchText(item)) })),
    [source],
  );
  if (!index) return items;

  return index
    .filter(({ text }) => terms.every((term) => text.includes(term)))
    .map(({ item }) => item);
}
