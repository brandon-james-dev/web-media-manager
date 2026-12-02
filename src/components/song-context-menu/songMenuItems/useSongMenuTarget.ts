import { useEffect, useMemo, useState } from "react";
import { wmmBus } from "@/events";
import { getStore } from "@/core/system";
import { getSourcesStore } from "@/core/ports";
import type { MusicSource, Song } from "@/models";
import { getCurrentSelection } from "../selection";

/**
 * The songs a menu acts on, and the sources their capabilities are read from.
 *
 * The row hands the menu the one right-clicked song, so the page's
 * multi-selection arrives over `wmm.ui.selectionChanged` instead. Opening
 * outside the selection acts on that song alone.
 *
 * @example
 * ```ts
 * const { target, onOpen } = useSongMenuTarget(songs);
 * ```
 */
export function useSongMenuTarget(songs: Song[]) {
  /** Read when the surface opens: a page mounts many menus, not one per row. */
  const [sources, setSources] = useState<MusicSource[]>([]);
  /**
   * The page's current multi-selection, resolved to songs. The row only hands
   * the menu the one right-clicked song, so the selection event is the only
   * channel that knows about a multi-select.
   */
  const [selectedSongs, setSelectedSongs] = useState<Song[]>([]);

  const song = songs[0];

  useEffect(() => {
    let cancelled = false;
    const resolve = (ids: string[]) => {
      if (ids.length === 0) {
        setSelectedSongs([]);
        return;
      }
      Promise.all(ids.map((id) => getStore().get(id))).then((found) => {
        if (!cancelled)
          setSelectedSongs(found.filter((s): s is Song => Boolean(s)));
      });
    };
    const sub = wmmBus.on("wmm.ui.selectionChanged", (payload) => {
      resolve(payload?.songIds ?? []);
    });

    return () => {
      cancelled = true;
      sub();
    };
  }, []);

  /**
   * Resolve the module-level selection snapshot at open time. The surface
   * instance may have mounted after the last selection change (the table
   * remounts rows on re-render), so its event subscription alone can't be
   * relied on.
   */
  function onOpen(open: boolean) {
    if (!open) return;
    getSourcesStore()
      .getSources()
      .then(setSources)
      .catch(() => { });
    const ids = getCurrentSelection();
    if (ids.length > 1) {
      Promise.all(ids.map((id) => getStore().get(id))).then((found) =>
        setSelectedSongs(found.filter((s): s is Song => Boolean(s)))
      );
    }
  }

  /**
   * The menu acts on the whole selection when the opened song is part of it;
   * opening outside the selection acts on that song alone.
   */
  const target = useMemo(() => {
    if (
      selectedSongs.length > 1 &&
      song &&
      selectedSongs.some((s) => s.id === song.id)
    ) {
      return selectedSongs;
    }
    return songs;
  }, [selectedSongs, songs, song]);

  /** Advanced edit needs every targeted song's source to allow write-back. */
  const targetEditable = useMemo(
    () =>
      target.every((s) =>
        sources.some(
          (source) =>
            source.id === s.sourceId && source.capabilities.metadataWrite
        )
      ),
    [target, sources]
  );

  return { song, target, targetEditable, sources, onOpen };
}
