import { type FC } from "react";

import { useNavigation } from "expo-router";
import { StackActions } from "expo-router/react-navigation";

import { OnboardingScreen } from "@/screens/onboarding/onboarding-screen";
import { useSettingsStore } from "@/stores/settings-store";

const OnboardingRoute: FC = () => {
  const navigation = useNavigation();
  const updateSettings = useSettingsStore((state) => state.updateSettings);

  const handleContinue = () => {
    updateSettings({ onboarded: true });
    // Queued navigation leaves a blank frame when the guard changes.
    navigation.dispatchSync(StackActions.replace("index"));
  };

  return <OnboardingScreen onContinue={handleContinue} />;
};

export default OnboardingRoute;
