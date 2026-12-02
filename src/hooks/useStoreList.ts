import { useEffect, useRef, useState } from "react";
import { wmmBus, type AppEventName } from "@/events";
import type { IRepository } from "@/kernel";

export interface StoreListOptions<T> {
  /** Order applied after the initial load and after every push. */
  sort?: (a: T, b: T) => number;
  /**
   * Bus events that mean the store was written off-thread. Store listeners on
   * this thread never see a worker's write, so the event says to reload.
   */
  reloadOn?: readonly AppEventName[];
  /** Identity of an item, used to match pushes against the loaded list. */
  keyOf?: (item: T) => string;
}

function defaultKeyOf<T>(item: T): string {
  return (item as { id: string }).id;
}

/**
 * A live list from a repository: one initial load, then the store's own
 * added/updated/deleted/cleared pushes, plus any off-thread reload events.
 *
 * Replaces the load-subscribe-sort effect each list view used to repeat. The
 * store is resolved through a getter so a binding without that store (a
 * platform that registers no playlist store) yields an empty list instead of
 * throwing at mount.
 *
 * @example
 * ```ts
 * const playlists = useStoreList(getPlaylistStore, {
 *   sort: favoritesThenName,
 *   reloadOn: ["wmm.playlists.imported"],
 * });
 * ```
 */
export function useStoreList<T>(
  getStore: () => IRepository<T>,
  { sort, reloadOn, keyOf = defaultKeyOf }: StoreListOptions<T> = {}
): T[] {
  const [items, setItems] = useState<T[]>([]);

  // Held in refs: an inline comparator is a new identity on every render, and
  // depending on it would resubscribe the store each time. The event names are
  // joined so an inline array literal compares by value.
  const sortRef = useRef(sort);
  sortRef.current = sort;
  const keyOfRef = useRef(keyOf);
  keyOfRef.current = keyOf;
  const reloadKey = (reloadOn ?? []).join("|");

  useEffect(() => {
    let cancelled = false;
    const order = (list: T[]) =>
      sortRef.current ? [...list].sort(sortRef.current) : list;
    const apply = (next: T[]) => {
      if (!cancelled) setItems(order(next));
    };

    let store: IRepository<T>;
    try {
      store = getStore();
    } catch {
      // No provider registered for this binding.
      return;
    }

    void store.getAll().then(apply);

    const offAdded = store.onAdded((item) =>
      setItems((prev) =>
        prev.some((p) => keyOfRef.current(p) === keyOfRef.current(item))
          ? prev
          : order([...prev, item])
      )
    );
    const offUpdated = store.onUpdated((item) =>
      setItems((prev) =>
        order(
          prev.map((p) =>
            keyOfRef.current(p) === keyOfRef.current(item) ? item : p
          )
        )
      )
    );
    const offDeleted = store.onDeleted((item) =>
      setItems((prev) =>
        prev.filter((p) => keyOfRef.current(p) !== keyOfRef.current(item))
      )
    );
    const offCleared = store.onStoreCleared(() => setItems([]));

    const offBus = (reloadOn ?? []).map((event) =>
      wmmBus.on(event, () => void store.getAll().then(apply))
    );

    return () => {
      cancelled = true;
      offAdded();
      offUpdated();
      offDeleted();
      offCleared();
      for (const off of offBus) off();
    };
  }, [getStore, reloadKey]);

  return items;
}
