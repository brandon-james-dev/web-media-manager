import {
  ChevronLeft,
  ChevronRight,
  Eraser,
  Globe,
  Save,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/i18n";

/**
 * The form's action row: online search, reset, save, previous, next and close.
 * Reset and save live outside the form element, so both point at it by id.
 */
export function SongEditToolbar({
  formId,
  showSearch,
  hasDirty,
  editable,
  isPrevDisabled,
  isNextDisabled,
  onToggleSearch,
  onReset,
  onNavigatePrev,
  onNavigateNext,
  onClose,
}: {
  formId: string;
  showSearch: boolean;
  hasDirty: boolean;
  editable: boolean;
  isPrevDisabled?: boolean;
  isNextDisabled?: boolean;
  onToggleSearch: () => void;
  onReset: () => void;
  onNavigatePrev?: () => void;
  onNavigateNext?: () => void;
  onClose?: () => void;
}) {
  const { t } = useTranslation();

  return (
    <div className="mx-auto mt-3 max-w-4xl flex justify-center">
      <div className="flex gap-1 px-6 py-2">
        <Button
          variant={showSearch ? "default" : "secondary"}
          onClick={onToggleSearch}
          disabled={!editable}
        >
          <Globe /> {t("metadata.onlineSearch")}
        </Button>
        <Button
          variant="secondary"
          type="reset"
          form={formId}
          onClick={onReset}
          className={hasDirty ? "border-accent/50" : ""}
          disabled={!hasDirty}
        >
          <Eraser />
          {t("common.reset")}
        </Button>
        <Button
          type="submit"
          className="bg-accent/50 hover:bg-accent text-white"
          form={formId}
          disabled={!editable || !hasDirty}
        >
          <Save /> {t("common.save")}
        </Button>
        <Button
          variant="secondary"
          onClick={onNavigatePrev}
          disabled={isPrevDisabled}
          aria-label={t("metadata.previousSong")}
        >
          <ChevronLeft />
          {t("common.prev")}
        </Button>
        <Button
          variant="secondary"
          onClick={onNavigateNext}
          disabled={isNextDisabled}
          aria-label={t("metadata.nextSong")}
        >
          {t("common.next")}
          <ChevronRight />
        </Button>
        <Button variant="secondary" onClick={onClose}>
          <X />
          {t("common.close")}
        </Button>
      </div>
    </div>
  );
}
