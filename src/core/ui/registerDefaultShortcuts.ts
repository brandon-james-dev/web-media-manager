/**
 * Registers the app's built-in keyboard shortcuts on the shortcut registry.
 *
 * Called once when the app shell mounts, before the keydown listener is
 * attached, so the first key press already resolves.
 *
 * @example
 * ```ts
 * registerDefaultShortcuts();
 * window.addEventListener("keydown", handleKey);
 * ```
 */
export { registerDefaultShortcuts } from "@/lib/keyboard-shortcuts";
