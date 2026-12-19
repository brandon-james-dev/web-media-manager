import { useEffect, type RefObject } from "react";

/**
 * Publishes the bottom chrome's measured height as `--sheet-offset`.
 *
 * The album drawer portals to <body>, so it cannot read this subtree's
 * layout. Publishing the measured height as a root variable keeps the drawer
 * clear of the chrome without hardcoding an offset per breakpoint.
 */
export function useChromeOffset(
  ref: RefObject<HTMLDivElement | null>,
  /** Re-measure when the chrome appears or disappears. */
  active: boolean
): void {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const apply = () => {
      document.documentElement.style.setProperty(
        "--sheet-offset",
        `${el.offsetHeight}px`
      );
    };

    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(el);

    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty("--sheet-offset");
    };
  }, [ref, active]);
}
