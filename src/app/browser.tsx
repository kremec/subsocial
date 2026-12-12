import { type FC } from "react";

import { useLocalSearchParams } from "expo-router";

import { getPlatform } from "@/platforms/platforms";
import { BrowserScreen } from "@/screens/browser/browser-screen";
import { type PlatformId } from "@/types/platform-id";

const BrowserRoute: FC = () => {
  const { platform, url } = useLocalSearchParams<{
    platform: PlatformId;
    url?: string;
  }>();

  return <BrowserScreen platform={getPlatform(platform)} initialUrl={url} />;
};

export default BrowserRoute;
