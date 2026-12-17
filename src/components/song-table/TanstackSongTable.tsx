import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import {
  columnOrderingFeature,
  columnResizingFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  rowSelectionFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnOrderState,
  type RowSelectionState,
} from "@tanstack/react-table";
import {
  DndContext,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type Modifier,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, horizontalListSortingStrategy } from "@dnd-kit/sortable";
import { DraggableTrack } from "@/components/library-sidebar";
import {
  ContextMenu,
  ContextMenuTrigger,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuCheckboxItem,
  ContextMenuSeparator,
  ContextMenuGroup,
} from "@/components/ui/context-menu";
import { selectors, type SortableColumn } from "@/core/browsing";
import { useTranslation } from "@/i18n";
import type { SongTableProps } from "./SongTableProps";
import { SongRow } from "./TanstackSongRow";
import { DraggableHeader } from "./DraggableHeader";
import { SONG_COLUMN_LABEL_KEYS, createSongColumns } from "./createSongColumns";
import { loadSongTableColumns, saveSongTableColumns } from "@/core/ui";

const features = tableFeatures({
  rowSelectionFeature,
  rowSortingFeature,
  columnResizingFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  columnOrderingFeature,
});

const selectorIds = Object.fromEntries(Object.keys(selectors).map((key) => [key, key])) as Record<
  SortableColumn,
  string
>;

/** Keep a dragged column on the header's horizontal axis. */
const lockToHorizontalAxis: Modifier = ({ transform }) => ({
  ...transform,
  y: 0,
});

