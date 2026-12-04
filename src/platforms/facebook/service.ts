import { z } from "zod";

import { aspectRatio } from "@/platforms/aspect-ratio";
import {
  facebookFeedPresentationFlags,
  facebookPlatform,
} from "@/platforms/facebook/config";
import { edgeSchema } from "@/platforms/facebook/schemas/edge-schema";
import { feedSchema } from "@/platforms/facebook/schemas/feed-schema";
import { mediaSchema } from "@/platforms/facebook/schemas/media-schema";
import { pageInfoSchema } from "@/platforms/facebook/schemas/page-info-schema";
import { partSchema } from "@/platforms/facebook/schemas/part-schema";
import { type FacebookStory } from "@/platforms/facebook/schemas/story-schema";
import { asObject, nestedObjects, asString } from "@/platforms/json";
import { paginateFeed } from "@/platforms/paginate-feed";
import { readBootstrap } from "@/platforms/read-bootstrap";
import { t } from "@/translation/use-translation";
import { type ExtractedItem } from "@/types/extracted-item";
import { FeedAccessError } from "@/types/feed-access-error";
import {
  feedAttachmentSchema,
  FeedAttachmentType,
} from "@/types/feed-attachment";
import { FeedError } from "@/types/feed-error";
import {
  type FeedMedia,
  feedMediaSchema,
  FeedMediaType,
} from "@/types/feed-media";
import { type FeedPage } from "@/types/feed-page";
import { type FeedPost } from "@/types/feed-post";
import { type FeedRequest } from "@/types/feed-request";

// Best quality first. Fields may sit on the video or its legacy delivery data.
const playbackKeys = [
  "browser_native_hd_url",
  "playable_url_quality_hd",
  "browser_native_sd_url",
  "playable_url",
] as const;

const isFacebook = (url: URL) => /(^|\.)facebook\.com$/.test(url.hostname);

function mediaFor(entries: Iterable<unknown>) {
  const media = new Map<string, FeedMedia>();
  for (const entry of entries) {
    const parsed = mediaSchema.safeParse(entry);
    if (!parsed.success) continue;
    const data = parsed.data;
    const video = data.__typename === "Video";
    const image =
      data.image ||
      data.photo_image ||
      data.preferred_thumbnail?.image ||
      data.preferred_thumbnail;
    const poster = image?.uri || "";
    const playable =
      playbackKeys
        .map((key) => data.videoDeliveryLegacyFields?.[key] || data[key])
        .find(Boolean) || "";
    const candidateUrl = video ? playable || poster : poster;
    const id = data.id || candidateUrl;
    const previous = media.get(id);
    const url = previous?.playable
      ? previous.url
      : candidateUrl || previous?.url;
    if (!url) continue;
    media.set(id, {
      type: video ? FeedMediaType.VIDEO : FeedMediaType.IMAGE,
      url,
      aspectRatio:
        (video &&
          (data.aspect_ratio || aspectRatio(data.width, data.height))) ||
        previous?.aspectRatio ||
        aspectRatio(image?.width, image?.height),
      ...(video
        ? {
            posterUrl: poster || previous?.posterUrl,
            playable: !!(playable || previous?.playable),
          }
        : {}),
    });
  }
  return media;
}

