import type { AnalysisFrame } from "@/modules/visualizers/core/contracts";
import { BANDS } from "./types";

/**
 * Smoothed analysis, sampled by position.
 *
 * Raw analyser output changes every frame; without smoothing the ribbon and the
 * warp jitter instead of flowing. The buffers persist across frames, so this is
 * a small stateful object rather than a set of pure helpers.
 */
export interface AnalysisState {
  update(frame: AnalysisFrame, delta: number): void;
  sampleWave(t: number): number;
  sampleSpectrum(t: number): number;
  bandEnergy(index: number): number;
  heatAt(t: number, energies: number[]): number;
}

export function createAnalysisState(): AnalysisState {
  let smoothedWave = new Float32Array(0);
  let smoothedSpectrum = new Float32Array(0);

  function update(frame: AnalysisFrame, delta: number): void {
    if (smoothedWave.length !== frame.waveform.length) {
      smoothedWave = new Float32Array(frame.waveform.length);
    }
    if (smoothedSpectrum.length !== frame.spectrum.length) {
      smoothedSpectrum = new Float32Array(frame.spectrum.length);
    }

    // Fast attack, slow release: transients punch through so the track's
    // dynamics stay readable, while decay stays smooth enough not to flicker.
    const waveAttack = Math.min(1, delta * 26);
    const waveRelease = Math.min(1, delta * 5);
    const spectrumAttack = Math.min(1, delta * 18);
    const spectrumRelease = Math.min(1, delta * 4);

    for (let i = 0; i < smoothedWave.length; i++) {
      const target = frame.waveform[i] ?? 0;
      const ease =
        Math.abs(target) > Math.abs(smoothedWave[i]) ? waveAttack : waveRelease;
      smoothedWave[i] += (target - smoothedWave[i]) * ease;
    }
    for (let i = 0; i < smoothedSpectrum.length; i++) {
      const target = frame.spectrum[i] ?? 0;
      const ease =
        target > smoothedSpectrum[i] ? spectrumAttack : spectrumRelease;
      smoothedSpectrum[i] += (target - smoothedSpectrum[i]) * ease;
    }
  }

  function sampleWave(t: number): number {
    if (smoothedWave.length === 0) {
      return 0;
    }
    const index = Math.min(
      smoothedWave.length - 1,
      Math.max(0, Math.floor(t * smoothedWave.length))
    );
    return smoothedWave[index] ?? 0;
  }

  function sampleSpectrum(t: number): number {
    if (smoothedSpectrum.length === 0) {
      return 0;
    }
    const index = Math.min(
      smoothedSpectrum.length - 1,
      Math.max(0, Math.floor(t * smoothedSpectrum.length))
    );
    return smoothedSpectrum[index] ?? 0;
  }

  function bandEnergy(index: number): number {
    const band = BANDS[index];
    if (!band || smoothedSpectrum.length === 0) {
      return 0;
    }

    const start = Math.floor(band.from * smoothedSpectrum.length);
    const end = Math.max(
      start + 1,
      Math.min(
        smoothedSpectrum.length,
        Math.floor(band.to * smoothedSpectrum.length)
      )
    );

    let sum = 0;
    for (let i = start; i < end; i++) {
      sum += smoothedSpectrum[i] ?? 0;
    }

    // A band's average bin level is small; lift it so a quiet band still shows a
    // low flame and a loud one towers.
    const average = sum / Math.max(1, end - start);
    return Math.pow(Math.min(1, average * 2.4), 1.35);
  }

  /**
   * Band energy at a horizontal position, interpolated between band centers.
   * A step function here would jump the warp offset at every band boundary and
   * leave a hard vertical seam across the band.
   */
  function heatAt(t: number, energies: number[]): number {
    const centers = BANDS.map((band) => (band.from + band.to) / 2);
    if (t <= centers[0]) {
      return energies[0] ?? 0;
    }
    for (let i = 1; i < centers.length; i++) {
      if (t <= centers[i]) {
        const span = centers[i] - centers[i - 1];
        const k = span > 0 ? (t - centers[i - 1]) / span : 0;
        return (energies[i - 1] ?? 0) * (1 - k) + (energies[i] ?? 0) * k;
      }
    }
    return energies[energies.length - 1] ?? 0;
  }

  return { update, sampleWave, sampleSpectrum, bandEnergy, heatAt };
}
