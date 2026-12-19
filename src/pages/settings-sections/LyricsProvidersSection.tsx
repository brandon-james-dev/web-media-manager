import { PackagePlus, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Item } from "@/components/ui/item";
import { PluginManagerDialog } from "@/modules/plugins";
import { LyricsSettings } from "@/modules/lyrics/components/lyrics-settings";
import type { LyricsProviderDescriptor } from "@/core/contracts";
import { useTranslation } from "@/i18n";

/** The installed lyrics providers, their install dialog and shared settings. */
export function LyricsProvidersSection({
  providers,
  managerOpen,
  onManagerOpenChange,
  settingsOpen,
  onSettingsOpenChange,
}: {
  providers: readonly LyricsProviderDescriptor[];
  managerOpen: boolean;
  onManagerOpenChange: (open: boolean) => void;
  settingsOpen: boolean;
  onSettingsOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation();

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <Label>{t("settings.lyricsProviders")}</Label>
        <p className="text-sm text-muted-foreground">
          {t("settings.lyricsProvidersDescription")}
        </p>
      </div>

      <div className="flex flex-col rounded-sm border p-1 [&>*+*]:border-t-border">
        {providers.map((provider) => (
          <Item
            key={provider.id}
            className="flex items-center justify-between gap-2 px-2 py-1.5"
          >
            <span className="truncate">{provider.name}</span>
            <span className="flex shrink-0 items-center gap-1">
              <Badge variant="outline">
                {t(
                  provider.origin === "plugin"
                    ? "settings.lyricsProviderPlugin"
                    : "settings.lyricsProviderBuiltin"
                )}
              </Badge>
              {provider.hasSettings && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="shrink-0"
                  title={t("settings.lyricsSettings")}
                  aria-label={t("settings.lyricsSettings")}
                  onClick={() => onSettingsOpenChange(true)}
                >
                  <SlidersHorizontal className="size-4" />
                </Button>
              )}
            </span>
          </Item>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" onClick={() => onManagerOpenChange(true)}>
          <PackagePlus />
          {t("settings.installLyricsPlugins")}
        </Button>
      </div>

      <PluginManagerDialog
        kind="lyrics"
        open={managerOpen}
        onOpenChange={onManagerOpenChange}
      />

      <LyricsSettings open={settingsOpen} onOpenChange={onSettingsOpenChange} />
    </div>
  );
}
