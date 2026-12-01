import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useTranslation } from "@/i18n";
import {
  completePluginOAuth,
  pendingPluginOAuthId,
} from "@/lib/metadata-providers/plugin/pluginOAuth";
import { pluginSettingValues } from "@/lib/metadata-providers/plugin/pluginRequest";

type Phase = "working" | "done" | "error";

/**
 * Landing route for a plugin's OAuth redirect.
 *
 * The provider sends the browser back here with `code` and `state`. The code is
 * exchanged for tokens and stored, then the user is returned to Settings where
 * the provider now reads as connected. The exchange runs once per mount: a
 * second run would replay a code the provider has already burned.
 */
export function OAuthCallback() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [phase, setPhase] = useState<Phase>("working");
  const [message, setMessage] = useState<string>("");
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const code = params.get("code");
    const state = params.get("state");
    const denied = params.get("error");
    const pluginId = pendingPluginOAuthId();

    // A stale callback URL — a reload, a bookmark, or a restored session —
    // carries no code and has no request in flight. That is not a failure, so
    // send the user home instead of showing an authorization error.
    if (!denied && !code && !state && !pluginId) {
      navigate("/", { replace: true });
      return;
    }

    if (denied) {
      setPhase("error");
      setMessage(params.get("error_description") ?? denied);
      return;
    }

    if (!code || !state) {
      setPhase("error");
      setMessage(t("oauth.missingCode"));
      return;
    }

    if (!pluginId) {
      setPhase("error");
      setMessage(t("oauth.noPending"));
      return;
    }

    void (async () => {
      try {
        const values = await pluginSettingValues(pluginId);
        await completePluginOAuth(code, state, values);
        setPhase("done");
        // The code is spent and the tokens are stored, so leave the callback
        // URL behind. The router is a MemoryRouter and never rewrites the
        // address bar, so the URL is replaced explicitly — otherwise the
        // burned `code` and `state` stay on screen.
        window.setTimeout(() => {
          window.history.replaceState({}, "", import.meta.env.BASE_URL);
          navigate("/", { replace: true });
        }, 1200);
      } catch (error) {
        setPhase("error");
        setMessage(error instanceof Error ? error.message : String(error));
      }
    })();
  }, [params, t]);

  return (
    <div className="flex h-full w-full items-center justify-center p-6">
      <div className="flex w-full max-w-sm flex-col items-center gap-3 rounded-xl border bg-card p-6 text-center">
        {phase === "working" && (
          <>
            <Loader2
              className="size-6 animate-spin text-accent"
              aria-hidden="true"
            />
            <div className="text-sm text-muted-foreground" role="status">
              {t("oauth.finishing")}
            </div>
          </>
        )}

        {phase === "done" && (
          <>
            <CheckCircle2
              className="size-6 text-accent"
              aria-hidden="true"
            />
            <div className="text-sm" role="status">
              {t("oauth.connected")}
            </div>
            <Button size="sm" onClick={() => navigate("/settings")}>
              {t("oauth.backToSettings")}
            </Button>
          </>
        )}

        {phase === "error" && (
          <>
            <XCircle
              className="size-6 text-destructive"
              aria-hidden="true"
            />
            <div className="text-sm" role="alert">
              {t("oauth.failed")}
            </div>
            <div className="text-xs text-muted-foreground">{message}</div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate("/settings")}
            >
              {t("oauth.backToSettings")}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
