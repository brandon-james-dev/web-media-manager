import type { MusicSource } from "@/models";


export interface AddMusicSourceProps {
    onSourceAdded?: () => void | Promise<void>;
    compact?: boolean;
    /**
     * Render the flow in place instead of in a dialog: the trigger button is
     * replaced by the type list / form once opened.
     */
    inline?: boolean;
    /** Called when an edit-mode dialog closes (so the caller can clear the editing source). */
    onClose?: () => void;
    /**
     * When set, the dialog opens in EDIT mode: it skips the source-type list,
     * pre-fills the config form with the stored source's config, and the
     * submit calls the strategy's `updateSource` instead of `add`.
     */
    editingSource?: MusicSource | null;
}
