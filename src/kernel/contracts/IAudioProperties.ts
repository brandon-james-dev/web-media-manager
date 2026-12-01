import type { Metadata } from "@/kernel/metadata/Metadata";
import type { AUDIO_PROPERTY_KEYS } from "@/kernel/metadata/Metadata";

export type IAudioProperties = Pick<
  Metadata,
  (typeof AUDIO_PROPERTY_KEYS)[number]
>;
