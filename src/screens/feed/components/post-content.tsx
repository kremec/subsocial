import { type FC } from "react";
import { Pressable, View } from "react-native";

import { useRecyclingState } from "@legendapp/list/react-native";

import { Typography } from "@/components/ui/typography";
import { loadFacebookAlbum } from "@/platforms/facebook/album";
import { openPost } from "@/platforms/open-post";
import { FeedMediaCarousel } from "@/screens/feed/components/feed-media-carousel";
import { PostAttachment } from "@/screens/feed/components/post-attachment";
import { PostHeader } from "@/screens/feed/components/post-header";
import { useTheme } from "@/theme/use-theme";
import { t } from "@/translation/use-translation";
import { type FeedPost } from "@/types/feed-post";
import { PlatformId } from "@/types/platform-id";
import { PostVariant } from "@/types/post-variant";

interface PostContentProps {
  post: FeedPost;
  platform: PlatformId;
  variant: PostVariant;
}

export const PostContent: FC<PostContentProps> = (props) => {
  const { post, platform, variant } = props;
  const theme = useTheme();
  const [expanded, setExpanded] = useRecyclingState(false);
  const feed = variant === PostVariant.FEED;
  const quote = variant === PostVariant.QUOTE;
  const paddingHorizontal = feed ? theme.spacing.lg : 0;
  const openPostUrl = () => void openPost(platform, post.url, post.androidUrl);
  const { facebookAlbum, media } = post;
  const loadMedia =
    platform === PlatformId.FACEBOOK && facebookAlbum && media
      ? (signal: AbortSignal) => loadFacebookAlbum(facebookAlbum, media, signal)
      : undefined;
  const characters = Array.from(post.text || "");
  const longText = characters.length > 280;
  const text =
    longText && !expanded
      ? `${characters.slice(0, 280).join("").trimEnd()}…`
      : post.text;

  return (
    <Pressable
      needsOffscreenAlphaCompositing
      onPress={(event) => {
        event.stopPropagation();
        openPostUrl();
      }}
      style={({ pressed }) => [
        quote && {
          marginTop: theme.spacing.md,
          padding: theme.spacing.md,
          borderWidth: 1,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.md,
        },
        { opacity: pressed ? 0.65 : 1 },
      ]}
    >
      <View
        style={{
          paddingHorizontal,
          marginBottom: theme.spacing.sm,
        }}
      >
        <PostHeader platform={platform} post={post} variant={variant} />
      </View>
      {!!post.title && variant !== PostVariant.THREAD && (
        <View
          style={{
            paddingHorizontal,
            marginBottom: feed && post.media?.length ? theme.spacing.md : 0,
          }}
        >
          <Typography variant={quote ? "bodySmall" : "titleSmallRegular"}>
            {post.title}
          </Typography>
        </View>
      )}
      <View style={{ flexDirection: feed ? "column-reverse" : "column" }}>
        {!!post.text && (
          <View
            style={{
              paddingHorizontal,
              marginTop: feed && post.media?.length ? theme.spacing.md : 0,
            }}
          >
            <Typography variant={quote ? "bodySmall" : "body"}>
              {text}
            </Typography>
            {longText && (
              <Typography
                variant={quote ? "bodySmall" : "body"}
                color={theme.colors.textSecondary}
                onPress={(event) => {
                  event.stopPropagation();
                  setExpanded(!expanded);
                }}
                style={{ paddingVertical: theme.spacing.xs }}
              >
                {expanded ? t("feedShowLess") : t("feedShowMore")}
              </Typography>
            )}
          </View>
        )}
        {!!post.media?.length && (
          <Pressable
            onPress={(event) => event.stopPropagation()}
            style={{ marginTop: feed ? 0 : theme.spacing.sm }}
          >
            <FeedMediaCarousel
              key={post.url}
              postUrl={post.url}
              platform={platform}
              androidUrl={post.androidUrl}
              sourceId={post.sourceId}
              media={post.media}
              loadMedia={loadMedia}
              onPress={openPostUrl}
            />
          </Pressable>
        )}
      </View>
      {!!post.attachment && (
        <View
          style={{
            paddingHorizontal,
            marginTop: post.media?.length || post.text ? theme.spacing.md : 0,
          }}
        >
          <PostAttachment attachment={post.attachment} compact={quote} />
        </View>
      )}
      {!!post.quote && (
        <View style={{ paddingHorizontal }}>
          <PostContent
            key={post.quote.url}
            post={post.quote}
            platform={platform}
            variant={PostVariant.QUOTE}
          />
        </View>
      )}
    </Pressable>
  );
};
