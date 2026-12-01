import {
  ANALYSIS_FFT_SIZE,
  createAnalysisFrame,
  resetAnalysisFrame,
  type AnalysisFrame,
} from "@/core/contracts/AnalysisFrame";
import type { SongAnalysis } from "@/core/contracts/SongAnalysis";

/**
 * Turns a stored `SongAnalysis` into `AnalysisFrame`s.
 *
 * Drop-in for `AnalyserFrameSource`: same `read(currentTime, duration)` shape,
 * so a visualizer cannot tell which one produced the frame. It exists because
 * some playback paths have no readable audio graph — a DRM-protected stream
 * isolates its samples — and a song analysed ahead of time can still drive the
 * visuals from its playback position.
 *
 * Samples are interpolated so a coarse analysis (a few per second) does not
 * step visibly between frames. Buffers are allocated once and reused, matching
 * the live source's no-allocation-per-frame rule.
 */
export class PrecomputedFrameSource {
  private readonly analysis: SongAnalysis;
  private readonly frame: AnalysisFrame = createAnalysisFrame();
  private cursor = 0;

  constructor(analysis: SongAnalysis) {
    this.analysis = analysis;
  }

  /** Read the frame for a playback position. The object is reused. */
  read(currentTime: number, duration: number): AnalysisFrame {
    const frame = this.frame;
    frame.currentTime = currentTime;
    frame.duration = duration || this.analysis.duration;

    const samples = this.analysis.samples;
    if (!samples.length) {
      resetAnalysisFrame(frame);
      frame.currentTime = currentTime;
      frame.duration = duration || this.analysis.duration;
      return frame;
    }

    // Playback advances monotonically, so start from the last index and only
    // scan forward. A seek backwards falls back to a full search.
    let index = this.cursor;
    if (index >= samples.length || samples[index].time > currentTime) {
      index = 0;
    }
    while (index + 1 < samples.length && samples[index + 1].time <= currentTime) {
      index += 1;
    }
    this.cursor = index;

    const current = samples[index];
    const next = samples[index + 1];
    const span = next ? next.time - current.time : 0;
    const blend = next && span > 0 ? (currentTime - current.time) / span : 0;
    const mix = (a: number, b: number) => a + (b - a) * blend;

    frame.bass = mix(current.bass, next?.bass ?? current.bass);
    frame.mid = mix(current.mid, next?.mid ?? current.mid);
    frame.treble = mix(current.treble, next?.treble ?? current.treble);
    frame.volume = mix(current.volume, next?.volume ?? current.volume);

    const bins = Math.min(ANALYSIS_FFT_SIZE, current.spectrum.length);
    for (let bin = 0; bin < bins; bin += 1) {
      const other = next?.spectrum[bin] ?? current.spectrum[bin];
      frame.spectrum[bin] = mix(current.spectrum[bin], other);
    }
    frame.spectrum.fill(0, bins);

    // A stored analysis carries no time-domain samples, so the waveform stays
    // flat rather than showing a fabricated shape.
    frame.waveform.fill(0);

    return frame;
  }

  /** Release references; the analysis itself is owned by the caller. */
  dispose(): void {
    this.cursor = 0;
  }
}
