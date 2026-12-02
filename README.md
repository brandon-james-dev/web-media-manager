# Web Media Manager

A browser-based music library manager and device sync app. It indexes a local
library, plays it through the Web Audio API, syncs it to portable players, and
lets you replace the entire interface with a theme package.

No backend and no install: the library index, artwork, playlists, job state,
themes, plugins and offline audio all live in the browser. Long-running work
runs in a web worker pool, and the app installs as an offline PWA.

[![Support WMM on: Gumroad](https://img.shields.io/badge/Support%20WMM%20on-Gumroad-blueviolet?style=flat-square)](https://brandonjames70.gumroad.com/l/wmm)
[![Sponsor Me on: GitHub](https://img.shields.io/badge/Sponsor%20Me%20on-GitHub-blue?style=flat-square)](https://github.com/sponsors/brandon-james-dev)

**Live demo:** https://brandon-james-dev.github.io/web-media-manager/

## Documentation

Technical and usage documentation lives in the
**[Web Media Manager wiki](https://github.com/brandon-james-dev/web-media-manager/wiki)**.

| Page | Covers |
| --- | --- |
| [Getting Started](https://github.com/brandon-james-dev/web-media-manager/wiki/Getting-Started) | requirements, commands, safe mode, debugging, deploy |
| [Using the App](https://github.com/brandon-james-dev/web-media-manager/wiki/Using-the-App) | sources, browsing, playback, playlists, lyrics, offline, devices |
| [Architecture](https://github.com/brandon-james-dev/web-media-manager/wiki/Architecture) | layers, ports, platform bindings, where a change belongs |
| [Modules](https://github.com/brandon-james-dev/web-media-manager/wiki/Modules) | module slices, `APP_MODULES`, adding a module |
| [Persistence](https://github.com/brandon-james-dev/web-media-manager/wiki/Persistence) | Dexie schema, preferences, secrets |
| [Events and Commands](https://github.com/brandon-james-dev/web-media-manager/wiki/Events-and-Commands) | taxonomy, command vs event, shortcuts |
| [Themes](https://github.com/brandon-james-dev/web-media-manager/wiki/Themes) | theme spec 1.0, package shape, widgets |
| [Plugins](https://github.com/brandon-james-dev/web-media-manager/wiki/Plugins) | visualizer, lyrics, source and metadata plugins |
| [Internationalization](https://github.com/brandon-james-dev/web-media-manager/wiki/Internationalization) | resource registry, locale CSVs |
| [Contributing](https://github.com/brandon-james-dev/web-media-manager/wiki/Contributing) | conventions, gates, gotchas |
| [Roadmap](https://github.com/brandon-james-dev/web-media-manager/wiki/Roadmap) | status, near term, long term |

The normative contracts stay in the repository:
[`ARCHITECTURE.md`](ARCHITECTURE.md),
[`AGENTS.md`](AGENTS.md),
[`docs/themes/`](docs/themes/README.md),
[`docs/plugins/`](docs/plugins/README.md),
[`docs/events-taxonomy.md`](docs/events-taxonomy.md) and
[`docs/resources-i18n.md`](docs/resources-i18n.md).

## Features

- **Library** — scan and import local media; browse songs, albums, artists,
  genres and playlists; edit metadata and artwork; search, filter, sort and
  group client-side.
- **Sources** — local folders, Subsonic-compatible servers, sync devices and
  declarative plugin sources, each with capability flags and a silent
  background resync.
- **Devices** — classic iPod over iTunesDB, Zune over MTPZ, and generic MTP or
  mass-storage devices, with artwork databases, playlist and metadata sync, and
  per-track removal behind a confirmation dialog.
- **Playback** — Web Audio engine with gapless playback, queue management, gain
  control and cache-first byte resolution for offline songs.
- **Lyrics** — online search ranked by title, artist, album and track length; a
  timed-lyrics editor with a waveform scrubber and per-line re-timing.
- **Themes** — ZIP packages with a `theme.xml` and optional per-form-factor
  layouts, validated and compiled to a Theme IR, with a keep-or-revert trial.
- **Plugins** — one pipeline for visualizers, lyrics providers, music sources
  and metadata providers; declarative plugins never run third-party code.
- **Offline** — per-song audio cached in IndexedDB by a background job, with
  offline state surfaced per row, per album ring and in the sidebar queue.

## Quick start

Requires Node 26 or newer (`.nvmrc` pins it).

```bash
npm install
npm run dev        # Vite dev server, service worker off
npm run build      # tsc -b && vp build
npm test           # vitest run
npm run lint       # oxlint, zero warnings expected
```

Start in safe mode (built-in UI, custom theme ignored):

```text
http://localhost:5173/?theme=default
```

## Stack

React 19 · TypeScript · Vite (via `vite-plus`) · Tailwind CSS v4 · Dexie ·
Web Audio API · Node 26

## Layout

| Path | Contents |
| --- | --- |
| `src/core/` | transport-neutral domain API and ports |
| `src/kernel/` | bottom layer: artwork, contracts, metadata, repository |
| `src/modules/` | feature vertical slices, one folder per module |
| `src/lib/` | implementations behind the ports |
| `src/platform/` | which implementation set fills the port slots |
| `src/events/` | command and event bus plus taxonomy |
| `src/components/`, `src/pages/` | React UI |
| `docs/` | contract documents |

See [Architecture](https://github.com/brandon-james-dev/web-media-manager/wiki/Architecture)
for the full map.

## Status

The core application, playback, music sources, device sync, offline caching,
visualizers and the theme system are functional. Near-term work is smart
playlist rule decoding, library import improvements and gapless metadata
writing for synced files. The full list is on the
[Roadmap](https://github.com/brandon-james-dev/web-media-manager/wiki/Roadmap).

## Support

- [Gumroad](https://brandonjames70.gumroad.com/l/wmm)
- [GitHub Sponsors](https://github.com/sponsors/brandon-james-dev)
- [Issues](https://github.com/brandon-james-dev/web-media-manager/issues)
