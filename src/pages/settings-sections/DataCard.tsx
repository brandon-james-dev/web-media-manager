import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AddMusicSource } from "@/components/add-source/AddMusicSource";
import { getStrategyForSource } from "@/lib/sources";
import type { MusicSource } from "@/models";
import { useTranslation } from "@/i18n";
import { SourceRow } from "./SourceRow";

/**
 * The data card: the configured music sources with their edit, sync and
 * remove actions, and the clear-library action. Both destructive actions ask
 * first.
 */
export function DataCard({
  sources,
  isCompact,
  syncingId,
  removingSourceId,
  editingSource,
  onEditSource,
  onSyncSource,
  onRemoveRequest,
  onSourceAdded,
  onEditingSourceClose,
  deleteDialogOpen,
  onDeleteDialogOpenChange,
  onConfirmDelete,
  clearDialogOpen,
  onClearDialogOpenChange,
  onConfirmClear,
}: {
  sources: readonly MusicSource[];
  isCompact: boolean;
  syncingId: string | null;
  removingSourceId: string | null;
  editingSource: MusicSource | null;
  onEditSource: (source: MusicSource) => void;
  onSyncSource: (source: MusicSource) => void;
  onRemoveRequest: (sourceId: string) => void;
  onSourceAdded: () => void;
  onEditingSourceClose: () => void;
  deleteDialogOpen: boolean;
  onDeleteDialogOpenChange: (open: boolean) => void;
  onConfirmDelete: () => void;
  clearDialogOpen: boolean;
  onClearDialogOpenChange: (open: boolean) => void;
  onConfirmClear: () => void;
}) {
  const { t } = useTranslation();

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("settings.data")}</CardTitle>
        <CardDescription>{t("settings.dataDescription")}</CardDescription>
      </CardHeader>

      <CardContent>
        <div className="flex items-center justify-between">
          <Label>{t("library.sources")}</Label>
        </div>
        {sources.length === 0 && (
          <p className="text-sm text-muted-foreground my-2">
            {t("source.noneAdded")}
          </p>
        )}

        <ScrollArea className="max-h-75 my-2">
          <div className="flex flex-col gap-0.5">
            {sources.map((source) => {
              const strategy = getStrategyForSource(source);
              return (
                <SourceRow
                  key={source.id}
                  source={source}
                  isCompact={isCompact}
                  removing={removingSourceId === source.id}
                  syncing={syncingId === source.id}
                  canEdit={Boolean(strategy?.updateSource)}
                  canSync={Boolean(strategy)}
                  onEdit={() => onEditSource(source)}
                  onSync={() => onSyncSource(source)}
                  onRemoveRequest={() => onRemoveRequest(source.id)}
                />
              );
            })}

            <AddMusicSource onSourceAdded={onSourceAdded} />
            {editingSource && (
              <AddMusicSource
                compact
                editingSource={editingSource}
                onSourceAdded={() => {
                  onEditingSourceClose();
                  onSourceAdded();
                }}
                onClose={onEditingSourceClose}
              />
            )}
          </div>
        </ScrollArea>

        <Dialog open={deleteDialogOpen} onOpenChange={onDeleteDialogOpenChange}>
          <DialogContent className="select-none w-lg">
            <DialogHeader>
              <DialogTitle>{t("source.removeTitle")}</DialogTitle>
              <DialogDescription>
                {t("source.removeDescription")}
              </DialogDescription>
            </DialogHeader>

            <DialogFooter>
              <DialogClose
                render={<Button variant="outline">{t("common.cancel")}</Button>}
              />

              <Button variant="destructive" onClick={onConfirmDelete}>
                {t("source.removeTitle")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <div className="flex items-center justify-between">
          <Label htmlFor="clearDb">{t("settings.clearDatabase")}</Label>

          <Dialog open={clearDialogOpen} onOpenChange={onClearDialogOpenChange}>
            <DialogTrigger
              render={
                <Button id="clearDb" variant="destructive">
                  {t("common.clear")}
                </Button>
              }
            />

            <DialogContent className="select-none w-lg">
              <DialogHeader>
                <DialogTitle>{t("settings.clearDatabaseTitle")}</DialogTitle>
                <DialogDescription>
                  {t("settings.clearDatabaseDescription")}
                </DialogDescription>
              </DialogHeader>

              <DialogFooter>
                <DialogClose
                  render={
                    <Button variant="outline">{t("common.cancel")}</Button>
                  }
                />
                <Button variant="destructive" onClick={onConfirmClear}>
                  {t("common.clear")}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </CardContent>
    </Card>
  );
}
