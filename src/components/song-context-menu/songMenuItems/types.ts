import type { ComponentPropsWithoutRef, ReactNode } from "react";
import type { Song } from "@/models";

/** Reports an action's outcome, from either the menu or the drawer. */
export type SongMenuNotify = (
  type: "success" | "error" | "info",
  title: string,
  description?: string,
  actionProps?: ComponentPropsWithoutRef<"button">
) => void;

/** One actionable entry, rendered as a menu item or a drawer row. */
export interface SongMenuAction {
  id: string;
  label: string;
  icon: ReactNode;
  onSelect: () => void;
  /** Right-aligned detail, e.g. a playlist's track count. */
  trailing?: ReactNode;
  /** Omitted from the menu and the drawer when true. */
  hidden?: boolean;
  /** Rendered but not actionable, e.g. an action whose precondition fails. */
  disabled?: boolean;
}

/** A nested list: a submenu in the context menu, inline rows in the drawer. */
export interface SongMenuSubmenu {
  id: string;
  label: string;
  icon: ReactNode;
  actions: SongMenuAction[];
}

export interface SongMenuGroup {
  id: string;
  label?: string;
  hidden?: boolean;
  actions: SongMenuAction[];
  submenu?: SongMenuSubmenu;
}

export interface SongMenu {
  groups: SongMenuGroup[];
  /** The songs the actions apply to: the selection, or just this row. */
  target: Song[];
  newPlaylistOpen: boolean;
  setNewPlaylistOpen: (open: boolean) => void;
  createPlaylist: (name: string) => Promise<void>;
  /** Resolve the page selection when the surface opens. */
  onOpen: (open: boolean) => void;
}
