import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/shadcn-utils/utils";
import { alphabetForLocale, letterForPosition } from "@/core/ui";
import { useTranslation } from "@/i18n";
import type { AlphabetScrubberProps } from "./AlphabetScrubberProps";

const HIDE_DELAY_MS = 1500;
/**
 * Wheel distance that advances one letter. A notched mouse wheel sends ~100px
 * per notch and steps once; a trackpad or Magic Mouse sends many small deltas
 * that accumulate here, so a slow gesture still steps one letter at a time
 * instead of racing through the alphabet.
 */
const WHEEL_STEP_PX = 100;
/**
 * Most letters one gesture may advance. A fast flick emits hundreds of pixels
 * of delta in a few milliseconds; without a cap the same gesture would skip
 * several letters. The cap bounds the gesture by how far it travels, not by
 * how fast it arrives, so the same flick always advances the same number of
 * letters while still covering more ground than scrolling the library by hand.
 */
const MAX_LETTERS_PER_GESTURE = 3;
/** Quiet time that ends a gesture, so the next wheel event starts a fresh one. */
const GESTURE_IDLE_MS = 120;

export function AlphabetScrubber({
  availableLetters,
  onSelect,
  letters: lettersProp,
  letterIndex,
  itemCount,
  side = "right",
  className,
  autoHide = false,
  hoverOnly = false,
  reversed = false,
  scrollRef,
}: AlphabetScrubberProps) {
  const { t, language } = useTranslation();
  const letters = useMemo(() => {
    const base = lettersProp ?? alphabetForLocale(language);
    return reversed ? [...base].reverse() : base;
  }, [lettersProp, reversed, language]);
  const trackRef = useRef<HTMLDivElement>(null);
  const lastSelectedRef = useRef<string | null>(null);
  const bubbleTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  const wheelAccumRef = useRef(0);
  const gestureStepsRef = useRef(0);
  const gestureTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  const [scrub, setScrub] = useState<{ letter: string; y: number } | null>(
    null
  );
  const [showBubble, setShowBubble] = useState(false);
  const [recentlyScrolled, setRecentlyScrolled] = useState(false);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (!autoHide) return;
    const viewport = scrollRef?.current?.querySelector<HTMLElement>(
      '[data-slot="scroll-area-viewport"]'
    );
    if (!viewport) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onScroll = () => {
      setRecentlyScrolled(true);
      clearTimeout(timer);
      timer = setTimeout(() => setRecentlyScrolled(false), HIDE_DELAY_MS);
    };
    viewport.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      viewport.removeEventListener("scroll", onScroll);
      clearTimeout(timer);
    };
  }, [autoHide, scrollRef]);

  const visible = !autoHide || recentlyScrolled || scrub !== null;
  const shown = visible && (!hoverOnly || hovered || scrub !== null);

  function update(e: React.PointerEvent<HTMLDivElement>) {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const y = Math.min(Math.max(e.clientY - rect.top, 0), rect.height);
    const i = Math.min(
      letters.length - 1,
      Math.floor((y / rect.height) * letters.length)
    );
    const letter = letters[i];
    setScrub({ letter, y });
    if (availableLetters.has(letter) && lastSelectedRef.current !== letter) {
      lastSelectedRef.current = letter;
      onSelect(letter);
    }
  }

  function end() {
    lastSelectedRef.current = null;
    wheelAccumRef.current = 0;
    gestureStepsRef.current = 0;
    clearTimeout(gestureTimerRef.current);
    setScrub(null);
    setShowBubble(false);
    clearTimeout(bubbleTimerRef.current);
  }

  /** Show the letter bubble, then fade it after the hide delay. */
  function showBubbleFor(letter: string) {
    const track = trackRef.current;
    const height = track?.getBoundingClientRect().height ?? 0;
    const i = Math.max(0, letters.indexOf(letter));
    const y = height ? ((i + 0.5) / letters.length) * height : 0;

    setScrub({ letter, y });
    setShowBubble(true);
    clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = setTimeout(() => {
      setScrub(null);
      setShowBubble(false);
    }, HIDE_DELAY_MS);
  }

  /** The letter a scroll offset lands in, exact when the page supplies an index. */
  function letterForOffset(offset: number, viewport: HTMLElement): string | null {
    if (letterIndex && itemCount && itemCount > 0) {
      // Round, not floor: a snapped offset sits a hair before its own letter's
      // index, so flooring would report the previous letter and the next step
      // would return the same one, stalling the scroll.
      const position = Math.round(
        (offset / Math.max(1, viewport.scrollHeight)) * itemCount
      );
      return letterForPosition(letterIndex, position);
    }
    const fraction = offset / Math.max(1, viewport.scrollHeight);
    const i = Math.min(
      letters.length - 1,
      Math.max(0, Math.floor(fraction * letters.length))
    );
    return letters[i] ?? null;
  }

  /** The next letter in `direction`, skipping letters the list does not reach. */
  function stepLetter(from: string | null, direction: 1 | -1): string | null {
    let i = from
      ? letters.indexOf(from) + direction
      : direction > 0
        ? 0
        : letters.length - 1;

    while (i >= 0 && i < letters.length) {
      const letter = letters[i];
      if (availableLetters.has(letter)) return letter;
      i += direction;
    }
    return null;
  }

  /**
   * Wheel scrolling steps letter by letter: the list snaps to the letter it is
   * heading for and the bubble names it, the way a drag on the strip behaves.
   *
   * Deltas accumulate before a step, so a notched wheel and a trackpad both
   * advance one letter per gesture instead of one letter per event.
   */
  function handleWheel(e: WheelEvent | React.WheelEvent<HTMLDivElement>) {
    const viewport = scrollRef?.current?.querySelector<HTMLElement>(
      '[data-slot="scroll-area-viewport"]'
    );
    if (!viewport) return;
    e.preventDefault();

    const step =
      e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? viewport.clientHeight : 1;
    const delta = e.deltaY * step;
    const threshold = WHEEL_STEP_PX;

    if (!letterIndex || !itemCount || itemCount <= 0) {
      const max = viewport.scrollHeight - viewport.clientHeight;
      viewport.scrollTop = Math.min(max, Math.max(0, viewport.scrollTop + delta));
      return;
    }

    // A direction change starts a fresh gesture rather than unwinding the
    // previous one. Only a non-empty accumulator carries a direction: after a
    // step drains it to 0, the next event must not look like a reversal.
    if (
      wheelAccumRef.current !== 0 &&
      Math.sign(delta) !== Math.sign(wheelAccumRef.current)
    ) {
      wheelAccumRef.current = 0;
      gestureStepsRef.current = 0;
    }

    // The gesture ends after a quiet spell, so the next wheel event gets its
    // own step budget.
    clearTimeout(gestureTimerRef.current);
    gestureTimerRef.current = setTimeout(() => {
      wheelAccumRef.current = 0;
      gestureStepsRef.current = 0;
    }, GESTURE_IDLE_MS);

    wheelAccumRef.current += delta;

    while (
      Math.abs(wheelAccumRef.current) >= threshold &&
      gestureStepsRef.current < MAX_LETTERS_PER_GESTURE
    ) {
      const direction = wheelAccumRef.current > 0 ? 1 : -1;
      wheelAccumRef.current -= direction * threshold;

      const letter = stepLetter(
        letterForOffset(viewport.scrollTop, viewport),
        direction
      );
      if (!letter) return;

      gestureStepsRef.current += 1;
      onSelect(letter);
      showBubbleFor(letter);
    }

    // Past the cap the rest of the gesture is dropped, not banked, so a long
    // flick cannot spill into the next one.
    if (gestureStepsRef.current >= MAX_LETTERS_PER_GESTURE) {
      wheelAccumRef.current = 0;
    }
  }

  useEffect(
    () => () => {
      clearTimeout(bubbleTimerRef.current);
      clearTimeout(gestureTimerRef.current);
    },
    []
  );

  return (
    <div
      onWheel={handleWheel}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setShowBubble(e.pointerType !== "mouse");
        update(e);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) update(e);
      }}
      onPointerUp={end}
      onPointerCancel={end}
      className={cn(
        "absolute inset-y-0 z-raised flex w-11 touch-none items-center py-2 transition-opacity duration-300",
        side === "right" ? "justify-end" : "justify-start",
        !shown && "opacity-0",
        !visible && "pointer-events-none",
        side === "right" ? "right-0" : "left-0",
        className
      )}
    >
      <div
        ref={trackRef}
        role="group"
        aria-label={t("library.alphabetIndex")}
        className="pointer-events-none relative flex h-full max-h-136 w-6 flex-col rounded-full bg-background/40 select-none"
      >
        {letters.map((letter) => (
          <div
            key={letter}
            className={cn(
              "flex min-h-0 flex-1 items-center justify-center text-[10px] leading-none font-semibold",
              availableLetters.has(letter)
                ? "text-foreground"
                : "text-muted-foreground/30",
              scrub?.letter === letter && "text-accent"
            )}
          >
            {letter}
          </div>
        ))}

        {scrub && showBubble && (
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute flex size-16 -translate-y-1/2 items-center justify-center rounded-2xl bg-accent text-4xl font-bold text-accent-foreground shadow-lg",
              side === "right" ? "right-full mr-10" : "left-full ml-10",
              !availableLetters.has(scrub.letter) && "opacity-50"
            )}
            style={{ top: scrub.y }}
          >
            {scrub.letter}
          </div>
        )}
      </div>
    </div>
  );
}
