import { useEffect, useRef, useState } from "react";
import { isValidAudioFile } from "taglib-wasm/simple";
import useFileSystemAccess from "use-fs-access";
import { isApiSupported, type FileOrDirectoryInfo } from "use-fs-access/core";
import { readTags } from "@/core/metadata";
import { getStore } from "@/core/system";
import { getMetadataReader } from "@/core/ports";
import { getJobService } from "@/core/jobs";
import { getPersistedRootDirectories } from "@/modules/persistence/lib/dexie";
import type { QueryOptions } from "@/core/browsing";
import type { Song, LocalMusicSource } from "@/models";
import { SongContext, useHiddenSongs } from "@/hooks";
import { commandDispatcher, wmmBus } from "@/events";

export function SongProvider({ children }: { children: React.ReactNode }) {
  //#region State
  const [songs, setSongs] = useState<Song[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [filteredSongs, setFilteredSongs] = useState<Song[]>([]);
  const [filteredTotal, setFilteredTotal] = useState<number>(0);
  const [page, setPage] = useState<number | undefined>();
  const [skip, setSkip] = useState<number | undefined>();
  const [query, setQuery] = useState<QueryOptions<Song>>({
    sort: { selector: (song: Song) => song.title, desc: false },
  });
  /**
   * Whether hidden songs are listed. Off by default: hiding is meant to take a
   * track out of the library, and the Songs page offers the switch back.
   */
  const [showHidden, setShowHidden] = useState(false);
  const { hiddenSongIds } = useHiddenSongs();
  const lastProgressTime = useRef<number>(new Date().getMilliseconds());
  const refreshTimeout = useRef<number | null>(null);
  //#endregion

  //#region Directory Watcher
  const persistedRootDirectories = useRef<LocalMusicSource[]>([]);
  const hasRestoredDirectories = useRef(false);

  const addedDebounce = new Map<string, number>();
  const deletedDebounce = new Map<string, number>();
  const modifiedDebounce = new Map<string, number>();

  function shouldProcess(
    map: Map<string, number>,
    key: string,
    windowMs = 300
  ) {
    const now = Date.now();
    const last = map.get(key);

    if (last && now - last < windowMs) {
      return false; // duplicate
    }

    map.set(key, now);
    return true;
  }

  async function handleAdded(entries: Map<string, FileOrDirectoryInfo>) {
    const store = getStore();

    for (const [name, info] of entries) {
      if (!shouldProcess(addedDebounce, name)) continue;

      if (info.handle.kind != "file") return;

      const handle = info.handle as FileSystemFileHandle;

      if (!(await isValidAudioFile(await handle.getFile()))) return;

      const processedSong = await readTags(handle, getMetadataReader());

      if (!processedSong) return;

      await store.save(name, processedSong);
    }
  }

  async function handleDeleted(entries: Map<string, FileOrDirectoryInfo>) {
    const store = getStore();
    for (const [name] of entries) {
      if (!shouldProcess(deletedDebounce, name)) continue;

      await store.delete(name);
    }
  }

  function handleModified(entries: Map<string, FileOrDirectoryInfo>) {
    for (const [name] of entries) {
      if (!shouldProcess(modifiedDebounce, name)) continue;

      scheduleRefresh.current();
    }
  }

  const scheduleRefresh = useRef(() => {
    const now = new Date().getMilliseconds();
    const delta = now - lastProgressTime.current;
    lastProgressTime.current = now;

    const delay = Math.min(500, Math.max(50, delta * 1.5));

    if (refreshTimeout.current !== null) {
      clearTimeout(refreshTimeout.current);
    }

    refreshTimeout.current = window.setTimeout(() => {
      refreshSongsRef.current();
    }, delay);
  });

  const { openDirectory } = useFileSystemAccess({
    // The file watcher (FileSystemObserver/polling) is not supported in all
    // browsers (e.g. Safari); without the File System Access API it would
    // throw at mount. Only enable watching when the API is actually present.
    enableFileWatcher: isApiSupported,
    fileWatcherOptions: {
      debug: false,
      pollInterval: 250,
    },
    onFilesAdded: handleAdded,
    onFilesDeleted: handleDeleted,
    onFilesModified: handleModified,
  });

  // Set up directory event watchers
  useEffect(() => {
    (async () => {
      const directories = await getPersistedRootDirectories();
      if (directories) {
        persistedRootDirectories.current = directories;
      }
    })();

    if (!persistedRootDirectories.current) return;

    if (
      !hasRestoredDirectories.current &&
      persistedRootDirectories.current.length > 0
    ) {
      hasRestoredDirectories.current = true;

      for (const { handle } of persistedRootDirectories.current) {
        openDirectory(handle);
      }
    }
  }, [openDirectory, hasRestoredDirectories, persistedRootDirectories]);

  //#endregion

  //#region Helpers
  useEffect(() => {
    const store = getStore();
    store.getAll().then(setSongs);
  }, []);

  const refreshSongs = async () => {
    const store = getStore();
    // Hidden songs are dropped by the store's filter itself, so the query only
    // carries the opt-in; the page's own filter (the search box) is untouched.
    const result = await store.filter({ ...query, includeHidden: showHidden });
    setFilteredSongs(result.data);
    setTotal(result.total);
    setFilteredTotal(result.filteredCount);
    setPage(result.page);
    setSkip(result.skip);
  };

  // `scheduleRefresh` is created once, so it must not close over the first
  // render's `refreshSongs`: that closure holds the initial query, and every
  // store update would re-filter with it, silently dropping the user's filter.
  const refreshSongsRef = useRef(refreshSongs);
  refreshSongsRef.current = refreshSongs;

  // Initializer
  useEffect(() => {
    refreshSongs();
  }, [query, showHidden, hiddenSongIds]);
  //#endregion

  //#region Global event listeners
  useEffect(() => {
    const store = getStore();
    const unsubAdd = store.onAdded((song) => {
      setSongs((prev) =>
        prev.some((s) => s.id === song.id) ? prev : [...prev, song]
      );
      scheduleRefresh.current();
    });

    const unsubUpdate = store.onUpdated((song) => {
      setSongs((prev) => prev.map((s) => (s.id === song.id ? song : s)));
      scheduleRefresh.current();
    });

    const unsubDelete = store.onDeleted((song) => {
      setSongs((prev) => prev.filter((s) => s.id !== song.id));
      scheduleRefresh.current();
    });

    const unsubStoreCleared = store.onStoreCleared(() => {
      setSongs(() => []);

      scheduleRefresh.current();
    });

    return () => {
      unsubAdd();
      unsubUpdate();
      unsubDelete();
      unsubStoreCleared();
    };
  }, []);

  useEffect(() => {
    const reloadSongs = () => {
      void getStore().getAll().then(setSongs);
    };
    const offImported = wmmBus.on("wmm.playlists.imported", reloadSongs);
    const offCompleted = getJobService().onJobCompleted((job) => {
      if (job.type === "Bulk Import") reloadSongs();
    });
    return () => {
      offImported();
      offCompleted();
    };
  }, []);

  const filteredSongsRef = useRef<Song[]>(filteredSongs);
  filteredSongsRef.current = filteredSongs;

  useEffect(
    () =>
      commandDispatcher.register("wmm.playback.playAll", () => {
        const list = filteredSongsRef.current;
        if (!list.length) return;
        wmmBus.invoke("wmm.playback.playCollection", {
          songIds: list.map((song) => song.id),
        });
      }),
    []
  );

  useEffect(() => {
    const store = getStore();
    return getJobService().onJobProgress(async (event) => {
      if (event.jobType === "Bulk Import") {
        const newSong = event.payload?.data?.song;

        if (newSong) {
          scheduleRefresh.current();
        }
      }

      if (event.jobType === "Bulk Edit") {
        const updated = event.payload.data;
        const existing = await store.get(updated.id);
        const merged = { ...existing, ...updated };
        await store.save(merged.id, merged);

        scheduleRefresh.current();
      }
    });
  }, []);
  //#endregion

  return (
    <SongContext.Provider
      value={{
        songs,
        filteredSongs,
        query,
        total,
        skip,
        page,
        filteredTotal,
        setQuery,
        showHidden,
        setShowHidden,
        hiddenCount: hiddenSongIds.size,
      }}
    >
      {children}
    </SongContext.Provider>
  );
}
