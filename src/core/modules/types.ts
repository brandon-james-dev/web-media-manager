/**
 * A module's own contribution table: the ids it publishes under its namespace
 * and the values behind them.
 *
 * Each module owns one space, so two modules can both register a `SeekBar`
 * without colliding, and a caller reads a contribution by namespace and id.
 *
 * @example
 * ```ts
 * const widgets = createModuleSpace<ElementComponent>("themes.widgets");
 * widgets.register("SeekBar", ThemeSeekBar);
 * ```
 */
export interface ModuleSpace<T> {
  /** The namespace this space owns, e.g. `themes.widgets`. */
  readonly namespace: string;
  /** Publish a contribution. Returns a disposer that removes it again. */
  register(id: string, value: T): () => void;
  /** Read one contribution. */
  get(id: string): T | undefined;
  /** Every contribution currently registered, in insertion order. */
  list(): ReadonlyMap<string, T>;
  /** Remove every contribution. */
  clear(): void;
}

/**
 * A module: a self-contained slice of the application that registers its
 * contributions when the app starts.
 *
 * Adding a capability means adding a module and listing it at bootstrap — no
 * central switch table to edit, and no runtime toggle to keep consistent.
 *
 * @example
 * ```ts
 * const themeWidgets: AppModule = {
 *   id: "theme-widgets",
 *   namespace: "themes.widgets",
 *   register: registerAppThemeWidgets,
 * };
 * ```
 */
export interface AppModule {
  /** Stable module id, unique across the app. */
  readonly id: string;
  /**
   * The namespace the module publishes under, when it publishes contributions.
   * A module that only binds ports or worker strategies has no space.
   */
  readonly namespace?: string;
  /**
   * Runs once at application start. Returns a disposer when the module holds
   * resources that must be released again.
   */
  register?(): void | (() => void);
}
