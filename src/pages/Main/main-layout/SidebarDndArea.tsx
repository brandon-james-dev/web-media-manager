import { useRef, useState, type ReactNode } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragMoveEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { Badge } from "@/components/ui/badge";
import { songIdsFromDrag } from "@/components/library-sidebar";
import { useTranslation } from "@/i18n";
import { centerOnCursor, pointerOnlyCollision } from "./drag";

/**
 * The layout's single drag context.
 *
 * It owns the sensors so every draggable in the layout shares one activation
 * threshold. Column reordering keeps a context of its own around the song
 * table's header, because it needs no drop target and so must not be gated on
 * the sidebar being open.
 */
export function SidebarDndArea({
  onSidebarDrop,
  enabled,
  children,
}: {
  onSidebarDrop: (event: DragEndEvent) => void;
  /** No drop targets while the sidebar is closed, so no drag may start. */
  enabled: boolean;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  // The ghost follows the pointer, so it carries the dragged row's title and
  // artist, how many songs travel with it, and how far it is leaning.
  const [ghost, setGhost] = useState<{
    title: string;
    artist: string;
    count: number;
  } | null>(null);
  const [lean, setLean] = useState(0);
  const lastDeltaX = useRef(0);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const sensors = useSensors(
    // A card-sized source (an album cover, an artist row) is easy to nudge by
    // a few pixels while clicking, so the drag only starts once the pointer
    // has travelled far enough to be deliberate.
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 180, tolerance: 8 },
    })
  );
  // Same length as `sensors` on purpose: dnd-kit spreads the array into a
  // `useEffect` dependency list, so swapping in a shorter array changes that
  // list's size and React errors on every toggle. An unreachable distance
  // keeps these inert instead.
  const idleSensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: Number.POSITIVE_INFINITY },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { distance: Number.POSITIVE_INFINITY },
    })
  );

  const settle = () => {
    if (settleTimer.current !== null) {
      clearTimeout(settleTimer.current);
    }
    settleTimer.current = setTimeout(() => setLean(0), 140);
  };

  return (
    <DndContext
      sensors={enabled ? sensors : idleSensors}
      collisionDetection={pointerOnlyCollision}
      onDragStart={(event: DragStartEvent) => {
        const data = event.active.data.current ?? {};
        const songIds = songIdsFromDrag(data);

        // Only a track drag gets the carried-card ghost. A column header is
        // sortable too and carries no song data, so building a ghost for it
        // showed a card reading "Track" while reordering columns.
        setGhost(
          songIds.length === 0
            ? null
            : {
                title:
                  typeof data.title === "string"
                    ? data.title
                    : t("metadata.track"),
                artist: typeof data.artist === "string" ? data.artist : "",
                count: songIds.length,
              }
        );
        lastDeltaX.current = 0;
        setLean(0);
      }}
      onDragMove={(event: DragMoveEvent) => {
        // Lean with the pointer's horizontal travel and settle back when it
        // stops, so the ghost hangs like something carried rather than
        // swinging on its own.
        const step = event.delta.x - lastDeltaX.current;
        lastDeltaX.current = event.delta.x;
        setLean(Math.max(-10, Math.min(10, step * 1.2)));
        settle();
      }}
      onDragEnd={(event) => {
        setGhost(null);
        setLean(0);
        onSidebarDrop(event);
      }}
      onDragCancel={() => {
        setGhost(null);
        setLean(0);
      }}
    >
      {children}
      <DragOverlay dropAnimation={null} modifiers={[centerOnCursor]}>
        {ghost === null ? null : (
          // The overlay box takes the dragged row's size; centring the card
          // inside it keeps the card under the pointer.
          <div className="flex h-full w-full items-center justify-center">
            <div
              className="relative max-w-64"
              style={{
                transform: `rotate(${lean}deg)`,
                transformOrigin: "top center",
                transition: "transform 120ms ease-out",
              }}
            >
              {/* Up to three rows peek out underneath the top card, so a long
                  selection still reads as a short stack. */}
              {Array.from({
                length: Math.min(Math.max(ghost.count - 1, 0), 3),
              }).map((_, layer) => (
                <div
                  key={layer}
                  className="absolute inset-x-0 top-0 rounded-md border bg-background/40"
                  style={{
                    height: "100%",
                    transform: `translateY(${(layer + 1) * 5}px)`,
                  }}
                />
              ))}

              <div className="relative flex items-center gap-2 rounded-md border bg-background/60 px-3 py-1.5 shadow-lg backdrop-blur-sm">
                <span className="min-w-0 truncate text-sm">{ghost.title}</span>
                {ghost.artist !== "" && (
                  <span className="min-w-0 shrink-0 truncate text-xs text-muted-foreground">
                    {ghost.artist}
                  </span>
                )}
                {ghost.count > 1 && (
                  <Badge className="shrink-0 tabular-nums">{ghost.count}</Badge>
                )}
              </div>
            </div>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
