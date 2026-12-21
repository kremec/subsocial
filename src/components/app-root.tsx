import { type FC } from "react";

import { Stack } from "expo-router";

import { GestureHandlerRootView } from "react-native-gesture-handler";

import { useAppBootstrap } from "@/bootstrap/use-app-bootstrap";
import { AppLoadingScreen } from "@/components/app-loading-screen";
import { Toast } from "@/components/ui/toast";
import { UpdateDialog } from "@/components/update-dialog";
import { usePlatformShortcuts } from "@/platforms/use-platform-shortcuts";
import { useSettingsStore } from "@/stores/settings-store";
import { useTheme } from "@/theme/use-theme";

export const AppRoot: FC = () => {
  const { ready, release, dismissUpdate } = useAppBootstrap();
  const onboarded = useSettingsStore((state) => state.settings.onboarded);
  const { colors, themeName } = useTheme();
  usePlatformShortcuts(ready);

  if (!ready) {
    return <AppLoadingScreen />;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Stack
        screenOptions={{
          headerShown: false,
          orientation: "portrait",
          statusBarStyle: themeName === "dark" ? "light" : "dark",
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Protected guard={onboarded} redirectTo="/onboarding">
          <Stack.Screen name="index" />
          <Stack.Screen name="search" />
        </Stack.Protected>
        <Stack.Protected guard={!onboarded}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        <Stack.Screen name="browser" />
      </Stack>
      {release && <UpdateDialog release={release} onClose={dismissUpdate} />}
      <Toast />
    </GestureHandlerRootView>
  );
};
