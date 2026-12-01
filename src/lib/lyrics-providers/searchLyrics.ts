/**
 * The lookup lives in core (`@/modules/lyrics/core`) so components call the public
 * API. This re-export keeps the `@/lib` barrel entry working.
 */
export { searchLyrics } from "@/modules/lyrics/core";
