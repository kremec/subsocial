import { type FC } from "react";
import { View } from "react-native";

import { AppUpdates } from "@/components/app-updates";
import { PlatformIcon } from "@/components/platform-icon";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Icon, IconName } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { Typography } from "@/components/ui/typography";
import { openBrowser } from "@/platforms/open-post";
import { platforms } from "@/platforms/platforms";
import { useTheme } from "@/theme/use-theme";
import { t } from "@/translation/use-translation";
import { type PlatformId } from "@/types/platform-id";

interface FeedMenuProps {
  visible: boolean;
  activePlatforms: PlatformId[];
  connectedPlatforms: PlatformId[];
  failedPlatforms: PlatformId[];
  onClose: () => void;
  onImportData: () => void;
  onExportData: () => void;
  onTogglePlatform: (platform: PlatformId) => void;
}

export const FeedMenu: FC<FeedMenuProps> = (props) => {
  const {
    visible,
    activePlatforms,
    connectedPlatforms,
    failedPlatforms,
    onClose,
    onImportData,
    onExportData,
    onTogglePlatform,
  } = props;
  const theme = useTheme();

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View
        style={{
          width: "100%",
          gap: theme.spacing.sm,
          padding: theme.spacing.lg,
          paddingBottom: theme.spacing.xl,
        }}
      >
        <View
          style={{
            minHeight: 42,
            flexDirection: "row",
            alignItems: "center",
            gap: theme.spacing.sm,
            marginBottom: theme.spacing.xs,
          }}
        >
          <Typography variant="title" numberOfLines={1} style={{ flex: 1 }}>
            {t("feedPlatforms")}
          </Typography>
          <IconButton
            size={36}
            accessibilityLabel={t("feedImport")}
            onPress={() => {
              onClose();
              onImportData();
            }}
          >
            <Icon
              name={IconName.FILE_IMPORT}
              color={theme.colors.text}
              size={20}
            />
          </IconButton>
          <IconButton
            size={36}
            accessibilityLabel={t("feedExport")}
            onPress={() => {
              onClose();
              onExportData();
            }}
          >
            <Icon
              name={IconName.FILE_EXPORT}
              color={theme.colors.text}
              size={20}
            />
          </IconButton>
        </View>

        {platforms.map((platform) => {
          const connected = connectedPlatforms.includes(platform.id);
          const active = activePlatforms.includes(platform.id);

          return (
            <View
              key={platform.id}
              style={{
                minHeight: 54,
                flexDirection: "row",
                alignItems: "center",
                gap: theme.spacing.sm,
              }}
            >
              <PlatformIcon
                platform={platform}
                connected={connected}
                active={active}
                failed={failedPlatforms.includes(platform.id)}
              />

              <Typography
                variant="bodyStrong"
                numberOfLines={1}
                style={{ flex: 1 }}
              >
                {platform.label}
              </Typography>

              <IconButton
                size={36}
                accessibilityLabel={
                  active
                    ? t("feedHidePlatform", { platform: platform.label })
                    : t("feedShowPlatform", { platform: platform.label })
                }
                onPress={() => onTogglePlatform(platform.id)}
              >
                <Icon
                  name={active ? IconName.EYE : IconName.EYE_OFF}
                  color={theme.colors.textSecondary}
                  size={20}
                />
              </IconButton>

              <IconButton
                size={36}
                accessibilityLabel={t("feedOpenPlatform", {
                  platform: platform.label,
                })}
                onPress={() => {
                  onClose();
                  openBrowser(
                    platform.id,
                    connected ? platform.startUrl : platform.loginUrl,
                  );
                }}
              >
                <Icon
                  name={IconName.WORLD}
                  color={theme.colors.textSecondary}
                  size={20}
                />
              </IconButton>
            </View>
          );
        })}
        <AppUpdates />
      </View>
    </BottomSheet>
  );
};
