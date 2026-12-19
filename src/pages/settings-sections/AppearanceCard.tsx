import { Monitor, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AccentColorSelector } from "@/modules/themes/components/theme-provider";
import { useTranslation } from "@/i18n";
import { cn } from "cn";
import type { LanguageOption, SettingsForm } from "./types";

const THEME_OPTIONS = [
  { value: "light", labelKey: "settings.themeLight", icon: Sun },
  { value: "dark", labelKey: "settings.themeDark", icon: Moon },
  { value: "system", labelKey: "settings.themeSystem", icon: Monitor },
] as const;

/**
 * The appearance card: theme, accent color and language, saved together.
 * A theme can lock the scheme or the accent, which disables that control and
 * says why.
 */
export function AppearanceCard({
  settings,
  languageOptions,
  lockedScheme,
  accentLocked,
  onChange,
  onSave,
}: {
  settings: SettingsForm;
  languageOptions: readonly LanguageOption[];
  lockedScheme: string | undefined;
  accentLocked: boolean;
  onChange: (field: string, value: string | boolean) => void;
  onSave: () => void;
}) {
  const { t } = useTranslation();

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("settings.title")}</CardTitle>
        <CardDescription>{t("settings.description")}</CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="space-y-3">
          <Label>{t("settings.display")}</Label>

          <div className="flex flex-wrap gap-2">
            {THEME_OPTIONS.map(({ value, labelKey, icon: Icon }) => (
              <Button
                key={value}
                variant="outline"
                disabled={lockedScheme !== undefined}
                aria-pressed={settings.theme === value}
                className={cn(
                  settings.theme === value &&
                  "border-primary bg-primary/15 text-foreground hover:bg-primary/20 dark:border-primary dark:bg-primary/25 dark:hover:bg-primary/30"
                )}
                onClick={() => onChange("theme", value)}
              >
                <Icon />
                {t(labelKey)}
              </Button>
            ))}
          </div>

          {lockedScheme !== undefined && (
            <p className="text-sm text-muted-foreground">
              {t("settings.displayLockedByTheme")}
            </p>
          )}
        </div>

        <div className="space-y-3">
          <Label>{t("settings.accentColor")}</Label>

          <AccentColorSelector
            value={settings.accentColor}
            disabled={accentLocked}
            onChange={(color) => onChange("accentColor", color)}
          />

          {accentLocked && (
            <p className="text-sm text-muted-foreground">
              {t("settings.accentLockedByTheme")}
            </p>
          )}
        </div>

        <div className="space-y-3">
          <Label>{t("settings.language")}</Label>

          <Select
            value={settings.language}
            items={languageOptions}
            onValueChange={(value) => {
              const next = languageOptions.find(
                (option) => option.value === value
              );
              if (next) onChange("language", next.value);
            }}
          >
            <SelectTrigger className="w-full" aria-label={t("settings.language")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {languageOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Button onClick={onSave} className="w-full">
            {t("settings.save")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