function attachmentFor(attachments: unknown) {
  for (const entry of nestedObjects(attachments)) {
    const media = asObject(entry.media);
    const event = asObject(entry.target);
    const link = asObject(
      entry,
      "story_attachment_link_renderer",
      "attachment",
    );
    const rawUrl =
      asString(media.external_url) ||
      asString(asObject(link.web_link).url) ||
      asString(link.url) ||
      asString(entry.url) ||
      asString(event.url);
    if (!rawUrl) continue;
    let url: URL;
    try {
      url = new URL(rawUrl);
      // Unwrap Facebook's outbound link redirect.
      if (isFacebook(url) && url.pathname === "/l.php")
        url = new URL(url.searchParams.get("u") || rawUrl);
    } catch {
      continue;
    }
    const isEvent =
      event.__typename === "Event" ||
      (isFacebook(url) && /^\/events\/\d+/.test(url.pathname));
    const title =
      asString(asObject(entry.title_with_entities).text) ||
      asString(asObject(entry.title).text) ||
      asString(entry.title) ||
      (isEvent ? asString(event.name) : "");
    if (!isEvent && media.__typename !== "ExternalUrl" && isFacebook(url))
      continue;
    const parsed = feedAttachmentSchema.safeParse({
      type: isEvent ? FeedAttachmentType.EVENT : FeedAttachmentType.LINK,
      title,
      url: url.href,
      description: asString(asObject(entry.description).text) || undefined,
      startsAtText: isEvent
        ? asString(event.capitalized_day_time_sentence) || undefined
        : undefined,
    });
    if (!parsed.success) continue;
    const image = asObject(
      media.flexible_height_share_image ||
        media.large_share_image ||
        media.image,
    );
    const preview = feedMediaSchema.safeParse({
      type: FeedMediaType.IMAGE,
      url: image.uri,
      aspectRatio: aspectRatio(Number(image.width), Number(image.height)),
    });
    return {
      attachment: parsed.data,
      image: preview.success ? preview.data : undefined,
    };
  }
}

type LoadAlbum = (
  token: string,
) => Promise<ReadonlyMap<string, FeedMedia> | undefined>;

async function postFor(
  node: FacebookStory,
  loadAlbum: LoadAlbum,
): Promise<FeedPost | undefined> {
  const sections = node.comet_sections;
  const content = sections?.content?.story;
  const url =
    sections?.timestamp?.story?.url ||
    node.permalink_url ||
    node.wwwURL ||
    node.url;
  if (!url) return undefined;
  const permalink = new URL(url);
  for (const key of [...permalink.searchParams.keys()]) {
    if (key.startsWith("__cft__") || ["__tn__", "mibextid"].includes(key))
      permalink.searchParams.delete(key);
  }
  const sourceId =
    node.post_id ||
    permalink.pathname.match(
      /\/(?:posts|permalink|share\/p|videos|reel)\/([^/?#]+)/,
    )?.[1] ||
    permalink.searchParams.get("story_fbid") ||
    undefined;
  const context = sections?.context_layout?.story;
  const contextGroup = [...nestedObjects(context)].find(
    (entry) => entry.__typename === "Group" && asString(entry.name),
  );
  const authorName =
    (node.to?.__typename === "Group" ? node.to.name : undefined) ||
    content?.target_group?.name ||
    node.target_group?.name ||
    node.feedback?.associated_group?.name ||
    asString(contextGroup?.name) ||
    node.actors?.[0]?.name ||
    content?.actors?.[0]?.name ||
    undefined;
  const attached = content?.attached_story || node.attached_story;
  const attachments = [content?.attachments, node.attachments];
  const preview = attachmentFor(attachments);
  const mediaById = mediaFor(
    nestedObjects([
      attachments,
      content?.short_form_video_context,
      node.short_form_video_context,
    ]),
  );
  for (const attachment of nestedObjects(attachments)) {
    const token = asString(attachment.mediaset_token);
    const { count, nodes } = asObject(attachment.all_subattachments);
    if (
      token &&
      mediaById.size &&
      typeof count === "number" &&
      count > (Array.isArray(nodes) ? nodes.length : mediaById.size)
    ) {
      const album = await loadAlbum(token);
      if (album)
        for (const [id, item] of album)
          if (!mediaById.has(id)) mediaById.set(id, item);
      break;
    }
  }
  const media = [...mediaById.values()];
  if (preview?.image && !media.some((item) => item.url === preview.image?.url))
    media.push(preview.image);
  return {
    sourceId,
    url: permalink.href,
    androidUrl: node.id ? `fb://native_post/${node.id}` : undefined,
    publishedAt: node.creation_time ? node.creation_time * 1000 : undefined,
    authorName,
    text: content?.message?.text || node.message?.text || undefined,
    media,
    attachment: preview?.attachment,
    quote: attached ? await postFor(attached, loadAlbum) : undefined,
  };
}

function applyPatch(
  value: unknown,
  path: (string | number)[],
  patch: unknown,
): unknown {
  if (!path.length) {
    if (patch && typeof patch === "object" && !Array.isArray(patch))
      return { ...asObject(value), ...patch };
    return patch;
  }
  const [key, ...rest] = path;
  if (typeof key === "number") {
    const result = Array.isArray(value) ? value : [];
    result[key] = applyPatch(result[key], rest, patch);
    return result;
  }
  const result = asObject(value);
  return { ...result, [key]: applyPatch(result[key], rest, patch) };
}

function readFacebookResponse(response: string) {
  // Facebook can stream a response as patches into one JSON tree.
  let data: unknown = {};
  for (const line of response.trim().split("\n")) {
    const part = partSchema.parse(JSON.parse(line));
    if (part.errors?.length) throw new FeedError(t("facebookFeedFailed"));
    if (part.data !== undefined)
      data = applyPatch(data, part.path || [], part.data);
  }
  return data;
}

async function parseFacebookFeed(data: unknown, loadAlbum: LoadAlbum) {
  const feed = feedSchema.safeParse(asObject(data, "viewer").news_feed);
  if (!feed.success) throw new FeedError(t("facebookFeedIncomplete"));
  const items: ExtractedItem[] = [];
  for (const rawEdge of feed.data.edges || []) {
    if (!rawEdge) continue;
    const edge = edgeSchema.parse(rawEdge);
    const node = edge.node;
    if (
      edge.category !== "ORGANIC" ||
      node.__typename !== "Story" ||
      node.sponsored_data
    )
      continue;
    const context = asObject(node.comet_sections?.context_layout?.story);
    if (context.unconnected_waist_data) continue;
    const post = await postFor(node, loadAlbum);
    if (!post?.sourceId || !post.publishedAt) continue;
    items.push({ ...post, sourceId: post.sourceId, media: post.media || [] });
  }
  return {
    items,
    cursor: feed.data.page_info.end_cursor || "",
    end: !feed.data.page_info.has_next_page,
  };
}

async function facebookQuery(
  request: FeedRequest,
  token: string,
  name: string,
  docId: string,
  variables: Record<string, unknown>,
) {
  const response = await request.fetch(
    "https://www.facebook.com/api/graphql/",
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        fb_dtsg: token,
        fb_api_req_friendly_name: name,
        variables: JSON.stringify(variables),
        doc_id: docId,
        server_timestamps: "true",
      }).toString(),
    },
  );
  return readFacebookResponse(await response.text());
}

