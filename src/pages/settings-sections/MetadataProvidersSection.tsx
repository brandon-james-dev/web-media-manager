import { PackagePlus, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Item } from "@/components/ui/item";
import {
  PluginManagerDialog,
  PluginSettingsDialog,
  PluginThumbnail,
} from "@/modules/plugins";
import type { MetadataProviderDescriptor } from "@/core/contracts";
import { useTranslation } from "@/i18n";

/** The installed metadata providers and their install and settings dialogs. */
export function MetadataProvidersSection({
  providers,
  managerOpen,
  onManagerOpenChange,
  settingsPluginId,
  onSettingsPluginIdChange,
}: {
  providers: readonly MetadataProviderDescriptor[];
  managerOpen: boolean;
  onManagerOpenChange: (open: boolean) => void;
  settingsPluginId: string | null;
  onSettingsPluginIdChange: (pluginId: string | null) => void;
}) {
  const { t } = useTranslation();

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <Label>{t("settings.metadataProviders")}</Label>
        <p className="text-sm text-muted-foreground">
          {t("settings.metadataProvidersDescription")}
        </p>
      </div>

      <div className="flex flex-col rounded-sm border p-1 [&>*+*]:border-t-border">
        {providers.map((provider) => (
          <Item
            key={provider.id}
            className="flex items-center justify-between gap-2 px-2 py-1.5"
          >
            <span className="flex min-w-0 items-center gap-2">
              <PluginThumbnail
                pluginId={provider.pluginId}
                className="size-6"
              />
              <span className="truncate">{provider.name}</span>
            </span>
            <span className="flex shrink-0 items-center gap-1">
              <Badge variant="outline">
                {t(
                  provider.origin === "plugin"
                    ? "settings.lyricsProviderPlugin"
                    : "settings.lyricsProviderBuiltin"
                )}
              </Badge>
              {provider.pluginId && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="shrink-0"
                  title={t("settings.metadataSettings")}
                  aria-label={t("settings.metadataSettings")}
                  onClick={() =>
                    onSettingsPluginIdChange(provider.pluginId ?? null)
                  }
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
          {t("settings.installMetadataPlugins")}
        </Button>
      </div>

      <PluginManagerDialog
        kind="metadata"
        open={managerOpen}
        onOpenChange={onManagerOpenChange}
      />

      <PluginSettingsDialog
        pluginId={settingsPluginId}
        open={settingsPluginId !== null}
        onOpenChange={(open) => {
          if (!open) onSettingsPluginIdChange(null);
        }}
      />
    </div>
  );
}
