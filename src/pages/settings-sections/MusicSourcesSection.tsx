import { PackagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Item } from "@/components/ui/item";
import { PluginManagerDialog, PluginThumbnail } from "@/modules/plugins";
import { musicSourceStrategies } from "@/lib/sources";
import { sourceKindIcon } from "@/components/source-kind/sourceKindUi";
import { useTranslation } from "@/i18n";

/** One installed source plugin, as the settings list shows it. */
export interface PluginSourceStrategyRow {
  providerId?: string;
  pluginId?: string;
  name: string;
}

/** The built-in and plugin music sources, plus the source install dialog. */
export function MusicSourcesSection({
  pluginStrategies,
  managerOpen,
  onManagerOpenChange,
}: {
  pluginStrategies: readonly PluginSourceStrategyRow[];
  managerOpen: boolean;
  onManagerOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation();

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <Label>{t("settings.musicSources")}</Label>
        <p className="text-sm text-muted-foreground">
          {t("settings.musicSourcesDescription")}
        </p>
      </div>

      <div className="flex flex-col rounded-sm border p-1 [&>*+*]:border-t-border">
        {musicSourceStrategies.map((strategy) => (
          <Item
            key={strategy.kind}
            className="flex items-center justify-between gap-2 px-2 py-1.5"
          >
            <span className="flex min-w-0 items-center gap-2">
              <span className="flex size-6 shrink-0 items-center justify-center text-muted-foreground [&_svg]:size-4">
                {sourceKindIcon(strategy.kind)}
              </span>
              <span className="truncate">
                {strategy.labelKey ? t(strategy.labelKey) : strategy.name}
              </span>
            </span>
            <Badge variant="outline">{t("settings.lyricsProviderBuiltin")}</Badge>
          </Item>
        ))}
        {pluginStrategies.map((strategy) => (
          <Item
            key={strategy.providerId}
            className="flex items-center justify-between gap-2 px-2 py-1.5"
          >
            <span className="flex min-w-0 items-center gap-2">
              <PluginThumbnail
                pluginId={strategy.pluginId}
                className="size-6"
              />
              <span className="truncate">{strategy.name}</span>
            </span>
            <span className="flex shrink-0 items-center gap-1">
              <Badge variant="outline">
                {t("settings.lyricsProviderPlugin")}
              </Badge>
            </span>
          </Item>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" onClick={() => onManagerOpenChange(true)}>
          <PackagePlus />
          {t("settings.installSourcePlugins")}
        </Button>
      </div>

      <PluginManagerDialog
        kind="source"
        open={managerOpen}
        onOpenChange={onManagerOpenChange}
      />
    </div>
  );
}