const relayFlags = (names: string[]) =>
  Object.fromEntries(
    names.map((name) => [`__relay_internal__pv__${name}relayprovider`, false]),
  );

const albumPageFlags = relayFlags([
  "GHLShouldChangeSponsoredDataFieldName",
  "ShowWorkplaceAgentAttribution",
]);

const albumMediaSchema = z.object({
  edges: z.array(z.object({ node: z.unknown() }).nullish()),
  page_info: pageInfoSchema,
});

async function fetchFacebookAlbum(
  request: FeedRequest,
  token: string,
  albumToken: string,
) {
  const data = await facebookQuery(
    request,
    token,
    "CometPhotoAlbumQuery",
    "30282495208004781",
    {
      feedbackSource: 65,
      feedLocation: "PERMALINK",
      focusCommentID: null,
      mediasetToken: albumToken,
      privacySelectorRenderLocation: "COMET_STREAM",
      renderLocation: "permalink",
      scale: 1,
      useDefaultActor: false,
      ...albumPageFlags,
      ...relayFlags([
        "TestPilotShouldIncludeDemoAdUseCase",
        "CometUFIShareActionMigration",
        "IsWorkUser",
        "CometUFICommentAvatarStickerAnimatedImage",
        "CometUFICommentActionLinksRewriteEnabled",
        "CometUFICommentActionLinkStableIDs",
        "CometUFIReactionsEnableShortName",
        "CometUFISingleLineUFI",
      ]),
      __relay_internal__pv__CometUFICommentAutoTranslationTyperelayprovider:
        "ORIGINAL",
    },
  );
  const album = asObject(data, "album");
  const id = asString(album.id);
  let page = albumMediaSchema.parse(album.media);
  const nodes = page.edges.map((edge) => edge?.node);
  const cursors = new Set<string>();
  while (page.page_info.has_next_page) {
    const cursor = page.page_info.end_cursor;
    if (!id || !cursor || cursors.has(cursor))
      throw new FeedError(
        t("feedDidNotAdvance", { platform: t("platformFacebook") }),
      );
    cursors.add(cursor);
    const data = await facebookQuery(
      request,
      token,
      "CometAlbumPhotoCollagePaginationQuery",
      "29268016879508010",
      {
        count: 24,
        cursor,
        id,
        renderLocation: "permalink",
        scale: 1,
        ...albumPageFlags,
      },
    );
    page = albumMediaSchema.parse(asObject(data, "node").media);
    nodes.push(...page.edges.map((edge) => edge?.node));
  }
  const media = mediaFor(nodes);
  for (const [id, item] of media) {
    const parsed = feedMediaSchema.safeParse(item);
    if (parsed.success) media.set(id, parsed.data);
    else media.delete(id);
  }
  return media;
}

