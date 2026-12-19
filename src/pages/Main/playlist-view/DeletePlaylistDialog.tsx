import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useTranslation } from "@/i18n";

/**
 * The confirm step before a playlist is deleted. Deletion is destructive and
 * cannot be undone, so it always asks first.
 */
export function DeletePlaylistDialog({
  open,
  onOpenChange,
  playlistName,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The pending playlist's name, shown in the description. */
  playlistName: string;
  onConfirm: () => void;
}) {
  const { t } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="select-none w-lg">
        <DialogHeader>
          <DialogTitle>{t("playlist.deleteTitle")}</DialogTitle>
          <DialogDescription>
            {t("playlist.deleteDescription", [playlistName])}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <DialogClose
            render={<Button variant="outline">{t("common.cancel")}</Button>}
          />

          <Button variant="destructive" onClick={onConfirm}>
            {t("common.delete")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
