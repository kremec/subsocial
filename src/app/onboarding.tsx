import { type FC } from "react";

import { useLocalSearchParams, useRoute } from "expo-router";
import { useNavigationState } from "expo-router/react-navigation";

import { platforms } from "@/platforms/platforms";
import { BrowserScreen } from "@/screens/browser/browser-screen";
import { OnboardingScreen } from "@/screens/onboarding/onboarding-screen";

const OnboardingRoute: FC = () => {
  const { platform, action } = useLocalSearchParams();
  const { key } = useRoute();
  const isFirst = useNavigationState((state) => state.routes[0].key === key);
  const connection = platforms.find((item) => item.id === platform);

  // Keep the first entry on the chooser even if a deep link supplied a platform.
  if (connection && !isFirst) {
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
