import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router";

import { AboutDialog, type AboutTab } from "@/components/about-dialog";
import { ModuleGate } from "@/components/module-gate";
import { TvFullscreenPrompt } from "@/components/tv";
import { Toaster } from "@/components/ui/toast";
import { metadata, playlists, sources, system, ui } from "@/core";
import { connectCommandDispatch, keyShortcut$, wmmBus } from "@/events";
import { useIsTv } from "@/hooks/useIsMobile";
import { NavBar } from "@/layout";
import { isModuleEnabled, registerAppModules } from "@/modules";
import { initializePlugins, OAuthCallback } from "@/modules/plugins";
import { AddDeviceProvider, SyncProvider } from "@/modules/sync";
import {
  getThemeNavigationHandler,
  ThemeProvider,
  ThemeTrialBar,
} from "@/modules/themes";
import {
  ThemedShellRoute,
  useThemedLayoutPending,
  useThemedLayoutSelection,
} from "@/modules/themes/lib/render/browser";
import {
  Albums,
  Artists,
  MainLayout,
  Playlists,
  Settings,
  Songs,
  Sync,
} from "@/pages";
import { TvBrowse, TvDetail, TvHome } from "@/pages/Tv";
import { registerPlatformBindings } from "@/platform";
import { PlaybackProvider, SongProvider, VisualizerProvider } from "@/providers";

import "@/events/job-notifications";
import "@/events/playlist-import-events";

// Register the app's modules first: their Dexie tables must be in the schema
// before anything opens the database. Every store access below reaches
// getWmmMusicDb(), which fixes the schema on open, so a later registration
// would throw.
const disposeAppModules = registerAppModules();

// Fill the core port slots from the platform's implementation set. The
// browser set is the default; a desktop or server entry point passes its own
// bindings, so swapping runtimes never edits this file.
registerPlatformBindings({
  plugins: isModuleEnabled("plugins"),
  themes: isModuleEnabled("themes"),
});
metadata.registerTagWriter();

// Restore jobs a previous session left unfinished, then re-import every
// configured source on startup so the library stays in sync
// with what's on the sources (local folders + remote servers).
void playlists.ensureFavorites().catch(() => { });

void system
  .resumeInterruptedJobs()
  .catch(() => new Set<string>())
  .then((restored) => sources.resyncAllSources(restored));

// Registers the lyrics provider registry, seeds the bundled example plugins,
// then registers the lyrics providers of any installed lyrics plugin.
if (isModuleEnabled("plugins")) {
  void initializePlugins().catch(() => { });
}

// Connect the bus to the command dispatcher: bus.invoke() -> registered
// handlers (providers/UI register commands; this makes them reachable).
const disconnectCommandDispatch = connectCommandDispatch();
// A hot reload re-runs this module; drop the old link so each command is
// dispatched once (two links would run play/pause twice and cancel out).
import.meta.hot?.dispose(disconnectCommandDispatch);

// Register the app's modules. Each module owns a namespace and publishes its
// contributions here, so adding a capability means adding a module to this
// list rather than editing a central switch table. A hot reload re-runs this
// module; drop the old registrations first.
import.meta.hot?.dispose(() => {
  disposeAppModules();
});

/**
 * Where `wmm.ui.navigate` sends each page. Kept separate from the route table
 * because theme navigation and the built-in tabs share these destinations.
 */
const NAVIGATE_PATHS: Readonly<Record<string, string>> = {
  songs: "/songs",
  albums: "/albums",
  artists: "/artists",
  playlists: "/playlists",
  sync: "/sync",
  settings: "/settings",
};

/**
 * The root route: a television gets the tile grid, everything else redirects
 * to the songs tab. Rendering `Songs` here instead would give the home path a
 * different route id from `songs/:mode?`, so the first Edit toggle would
 * unmount and remount the page (loader flash, lost scroll and selection).
 */
function HomeRoute() {
  const isTv = useIsTv();
  return isTv ? <TvHome /> : <Navigate to="/songs" replace />;
}

