import { Cpu, Loader2, Pencil, RefreshCw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Item } from "@/components/ui/item";
import { sourceKindBadge } from "@/components/source-kind/sourceKindUi";
import type { MusicSource } from "@/models";
import { cn } from "cn";
import { useTranslation } from "@/i18n";

/**
 * Badge naming the type of a music source, resolved from the source kind's
 * presentation registry (each kind owns its badge).
 */
export function SourceKindBadge({ source }: { source: MusicSource }) {
  const { t } = useTranslation();
  const badge = sourceKindBadge(source.kind);
  if (badge) return badge;
  return (
    <Badge variant="secondary">
      <Cpu />
      {t("source.kindServer")}
    </Badge>
  );
}

/**
 * One configured music source. Desktop keeps it on one line (name and badge
 * left, actions right); compact layouts stack, so the name gets the first
 * line and the badge plus wider touch buttons sit below it.
 */
export function SourceRow({
  source,
  isCompact,
  removing,
  syncing,
  canEdit,
  canSync,
  onEdit,
  onSync,
  onRemoveRequest,
}: {
  source: MusicSource;
  isCompact: boolean;
  removing: boolean;
  syncing: boolean;
  canEdit: boolean;
  canSync: boolean;
  onEdit: () => void;
  onSync: () => void;
  onRemoveRequest: () => void;
}) {
  const { t } = useTranslation();

  return (
    <Item
      className={cn(
        "p-0",
        isCompact
          ? "flex flex-col items-stretch gap-1.5 py-2"
          : "flex items-center justify-between gap-1"
      )}
    >
      <div className="flex items-center gap-2 pl-2 min-w-0 overflow-hidden">
        <span className="truncate">{source.name}</span>
        {!isCompact && <SourceKindBadge source={source} />}
      </div>

      <div
        className={cn(
          "flex items-center gap-1 shrink-0",
          isCompact ? "pl-1" : undefined
        )}
      >
        {isCompact && <SourceKindBadge source={source} />}
        {removing ? (
          <span
            role="status"
            aria-label={t("source.removing")}
            className={cn(
              "flex items-center justify-center",
              isCompact ? "px-3" : "px-2"
            )}
          >
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          </span>
        ) : (
          <>
            {canEdit && (
              <Button
                variant="ghost"
                size="icon"
                className={isCompact ? "w-auto px-3" : undefined}
                aria-label={t("source.editNamed", [source.name])}
                onClick={onEdit}
              >
                <Pencil className="h-4 w-4" />
              </Button>
            )}

            {canSync && (
              <Button
                variant="ghost"
                size="icon"
                className={isCompact ? "w-auto px-3" : undefined}
                aria-label={t("source.syncNamed", [source.name])}
                disabled={syncing}
                onClick={onSync}
              >
                {syncing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
              </Button>
            )}

            <Button
              variant="secondary"
              size="icon"
              className={isCompact ? "w-auto px-3" : undefined}
              aria-label={t("source.removeNamed", [source.name])}
              onClick={onRemoveRequest}
            >
              <X className="h-4 w-4" />
            </Button>
          </>
        )}
      </div>
    </Item>
  );
}
