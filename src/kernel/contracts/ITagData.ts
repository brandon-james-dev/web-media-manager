import type { Metadata } from "@/kernel/metadata/Metadata";
import type { AUDIO_PROPERTY_KEYS } from "@/kernel/metadata/Metadata";

export type ITagData = Omit<Metadata, (typeof AUDIO_PROPERTY_KEYS)[number]>;
