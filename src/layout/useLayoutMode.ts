import { useIsMobile, useIsTablet, useIsTv } from "@/hooks/useIsMobile";

/**
 * The device shape the layout reacts to.
 *
 * `isCompact` is the one the chrome actually branches on: phones and tablets
 * share the bottom bars and drop the header tabs, while only a phone gets the
 * full-width bottom nav items. `isTv` removes both chrome rows entirely.
 */
export interface LayoutMode {
  isMobile: boolean;
  isTablet: boolean;
  isTv: boolean;
  /** Phones and tablets share the compact chrome (bottom bars, no header tabs). */
  isCompact: boolean;
}

export function useLayoutMode(): LayoutMode {
  const isMobile = useIsMobile();
  const isTablet = useIsTablet();
  const isTv = useIsTv();

  return { isMobile, isTablet, isTv, isCompact: isMobile || isTablet };
}
