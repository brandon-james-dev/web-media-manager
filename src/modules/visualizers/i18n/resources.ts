import { template, text, type ResourceDescriptor } from "../../../i18n/resources/descriptors";

/** Resource descriptors for the `visualizer` namespace. */
export const visualizerResources = {
  "visualizer.title": text("The audio visualizer."),
  "visualizer.select": text("Chooses which visualizer to show."),
  "visualizer.settings": text("Opens settings for the active visualizer."),
  "visualizer.loadingPlugins": text(
    "Shown while the installed plugins are read."
  ),
  "visualizer.noneInstalled": text(
    "Shown when no visualizer plugin is installed."
  ),
  "visualizer.noVisualizerInstalled": text(
    "Shown in the visualizer host when no plugin is installed."
  ),
  "visualizer.installVisualizer": text(
    "Opens the plugin manager to install a visualizer."
  ),
  "visualizer.loadingVisualizer": text(
    "Shown while the visualizer plugin is loading."
  ),
  "visualizer.unknownAuthor": text(
    "Stand-in author name for a plugin without one."
  ),
  "visualizer.configureNamed": template(
    "Accessible name of the button that opens the named plugin's settings.",
    ["name"]
  ),
  "visualizer.pluginsTitle": text("Heading of the plugin manager dialog."),
  "visualizer.pluginsDescription": text(
    "Summary under the plugin manager heading."
  ),
  "visualizer.installed": text("Tab that lists the installed plugins."),
  "visualizer.install": text("Tab that installs a plugin from an archive."),
  "visualizer.fieldId": text("Plugin id field of the details list."),
  "visualizer.fieldRuntime": text(
    "Plugin runtime field of the details list."
  ),
  "visualizer.fieldAuthor": text("Plugin author field of the details list."),
  "visualizer.fieldEntry": text(
    "Plugin entry file field of the details list."
  ),
  "visualizer.fieldFiles": text(
    "Plugin file count field of the details list."
  ),
  "visualizer.fieldSize": text("Plugin size field of the details list."),
  "visualizer.fieldInstalled": text(
    "Plugin install date field of the details list."
  ),
  "visualizer.removeConfirm": template(
    "Asks before removing the named plugin and its stored files.",
    ["name"]
  ),
  "visualizer.removePlugin": text("Removes the selected plugin."),
  "visualizer.selectToSeeDetails": text(
    "Shown when no plugin is selected."
  ),
  "visualizer.pluginZip": text("Label of the plugin archive field."),
  "visualizer.zipHint": text(
    "Explains what the plugin archive must contain."
  ),
  "visualizer.chooseZip": text(
    "Placeholder of the plugin archive picker when nothing is chosen."
  ),
  "visualizer.browse": text("Button that opens the archive picker."),
  "visualizer.updateIfInstalled": text(
    "Replaces a plugin that is already installed."
  ),
  "visualizer.updateIfInstalledHint": text(
    "Explains what replacing a plugin does."
  ),
  "visualizer.installing": text(
    "Shown while a plugin archive is installed."
  ),
  "visualizer.installPlugin": text("Installs the chosen plugin archive."),
  "visualizer.installFailed": text(
    "Notification title when a plugin archive fails to install."
  ),
  "visualizer.removeFailed": text(
    "Notification title when a plugin cannot be removed."
  ),
  "visualizer.runtimeFailed": text(
    "Notification title when a visualizer stops with an error."
  ),
  "visualizer.loadingExample": text(
    "Shown while the example plugin is downloaded."
  ),
  "visualizer.installExample": text("Installs the bundled example plugin."),
  "visualizer.installedNamed": template(
    "Confirmation naming the plugin and version that were installed.",
    ["name", "version"]
  ),
  "visualizer.exampleNotFound": template(
    "Shown when the example plugin could not be downloaded.",
    ["status"]
  ),
  "visualizer.settingsNamed": template(
    "Heading of the named plugin's settings dialog.",
    ["name"]
  ),
  "visualizer.settingsDescription": text(
    "Explains where plugin settings are stored."
  ),
  "visualizer.selectToConfigure": text(
    "Shown when no visualizer is selected to configure."
  ),
  "visualizer.noSettings": text(
    "Shown when the selected visualizer declares no settings."
  ),
  "visualizer.resetDefaults": text(
    "Restores the plugin settings to their defaults."
  ),
  "visualizer.runtimeWebgl": text(
    "Runtime that renders a WebGL fragment shader."
  ),
  "visualizer.runtimeCanvas2d": text(
    "Runtime that renders a Canvas 2D plugin module."
  ),
  "visualizer.runtimeWasm": text(
    "Runtime that runs a WebAssembly module."
  ),
} as const satisfies Record<string, ResourceDescriptor>;
