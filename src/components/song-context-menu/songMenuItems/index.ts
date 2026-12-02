/**
 * The song actions, shared by the desktop context menu and the mobile drawer.
 *
 * `useSongMenu` is the entry point; the types are exported for the surfaces
 * that render the groups.
 *
 * @example
 * ```tsx
 * const menu = useSongMenu(songs, playlistId);
 * ```
 *
 * @module
 */
export { useSongMenu } from "./useSongMenu";
export type {
  SongMenu,
  SongMenuAction,
  SongMenuGroup,
  SongMenuNotify,
  SongMenuSubmenu,
} from "./types";
