/**
 * Installs remote-control navigation for the television layout and returns the
 * disposer that removes its listeners.
 *
 * Installed whenever the television layout is in use, so a TV browser that
 * reports a desktop user agent and a fine pointer still gets arrow-key
 * navigation.
 *
 * @example
 * ```ts
 * useEffect(() => installTvNavigation({ force: isTv }), [isTv]);
 * ```
 */
export { installTvNavigation } from "@/lib/tv";
