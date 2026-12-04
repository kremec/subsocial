import { type IconName } from "@/components/ui/icon";
import { type FeedMedia } from "@/types/feed-media";
import { type FeedPage } from "@/types/feed-page";
import { type FeedRequest } from "@/types/feed-request";
import { type PlatformId } from "@/types/platform-id";
import { type VideoResolution } from "@/types/video-resolution";

export interface PlatformDefinition {
  id: PlatformId;
  resolveVideo?: (
    sourceId: string,
    signal: AbortSignal,
  ) => Promise<VideoResolution>;
  resolveAlbum?: (
    request: FeedRequest,
    token: string,
  ) => Promise<ReadonlyMap<string, FeedMedia>>;
  feed: (request: FeedRequest) => AsyncGenerator<FeedPage>;
  icon: IconName;
  label: string;
  color: string;
  startUrl: string;
  androidPackage: string | null;
  androidAppUrl: string;
  appScheme: string;
  loginUrl: string;
  dataDomains: string[];
  sessionCookieGroups: readonly (readonly string[])[];
}
