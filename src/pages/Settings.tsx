import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import {
  useMetadataProviders,
  usePluginSourceStrategies,
  useVisualizer,
} from "@/hooks";
import { useTheme } from "@/modules/themes/hooks/useTheme";
import { useLyricsProviders } from "@/modules/lyrics/hooks/useLyricsProviders";
import {
  AUTO_LANGUAGE,
  useTranslation,
  type LanguagePreference,
} from "@/i18n";
import { clearLibrary } from "@/core/scanning";
import { clearSubsonicSecrets } from "@/lib/sources/subsonic/subsonicSecrets";
import { runJobWithProgress } from "@/lib/background-jobs/runJobWithProgress";
import type { SourceRemoveResult } from "@/workers/shared/runSourceRemove";
import { getSourcesStore } from "@/core/ports";
import { getJobService } from "@/core/jobs";
import { wmmBus } from "@/events";
import { getStrategyForSource } from "@/lib/sources";
import { runSourceRefresh } from "@/lib/sources/runSourceRefresh";
import { useIsCompact, useIsTv } from "@/hooks/useIsMobile";
import type { MusicSource } from "@/models";
import { toast } from "@/components/ui/toast";
import {
  AppearanceCard,
  DataCard,
  ExtensibilityCard,
  type LanguageOption,
  type SettingsForm,
} from "./settings-sections";

/**
 * Settings page: appearance, the installable surfaces, and the library data.
 * Each card owns its own layout; this page holds the draft form, the source
 * list and the destructive actions.
 */
