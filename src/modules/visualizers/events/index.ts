/**
 * Visualizer module taxonomy: the commands a user can trigger for the
 * visualizer and the events the module reports.
 *
 * The application registry composes this record with the app-inherent one, so
 * adding a visualizer command or event is one edit here and nothing else.
 *
 * @example
 * ```ts
 * VISUALIZER_COMMANDS["wmm.visualizer.select"]; // { pluginId: string }
 * ```
 *
 * @module
 */
export const VISUALIZER_COMMANDS = {
  "wmm.visualizer.select": {} as { pluginId: string },
  "wmm.visualizer.openManager": undefined,
  "wmm.visualizer.openSettings": undefined,
} as const;

/**
 * The events the visualizer module emits.
 *
 * @example
 * ```ts
 * VISUALIZER_EVENTS["wmm.visualizer.pluginsChanged"]; // undefined
 * ```
 */
export const VISUALIZER_EVENTS = {
  "wmm.visualizer.changed": {} as { pluginId: string },
  "wmm.visualizer.pluginsChanged": undefined,
} as const;
