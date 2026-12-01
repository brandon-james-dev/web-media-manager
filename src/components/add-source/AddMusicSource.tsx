import { useState } from "react";
import { Plus, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { useTranslation } from "@/i18n";
import { musicSourceStrategies } from "@/core/sources";
import { usePluginSourceStrategies } from "@/hooks/usePluginSourceStrategies";
import { sourceKindIcon } from "../source-kind/sourceKindUi";
import { PluginThumbnail } from "@/components/plugin-manager";
import type { IMusicSourceStrategy } from "@/core/sources";
import type { MusicSource } from "@/models";
import { isLocalSource, localSourceFolders } from "@/core/contracts/sources";
import { MusicSourceConfigForm } from "./MusicSourceConfigForm";

export interface AddMusicSourceProps {
  onSourceAdded?: () => void | Promise<void>;
  compact?: boolean;
  /**
   * Render the flow in place instead of in a dialog: the trigger button is
   * replaced by the type list / form once opened.
   */
  inline?: boolean;
  /** Called when an edit-mode dialog closes (so the caller can clear the editing source). */
  onClose?: () => void;
  /**
   * When set, the dialog opens in EDIT mode: it skips the source-type list,
   * pre-fills the config form with the stored source's config, and the
   * submit calls the strategy's `updateSource` instead of `add`.
   */
  editingSource?: MusicSource | null;
}

/**
 * Flow for attaching a new music source. Step 1 lists the available source
 * types (an item list). Choosing a type that requires configuration shows a
 * standard config form (the strategy's `configFields`); otherwise the source
 * is added directly.
 *
 * When `editingSource` is provided the dialog opens directly in edit mode:
 * no type list, the form pre-filled with the stored source's config, and
 * submission persists via the strategy's `updateSource`.
 */
export function AddMusicSource({
  onSourceAdded,
  compact = false,
  inline = false,
  editingSource,
  onClose,
}: AddMusicSourceProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(Boolean(editingSource));
  const [activeStrategy, setActiveStrategy] =
    useState<IMusicSourceStrategy | null>(null);
  const [pendingConfig, setPendingConfig] = useState<unknown>(undefined);

  // Installed source plugins render beside the built-in kinds, so a plugin
  // source is added through the same list and config form.
  const pluginStrategies = usePluginSourceStrategies();
  const strategies = [...musicSourceStrategies, ...pluginStrategies];

  const editingStrategy = editingSource
    ? (strategies.find((s) => s.kind === editingSource.kind) ?? null)
    : null;

  const isEditing = Boolean(editingSource && editingStrategy);

  function handleChoose(strategy: IMusicSourceStrategy) {
    setActiveStrategy(strategy);
    setPendingConfig(undefined);
    if (!strategy.requiresConfig) void handleAdd();
  }

  async function handleConfigSubmit(config: unknown) {
    if (isEditing && editingSource && editingStrategy?.updateSource) {
      await handleEdit(config);
      return;
    }
    await handleAdd(config);
  }

  async function handleConnect(config: unknown) {
    const strat = activeStrategy ?? editingStrategy;
    if (!strat) return;
    // Connection/login errors are surfaced by the standard config form.
    await strat.connect?.({ config });
  }

  async function handleEdit(config?: unknown) {
    if (!editingSource || !editingStrategy?.updateSource) return;
    try {
      await editingStrategy.updateSource({
        source: editingSource,
        config: config ?? pendingConfig,
      });
      await onSourceAdded?.();
      toast.add({
        type: "success",
        title: t("source.updated", [editingSource.name]),
      });
    } catch (error) {
      toast.add({
        type: "error",
        title:
          error instanceof Error
            ? error.message
            : t("source.updateFailed", [editingSource.name]),
      });
    } finally {
      setOpen(false);
      setActiveStrategy(null);
      setPendingConfig(undefined);
    }
  }

  async function handleAdd(config?: unknown) {
    if (!activeStrategy) return;
    // Use the config passed directly (from form submit) so the freshly
    // validated config reaches add() without a React-state race.
    const resolvedConfig = config ?? pendingConfig;
    try {
      await activeStrategy.add({
        onSourceAdded: onSourceAdded,
        config: resolvedConfig,
      });
    } catch (error) {
      toast.add({
        type: "error",
        title:
          error instanceof Error
            ? error.message
            : t("source.addFailed", [activeStrategy.name]),
      });
    } finally {
      setOpen(false);
      setActiveStrategy(null);
      setPendingConfig(undefined);
    }
  }

  function handleBack() {
    setActiveStrategy(null);
    setPendingConfig(undefined);
  }

  const formStrategy = activeStrategy ?? editingStrategy;

  const Header = inline ? "div" : DialogHeader;
  const Title = inline ? InlineTitle : DialogTitle;
  const Description = inline ? InlineDescription : DialogDescription;

  const body = !formStrategy ? (
    <>
      <div className="flex items-center gap-2">
        {inline && (
          <Button
            variant="outline"
            size="icon"
            type="button"
            onClick={() => setOpen(false)}
            aria-label={t("common.cancel")}
            title={t("common.cancel")}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
        )}
        <Header className="flex-1 text-left">
          <Title>{t("source.addTitle")}</Title>
          <Description>{t("source.addDescription")}</Description>
        </Header>
      </div>

      <div className="divide-y rounded-lg border">
        {strategies.map((strategy) => (
          <button
            key={strategy.kind}
            type="button"
            disabled={strategy.isAvailable === false}
            className="flex w-full items-start gap-3 p-3 text-left transition-colors hover:bg-accent/5 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
            onClick={() => handleChoose(strategy)}
            title={
              strategy.isAvailable === false
                ? t("source.notSupported")
                : undefined
            }
          >
            {strategy.pluginId ? (
              <PluginThumbnail
                pluginId={strategy.pluginId}
                className="mt-1 size-8 rounded-md border-0 bg-transparent"
              />
            ) : (
              <div className="mt-1 text-accent">
                {sourceKindIcon(strategy.kind)}
              </div>
            )}
            <div className="min-w-0">
              <div className="font-medium">
                {strategy.labelKey ? t(strategy.labelKey) : strategy.name}
                {strategy.isAvailable === false && (
                  <span className="ml-2 text-xs font-normal text-muted-foreground">
                    {t("source.notSupported")}
                  </span>
                )}
              </div>
              <div className="text-sm text-muted-foreground">
                {strategy.descriptionKey
                  ? t(strategy.descriptionKey)
                  : strategy.description}
              </div>
            </div>
          </button>
        ))}
      </div>
    </>
  ) : (
    <>
      <Header className="text-left">
        <div className="flex items-center gap-2">
          {!isEditing && (
            <Button
              variant="outline"
              size="icon"
              type="button"
              onClick={handleBack}
              aria-label={t("common.back")}
              title={t("common.back")}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          )}
          <Title>
            {isEditing
              ? t("source.editNamed", [editingSource?.name ?? ""])
              : formStrategy.labelKey
                ? t(formStrategy.labelKey)
                : formStrategy.name}
          </Title>
        </div>
        <Description>
          {formStrategy.descriptionKey
            ? t(formStrategy.descriptionKey)
            : formStrategy.description}
        </Description>
      </Header>

      {formStrategy.configFields?.length ? (
        <MusicSourceConfigForm
          strategy={formStrategy}
          initialValue={
            isEditing
              ? isLocalSource(editingSource!)
                ? { folders: localSourceFolders(editingSource) }
                : "config" in editingSource!
                  ? editingSource!.config
                  : pendingConfig
              : pendingConfig
          }
          onSubmit={handleConfigSubmit}
          onConnect={handleConnect}
          probeSourceId={isEditing ? editingSource?.id : undefined}
        />
      ) : null}
    </>
  );

  if (inline) {
    if (!open) {
      return (
        <Button className="w-full" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4 mr-1" />
          {t("source.add")}
        </Button>
      );
    }
    return <div className="flex w-full flex-col gap-4 select-none">{body}</div>;
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next && isEditing) onClose?.();
      }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <DialogTrigger
          render={
            <Button
              variant="outline"
              size={compact ? "sm" : "default"}
              className={compact ? "justify-stretch" : "justify-start"}
            >
              <Plus className="h-4 w-4 mr-1" />
              {isEditing ? t("common.edit") : t("source.add")}
            </Button>
          }
        />
      </div>

      <DialogContent className="w-full sm:w-lg select-none">
        {body}
      </DialogContent>
    </Dialog>
  );
}

function InlineTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-base font-medium">{children}</h2>;
}

function InlineDescription({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}
