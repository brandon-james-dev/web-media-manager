import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { SyncDevice } from "@/modules/sync/models";

/**
 * The confirm step before tracks are deleted from the device. The files leave
 * the device; the library is untouched.
 */
export function RemoveFromDeviceDialog({
  device,
  pending,
  isRemoving,
  onCancel,
  onConfirm,
}: {
  device: SyncDevice;
  /** The pending selection, or null when the dialog is closed. */
  pending: { label: string; trackIds: number[] } | null;
  isRemoving: boolean;
  onCancel: () => void;
  onConfirm: (trackIds: number[]) => void;
}) {
  return (
    <Dialog
      open={pending !== null}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Remove from device?</DialogTitle>
          <DialogDescription>
            <strong className="font-semibold text-foreground">
              {pending?.label ?? "This item"}
            </strong>{" "}
            will be deleted from{" "}
            <strong className="font-semibold text-foreground">
              {device.name}
            </strong>
            . The files are removed from the device; your library is not
            affected.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <Button variant="outline" onClick={onCancel} disabled={isRemoving}>
            Cancel
          </Button>

          <Button
            variant="destructive"
            disabled={isRemoving}
            onClick={() => {
              if (!pending) return;
              onConfirm(pending.trackIds);
            }}
          >
            {isRemoving ? "Removing..." : "Remove"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
