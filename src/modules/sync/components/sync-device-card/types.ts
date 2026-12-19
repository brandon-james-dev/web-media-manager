/** The groupings the device card can show its tracks under. */
export type DeviceView = "songs" | "albums" | "artists" | "genres" | "playlists";

/** One row of a grouped tab: a title, its meta line and the ids it covers. */
export interface DeviceGroup {
  /** React key; playlist ids are bigints, the other groupings use strings. */
  key: string | bigint;
  title: string;
  description: string;
  trackIds: number[];
}
