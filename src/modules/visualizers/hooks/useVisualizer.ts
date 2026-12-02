import { createContext, useContext } from "react";
import { getModule } from "@/core/modules";

export interface VisualizerContextValue {
  /** The plugin the app renders; null when nothing is installed/selected. */
  activePluginId: string | null;
  setActivePluginId: (pluginId: string | null) => void;
  managerOpen: boolean;
  setManagerOpen: (open: boolean) => void;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
}

const VisualizerContext = createContext<VisualizerContextValue | null>(null);

/**
 * The value a consumer reads while the visualizers module is commented out of
 * `APP_MODULES`: nothing selected, no dialogs, and every setter a no-op.
 */
const DISABLED_VISUALIZER: VisualizerContextValue = {
  activePluginId: null,
  setActivePluginId: () => undefined,
  managerOpen: false,
  setManagerOpen: () => undefined,
  settingsOpen: false,
  setSettingsOpen: () => undefined,
};

function useVisualizer(): VisualizerContextValue {
  const context = useContext(VisualizerContext);
  if (context) return context;
  if (!getModule("visualizers")) return DISABLED_VISUALIZER;
  throw new Error("useVisualizer must be used inside VisualizerProvider");
}

export { VisualizerContext, useVisualizer };
