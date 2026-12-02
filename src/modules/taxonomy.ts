/**
 * The composed application taxonomy.
 *
 * The registry is the app-inherent commands and events plus every module's own
 * record, so a module adds a command or event in its own `events/` folder and
 * this file picks it up. Nothing else lists names.
 *
 * This lives outside `src/events/` on purpose: the bus and dispatcher import
 * the name unions from here as types, and modules import the bus, so putting
 * the composition inside `events/` would close a folder cycle.
 *
 * @example
 * ```ts
 * WMM_COMMAND_NAMES.includes("wmm.sync.start"); // true
 * isWmmEvent("wmm.sync.queued"); // true
 * ```
 *
 * @module
 */
import {
  APP_COMMANDS,
  APP_EVENTS,
  type AppCommandName,
  type AppEventName,
} from "@/events/taxonomy";
import { registerTaxonomyNames } from "@/events/bus";
import { SYNC_COMMANDS, SYNC_EVENTS } from "./sync/events";
import {
  VISUALIZER_COMMANDS,
  VISUALIZER_EVENTS,
} from "./visualizers/events";

/** Every command: app-inherent plus each module's. */
export const WMM_COMMANDS = {
  ...APP_COMMANDS,
  ...SYNC_COMMANDS,
  ...VISUALIZER_COMMANDS,
} as const;

/** Every event: app-inherent plus each module's. */
export const WMM_EVENTS = {
  ...APP_EVENTS,
  ...SYNC_EVENTS,
  ...VISUALIZER_EVENTS,
} as const;

/** Every command name. */
export type WmmCommandName = keyof typeof WMM_COMMANDS;

/** Payload for a command (`undefined` when it carries none). */
export type WmmCommandPayload = {
  [N in WmmCommandName]: (typeof WMM_COMMANDS)[N];
};

/** Every event name. */
export type WmmEventName = keyof typeof WMM_EVENTS;

/** Payload for an event (`undefined` when it carries none). */
export type WmmEventPayload = {
  [N in WmmEventName]: (typeof WMM_EVENTS)[N];
};

/** All known command names, in registry order. */
export const WMM_COMMAND_NAMES = Object.keys(WMM_COMMANDS) as WmmCommandName[];

/** All known event names, in registry order. */
export const WMM_EVENT_NAMES = Object.keys(WMM_EVENTS) as WmmEventName[];

/** Type guard: is a name a known command? */
export function isWmmCommand(name: string): name is WmmCommandName {
  return (WMM_COMMAND_NAMES as readonly string[]).includes(name);
}

/** Type guard: is a name a known event? */
export function isWmmEvent(name: string): name is WmmEventName {
  return (WMM_EVENT_NAMES as readonly string[]).includes(name);
}

export type { AppCommandName, AppEventName };
export {
  WMM_THEME_COMMANDS,
  type WmmThemeCommand,
  type WmmThemeParameter,
} from "@/events/taxonomy";

registerTaxonomyNames(WMM_COMMAND_NAMES, WMM_EVENT_NAMES);
