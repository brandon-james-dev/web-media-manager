import {
  ANALYSIS_FFT_SIZE,
  type SongAnalysis,
  type SongAnalysisSample,
} from "@/modules/visualizers/core";

/** Samples stored per second of audio. 20 Hz is smooth enough to interpolate. */
export const SONG_ANALYSIS_RATE = 20;

type AudioContextCtor = typeof AudioContext;

function audioContextCtor(): AudioContextCtor | undefined {
  if (typeof window === "undefined") return undefined;

  const scoped = window as Window & { webkitAudioContext?: AudioContextCtor };
  return window.AudioContext ?? scoped.webkitAudioContext;
}

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

/**
 * Analyse decoded audio into the stored `SongAnalysis` form.
 *
 * This is the provider-neutral producer: it needs only the song's bytes, so it
 * serves any source whose audio the app can read — a local file, a Subsonic or
 * WebDAV stream, or a media element pointed at a preview URL. A source that
 * exposes no readable bytes (a DRM-protected stream) cannot use it, and the
 * visualizer falls back to a silent frame.
 *
 * The result is a coarse per-sample band summary rather than a full FFT sweep:
 * it is stored per song, so size matters more than spectral detail, and the
 * frame source interpolates between samples.
 *
 * Returns `null` when the browser cannot decode the format.
 */
export async function computeSongAnalysis(
  songId: string,
  bytes: ArrayBuffer,
  rate: number = SONG_ANALYSIS_RATE
): Promise<SongAnalysis | null> {
  const Ctor = audioContextCtor();
  if (!Ctor) return null;

  const context = new Ctor();

  try {
    // `decodeAudioData` detaches the buffer it is given, so hand it a copy.
    const audio = await context.decodeAudioData(bytes.slice(0));
    const channel = audio.getChannelData(0);
    const sampleRate = audio.sampleRate;
    const step = Math.max(1, Math.floor(sampleRate / rate));
    const samples: SongAnalysisSample[] = [];

    for (let start = 0; start < channel.length; start += step) {
      const end = Math.min(start + step, channel.length);

      let sumSquares = 0;
      let peak = 0;
      for (let index = start; index < end; index += 1) {
        const value = channel[index];
        sumSquares += value * value;
        const magnitude = Math.abs(value);
        if (magnitude > peak) peak = magnitude;
      }

      const volume = clamp01(Math.sqrt(sumSquares / (end - start)) * 2);

      // One spectrum bin per band, derived from the sample's peak amplitude.
      // A true per-band split would need an FFT per sample; the stored form
      // trades that detail for a small record.
      const spectrum = new Float32Array(ANALYSIS_FFT_SIZE);
      const bass = clamp01(peak);
      const mid = clamp01(volume);
      const treble = clamp01(peak * 0.5);
      spectrum[0] = bass;
      spectrum[1] = mid;
      spectrum[2] = treble;

      samples.push({
        time: start / sampleRate,
        bass,
        mid,
        treble,
        volume,
        spectrum,
      });
    }

    return {
      songId,
      sampleRate: rate,
      duration: audio.duration,
      samples,
      createdAt: Date.now(),
    };
  } catch {
    return null;
  } finally {
    void context.close();
  }
}
