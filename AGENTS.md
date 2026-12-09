# AGENTS.md

Instructions for AI agents working in this repository. Read this first, then
`ARCHITECTURE.md` for how the layers fit together.

## Project

Web Media Manager — a browser-based music library manager and device sync app
(React 19 + TypeScript + Vite via `vite-plus`, Tailwind CSS v4, Dexie/IndexedDB,
Web Audio API). Node 26 (`.nvmrc`). Deployed to GitHub Pages as an offline PWA.

## Commands

```bash
npm run dev            # vite dev server (PWA service worker disabled in dev)
npm run build          # tsc -b && vp build
npm run build:github   # tsc -b && vp build --mode github-pages (base /web-media-manager/)
npm run lint           # vp lint (oxlint; 0 warnings expected)
npx vp fmt             # format with oxc (alias: vp format)
npx vp check           # format + lint + type checks in one pass
npx tsc -b             # typecheck only, project references
npm test               # vitest run (124 files, node environment)
npx vitest run src/core/contracts/combine.test.ts   # single file
npm run i18n:sync      # regenerate locale CSVs from the resource registry
npm run new:module     # scaffold a module slice (see README)
npm run build:plugins  # pack examples/visualizers -> public/plugins
npm run build:themes   # pack examples/themes -> public/themes
```

`npm run build` is the gate that matters: it runs `tsc -b` first, so a type
error fails the build before Vite starts.

## Layout

