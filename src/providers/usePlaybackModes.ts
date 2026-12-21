import { useEffect, useRef, useState } from "react";
import { RepeatState, ShuffleState } from "@/hooks/usePlayback";
import { useLatest } from "@/hooks/useLatest";
import { commandDispatcher, wmmBus } from "@/events";

/**
 * The two playback modes and everything that changes them.
 *
 * Shuffle and repeat are read by the transport callbacks (`next`, `prev`),
 * which are created once and must not re-run on every render, so the hook also
 * hands back live refs. Keeping the state, the change events and the toggle
 * commands together means the mode rules live in one place instead of being
 * spread through the provider's state, effects and command registry.
 *
 * @example
 * ```ts
 * const { shuffle, repeat, shuffleRef, repeatRef } = usePlaybackModes();
 * // inside a stable callback:
 * if (repeatRef.current === RepeatState.One) restart();
 * ```
 */
export function usePlaybackModes() {
  const [shuffle, setShuffle] = useState<ShuffleState>(ShuffleState.Off);
  const [repeat, setRepeat] = useState<RepeatState>(RepeatState.Off);

  const shuffleRef = useLatest(shuffle);
  const repeatRef = useLatest(repeat);

  // Publish only on a real change: the first render is the initial value, not
  // a user action, so listeners would otherwise see a spurious event at boot.
  const shuffleMountedRef = useRef(false);
  useEffect(() => {
    if (!shuffleMountedRef.current) {
      shuffleMountedRef.current = true;
      return;
    }
    wmmBus.publish("wmm.playback.shuffleChanged", {
      enabled: shuffle === ShuffleState.On,
    });
  }, [shuffle]);

  const repeatMountedRef = useRef(false);
  useEffect(() => {
    if (!repeatMountedRef.current) {
      repeatMountedRef.current = true;
      return;
    }
    wmmBus.publish("wmm.playback.repeatChanged", { state: repeat });
  }, [repeat]);

  useEffect(() => {
    const unregisterShuffle = commandDispatcher.register(
      "wmm.playback.toggleShuffle",
      () =>
        setShuffle((prev) =>
          prev === ShuffleState.On ? ShuffleState.Off : ShuffleState.On
        )
    );
    const unregisterRepeat = commandDispatcher.register(
      "wmm.playback.toggleRepeat",
      () =>
        setRepeat((prev) => {
          // Cycle: Off -> One -> All -> Off
          if (prev === RepeatState.Off) return RepeatState.One;
          if (prev === RepeatState.One) return RepeatState.All;
          return RepeatState.Off;
        })
    );
    return () => {
      unregisterShuffle();
      unregisterRepeat();
    };
  }, []);

  return { shuffle, repeat, shuffleRef, repeatRef };
}
