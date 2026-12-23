import { defineConfig } from "vite-plus";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
import path from "path";
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

/** Version sourced from package.json so the app's version never drifts. */
const pkg = JSON.parse(readFileSync(path.resolve("package.json"), "utf-8")) as {
  version: string;
};

/** Short commit hash of the built revision, or "unknown" outside a checkout. */
function readCommitHash(): string {
  try {
    return execSync("git rev-parse --short=7 HEAD", {
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "unknown";
  }
}

const APP_NAME = "Web Media Manager";
const APP_SHORT_NAME = "Media Manager";

/** Offline PWA: precaches the app shell + experience; runtime-caches art and
 *  the subsonic API. `display: standalone` + a registered SW are what let
 *  mobile browsers (incl. Edge on Android) install it and hide the address
 *  bar when launched from the home screen. */
function PWA(base: string) {
  return VitePWA({
    registerType: "prompt",
    includeAssets: ["pwa/icon.svg", "pwa/icon-192.png", "pwa/icon-512.png"],
    manifest: {
      name: APP_NAME,
      short_name: APP_SHORT_NAME,
      description: "Offline-capable music library manager",
      theme_color: "#7c3aed",
      background_color: "#09090b",
      display: "standalone",
      orientation: "any",
      start_url: base,
      scope: base,
      icons: [
        {
          src: `${base}pwa/icon-192.png`,
          sizes: "192x192",
          type: "image/png",
          purpose: "any",
        },
        {
          src: `${base}pwa/icon-512.png`,
          sizes: "512x512",
          type: "image/png",
          purpose: "any",
        },
        {
          src: `${base}pwa/icon.svg`,
          sizes: "any",
          type: "image/svg+xml",
          purpose: "any",
        },
      ],
    },
    workbox: {
      globPatterns: ["**/*.{js,css,html,svg,png,ico,woff2}"],
      maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
      navigateFallback: `${base}index.html`,
      runtimeCaching: [
        // Album art / thumbnails / subsonic API streams — network-first so
        // fresh data wins online, fall back to cache offline.
        {
          urlPattern: ({ url }) =>
            url.pathname.startsWith("/subsonic") || url.pathname.includes("/art/"),
          handler: "NetworkFirst",
          options: {
            cacheName: "media-art",
            networkTimeoutSeconds: 4,
            expiration: { maxEntries: 300, maxAgeSeconds: 60 * 60 * 24 * 30 },
          },
        },
      ],
    },
    devOptions: { enabled: false }, // SW off in dev (stale-cache pain); real in build
  });
}

export default defineConfig(({ mode }) => {
  const base = mode === "github-pages" ? "/web-media-manager/" : "/";

  return {
    staged: {
      // --no-fmt: Oxfmt adds trailing commas the repo style omits, so running
      // it over staged files rewrote every file a commit touched. Lint autofix
      // and the type check still run; formatting stays a manual `vp fmt` call.
      "*": "vp check --fix --no-fmt",
    },
    // Oxfmt has no default config file, so without this it falls back to a
    // 100-column width and reformats the repo's 80-column style on every
    // commit. Pin the width the codebase is written in.
    fmt: {
      printWidth: 80,
    },
    base,

    define: {
      __APP_VERSION__: JSON.stringify(pkg.version),
      __APP_BUILD_TIME__: JSON.stringify(new Date().toISOString()),
      __APP_COMMIT_HASH__: JSON.stringify(readCommitHash()),
    },

    build: {
      chunkSizeWarningLimit: 1600,
      rollupOptions: {
        // `sharp` is a Node-only image library that `itunesdb-ts` reaches with
        // `await import("sharp")` from its Node artwork decoder. Bundling it
        // ran its top-level `createRequire(import.meta.url)` in the browser,
        // which throws `createRequire is not a function` and took the whole
        // app down at load. Leaving it external keeps the dynamic import as a
        // bare specifier that is never reached in a browser.
        external: ["sharp"],
        output: {
          // Rolldown replaces Rollup's `manualChunks` with named groups. The
          // entry chunk had grown past the warning limit because every
          // dependency landed in it, so the large, rarely changing libraries
          // get their own long-lived chunks instead.
          codeSplitting: {
            groups: [
              {
                name: "react",
                test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/,
              },
              {
                name: "vendor",
                // A group forces its matches into one eagerly loaded chunk,
                // so a Node-only package matched here would execute at load
                // even though only a dynamic import reaches it.
                test: /node_modules[\\/](?!sharp[\\/]|@img[\\/]|detect-libc[\\/])/,
              },
            ],
          },
        },
        onwarn(warning, warn) {
          // Node builtins (node:fs, node:path, node:crypto, module...) pulled
          // by itunesdb-ts's Node-only fs/checksum paths and taglib-wasm get
          // externalized for browser compatibility. Those are never called
          // in-browser (the browser uses createBrowserFs / the wasm wrapper),
          // so the per-module externalization notice is expected noise.
          const msg = typeof warning.message === "string" ? warning.message : "";
          if (
            msg.includes("externalized for browser compatibility") &&
            /node:|itunesdb-ts|taglib-wasm|sharp|detect-libc/.test(warning.id ?? msg)
          ) {
            return;
          }
          warn(warning);
        },
      },
    },

    plugins: [react({ compiler: true }), tailwindcss(), PWA(base)],

    // The worker bundle is built separately from the main one, so it needs the
    // same external. Without it the metadata worker inlined `sharp` and threw
    // `createRequire is not a function` at load, which broke every background
    // job (import, artwork, sync) rather than just the page.
    worker: {
      rolldownOptions: {
        external: ["sharp"],
      },
    },

    server: {
      /**
       * Bind the IPv4 loopback literal. Some providers reject `localhost` as a
       * redirect URI and accept http only for `127.0.0.1`, so the dev origin
       * has to answer on that host for the OAuth callback to land.
       */
      host: "127.0.0.1",
    },

    resolve: {
      alias: {
        "@": path.resolve(import.meta.dirname, "./src"),
      },
    },
  };
});
