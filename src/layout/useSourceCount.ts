import { useEffect, useState } from "react";
import { getSourcesStore } from "@/core/ports";

/**
 * How many music sources are configured, kept in step with the store.
 *
 * Re-read whenever the library total changes, because an import can add a
 * source and its songs in the same pass.
 */
export function useSourceCount(total: number | undefined): number | null {
  const [sourceCount, setSourceCount] = useState<number | null>(null);

  useEffect(() => {
    const store = getSourcesStore();
    const load = () =>
      void store.getSources().then((next) => setSourceCount(next.length));
    load();
    const unsubAdded = store.onSourceAdded(load);
    const unsubCleared = store.onSourcesCleared(load);
    return () => {
      unsubAdded();
      unsubCleared();
    };
  }, [total]);

  return sourceCount;
}
