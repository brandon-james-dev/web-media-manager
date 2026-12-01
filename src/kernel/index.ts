/**
 * The application kernel: the lowest layer, which imports nothing from `src`
 * except itself.
 *
 * Everything above it — `core`, `lib`, `workers`, `components` — may depend on
 * the kernel, and the kernel depends on none of them. That one-way edge is what
 * keeps the module graph acyclic.
 *
 *   contracts   — tag, audio-property and artwork shapes
 *   metadata    — the `Metadata` tag/audio-property class
 *   repository  — generic storage contract, query shape, result envelope
 *
 * @example
 * ```ts
 * import type { ITagData } from "@/kernel";
 * ```
 * @example
 * ```ts
 * import { Metadata } from "@/kernel";
 * ```
 *
 * @module
 */
export * from "./contracts";
export * from "./metadata";
export * from "./repository";
