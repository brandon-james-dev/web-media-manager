import { PackagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  VisualizerSelector,
  VisualizerSettings,
} from "@/modules/visualizers/components";
import { PluginManagerDialog } from "@/modules/plugins";
import { useTranslation } from "@/i18n";

/** The visualizer picker, its install dialog and the active one's settings. */
export function VisualizersSection({
  settingsPluginId,
  onConfigure,
  onOpenManager,
}: {
  settingsPluginId: string | undefined;
  onConfigure: (pluginId: string) => void;
  onOpenManager: () => void;
}) {
  const { t } = useTranslation();

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <Label>{t("settings.visualizers")}</Label>
        <p className="text-sm text-muted-foreground">
          {t("settings.visualizersDescription")}
        </p>
      </div>

      <VisualizerSelector
        variant="list"
        className="max-h-80"
        onConfigure={onConfigure}
      />

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" onClick={onOpenManager}>
          <PackagePlus />
          {t("settings.installPlugins")}
        </Button>
      </div>

      <PluginManagerDialog
        visualizerSelector={
          <VisualizerSelector variant="list" className="min-h-64 flex-1" />
        }
      />
      <VisualizerSettings pluginId={settingsPluginId} />
    </div>
  );
}