export function TanstackSongTable(props: SongTableProps) {
  const {
    songs,
    isEditMultiple,
    virtualRowRenderer,
    selectedSongIds,
    onSort,
    onSelect,
    onSongDoubleClicked,
  } = props;
  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [selectionAnchor, setSelectionAnchor] = useState<string | null>(null);
  const { t } = useTranslation();

  useEffect(() => {
    if (selectedSongIds.length === 1) {
      const id = selectedSongIds[0];
      scrollRowIntoView(id);
    }
  }, [selectedSongIds]);

  const registerRowRef = (rowId: string, element: HTMLDivElement | null) => {
    rowRefs.current[rowId] = element;
  };

  const rowSelection: RowSelectionState = useMemo(
    () => Object.fromEntries(selectedSongIds.map((id) => [id, true])),
    [selectedSongIds],
  );

  const columns = useMemo(() => createSongColumns(features, t), [t]);

  const savedColumns = useMemo(() => loadSongTableColumns(), []);

  const [columnOrder, setColumnOrder] = useState<ColumnOrderState>(() => {
    const defaults = columns.map((c) => c.id!) as string[];
    const saved = (savedColumns.order ?? []).filter((id) => defaults.includes(id));
    return [...saved, ...defaults.filter((id) => !saved.includes(id))];
  });

  const [columnVisibility, setColumnVisibility] = useState<Record<string, boolean>>(() => ({
    ...Object.fromEntries(columns.map((c) => [c.id!, true])),
    ...savedColumns.visibility,
  }));

  const columnLayout = useRef({
    order: columnOrder,
    visibility: columnVisibility,
  });
  columnLayout.current = { order: columnOrder, visibility: columnVisibility };

  useEffect(() => {
    saveSongTableColumns({ order: columnOrder, visibility: columnVisibility });
  }, [columnOrder, columnVisibility]);

  const handleResizeEnd = useCallback((sizing: Record<string, number>) => {
    saveSongTableColumns({ ...columnLayout.current, sizing });
  }, []);

  function scrollRowIntoView(rowId: string) {
    const el = rowRefs.current[rowId];
    if (!el) return;

    el.scrollIntoView({
      block: "nearest",
      behavior: "smooth",
    });
  }

  const table = useTable(
    {
      key: "song-table",
      features,
      columns,
      data: songs,
      state: {
        rowSelection,
        columnOrder,
        columnVisibility,
      },

      defaultColumn: {
        minSize: 50,
        maxSize: 800,
      },
      initialState: { columnSizing: savedColumns.sizing ?? {} },
      columnResizeMode: "onChange",
      getRowId: (row) => row.id,
      enableRowSelection: true,
      onRowSelectionChange: (next) => {
        const selectedIds = Object.keys(next);
        onSelect?.(selectedIds);

        if (selectedIds.length === 1) {
          const id = selectedIds[0];

          scrollRowIntoView(id);
        }
      },

      onSortingChange: (updater) => {
        const next = typeof updater === "function" ? updater(table.state.sorting) : updater;

        const s = next[0];
        if (!s) return;

        const col = (Object.keys(selectorIds) as SortableColumn[]).find(
          (key) => selectorIds[key] === s.id,
        );

        if (col) onSort?.(col);
      },
      onColumnOrderChange: setColumnOrder,
      onColumnVisibilityChange: setColumnVisibility,
    },
    (state) => ({
      sorting: state.sorting,
      rowSelection: state.rowSelection,
      columnVisibility: state.columnVisibility,
      columnOrder: state.columnOrder,
    }),
  );

  // Column reordering gets a drag context of its own, wrapped around the
  // header row alone. The layout's context is gated on there being a sidebar
  // drop target, which a column drag never needs, so sharing it left the
  // header grip inert whenever the sidebar was closed or the page was in edit
  // mode. Track drags still run through the layout's context.
  const headerSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 150, tolerance: 5 },
    }),
  );

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (over === null || active.id === over.id) return;

    const activeId = String(active.id);
    const overId = String(over.id);

    setColumnOrder((old) => {
      const oldIndex = old.indexOf(activeId);
      const newIndex = old.indexOf(overId);
      if (oldIndex < 0 || newIndex < 0) return old;

      return arrayMove(old, oldIndex, newIndex);
    });
  }

  const tableRef = useRef<HTMLDivElement>(null);

  // Virtualization: the scroll element is the wrapping ScrollArea viewport.
  // Rows are mounted lazily by @tanstack/react-virtual; only the rows in the
  // viewport (plus overscan) are rendered at any time.
  const rows = table.getRowModel().rows;

  const orderedSongIds = useMemo(() => rows.map((r) => r.id), [rows]);

  /**
   * Render non-virtualized for small collections: crisp, fully-rendered rows
   * with zero virtualization/measurement overhead. Flip to virtualized mode
   * once the row count exceeds the memory/size breakdown, so huge libraries
   * stay smooth.
   */
  const VIRTUALIZE_THRESHOLD = 1000;
  const isVirtualizing = rows.length > VIRTUALIZE_THRESHOLD;

  // The virtualizer returns functions that cannot be memoized safely, so React
  // Compiler skips this component. Its values stay local to the render below
  // and are never handed to a memoized child, so the skip costs nothing here.
  // eslint-disable-next-line react-hooks/incompatible-library
  const rowVirtualizer = useVirtualizer({
    count: isVirtualizing ? rows.length : 0,
    getScrollElement: () =>
      tableRef.current?.closest<HTMLElement>('[data-slot="scroll-area-viewport"]') ?? null,
    estimateSize: () => 28,
    overscan: 20,
    getItemKey: (index) => rows[index]?.id ?? index,
    // Measure true row heights so virtual positions stay exact even for rows
    // that grow/multiline. measureElement is attached via each row's ref.
    measureElement: (el) => el.getBoundingClientRect().height,
    // skip virtualizer entirely when not virtualizing (count 0)
  });

  useLayoutEffect(() => {
    const writeVars = () => {
      const el = tableRef.current;
      if (!el) return;

      for (const header of table.getFlatHeaders()) {
        el.style.setProperty(`--header-${header.id}-size`, String(header.getSize()));
        el.style.setProperty(`--col-${header.column.id}-size`, String(header.column.getSize()));
      }

      el.style.width = `${table.getTotalSize()}px`;
    };

    writeVars();

    const { unsubscribe } = table.atoms.columnSizing.subscribe(writeVars);
    return () => unsubscribe();
  }, [table]);

  return (
    <div ref={tableRef} className="text-sm select-none min-w-full">
      <ContextMenu>
        <ContextMenuTrigger
          render={
            <div className="sticky top-0 bg-background">
              <DndContext
                sensors={headerSensors}
                collisionDetection={closestCenter}
                modifiers={[lockToHorizontalAxis]}
                onDragEnd={handleDragEnd}
              >
                {table.getHeaderGroups().map((headerGroup) => (
                  <div key={headerGroup.id} className="flex bg-accent/30">
                    <SortableContext items={columnOrder} strategy={horizontalListSortingStrategy}>
                      {headerGroup.headers.map((header) => (
                        <DraggableHeader
                          key={header.id}
                          header={header}
                          selectors={selectors}
                          tableRef={tableRef}
                          onResizeEnd={handleResizeEnd}
                        />
                      ))}
                    </SortableContext>
                  </div>
                ))}
              </DndContext>
            </div>
          }
        ></ContextMenuTrigger>

        <ContextMenuContent className="w-48">
          <ContextMenuGroup>
            {table.getAllLeafColumns().map((col) => {
              // The title identifies the row, so it stays visible; the item
              // is disabled rather than hidden so the menu keeps its shape.
              const locked = col.id === "title";
              return (
                <ContextMenuCheckboxItem
                  key={col.id}
                  checked={col.getIsVisible()}
                  disabled={locked}
                  onCheckedChange={(checked) => {
                    if (locked) return;
                    col.toggleVisibility(!!checked);
                  }}
                  className="capitalize"
                >
                  {t(SONG_COLUMN_LABEL_KEYS[col.id as keyof typeof SONG_COLUMN_LABEL_KEYS])}
                </ContextMenuCheckboxItem>
              );
            })}
          </ContextMenuGroup>

          <ContextMenuSeparator />

          <ContextMenuGroup>
            <ContextMenuItem onClick={() => table.toggleAllColumnsVisible(true)}>
              {t("common.reset")}
            </ContextMenuItem>
          </ContextMenuGroup>
        </ContextMenuContent>
      </ContextMenu>

      {rows.length === 0 ? (
        <div className="h-24 flex items-center justify-center">{t("library.noResults")}</div>
      ) : isVirtualizing ? (
        <div style={{ height: rowVirtualizer.getTotalSize() }} className="relative">
          {rowVirtualizer.getVirtualItems().map((virtualRow) => {
            const row = rows[virtualRow.index];
            return (
              <div
                key={virtualRow.key}
                data-index={virtualRow.index}
                className="absolute top-0 left-0 w-full odd:bg-accent/5"
                style={{
                  // No fixed height here: measureElement reads the row's
                  // natural height. Fixing height plus measuring the same
                  // element creates a feedback loop that locks rows to the
                  // initial estimate (wrong spacing).
                  transform: `translateY(${virtualRow.start}px)`,
                }}
                ref={rowVirtualizer.measureElement}
              >
                {virtualRowRenderer ? (
                  virtualRowRenderer(row.original)
                ) : (
                  <DraggableTrack
                    key={row.id}
                    songId={row.original.id}
                    songIds={
                      selectedSongIds.length > 1 && selectedSongIds.includes(row.original.id)
                        ? selectedSongIds
                        : undefined
                    }
                  >
                    <SongRow
                      song={row.original}
                      row={row}
                      table={table}
                      rowSelection={rowSelection}
                      isEditMultiple={isEditMultiple}
                      onSongDoubleClicked={onSongDoubleClicked}
                      registerRowRef={registerRowRef}
                      orderedSongIds={orderedSongIds}
                      selectionAnchor={selectionAnchor}
                      setSelectionAnchor={setSelectionAnchor}
                    />
                  </DraggableTrack>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col">
          {rows.map((row) =>
            virtualRowRenderer ? (
              virtualRowRenderer(row.original)
            ) : (
              <DraggableTrack
                key={row.id}
                songId={row.original.id}
                songIds={
                  selectedSongIds.length > 1 && selectedSongIds.includes(row.original.id)
                    ? selectedSongIds
                    : undefined
                }
              >
                <SongRow
                  song={row.original}
                  row={row}
                  table={table}
                  rowSelection={rowSelection}
                  isEditMultiple={isEditMultiple}
                  onSongDoubleClicked={onSongDoubleClicked}
                  registerRowRef={registerRowRef}
                  orderedSongIds={orderedSongIds}
                  selectionAnchor={selectionAnchor}
                  setSelectionAnchor={setSelectionAnchor}
                />
              </DraggableTrack>
            ),
          )}
        </div>
      )}
    </div>
  );
}
