import { template, text, type ResourceDescriptor } from "./descriptors";

/** Resource descriptors for the `settings` namespace. */
export const settingsResources = {
  "settings.title": text("The settings screen."),
  "settings.pageTitle": text("Heading of the settings and data screen."),
  "settings.description": text("Summary under the settings heading."),
  "settings.shortcuts": text("The keyboard shortcuts reference."),
  "settings.display": text("Light, dark or system display preference."),
  "settings.displayLockedByTheme": text(
    "Note that the active custom theme fixes the display preference."
  ),
  "settings.themeLight": text("Light colour theme."),
  "settings.themeDark": text("Dark colour theme."),
  "settings.themeSystem": text("Follow the operating system colour theme."),
  "settings.accentColor": text("Accent colour preference."),
  "settings.accentLockedByTheme": text(
    "Note that the active custom theme supplies its own accent colour."
  ),
  "settings.language": text("Display language preference."),
  "settings.languageAuto": template(
    "Language option that follows the browser, naming the detected language.",
    ["language"]
  ),
  "settings.saved": text("Confirmation shown after the settings are saved."),
  "settings.save": text("Saves the settings form."),
  "settings.shortcutOpenShortcuts": text(
    "Keyboard shortcut that opens the shortcuts reference."
  ),
  "settings.shortcutOpenSettings": text(
    "Keyboard shortcut that opens the settings screen."
  ),
  "settings.shortcutNext": text(
    "Keyboard shortcut that moves to the next song or album."
  ),
  "settings.shortcutPrev": text(
    "Keyboard shortcut that moves to the previous song or album."
  ),
  "settings.shortcutPlayPause": text(
    "Keyboard shortcut that toggles playback."
  ),
  "settings.shortcutQueue": text(
    "Keyboard shortcut that queues the selected song."
  ),
  "settings.shortcutEdit": text(
    "Keyboard shortcut that opens the advanced editor."
  ),
  "settings.shortcutFullscreen": text(
    "Keyboard shortcut that toggles the full screen now playing view."
  ),
  "settings.shortcutClose": text(
    "Keyboard shortcut that closes the editor."
  ),
  "settings.extensibility": text(
    "Heading of the settings card grouping custom themes and visualizer plugins."
  ),
  "settings.extensibilityDescription": text(
    "Explains what the extensibility card contains."
  ),
  "settings.visualizers": text("Heading of the visualizer plugins section."),
  "settings.visualizersDescription": text(
    "Summary under the visualizer plugins heading."
  ),
  "settings.installPlugins": text("Opens the visualizer plugin manager."),
  "settings.lyricsProviders": text(
    "Heading of the lyrics providers section."
  ),
  "settings.lyricsProvidersDescription": text(
    "Summary under the lyrics providers heading."
  ),
  "settings.installLyricsPlugins": text(
    "Opens the lyrics plugin manager."
  ),
  "settings.musicSources": text(
    "Heading of the music source plugins section."
  ),
  "settings.musicSourcesDescription": text(
    "Summary under the music source plugins heading."
  ),
  "settings.installSourcePlugins": text(
    "Opens the music source plugin manager."
  ),
  "settings.lyricsSettings": text(
    "Opens the lyrics settings dialog."
  ),
  "settings.lyricsSettingsDescription": text(
    "Summary under the lyrics settings dialog title."
  ),
  "settings.lyricsProviderBuiltin": text(
    "Badge marking a lyrics provider that ships with the app."
  ),
  "settings.lyricsProviderPlugin": text(
    "Badge marking a lyrics provider installed as a plugin."
  ),
  "settings.metadataProviders": text(
    "Section heading for the online metadata provider list."
  ),
  "settings.metadataSettings": text(
    "Button that opens a metadata provider plugin's settings."
  ),
  "settings.metadataProvidersDescription": text(
    "Section summary for the online metadata provider list."
  ),
  "settings.installMetadataPlugins": text(
    "Button that opens the metadata plugin manager dialog."
  ),
  "settings.metadataPluginsTitle": text(
    "Title of the metadata plugins dialog."
  ),
  "settings.metadataPluginsDescription": text(
    "Summary under the metadata plugins dialog title."
  ),
  "settings.installMetadataPlugin": text(
    "Submit button in the metadata plugins dialog."
  ),
  "settings.removeMetadataPlugin": text(
    "Remove button in the metadata plugins dialog."
  ),
  "settings.lyricsPluginsTitle": text(
    "Title of the lyrics plugin manager dialog."
  ),
  "settings.lyricsPluginsDescription": text(
    "Summary under the lyrics plugins dialog title."
  ),
  "settings.sourcePluginsTitle": text(
    "Title of the music source plugins dialog."
  ),
  "settings.sourcePluginsDescription": text(
    "Summary under the music source plugins dialog title."
  ),
  "settings.installSourcePlugin": text(
    "Submit button in the music source plugins dialog."
  ),
  "settings.removeSourcePlugin": text(
    "Remove button in the music source plugins dialog."
  ),
  "settings.removeLyricsPlugin": text(
    "Remove button in the lyrics plugins dialog."
  ),
  "settings.removePlugin": text(
    "Remove button for a plugin kind with no specific label."
  ),
  "settings.installLyricsPlugin": text(
    "Submit button in the lyrics plugins dialog."
  ),
  "settings.noLyricsPluginsInstalled": text(
    "Shown in the lyrics plugin manager when no lyrics plugin is installed."
  ),
  "settings.lyricsApplicationId": text(
    "Label of the lyrics provider application id field."
  ),
  "settings.lyricsApplicationIdDescription": text(
    "Explains what the lyrics provider application id is used for."
  ),
  "settings.lyricsApplicationIdPlaceholder": text(
    "Placeholder of the lyrics provider application id field."
  ),
  "settings.lyricsSaved": text(
    "Toast shown after the lyrics settings are saved."
  ),
  "settings.data": text("Heading of the song data card."),
  "settings.dataDescription": text("Summary under the song data heading."),
  "settings.clearDatabase": text(
    "Label of the action that clears every song."
  ),
  "settings.clearDatabaseTitle": text(
    "Title of the dialog that confirms clearing every song."
  ),
  "settings.clearDatabaseDescription": text(
    "Explains that clearing the song database cannot be undone."
  ),
  "settings.songsCleared": text(
    "Toast shown after every song is cleared from the database."
  ),
  "settings.themeTrialPrompt": template(
    "Bar shown after a theme is applied, counting down the seconds until it reverts.",
    ["seconds"]
  ),
  "settings.themeTrialKeep": text(
    "Keeps the newly applied theme and dismisses the trial bar."
  ),
  "settings.themeTrialRevert": text(
    "Restores the previous theme from the trial bar."
  ),
  "settings.themes": text("Heading of the custom theme packages section."),
  "settings.themesDescription": text(
    "Explains the custom themes section of the extensibility card."
  ),
  "settings.themeBuiltIn": text("Selects the theme the app ships with."),
  "settings.themeBuiltInDescription": text(
    "Second line of the built-in theme row in the custom themes list."
  ),
  "settings.themeInstall": text("Opens the file picker for a theme ZIP."),
  "settings.themeReset": text("Returns to the built-in theme."),
  "settings.themeResetDone": text(
    "Toast shown after the built-in theme is restored."
  ),
  "settings.themeRemoveNamed": template(
    "Removes the named theme, as the button's accessible label.",
    ["name"]
  ),
  "settings.themeRemoveTitle": text(
    "Title of the dialog that confirms removing a theme."
  ),
  "settings.themeRemoveDescription": template(
    "Explains that the named theme and its files are deleted.",
    ["name"]
  ),
  "settings.themeInstallFailed": text(
    "Title shown when a theme package has errors and cannot be installed."
  ),
  "settings.themeByAuthor": template("Names the theme's author.", ["author"]),
  "settings.themeVersion": template("Names the theme's version.", ["version"]),
  "settings.themeChangeUpdate": template(
    "Says the package updates the installed version.",
    ["from", "to"]
  ),
  "settings.themeChangeReinstall": template(
    "Asks whether to reinstall a version that is already installed.",
    ["version"]
  ),
  "settings.themeChangeDowngrade": template(
    "Warns that the package is older than the installed version.",
    ["installed", "incoming"]
  ),
  "settings.themeActionInstall": text("Installs the reviewed theme."),
  "settings.themeActionUpdate": text("Updates the installed theme."),
  "settings.themeActionReinstall": text("Reinstalls the installed theme."),
  "settings.themeActionDowngrade": text(
    "Installs the older package after the warning."
  ),
  "settings.themeInstalled": template(
    "Toast shown after the named theme is installed.",
    ["name"]
  ),
  "settings.themeApplyFailed": text(
    "Toast shown when the chosen theme could not be applied."
  ),
  "settings.themeCrashReverted": text(
    "Toast shown when a theme layout crashed and the theme was turned off."
  ),
} as const satisfies Record<string, ResourceDescriptor>;
