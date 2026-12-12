import { type FC } from "react";

import { useLocalSearchParams, useNavigation, useRoute } from "expo-router";
import { StackActions, useNavigationState } from "expo-router/react-navigation";

import { platforms } from "@/platforms/platforms";
import { BrowserScreen } from "@/screens/browser/browser-screen";
import { OnboardingScreen } from "@/screens/onboarding/onboarding-screen";
import { useSettingsStore } from "@/stores/settings-store";

const OnboardingRoute: FC = () => {
  const navigation = useNavigation();
  const updateSettings = useSettingsStore((state) => state.updateSettings);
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

  const handleContinue = () => {
    updateSettings({ onboarded: true });
    // Queued navigation leaves a blank frame when the guard changes.
    navigation.dispatchSync(StackActions.replace("index"));
  };

  return <OnboardingScreen onContinue={handleContinue} />;
};

export default OnboardingRoute;
