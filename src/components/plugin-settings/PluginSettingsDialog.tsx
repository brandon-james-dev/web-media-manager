import { CheckCircle2, Link2, RotateCcw, Unlink } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";

import type {
  PluginSettingDescriptor,
  PluginSettingValue,
  PluginSettingsValues,
} from "@/core/plugins";
import { isPluginMetadataProvider, isPluginSourceProvider } from "@/core/plugins";
import {
  useInstalledPlugins,
  usePluginSettings,
  useResetPluginSettings,
  useSavePluginSettings,
  visualizerKeys,
} from "@/hooks";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { useTranslation } from "@/i18n";
import {
  beginPluginOAuth,
  clearPluginOAuthTokens,
  hasPluginOAuthTokens,
} from "@/lib/metadata-providers/plugin/pluginOAuth";
import { pluginSettingValues } from "@/lib/metadata-providers/plugin/pluginRequest";
import type { PluginSettingsDialogProps } from "./PluginSettingsDialogProps";

function formatNumber(value: number, step: number): string {
  const decimals = Math.min(3, Math.max(0, Math.ceil(-Math.log10(step))));
  return value.toFixed(decimals);
}

function SettingControl({
  descriptor,
  value,
  onChange,
}: {
  descriptor: PluginSettingDescriptor;
  value: PluginSettingValue | undefined;
  onChange: (value: PluginSettingValue) => void;
}) {
  switch (descriptor.type) {
    case "number": {
      const current =
        typeof value === "number" ? value : descriptor.default;
      const min = descriptor.min ?? 0;
      const max = descriptor.max ?? 100;
      const step = descriptor.step ?? 0.01;

      return (
        <Slider
          className="w-full"
          value={[current]}
          min={min}
          max={max}
          step={step}
          onValueChange={(next) => {
            const raw = Array.isArray(next) ? next[0] : next;
            if (typeof raw === "number") {
              onChange(raw);
            }
          }}
        />
      );
    }
    case "boolean":
      return (
        <Switch
          checked={typeof value === "boolean" ? value : descriptor.default}
          onCheckedChange={onChange}
        />
      );
    case "select":
      return (
        <Select
          value={typeof value === "string" ? value : descriptor.default}
          items={descriptor.options.map((option) => ({
            value: option.value,
            label: option.label,
          }))}
          onValueChange={(next) => {
            if (typeof next === "string") {
              onChange(next);
            }
          }}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {descriptor.options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    case "color":
      return (
        <Input
          type="color"
          className="h-8 w-16 p-1"
          value={typeof value === "string" ? value : descriptor.default}
          onChange={(event) => onChange(event.target.value)}
        />
      );
    case "string":
      return (
        <Input
          type={descriptor.secret ? "password" : "text"}
          autoComplete={descriptor.secret ? "off" : undefined}
          value={typeof value === "string" ? value : descriptor.default}
          maxLength={descriptor.maxLength}
          onChange={(event) => onChange(event.target.value)}
        />
      );
  }
}

/**
 * Schema-driven settings for one installed plugin, whatever its kind.
 *
 * The manifest declares each setting's type, range and default; this dialog
 * renders the matching control and persists values through the manager, so
 * plugins never touch storage themselves. A `secret` string renders as a
 * password field and is stored encrypted rather than in the settings row.
 * Reset deletes the stored row and restores the manifest defaults.
 */
export function PluginSettingsDialog({
  pluginId,
  open,
  onOpenChange,
  className,
}: PluginSettingsDialogProps) {
  const { t } = useTranslation();
  const { data: plugins } = useInstalledPlugins();
  const { data: settings } = usePluginSettings(pluginId);
  const save = useSavePluginSettings(pluginId);
  const reset = useResetPluginSettings(pluginId);
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<PluginSettingsValues>({});
  const draftFor = useRef<string | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<PluginSettingsValues | null>(null);
  const saveRef = useRef(save.mutate);
  saveRef.current = save.mutate;

  // Adopt the stored values when the dialog switches plugin. Echoes of our own
  // saves must not overwrite the draft, or a slider snaps back to an older
  // value mid-drag.
  useEffect(() => {
    if (!settings || draftFor.current === pluginId) {
      return;
    }
    draftFor.current = pluginId;
    setDraft(settings);
  }, [settings, pluginId]);

  // Persist the last value once the drag settles, and flush on close.
  useEffect(
    () => () => {
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
      }
      const values = pending.current;
      if (values) {
        saveRef.current(values);
      }
    },
    []
  );

  const plugin = plugins?.find((entry) => entry.id === pluginId);
  const descriptors = plugin?.manifest.settings ?? [];
  const provider = plugin?.manifest.provider;
  const oauth =
    provider && isPluginMetadataProvider(provider)
      ? provider.oauth
      : provider && isPluginSourceProvider(provider)
        ? provider.oauth
        : undefined;
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);

  // Token presence is read from the encrypted store, not the settings row, so
  // it is refreshed whenever the dialog opens or the plugin changes.
  useEffect(() => {
    if (!pluginId) {
      setConnected(false);
      return;
    }
    let cancelled = false;
    hasPluginOAuthTokens(pluginId)
      .then((has) => {
        if (!cancelled) setConnected(has);
      })
      .catch(() => {
        if (!cancelled) setConnected(false);
      });
    return () => {
      cancelled = true;
    };
  }, [pluginId, open]);

  /** Persist the draft now, so the client id is stored before the redirect. */
  function flushDraft() {
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    const values = pending.current;
    pending.current = null;
    if (values) {
      saveRef.current(values);
    }
  }

  async function connect() {
    if (!pluginId || !oauth) return;
    setConnectError(null);
    setConnecting(true);
    try {
      flushDraft();
      const values = await pluginSettingValues(pluginId);
      const url = await beginPluginOAuth(pluginId, oauth, values);
      window.location.assign(url);
    } catch (error) {
      setConnectError(error instanceof Error ? error.message : String(error));
      setConnecting(false);
    }
  }

  async function disconnect() {
    if (!pluginId) return;
    await clearPluginOAuthTokens(pluginId);
    setConnected(false);
  }

  function update(key: string, value: PluginSettingValue) {
    const next = { ...draft, [key]: value };
    setDraft(next);
    pending.current = next;
    // A runtime host reads settings from this cache entry, so publish the
    // change now and let the write to storage catch up.
    queryClient.setQueryData(
      visualizerKeys.settings(pluginId ?? "none"),
      next
    );
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
    }
    saveTimer.current = setTimeout(() => {
      saveTimer.current = null;
      const values = pending.current;
      pending.current = null;
      if (values) {
        saveRef.current(values);
      }
    }, 120);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn("sm:max-w-md", className)}>
        <DialogHeader>
          <DialogTitle>
            {plugin
              ? t("visualizer.settingsNamed", [plugin.name])
              : t("visualizer.settings")}
          </DialogTitle>
          <DialogDescription>
            {t("visualizer.settingsDescription")}
          </DialogDescription>
        </DialogHeader>

        {!plugin ? (
          <p className="text-sm text-muted-foreground">
            {t("visualizer.selectToConfigure")}
          </p>
        ) : descriptors.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t("visualizer.noSettings")}
          </p>
        ) : (
          <ScrollArea className="max-h-[60vh]">
            <div className="flex flex-col gap-4 pr-2">
              {descriptors.map((descriptor) => (
                <div key={descriptor.key} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor={`setting-${descriptor.key}`}>
                      {descriptor.label}
                    </Label>
                    {descriptor.type === "number" && (
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {formatNumber(
                          typeof draft[descriptor.key] === "number"
                            ? (draft[descriptor.key] as number)
                            : descriptor.default,
                          descriptor.step ?? 0.01
                        )}
                      </span>
                    )}
                  </div>
                  <SettingControl
                    descriptor={descriptor}
                    value={draft[descriptor.key]}
                    onChange={(value) => update(descriptor.key, value)}
                  />
                  {descriptor.description && (
                    <p className="text-xs text-muted-foreground">
                      {descriptor.description}
                    </p>
                  )}
                </div>
              ))}

              {oauth && (
                <div className="flex flex-col gap-2 rounded-lg border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm">
                      {connected ? (
                        <CheckCircle2
                          className="size-4 text-accent"
                          aria-hidden="true"
                        />
                      ) : (
                        <Link2
                          className="size-4 text-muted-foreground"
                          aria-hidden="true"
                        />
                      )}
                      {connected
                        ? t("oauth.statusConnected")
                        : t("oauth.statusDisconnected")}
                    </div>

                    {connected ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void disconnect()}
                      >
                        <Unlink />
                        {t("oauth.disconnect")}
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        disabled={connecting}
                        onClick={() => void connect()}
                      >
                        <Link2 />
                        {t("oauth.connect")}
                      </Button>
                    )}
                  </div>

                  {connectError && (
                    <p className="text-xs text-destructive" role="alert">
                      {connectError}
                    </p>
                  )}
                </div>
              )}

              <Button
                size="sm"
                variant="outline"
                className="self-start"
                disabled={reset.isPending}
                onClick={() => {
                  if (saveTimer.current) {
                    clearTimeout(saveTimer.current);
                    saveTimer.current = null;
                  }
                  pending.current = null;
                  reset.mutate(undefined, {
                    onSuccess: (values) => setDraft(values),
                  });
                }}
              >
                <RotateCcw />
                {t("visualizer.resetDefaults")}
              </Button>
            </div>
          </ScrollArea>
        )}
      </DialogContent>
    </Dialog>
  );
}