export function Settings() {
  //#region State
  const isCompact = useIsCompact();
  const isTv = useIsTv();
  const {
    setTheme,
    theme,
    accentColor,
    setAccentColor,
    lockedScheme,
    accentLocked,
  } = useTheme();
  const lyricsProviders = useLyricsProviders();
  const metadataProviders = useMetadataProviders();
  const pluginSourceStrategies = usePluginSourceStrategies();
  const { setManagerOpen, setSettingsOpen } = useVisualizer();
  const { t, preference, detectedLanguage, changeLanguage, languages } =
    useTranslation();
  const [settingsPluginId, setSettingsPluginId] = useState<string>();
  const [lyricsManagerOpen, setLyricsManagerOpen] = useState(false);
  const [metadataManagerOpen, setMetadataManagerOpen] = useState(false);
  const [metadataSettingsPluginId, setMetadataSettingsPluginId] = useState<
    string | null
  >(null);
  const [sourceManagerOpen, setSourceManagerOpen] = useState(false);
  const [lyricsSettingsOpen, setLyricsSettingsOpen] = useState(false);
  const [clearSongsDialogOpen, setClearSongsDialogOpen] = useState(false);
  const [deleteDirDialogOpen, setDeleteDirDialogOpen] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [editingSource, setEditingSource] = useState<MusicSource | null>(null);
  const [sources, setDirectories] = useState<MusicSource[]>([]);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [removingSourceId, setRemovingSourceId] = useState<string | null>(null);
  // Bulk imports currently running, so clearing the library can stop them
  // first instead of deleting rows a worker is still writing.
  const [runningImportIds, setRunningImportIds] = useState<string[]>([]);
  const [settings, setSettings] = useState<SettingsForm>({
    theme: theme || "system",
    accentColor: accentColor || "#3b82f6",
    language: preference as LanguagePreference,
  });
  const languageOptions: LanguageOption[] = [
    {
      value: AUTO_LANGUAGE as LanguagePreference,
      label: t("settings.languageAuto", [
        languages.find((entry) => entry.language === detectedLanguage)
          ?.nativeName ?? detectedLanguage,
      ]),
    },
    ...languages
      .filter((entry) => entry.language !== detectedLanguage)
      .map((entry) => ({
        value: entry.language as LanguagePreference,
        label: entry.nativeName,
      })),
  ];
  //#endregion

  //#region Global event listeners
  useEffect(() => {
    const store = getSourcesStore();
    store.getSources().then(setDirectories);

    const unsubSourceAdded = store.onSourceAdded(refresh);
    const unsubSourceDeleted = store.onSourceDeleted(refresh);
    const unsubSourcesCleared = store.onSourcesCleared(refresh);

    return () => {
      unsubSourceAdded();
      unsubSourceDeleted();
      unsubSourcesCleared();
    };
  }, []);

  // Track running bulk imports so the clear action can cancel them.
  useEffect(() => {
    return wmmBus.on("wmm.jobs.state", (evt) => {
      if (!evt || evt.parentJobId) return;
      if (evt.jobType !== "Bulk Import") return;

      const { jobId, state } = evt;

      if (state === "started") {
        setRunningImportIds((prev) =>
          prev.includes(jobId) ? prev : [...prev, jobId]
        );
        return;
      }

      if (state === "completed" || state === "error" || state === "canceled") {
        setRunningImportIds((prev) => prev.filter((id) => id !== jobId));
      }
    });
  }, []);
  //#endregion

  //#region Helpers
  /** Re-pull a source's library via its music source strategy. */
  async function handleSyncSource(source: MusicSource) {
    const strategy = getStrategyForSource(source);
    if (!strategy) {
      console.warn(
        `[Settings] No sync strategy for source "${source.name}" (kind=${source.kind})`
      );
      return;
    }

    await runSourceRefresh({
      syncingId,
      sourceId: source.id,
      sourceName: source.name,
      onStart: setSyncingId,
      onFinish: () => setSyncingId(null),
      refresh: async () => {
        const handle = await strategy.sync({ source });
        if (handle) setSyncingId(null);
      },
    });
  }

  async function refresh(dir?: MusicSource) {
    const store = getSourcesStore();
    const all = await store.getSources();

    if (dir) {
      setDirectories(all.filter((d) => d.id !== dir.id));
    } else {
      setDirectories(all);
    }
  }
  //#endregion

  //#region Interactivity handlers
  const handleChange = (field: string, value: string | boolean) => {
    setSettings((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = () => {
    setTheme(settings.theme as "light" | "dark" | "system");
    setAccentColor(settings.accentColor);
    changeLanguage(settings.language);

    toast.add({
      type: "success",
      title: t("settings.saved"),
    });
  };

  const handleClearSongs = async () => {
    // A running import would keep writing rows into the library being cleared,
    // so stop it first and let the worker unwind before deleting anything.
    if (runningImportIds.length > 0) {
      const service = getJobService();
      for (const jobId of runningImportIds) service.cancelJob(jobId);
      setRunningImportIds([]);
    }

    await clearLibrary();
    await clearSubsonicSecrets();
    await refresh();
    setClearSongsDialogOpen(false);
    toast.add({
      type: "success",
      title: t("settings.songsCleared"),
    });
  };

  const handleDeleteMusicSource = async () => {
    if (!pendingDeleteId) return;

    const source = (await getSourcesStore().getSources()).find(
      (s) => s.id === pendingDeleteId
    );
    if (!source) {
      setPendingDeleteId(null);
      setDeleteDirDialogOpen(false);
      return;
    }

    // Dismiss the dialog before the job starts. The removal runs in the
    // background with its own progress notification, so keeping the modal up
    // while it worked made the confirm click look like it did nothing.
    setPendingDeleteId(null);
    setDeleteDirDialogOpen(false);
    // The row's actions collapse to a spinner for the length of the job, so
    // the list shows which source is going away instead of leaving buttons
    // that would fire a second removal.
    setRemovingSourceId(source.id);

    // The songs and the source record are deleted by a worker job so a large
    // library reports progress instead of freezing the page. The kind's own
    // cleanup (stored secrets, mirrored playlists) runs afterwards, since it
    // needs the source object that the job removes.
    try {
      await runJobWithProgress<SourceRemoveResult>({
        type: "Source Remove",
        payload: { sourceId: source.id },
        kind: "Source Remove",
        title: t("source.removing"),
        bulk: true,
        readResult: (raw) => {
          const value = raw as Partial<SourceRemoveResult> | undefined;

          return {
            cancelled: value?.cancelled ?? false,
            removed: value?.removed ?? 0,
          };
        },
      });
    } catch (error) {
      setRemovingSourceId(null);
      toast.add({
        type: "error",
        title: t("source.removeFailed"),
        description: String(error),
      });
      return;
    }

    const strategy = getStrategyForSource(source);
    await strategy?.cleanupRemovedSource?.(source);

    // The job deleted the source record in the worker, so re-read the list
    // rather than trusting the copy this page loaded earlier.
    await refresh();
    setRemovingSourceId(null);
  };
  //#endregion

  return (
    <div className="h-full overflow-y-auto select-none">
      <div className="max-w-2xl mx-auto p-2 md:p-8 space-y-2 md:space-y-4">
        <div className="flex gap-3 items-center">
          {/* The anchor is not a stop: the button inside it is, so the focus ring
            follows the button's rounded corners instead of the link's square
            box. On a television the remote's Back key already goes back, so
            the on-screen arrow is skipped and the first stop is the settings
            card below. */}
          <Link to="/" tabIndex={-1}>
            <Button variant="outline" tabIndex={isTv ? -1 : 0}>
              <ArrowLeft />
            </Button>
          </Link>
          <h1 className="text-3xl font-bold">{t("settings.pageTitle")}</h1>
        </div>

        <AppearanceCard
          settings={settings}
          languageOptions={languageOptions}
          lockedScheme={lockedScheme}
          accentLocked={accentLocked}
          onChange={handleChange}
          onSave={handleSave}
        />

        <ExtensibilityCard
          lyricsProviders={lyricsProviders}
          metadataProviders={metadataProviders}
          pluginSourceStrategies={pluginSourceStrategies}
          visualizerPluginId={settingsPluginId}
          onConfigureVisualizer={(pluginId) => {
            setSettingsPluginId(pluginId);
            setSettingsOpen(true);
          }}
          onOpenVisualizerManager={() => setManagerOpen(true)}
          lyricsManagerOpen={lyricsManagerOpen}
          onLyricsManagerOpenChange={setLyricsManagerOpen}
          lyricsSettingsOpen={lyricsSettingsOpen}
          onLyricsSettingsOpenChange={setLyricsSettingsOpen}
          metadataManagerOpen={metadataManagerOpen}
          onMetadataManagerOpenChange={setMetadataManagerOpen}
          metadataSettingsPluginId={metadataSettingsPluginId}
          onMetadataSettingsPluginIdChange={setMetadataSettingsPluginId}
          sourceManagerOpen={sourceManagerOpen}
          onSourceManagerOpenChange={setSourceManagerOpen}
        />

        <DataCard
          sources={sources}
          isCompact={isCompact}
          syncingId={syncingId}
          removingSourceId={removingSourceId}
          editingSource={editingSource}
          onEditSource={setEditingSource}
          onSyncSource={(source) => void handleSyncSource(source)}
          onRemoveRequest={(sourceId) => {
            setPendingDeleteId(sourceId);
            setDeleteDirDialogOpen(true);
          }}
          onSourceAdded={() => void refresh()}
          onEditingSourceClose={() => setEditingSource(null)}
          deleteDialogOpen={deleteDirDialogOpen}
          onDeleteDialogOpenChange={setDeleteDirDialogOpen}
          onConfirmDelete={() => void handleDeleteMusicSource()}
          clearDialogOpen={clearSongsDialogOpen}
          onClearDialogOpenChange={setClearSongsDialogOpen}
          onConfirmClear={() => void handleClearSongs()}
        />
      </div>
    </div>
  );
}
