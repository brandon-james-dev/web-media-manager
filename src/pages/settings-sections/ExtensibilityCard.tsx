import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ModuleGate } from "@/components/module-gate";
import { ThemesSection } from "@/modules/themes/components/themes";
import type {
  LyricsProviderDescriptor,
  MetadataProviderDescriptor,
} from "@/core/contracts";
import { useTranslation } from "@/i18n";
import { LyricsProvidersSection } from "./LyricsProvidersSection";
import { MetadataProvidersSection } from "./MetadataProvidersSection";
import { MusicSourcesSection, type PluginSourceStrategyRow } from "./MusicSourcesSection";
import { VisualizersSection } from "./VisualizersSection";

/**
 * The extensibility card: every installable surface in one place — themes,
 * visualizers, lyrics providers, metadata providers and music sources. Each
 * block is behind its module gate, so a disabled module leaves no trace.
 */
export function ExtensibilityCard({
  lyricsProviders,
  metadataProviders,
  pluginSourceStrategies,
  visualizerPluginId,
  onConfigureVisualizer,
  onOpenVisualizerManager,
  lyricsManagerOpen,
  onLyricsManagerOpenChange,
  lyricsSettingsOpen,
  onLyricsSettingsOpenChange,
  metadataManagerOpen,
  onMetadataManagerOpenChange,
  metadataSettingsPluginId,
  onMetadataSettingsPluginIdChange,
  sourceManagerOpen,
  onSourceManagerOpenChange,
}: {
  lyricsProviders: readonly LyricsProviderDescriptor[];
  metadataProviders: readonly MetadataProviderDescriptor[];
  pluginSourceStrategies: readonly PluginSourceStrategyRow[];
  visualizerPluginId: string | undefined;
  onConfigureVisualizer: (pluginId: string) => void;
  onOpenVisualizerManager: () => void;
  lyricsManagerOpen: boolean;
  onLyricsManagerOpenChange: (open: boolean) => void;
  lyricsSettingsOpen: boolean;
  onLyricsSettingsOpenChange: (open: boolean) => void;
  metadataManagerOpen: boolean;
  onMetadataManagerOpenChange: (open: boolean) => void;
  metadataSettingsPluginId: string | null;
  onMetadataSettingsPluginIdChange: (pluginId: string | null) => void;
  sourceManagerOpen: boolean;
  onSourceManagerOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation();

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("settings.extensibility")}</CardTitle>
        <CardDescription>
          {t("settings.extensibilityDescription")}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-8">
        <ModuleGate module="themes">
          <Separator />

          <ThemesSection />
        </ModuleGate>

        <ModuleGate module="visualizers">
          <Separator />

          <VisualizersSection
            settingsPluginId={visualizerPluginId}
            onConfigure={onConfigureVisualizer}
            onOpenManager={onOpenVisualizerManager}
          />
        </ModuleGate>

        <ModuleGate module="lyrics">
          <Separator />

          <LyricsProvidersSection
            providers={lyricsProviders}
            managerOpen={lyricsManagerOpen}
            onManagerOpenChange={onLyricsManagerOpenChange}
            settingsOpen={lyricsSettingsOpen}
            onSettingsOpenChange={onLyricsSettingsOpenChange}
          />
        </ModuleGate>

        <ModuleGate module="metadata-providers">
          <Separator />

          <MetadataProvidersSection
            providers={metadataProviders}
            managerOpen={metadataManagerOpen}
            onManagerOpenChange={onMetadataManagerOpenChange}
            settingsPluginId={metadataSettingsPluginId}
            onSettingsPluginIdChange={onMetadataSettingsPluginIdChange}
          />
        </ModuleGate>

        <Separator />

        <MusicSourcesSection
          pluginStrategies={pluginSourceStrategies}
          managerOpen={sourceManagerOpen}
          onManagerOpenChange={onSourceManagerOpenChange}
        />
      </CardContent>
    </Card>
  );
}
