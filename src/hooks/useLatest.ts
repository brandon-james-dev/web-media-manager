import { useEffect, useRef } from "react";

/**
 * A ref that always holds the latest render's value.
 *
 * Long-lived callbacks (audio engine handlers, event subscriptions, timers)
 * are created once and must not be re-created on every render, yet they need
 * the current state. Reading `ref.current` gives them that without adding the
 * value to their dependency list.
 *
 * @example
 * ```ts
 * const volumeRef = useLatest(volume);
 * // inside a stable callback created once:
 * gainRef.current.gain.value = volumeRef.current;
 * ```
 */
export function useLatest<T>(value: T) {
  const ref = useRef(value);
  useEffect(() => {
    ref.current = value;
  }, [value]);
  return ref;
}
