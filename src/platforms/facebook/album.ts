import { facebookAlbumMedia } from "@/platforms/facebook/service";
import { createFeedRequest } from "@/platforms/platform-feed";
import { getPlatform } from "@/platforms/platforms";
import { type FeedMedia, feedMediaListSchema } from "@/types/feed-media";
import { type FeedPost } from "@/types/feed-post";
import { PlatformId } from "@/types/platform-id";

export async function loadFacebookAlbum(
  album: NonNullable<FeedPost["facebookAlbum"]>,
  previews: FeedMedia[],
  signal: AbortSignal,
) {
  const request = await createFeedRequest(
    getPlatform(PlatformId.FACEBOOK),
    signal,
  );
  const media = await facebookAlbumMedia(request, album.token);
  for (const id of album.previewIds) media.delete(id);
  return [...previews, ...feedMediaListSchema.parse([...media.values()])];
}
