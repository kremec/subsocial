import { Linking, Platform } from "react-native";

import { requireNativeModule } from "expo";
import { router } from "expo-router";

import { getPlatform } from "@/platforms/platforms";
import { PlatformId } from "@/types/platform-id";

interface PostLauncherModule {
  openPost: (
    url: string,
    packageName: string | null,
    androidUrl: string | null,
  ) => Promise<boolean>;
}

const postLauncher = requireNativeModule<PostLauncherModule>("PostLauncher");

export function openBrowser(platform: PlatformId, url?: string) {
  router.push({ pathname: "/browser", params: { platform, url } });
}

function getPlatformAppUrl(id: PlatformId) {
  const platform = getPlatform(id);
  return Platform.OS === "ios"
    ? `${platform.appScheme}://`
    : platform.androidAppUrl;
}

export function canOpenPlatformApp(id: PlatformId) {
  return Linking.canOpenURL(getPlatformAppUrl(id)).catch(() => false);
}

export function openPlatformApp(id: PlatformId) {
  return Linking.openURL(getPlatformAppUrl(id));
}

export async function openPost(
  id: PlatformId,
  url: string,
  androidUrl?: string,
) {
  // X for Android opens /photo in the conversation even for text posts, bypassing For You.
  if (id === PlatformId.X) androidUrl = `${url}/photo`;

  const opened = await postLauncher
    .openPost(url, getPlatform(id).androidPackage, androidUrl ?? null)
    .catch(() => false);
  if (!opened) openBrowser(id, url);
}
