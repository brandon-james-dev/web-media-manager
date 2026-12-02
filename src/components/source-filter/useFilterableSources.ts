import { useEffect, useMemo, useState } from "react";
import { getStore } from "@/core/system";
import { getSourcesStore } from "@/core/ports";
import { useSync } from "@/modules/sync";
import type { MusicSource } from "@/models";

/**
 * The sources a filter may offer, kept live while the popover is mounted.
 *
 * A sync device is only a filterable source while it is connected: its tracks
 * are read from the device, so an absent one would filter to nothing.
 *
 * @example
 * ```ts
 * const { visibleSources } = useFilterableSources();
 * ```
 */
export function useFilterableSources() {
  const [sources, setSources] = useState<MusicSource[]>([]);
  const { devices } = useSync();

  useEffect(() => {
    let cancelled = false;
    getStore()
      .getSources()
      .then((next) => {
        if (!cancelled) setSources(next);
      });

    const offAdded = getStore().onSourceAdded((source) =>
      setSources((prev) =>
        prev.some((s) => s.id === source.id) ? prev : [...prev, source]
      )
    );

    const sourcesStore = (() => {
      try {
        return getSourcesStore();
      } catch {
        // No source repository registered for this binding; the initial list
        // still renders, it just won't react to deletions.
        return null;
      }
    })();
    const offDeleted =
      sourcesStore?.onSourceDeleted((source) =>
        setSources((prev) => prev.filter((s) => s.id !== source.id))
      ) ?? (() => {});
    const offCleared =
      sourcesStore?.onSourcesCleared(() => setSources([])) ?? (() => {});

    return () => {
      cancelled = true;
      offAdded();
      offDeleted();
      offCleared();
    };
  }, []);

  const visibleSources = useMemo(() => {
    const connected = new Set(devices.map((device) => device.id));
    return sources.filter(
      (source) => source.kind !== "sync" || connected.has(source.id)
    );
  }, [sources, devices]);

  return { visibleSources };
}
