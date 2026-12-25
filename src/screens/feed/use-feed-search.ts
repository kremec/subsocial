import { useMemo } from "react";

import type { FeedItem } from "@/types/feed-item";
import type { FeedPost } from "@/types/feed-post";

const normalize = (text: string) =>
  text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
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
const searchText = ({ platform, rows }: FeedItem) =>
  [platform, ...rows.map(({ post }) => postText(post))].join(" ");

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