| Path              | Contents                                                                                                                                                                                       |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/core/`       | Public, transport-neutral domain API mirroring Open Subsonic (system, browsing, searching, scanning, media, metadata, playlists, jobs, themes, visualizers, ui) plus `contracts/` and `ports/` |
| `src/kernel/`     | Bottom layer: `artwork`, `contracts`, `metadata`, `repository`. Imports nothing from `src` except itself, so a server can share it                                                             |
| `src/modules/`    | Feature vertical slices, one folder per module, each mirroring the `src` root; `registry.ts` holds `APP_MODULES`                                                                               |
| `src/lib/`        | Implementations behind the ports: persistence (Dexie/file/browser), metadata reader+writer, sources, sync, themes pipeline, visualizers runtimes, background jobs, keyboard shortcuts, offline |
| `src/platform/`   | Which implementation set fills the core port slots: `browser.ts` today, a sibling per runtime (desktop, server) later; `registerPlatformBindings()` is the only call the shell makes           |
| `src/events/`     | `WmmBus` (RxJS), app-inherent command/event records, dispatch, job + notification wiring                                                                                                       |
| `src/providers/`  | React providers: playback, songs, sync, visualizers                                                                                                                                            |
| `src/hooks/`      | Shared React hooks: playback, songs, sync, sources, plugins, layout breakpoints                                                                                                                |
| `src/components/` | Feature components, one folder per concept; `ui/` holds shadcn primitives                                                                                                                      |
| `src/pages/`      | Route screens (`Main/`, `Tv/`, `Settings.tsx`)                                                                                                                                                 |
| `src/models/`     | UI binding models only (Song, Album, Artist, Playlist, Sync*)                                                                                                                                  |
| `src/dto/`        | Per-form DTOs (QuickEditDto, SongEditDto, AlbumDetailDto)                                                                                                                                      |
| `src/workers/`    | Worker pool, adapter, `metadata.worker.ts`, `shared/` job bodies                                                                                                                               |
| `src/i18n/`       | Resource registry, English pack, CSV language packs, service, hook                                                                                                                             |
| `docs/`           | Contract docs: `events-taxonomy.md`, `resources-i18n.md`, `themes/`, `plugins/`                                                                                                                |
| `examples/`       | Example plugins (`visualizers/`, `sources/`, `metadata/`) and themes, packed by the build scripts                                                                                              |
| `scripts/`        | `i18n-sync.ts`, `build-example-plugins.mjs`, `build-example-themes.mjs`                                                                                                                        |

## Conventions

- Import through the `@/*` alias (`@/core`, `@/lib/...`), never deep relative
  paths across top-level folders. Every folder has an `index.ts` barrel.
- **`src/core` is the public API.** Components and theme widgets call core
  commands, not `@/lib` internals. Allowed component-level `@/lib` exceptions
  are the theme render host (`@/modules/themes/lib/render/browser`, `runtime`,
  `getThemeManager`) and shadcn utils; `architecture.test.ts` enforces a
  zero-import budget.
- **A feature lives in one module slice** under `src/modules/<id>/`, mirroring
  the `src` root (`components`, `core`, `lib`, `hooks`, `providers`, `workers`,
  `events`, `i18n`, …). Its `index.ts` is the only public API: outside code
  imports `@/modules/<id>` and nothing deeper. `lib` must never appear in a
  module barrel — it sits beneath `core`, so a lib-only module carries a
  curated `core/index.ts` facade listing the names the UI may call. Each public
  method gets its own `core/<method>.ts` holding the implementation, so browsing
  `core/` finds both the command and its code without opening `lib/`; `lib/`
  keeps only the platform bindings (Dexie stores, worker bodies, detectors).
  `modules.test.ts` fails a core file that only re-exports lib. Adding a
  module means one line in `src/modules/manifests.ts` and one line in
  `APP_MODULES` (`src/modules/registry.ts`); commenting the `APP_MODULES` line
  out drops the feature for the run. `README.md` has the full procedure and
  `src/modules/modules.test.ts` enforces the boundary.
- **Infrastructure is not a module.** `persistence`, `sources` and `metadata`
  stay in `src/lib` because every module depends on them and the kernel sits
  around those boundaries. A module depends on them; they never depend on a
  module.
- **A port lives in `src/core/ports` when core or several modules use it**, and
  in `modules/<id>/core/ports/` when only that module does. A barrel export does
  not exempt a single-module port: `modules.test.ts` attributes imports from the
  `@/core/ports` barrel to the port that exports the symbol, so reaching a
  private port through the barrel still fails. Ports that exist to
  keep core from importing a module (`syncService`, `tagWriter`) must stay in
  core — moving them into the module recreates the cycle they break.
- Never hardcode user-facing text. App-wide text goes in
  `src/i18n/resources/<namespace>.ts` and `src/i18n/en-US/<namespace>.ts`; a
  module that owns a namespace keeps it in `src/modules/<id>/i18n/`
  (`resources.ts`, `en-US.ts`, `es-MX.csv`, `index.ts`) and registers it in
  `src/i18n/moduleResources.ts`. Then run `npm run i18n:sync` and fill the
  language column. Module i18n files must import descriptors relatively —
  jiti does not resolve `@/`.
- **Taxonomy is composed, not central.** App-inherent commands and events live
  in `src/events/taxonomy.ts` as `APP_COMMANDS`/`APP_EVENTS`; a module owns its
  own records in `src/modules/<id>/events/` and `src/modules/taxonomy.ts`
  spreads them into `WMM_COMMANDS`/`WMM_EVENTS`. Add a module command there, not
  in the app record.
- Tests are `*.test.ts` colocated with the source, `environment: "node"`, and
  cover pure logic only — there is no DOM test setup, so a `.test.tsx` would
  not even be collected.
- Formatting is oxc's Oxfmt, run through `vp fmt` (check with `vp fmt --check`)
  — not Prettier. The `.prettierrc` in the repo is vestigial; do not treat it as
  the source of truth. `vendor/` and `dist/` are lint-ignored.
- **There is no Oxfmt config file**, so `vp fmt` falls back to its defaults
  (100-column print width) and reformats the whole file away from the repo's
  80-column style. Do not run it over existing files until a config exists;
  format only new files, or add the config first.
- Public modules carry JSDoc with `@example` blocks (XML and TS for theme
  code); enums are `const` objects, not TS `enum`.
- UI primitives live in `src/components/ui` (shadcn `base-nova` style on
  `@base-ui/react`, lucide icons). A `Button` rendered as an anchor needs
  `nativeButton={false}` or Base UI logs a console error.
- **z-index comes from the named scale in `src/index.css`** (`z-sticky`,
  `z-raised`, `z-sheet`, `z-chrome-row`, `z-overlay`, `z-chrome`, `z-modal`,
  `z-popover`, `z-toast`). Pick the layer by role; never add a raw number or a
  per-call-site override. The album detail sheet is non-modal and must stay
  below `z-chrome-row` and `z-chrome`.
- Commit messages are capitalized past tense with no prefix: `Added song-hiding
  feature`, `Fixed all artists view render timing`.
- Do not name commercial products in code comments; describe the behavior.

## Gotchas

- **Zero warnings.** `npm run lint`, `npx tsc -b`, IDE diagnostics and the
  browser console must all be clean for the views you touched before reporting
  done. Fix the cause; do not suppress.
- **Worker safety.** `src/workers/shared/*` and the `@/lib/sources` barrel are
  imported by web workers. A barrel they reach must not re-export a `.tsx`
  module — in dev that pulls `/@react-refresh`, which reads `window` and kills
  every worker at boot. Import `I18nProvider` from `@/i18n/I18nProvider`, not
  `@/i18n`.
- **No `using` declarations anywhere in `src`.** Safari has never shipped
  explicit resource management; it is a parse error there. Use `const` +
  `try/finally` + `Symbol.dispose()`.
- **Dexie schema is version 1 and edited in place** (`WmmMusicDb`). App-wide
  tables live in `CORE_TABLES`; a module adds its own by declaring
  `tables` in its manifest, which `registerAppModules()` merges into
  `version(1).stores({...})`. There are no upgrade steps yet, so adding a table
  means deleting the `wmm.music` database in the browser.
- **Bootstrap order is load-bearing.** `registerAppModules()` must run before
  `registerBrowserStoreProvider()` and before `ensureFavorites`,
  `resumeInterruptedJobs` and `initializePlugins`, because those reach
  `getStore()` → `getMetadataStore()` → `getWmmMusicDb()`, which opens Dexie and
  calls `markDbOpened()`. A later `registerDbTables()` throws.
  `src/bootstrapOrder.test.ts` pins the order.
- **Build-time defines** `__APP_VERSION__`, `__APP_BUILD_TIME__`,
  `__APP_COMMIT_HASH__` are declared in `src/global.d.ts` and injected by
  `vite.config.ts`. `vitest.config.ts` must define them too or tests fail to
  resolve. Read them through `system.WMM_*` in `@/core`, not the globals.
- **Feature-detect browser APIs.** WebUSB (`"usb" in navigator`) is
  Chrome-only; File System Access is absent in Safari/Firefox. Both must be
  gated, and `localStorage` access goes through the safe-storage guard
  (Safari private mode throws).
- `vite.config.ts` suppresses "externalized for browser compatibility"
  warnings for `itunesdb-ts`, `taglib-wasm`, `sharp` and `detect-libc`. Those
  Node paths are never called in the browser; do not "fix" them.
- `dist/` is build output. `public/plugins/*.zip` and `public/themes/*.zip` are
  generated by the `build:*` scripts from `examples/`.
- Verify UI changes in a real browser. Passing gates did not catch past white
  screens and silently failing imports in the source/worker layers.

<!--VITE PLUS START-->

# Using Vite+, the Unified Toolchain for the Web

This project is using Vite+, a unified toolchain built on top of Vite, Rolldown, Vitest, tsdown, Oxlint, Oxfmt, and Vite Task. Vite+ wraps runtime management, package management, and frontend tooling in a single global CLI called `vp`. Vite+ is distinct from Vite, and it invokes Vite through `vp dev` and `vp build`. Run `vp help` to print a list of commands and `vp <command> --help` for information about a specific command.

Docs are local at `node_modules/vite-plus/docs` or online at https://viteplus.dev/guide/.

## Built-in Commands vs Scripts

`vp <name>` runs a built-in command. `vp run <name>` runs a `package.json` script or a `vite.config.ts` task. Scripts cannot overwrite built-ins, so `vp dev` and `vp run dev` may do different things. Check `package.json` and `vite.config.ts` first, and run `vp run <name>` when the project defines a script or task with that name.

## Running Scripts

Run TypeScript and JavaScript files with `vpx <file>`, for example `vpx ./scripts/seed.ts --dry-run`. It handles enums, decorators, JSX, and tsconfig `paths`, so do not add `tsx` or `ts-node` to run scripts. `vpx --watch <file>` reruns the file when a file it uses changes, in place of `tsx watch`. `vp node <file>` runs plain Node.js.

## Tool Versions

Run `vp toolchain` to show versions and relationships in the active Vite+
release. Add a tool name to select part of the graph. For example, run
`vp toolchain vite`. Use `--global` to ignore the local `vite-plus` package. Use
`vp why <package>` to show the package-manager dependency graph.

## Review Checklist

- [ ] Run `vp install` after pulling remote changes and before getting started.
- [ ] Run `vp check` and `vp test` to format, lint, type check and test changes.
- [ ] Check if there are `vite.config.ts` tasks or `package.json` scripts necessary for validation, run via `vp run <script>`.
- [ ] If setup, runtime, or package-manager behavior looks wrong, run `vp env doctor` and include its output when asking for help.

<!--VITE PLUS END-->