async function loadFacebookToken(request: FeedRequest) {
  const html = await (await request.fetch(facebookPlatform.startUrl)).text();
  if (/<form[^>]+action=["'][^"']*\/(?:login|checkpoint)/i.test(html))
    throw new FeedAccessError(t("facebookCheckLogin"));
  const marker = [
    "wlct.init(",
    '["DTSGInitData",[],',
    '["DTSGInitialData",[],',
  ].find((value) => html.includes(value));
  if (!marker)
    throw new FeedError(
      t("platformConfigurationUnavailable", {
        platform: t("platformFacebook"),
      }),
    );
  const config = asObject(
    readBootstrap(html.slice(html.lastIndexOf(marker)), marker),
  );
  return z
    .string()
    .min(1)
    .parse(marker === "wlct.init(" ? config.dtsg : config.token);
}

export async function* facebookFeed(
  request: FeedRequest,
): AsyncGenerator<FeedPage> {
  const token = await loadFacebookToken(request);
  const albums = new Map<string, ReturnType<LoadAlbum>>();
  const loadAlbum: LoadAlbum = (albumToken) => {
    const existing = albums.get(albumToken);
    if (existing) return existing;
    const pending = fetchFacebookAlbum(request, token, albumToken).catch(
      (error) => {
        request.signal.throwIfAborted();
        if (
          error instanceof FeedAccessError ||
          (error instanceof FeedError && error.status === 429)
        )
          throw error;
        // An unavailable album should not hide the rest of the feed.
        return undefined;
      },
    );
    albums.set(albumToken, pending);
    return pending;
  };
  const variables: Record<string, unknown> = {
    RELAY_INCREMENTAL_DELIVERY: true,
    connectionClass: "EXCELLENT",
    feedbackSource: 1,
    feedInitialFetchSize: 5,
    feedLocation: "NEWSFEED",
    feedStyle: "MOST_RECENT_FEED_DEFAULT",
    orderby: ["MOST_RECENT"],
    privacySelectorRenderLocation: "COMET_STREAM",
    recentVPVs: [],
    refreshMode: "COLD_START",
    renderLocation: "homepage_stream",
    scale: 1,
    shouldChangeBRSLabelFieldName: false,
    shouldObfuscateCategoryField: false,
    shouldUseBRSLabelFieldNameV1: false,
    shouldUseBRSLabelFieldNameV2: false,
    useDefaultActor: false,
    __relay_internal__pv__CometUFICommentAutoTranslationTyperelayprovider:
      "ORIGINAL",
    __relay_internal__pv__GroupsCometGYSJFeedItemHeightrelayprovider: 150,
    ...relayFlags(facebookFeedPresentationFlags),
  };
  yield* paginateFeed(request, t("platformFacebook"), async (cursor) => {
    if (cursor) variables.feedEndCursor = cursor;
    const data = await facebookQuery(
      request,
      token,
      "CometModernHomeFeedQuery",
      "28176044945385264",
      variables,
    );
    return parseFacebookFeed(data, loadAlbum);
  });
}
