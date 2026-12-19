import type { ReactNode } from "react";
import { GripVertical } from "lucide-react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Modifier } from "@dnd-kit/core";
import { cn } from "cn";
import { useTranslation } from "@/i18n";

/** Keep a dragged row on the list's vertical axis. */
export const lockToVerticalAxis: Modifier = ({ transform }) => ({
  ...transform,
  x: 0,
});

/**
 * One playlist row that can be dragged to reorder. Only edit mode shows the
 * grab handle; the row's own click/double-click stay untouched because the
 * drag listeners live on the handle alone.
 */
export function SortableRow({
  id,
  editing,
  children,
}: {
  id: string;
  editing: boolean;
  children: ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled: !editing });
  const { t } = useTranslation();

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "relative flex items-center bg-background",
        isDragging && "z-10 opacity-80 shadow-lg"
      )}
    >
      {editing && (
        <button
          ref={setActivatorNodeRef}
          type="button"
          title={t("playlist.dragToReorder")}
          aria-label={t("playlist.dragToReorder")}
          className="shrink-0 cursor-grab touch-none px-1 py-2 text-muted-foreground hover:text-foreground active:cursor-grabbing"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-4" />
        </button>
      )}
      {children}
    </div>
  );
}
