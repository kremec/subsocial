import { type ExtractedPost } from "@/types/extracted-post";

export interface FeedHistory {
  dates: Map<string, number>;
  pendingItems: ExtractedPost[];
}

export interface FeedRequest extends FeedHistory {
  fetch: (url: string, init?: RequestInit) => Promise<Response>;
  signal: AbortSignal;
  cookies: Record<string, string>;
}
