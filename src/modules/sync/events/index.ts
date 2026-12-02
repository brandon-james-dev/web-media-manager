/**
 * Sync module taxonomy: the commands a user can trigger for device sync and
 * the events the module reports.
 *
 * The application registry composes this record with the app-inherent one, so
 * adding a sync command or event is one edit here and nothing else.
 *
 * @example
 * ```ts
 * SYNC_COMMANDS["wmm.sync.start"]; // undefined — no payload
 * ```
 *
 * @module
 */
export const SYNC_COMMANDS = {
  "wmm.sync.start": undefined,
  "wmm.sync.addDevice": undefined,
  "wmm.sync.refreshDevices": undefined,
  "wmm.sync.sync": {} as { deviceId: string },
  "wmm.sync.clearQueue": undefined,
  "wmm.sync.removeTracks": {} as { deviceId: string; trackIds: number[] },
  "wmm.sync.queueSongs": {} as { songIds: string[] },
  "wmm.sync.dequeueSongs": {} as { songIds: string[] },
} as const;

/**
 * The events the sync module emits.
 *
 * @example
 * ```ts
 * SYNC_EVENTS["wmm.sync.queued"]; // { songIds: string[] }
 * ```
 */
export const SYNC_EVENTS = {
  "wmm.sync.queued": {} as { songIds: string[] },
  "wmm.sync.dequeued": {} as { songIds: string[] },
  "wmm.sync.deviceAdded": {} as { deviceId: string },
  "wmm.sync.syncCompleted": {} as { deviceId: string },
} as const;
