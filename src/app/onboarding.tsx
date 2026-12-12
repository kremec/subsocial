import { type FC } from "react";

import { useCanGoBack, useLocalSearchParams } from "expo-router";

import { platforms } from "@/platforms/platforms";
import { BrowserScreen } from "@/screens/browser/browser-screen";
import { OnboardingScreen } from "@/screens/onboarding/onboarding-screen";

const OnboardingRoute: FC = () => {
  const { platform, action } = useLocalSearchParams();
  const canGoBack = useCanGoBack();
  const connection = platforms.find((item) => item.id === platform);

  if (connection && canGoBack) {
    return (
      <BrowserScreen
        platform={connection}
        initialUrl={
          action === "manage" ? connection.startUrl : connection.loginUrl
        }
      />
    );
  }

  return <OnboardingScreen />;
};

export default OnboardingRoute;