function App() {
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [aboutTab, setAboutTab] = useState<AboutTab>("about");
  const themedLayout = useThemedLayoutSelection();
  const themePending = useThemedLayoutPending();
  const builtinUi = themedLayout === undefined && !themePending;

  useEffect(() => {
    const handleContextMenu = (event: MouseEvent) => {
      const target = event.target as HTMLElement;

      if (target.closest("[data-context-menu]")) {
        return;
      }

      event.preventDefault();
    };

    window.addEventListener("contextmenu", handleContextMenu);

    return () => {
      window.removeEventListener("contextmenu", handleContextMenu);
    };
  }, []);

  useEffect(() => {
    ui.registerDefaultShortcuts();

    window.addEventListener("keydown", ui.handleKey);
    return () => window.removeEventListener("keydown", ui.handleKey);
  }, []);

  // Remote-control navigation. Installed whenever the television layout is in
  // use, so a TV browser that reports a desktop user agent and a fine pointer
  // still gets arrow-key navigation.
  const isTv = useIsTv();
  useEffect(
    () => ui.installTvNavigation({ force: isTv }),
    [isTv]
  );

  useEffect(() => {
    // The shortcut and the bus command both land on the shortcuts tab.
    const toggleShortcuts = () => {
      setAboutTab("shortcuts");
      setIsAboutOpen((prev) => !prev);
    };

    const sub = keyShortcut$.subscribe((shortcut) => {
      if (shortcut === "openShortcuts") toggleShortcuts();
    });

    // Also listen for the ui.openShortcuts command on the bus so any
    // gesture/configurable binding can open the shortcuts reference.
    const offCmd = wmmBus.onCommand("wmm.ui.openShortcuts", toggleShortcuts);

    return () => {
      sub.unsubscribe();
      offCmd();
    };
  }, []);

  const navigate = useNavigate();
  useEffect(() => {
    const offSettings = wmmBus.onCommand("wmm.ui.openSettings", () =>
      navigate("/settings")
    );
    const offNavigate = wmmBus.onCommand("wmm.ui.navigate", (payload) => {
      const page = payload?.page;
      if (!page) {
        console.warn(`[wmm.ui.navigate] Unknown page "${page}"`);
        return;
      }
      const themeHandler = getThemeNavigationHandler();
      if (page !== "settings" && themeHandler?.handlesPage(page)) {
        themeHandler.navigate(page);
        wmmBus.publish("wmm.ui.viewChanged", { view: page });
        return;
      }
      const path = NAVIGATE_PATHS[page];
      if (!path) {
        console.warn(`[wmm.ui.navigate] Unknown page "${page}"`);
        return;
      }
      navigate(path);
      wmmBus.publish("wmm.ui.viewChanged", { view: page });
    });

    return () => {
      offSettings();
      offNavigate();
    };
  }, [navigate]);

  return (
    <ThemeProvider>
      <SongProvider>
        <PlaybackProvider>
          <VisualizerProvider>
            <SyncProvider>
              <AddDeviceProvider>
                <div className="flex flex-col app-viewport">
                  {builtinUi && (
                    <header className="shrink-0 border-b pt-[env(safe-area-inset-top)]">
                      <NavBar
                        onOpenAbout={() => {
                          setAboutTab("about");
                          setIsAboutOpen(true);
                        }}
                      />
                    </header>
                  )}

                  <main className="flex-1 min-h-0 overflow-hidden">
                    <Routes>
                      {builtinUi ? (
                        <Route path="/" element={<MainLayout />}>
                          <Route path="/" element={<HomeRoute />} />
                          <Route path="songs/:mode?" element={<Songs />} />
                          <Route path="albums/:mode?" element={<Albums />} />
                          <Route path="artists/:mode?" element={<Artists />} />
                          <Route
                            path="playlists/:mode?"
                            element={<Playlists />}
                          />
                          <Route path="tv/songs" element={<TvDetail />} />
                          <Route path="tv/browse/:kind" element={<TvBrowse />} />
                          <Route path="tv/album/:albumId" element={<TvDetail />} />
                          <Route
                            path="tv/artist/:artistId"
                            element={<TvDetail />}
                          />
                          <Route
                            path="tv/playlist/:playlistId"
                            element={<TvDetail />}
                          />
                          {isModuleEnabled("sync") && (
                            <Route path="sync" element={<Sync />} />
                          )}
                        </Route>
                      ) : (
                        <Route
                          path="*"
                          element={
                            themedLayout === undefined ? (
                              <div className="h-full w-full" />
                            ) : (
                              <ThemedShellRoute selection={themedLayout} />
                            )
                          }
                        />
                      )}

                      <Route path="/settings" element={<Settings />} />
                      {isModuleEnabled("plugins") && (
                        <Route
                          path="/oauth/callback"
                          element={<OAuthCallback />}
                        />
                      )}
                    </Routes>

                    <AboutDialog
                      open={isAboutOpen}
                      onOpenChange={setIsAboutOpen}
                      tab={aboutTab}
                      onTabChange={setAboutTab}
                    />
                    <TvFullscreenPrompt />
                  </main>
                </div>
              </AddDeviceProvider>
            </SyncProvider>
          </VisualizerProvider>
        </PlaybackProvider>
      </SongProvider>
      <Toaster />
      <ModuleGate module="themes">
        <ThemeTrialBar />
      </ModuleGate>
    </ThemeProvider>
  );
}

export default App;
