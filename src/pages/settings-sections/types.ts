import type { LanguagePreference } from "@/i18n";

/** The settings form's draft values, saved as one unit. */
export interface SettingsForm {
  theme: string;
  accentColor: string;
  language: LanguagePreference;
}

/** One entry in the language picker. */
export interface LanguageOption {
  value: LanguagePreference;
  label: string;
}
