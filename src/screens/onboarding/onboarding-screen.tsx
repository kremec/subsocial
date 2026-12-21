import { type FC } from "react";
import { Pressable, ScrollView, View } from "react-native";

import { AppUpdates } from "@/components/app-updates";
import { PlatformIcon } from "@/components/platform-icon";
import { Icon, IconName } from "@/components/ui/icon";
import { Screen } from "@/components/ui/screen";
import { Typography } from "@/components/ui/typography";
import { openBrowser } from "@/platforms/open-post";
import { platforms } from "@/platforms/platforms";
import { useSettingsStore } from "@/stores/settings-store";
import { useTheme } from "@/theme/use-theme";
import { t } from "@/translation/use-translation";

interface OnboardingScreenProps {
  onContinue: () => void;
}

export const OnboardingScreen: FC<OnboardingScreenProps> = (props) => {
  const { onContinue } = props;
  const theme = useTheme();
  const connected = useSettingsStore(
    (state) => state.settings.connectedPlatforms,
  );
  const canContinue = connected.length > 0;

  return (
    <Screen
      style={{
        paddingBottom: theme.spacing.lg,
      }}
    >
      <View
        style={{
          flex: 1,
          width: "100%",
          maxWidth: 420,
          alignSelf: "center",
        }}
      >
        <Typography variant="title">{t("appName")}</Typography>

        <ScrollView
          showsVerticalScrollIndicator={false}
          style={{ flex: 1 }}
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: "center",
            paddingVertical: theme.spacing.xxl,
            gap: theme.spacing.xl,
          }}
        >
          <View style={{ gap: theme.spacing.sm }}>
            <Typography
              variant="display"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
            >
              {t("onboardingTitle")}
            </Typography>
            <Typography color={theme.colors.textSecondary}>
              {t("onboardingDescription")}
            </Typography>
          </View>

          <View
            style={{
              backgroundColor: theme.colors.surface,
              borderWidth: 1,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.lg,
              overflow: "hidden",
            }}
          >
            {platforms.map((platform, index) => {
              const isConnected = connected.includes(platform.id);
              const statusColor = isConnected
                ? theme.colors.success
                : theme.colors.textSecondary;

              return (
                <Pressable
                  key={platform.id}
                  accessibilityRole="button"
                  accessibilityLabel={
                    isConnected
                      ? t("managePlatformConnection", {
                          platform: platform.label,
                        })
                      : t("connectPlatform", { platform: platform.label })
                  }
                  onPress={() => {
                    openBrowser(
                      platform.id,
                      isConnected ? platform.startUrl : undefined,
                    );
                  }}
                  style={({ pressed }) => ({
                    minHeight: 70,
                    paddingHorizontal: theme.spacing.lg,
                    paddingVertical: theme.spacing.md,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: theme.spacing.md,
                    borderTopWidth: index === 0 ? 0 : 1,
                    borderTopColor: theme.colors.border,
                    backgroundColor: pressed
                      ? theme.colors.backgroundElement
                      : theme.colors.surface,
                  })}
                >
                  <PlatformIcon platform={platform} connected={isConnected} />
                  <Typography variant="bodyStrong" style={{ flex: 1 }}>
                    {platform.label}
                  </Typography>
                  <Typography variant="bodySmall" color={statusColor}>
                    {isConnected ? t("connected") : t("connect")}
                  </Typography>
                  <Icon
                    name={isConnected ? IconName.CHECK : IconName.CHEVRON_RIGHT}
                    color={statusColor}
                    size={18}
                  />
                </Pressable>
              );
            })}
          </View>
          <AppUpdates />
        </ScrollView>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("continueToFeed")}
          disabled={!canContinue}
          onPress={onContinue}
          style={({ pressed }) => ({
            minHeight: 52,
            alignItems: "center",
            justifyContent: "center",
            borderRadius: theme.radius.md,
            backgroundColor: canContinue
              ? theme.colors.accent
              : theme.colors.backgroundElement,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Typography
            variant="bodyStrong"
            color={
              canContinue ? theme.colors.background : theme.colors.textSecondary
            }
          >
            {t("continue")}
          </Typography>
        </Pressable>
      </View>
    </Screen>
  );
};
