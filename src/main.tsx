import "./index.css";

import { Component, StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { BrowserHistorySync } from "./lib/router/BrowserHistorySync.tsx";
import { syncTvOverrideFromUrl } from "./lib/tv/detectTv.ts";
import { applyThemeMirrorAtBoot } from "@/modules/themes/lib/runtime/browser";
import { isModuleEnabled } from "@/modules";
import { registerSW } from "virtual:pwa-register";
import { toast } from "@/components/ui/toast";
import { reportResourceIssues, validateAppResources } from "@/i18n";
import { I18nProvider } from "@/i18n/I18nProvider";
import App from "./App.tsx";

function formatError(error: unknown): string {
  if (error instanceof Error) return error.stack ?? error.message;
  return String(error);
}

function renderBootFailure(label: string, error: unknown): void {
  console.error(label, error);
  const root = document.getElementById("root");
  if (root && !root.hasChildNodes()) {
    root.innerHTML =
      '<pre style="padding:1rem;color:#b91c1c;font:12px/1.4 monospace;white-space:pre-wrap">' +
      label +
      "\n" +
      formatError(error)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;") +
      "</pre>";
  }
}

window.addEventListener("error", (event) => {
  renderBootFailure("[boot] uncaught error:", event.error ?? event.message);
});
window.addEventListener("unhandledrejection", (event) => {
  renderBootFailure("[boot] unhandled rejection:", event.reason);
});

class ErrorBoundary extends Component<
  { children: ReactNode },
  { error: unknown }
> {
  state = { error: null as unknown };
  static getDerivedStateFromError(error: unknown) {
    return { error };
  }
  componentDidCatch(error: unknown) {
    console.error("[boot] render error:", error);
  }
  render() {
    if (this.state.error) {
      return (
        <pre
          style={{
            padding: "1rem",
            color: "#b91c1c",
            font: "12px/1.4 monospace",
            whiteSpace: "pre-wrap",
          }}
        >
          [boot] render error:
          {formatError(this.state.error)}
        </pre>
      );
    }
    return this.props.children;
  }
}

try {
  // `?tv=1` is remembered before the first render, so the television layout
  // survives navigation on a device with no address bar.
  syncTvOverrideFromUrl();
  /**
   * The router's first entry, taken from the address bar.
   *
   * The app runs on a `MemoryRouter` and never rewrites the URL, so in-app
   * navigation leaves the address bar alone. A deep link still has to be
   * honoured on load: an OAuth provider redirects the browser to
   * `/oauth/callback?code=…`, and starting at `/` would drop the code. The
   * deployment base is stripped so the path matches the route table.
   */
  function initialEntry(): string {
    const base = import.meta.env.BASE_URL;
    const { pathname, search, hash } = window.location;
    const path =
      base !== "/" && pathname.startsWith(base)
        ? pathname.slice(base.length - 1)
        : pathname;

    return `${path}${search}${hash}`;
  }

  if (isModuleEnabled("themes")) applyThemeMirrorAtBoot();

  /**
   * Move a dev origin off the `localhost` hostname.
   *
   * Some providers reject `localhost` as a redirect URI and accept http only for
   * a loopback IP literal, so the OAuth callback has to arrive on `127.0.0.1`.
   * `sessionStorage` is origin-scoped, which means the PKCE verifier written
   * before the redirect would not be readable by the callback on the other
   * origin. Redirecting the whole app once, before anything is stored, keeps the
   * authorize start and the callback on one origin. Dev only: a deployed origin
   * is already https and must keep its own host.
   */
  if (import.meta.env.DEV && window.location.hostname === "localhost") {
    const target = new URL(window.location.href);
    target.hostname = "127.0.0.1";
    window.location.replace(target.toString());
  }

  if (import.meta.env.DEV) reportResourceIssues(validateAppResources());
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <ErrorBoundary>
        <MemoryRouter initialEntries={[initialEntry()]}>
          <BrowserHistorySync />
          <I18nProvider>
            <App />
          </I18nProvider>
        </MemoryRouter>
      </ErrorBoundary>
    </StrictMode>
  );
} catch (error) {
  renderBootFailure("[boot] mount error:", error);
}

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  const updateServiceWorker = registerSW({
    onNeedRefresh() {
      toast.add({
        id: "app-update",
        type: "info",
        title: "A new version is available",
        description: "Update to get the latest changes.",
        timeout: 0,
        actionProps: {
          children: "Update",
          onClick: () => void updateServiceWorker(true),
        },
      });
    },
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      if (registration.waiting) {
        void updateServiceWorker(true);
        return;
      }
      setInterval(() => void registration.update(), 60 * 60 * 1000);
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") void registration.update();
      });
    },
    onRegisterError(error) {
      console.warn("[pwa] service worker registration failed:", error);
    },
  });
}
