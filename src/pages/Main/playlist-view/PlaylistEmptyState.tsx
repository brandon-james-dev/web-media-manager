import { useTranslation } from "@/i18n";

/** The placeholder shown when no playlist is open. */
export function PlaylistEmptyState() {
  const { t } = useTranslation();

  return (
    <div className="relative flex flex-1 items-center justify-center overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 text-accent opacity-[0.16] bg-[radial-gradient(circle,currentColor_1.25px,transparent_1.75px)] bg-size-[18px_18px]"
        style={{
          maskImage:
            "linear-gradient(to right, transparent 0%, #000 26%, #000 74%, transparent 100%), linear-gradient(to bottom, transparent 0%, #000 32%, #000 68%, transparent 100%)",
          maskComposite: "intersect",
          WebkitMaskImage:
            "linear-gradient(to right, transparent 0%, #000 26%, #000 74%, transparent 100%), linear-gradient(to bottom, transparent 0%, #000 32%, #000 68%, transparent 100%)",
          WebkitMaskComposite: "source-in",
        }}
      />
      <span className="relative rounded-2xl bg-background/80 px-6 py-3 text-sm text-muted-foreground backdrop-blur-sm">
        {t("playlist.select")}
      </span>
    </div>
  );
}
