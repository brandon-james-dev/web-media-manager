import { Button } from "@/components/ui/button";
import { useTranslation } from "@/i18n";
import { ListMusic, MonitorSmartphone, X } from "lucide-react";

/** Which compact view the sidebar is showing. */
export type SidebarView = "playlists" | "sync";

interface LibrarySidebarProps {
  view: SidebarView;
  onClose: () => void;
  /** The compact view to show. Supplied by the page, not imported here. */
  children: React.ReactNode;
}

/**
 * The right sidebar chrome: title, close button, and a slot for the content.
 *
 * The content is passed in rather than imported so this component does not
 * depend on `pages/Main`, which imports it back. The page composes the two in
 * `pages/Main/LibrarySidebarContent`.
 */
export function LibrarySidebar({
  view,
  onClose,
  children,
}: LibrarySidebarProps) {
  const { t } = useTranslation();

  const isPlaylists = view === "playlists";

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <div className="flex items-center gap-2 border-b px-3 py-2">
        {isPlaylists ? (
          <ListMusic className="size-4 shrink-0" aria-hidden="true" />
        ) : (
          <MonitorSmartphone className="size-4 shrink-0" aria-hidden="true" />
        )}
        <span className="flex-1 truncate text-sm font-semibold">
          {isPlaylists ? t("navigation.playlists") : t("sync.title")}
        </span>
        <Button
          size="icon"
          variant="ghost"
          className="shrink-0"
          title={t("navigation.closeSidebar")}
          aria-label={t("navigation.closeSidebar")}
          onClick={onClose}
        >
          <X />
        </Button>
      </div>

      <div className="min-h-0 flex-1 overflow-hidden">{children}</div>
    </div>
  );
}
