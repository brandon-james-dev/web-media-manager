import type {
  AnalysisFrame,
  VisualizerPalette,
} from "@/modules/visualizers/core/contracts";
import type { AnalysisState } from "./analysis";
import { toRgba } from "./color";
import {
  BANDS,
  DOT_SPACING,
  type Blob,
  type Ember,
  type Settings,
} from "./types";

/** Everything the paint passes read or mutate for one frame. */
export interface PaintState {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  pixelRatio: number;
  settings: Settings;
  elapsed: number;
  analysis: AnalysisState;
  embers: Ember[];
  emberAccumulator: number;
  warp: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null;
}

export function paintBlob(
  state: PaintState,
  blob: Blob,
  palette: VisualizerPalette,
  energy: number
): void {
  const { ctx, width, height, settings, elapsed } = state;
  const drift = elapsed * settings.speed;
  const x = blob.x + Math.sin(drift * 0.35 + blob.phase) * width * blob.driftX;
  const y = blob.y + Math.cos(drift * 0.28 + blob.phase) * height * blob.driftY;
  const radius = blob.radius * (1 + energy * 0.28 * settings.intensity);
  const color = palette[blob.color];

  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, toRgba(color, 0.85));
  gradient.addColorStop(0.45, toRgba(color, 0.42));
  gradient.addColorStop(1, toRgba(color, 0));

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

export function paintHighlight(state: PaintState): void {
  const { ctx, width, height } = state;
  const x = width * 0.42;
  const y = height * 0.12;
  const radius = Math.max(width, height) * 0.7;
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, "rgba(255, 255, 255, 0.26)");
  gradient.addColorStop(0.55, "rgba(255, 255, 255, 0)");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

export function paintDots(state: PaintState, frame: AnalysisFrame): void {
  const { ctx, width, height } = state;
  const centerX = width / 2;
  const centerY = height / 2;
  const reach = Math.hypot(centerX, centerY) || 1;
  const size = 2;

  for (let y = DOT_SPACING; y < height; y += DOT_SPACING) {
    for (let x = DOT_SPACING; x < width; x += DOT_SPACING) {
      const distance = Math.hypot(x - centerX, y - centerY) / reach;
      const mask = Math.max(0, 1 - distance / 0.85);
      if (mask <= 0.01) {
        continue;
      }

      const bin = Math.min(
        frame.spectrum.length - 1,
        Math.max(0, Math.floor((x / width) * frame.spectrum.length))
      );
      const magnitude = frame.spectrum[bin] ?? 0;
      const alpha = mask * (0.3 + magnitude * 0.55 + frame.treble * 0.15);

      ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.92, alpha)})`;
      ctx.fillRect(x - size / 2, y - size / 2, size, size);
    }
  }
}

export function paintCircles(state: PaintState): void {
  const { ctx, width, height, settings, elapsed } = state;
  const shortest = Math.min(width, height) || 1;
  const drift = elapsed * settings.speed;
  const circles = [
    {
      x: 0.22,
      y: 0.68,
      size: 0.42,
      tone: "rgba(255, 255, 255, 0.10)",
      phase: 0.8,
    },
    { x: 0.74, y: 0.32, size: 0.5, tone: "rgba(0, 0, 0, 0.15)", phase: 3.4 },
    {
      x: 0.55,
      y: 0.78,
      size: 0.24,
      tone: "rgba(255, 255, 255, 0.05)",
      phase: 5.2,
    },
  ];

  for (const circle of circles) {
    const x =
      width * circle.x + Math.sin(drift * 0.22 + circle.phase) * width * 0.04;
    const y =
      height * circle.y + Math.cos(drift * 0.19 + circle.phase) * height * 0.03;
    const radius = shortest * circle.size;

    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, circle.tone);
    gradient.addColorStop(1, "rgba(0, 0, 0, 0)");

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function paintVignette(state: PaintState): void {
  const { ctx, width, height } = state;
  const gradient = ctx.createLinearGradient(0, height * 0.4, 0, height);
  gradient.addColorStop(0, "rgba(0, 0, 0, 0)");
  gradient.addColorStop(1, "rgba(0, 0, 0, 0.55)");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, height * 0.4, width, height * 0.6);
}

/**
 * Heat haze: copy the painted background, then blit it back in narrow columns
 * shifted vertically by the waveform. Five stacked bands carry decreasing
 * displacement, so the distortion fades out instead of ending on a seam.
 */
export function paintWarp(state: PaintState): void {
  const { ctx, width, height, pixelRatio, settings, elapsed, analysis, warp } =
    state;
  if (!warp || settings.warp <= 0) {
    return;
  }

  const centerY = height * 0.5;
  const bandHeight = height * 0.34;
  const bandTop = centerY - bandHeight / 2;
  const amplitude = Math.min(height * 0.09, 56) * settings.warp;
  const slice = Math.max(2, Math.round(width / 220));
  const bandScales = [0.18, 0.5, 1, 0.5, 0.18];
  const bandSlice = bandHeight / bandScales.length;
  // One energy read per band per frame; the warp interpolates between them.
  const energies = BANDS.map((_, index) => analysis.bandEnergy(index));

  warp.ctx.setTransform(1, 0, 0, 1, 0, 0);
  warp.ctx.clearRect(0, 0, warp.canvas.width, warp.canvas.height);
  warp.ctx.drawImage(ctx.canvas, 0, 0);

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  for (let band = 0; band < bandScales.length; band++) {
    const top = bandTop + band * bandSlice;
    const scale = bandScales[band];

    for (let x = 0; x < width; x += slice) {
      const t = x / width;
      const wave = analysis.sampleWave(t);
      const heat = analysis.heatAt(t, energies);
      const drift = Math.sin(elapsed * 1.6 + t * 7) * 0.3;
      const offset = (wave * 1.4 + heat * 1.6 + drift) * amplitude * scale;

      // Draw in device pixels so every strip lands on whole pixels: a
      // fractional ratio would otherwise resample each strip edge and leave a
      // hairline seam between them.
      const dx = Math.round(x * pixelRatio);
      const dy = Math.round((top + offset) * pixelRatio);
      const dw = Math.round((x + slice) * pixelRatio) - dx;
      const dh = Math.round((top + bandSlice) * pixelRatio) - dy;

      ctx.drawImage(
        warp.canvas,
        dx,
        Math.round(top * pixelRatio),
        dw,
        dh,
        dx,
        dy,
        dw,
        dh
      );
    }
  }

  ctx.restore();
}

function firePoints(
  state: PaintState,
  bandIndex: number,
  slotWidth: number,
  amplitude: number,
  phase: number,
  offsetY: number
): { x: number; y: number; heat: number }[] {
  const { height, elapsed, analysis } = state;
  const centerY = height * 0.5 + offsetY;
  const columns = Math.max(24, Math.min(90, Math.round(slotWidth / 5)));
  const heat = analysis.bandEnergy(bandIndex);
  const points: { x: number; y: number; heat: number }[] = [];

  for (let i = 0; i < columns; i++) {
    const local = i / (columns - 1);
    // Every layer sweeps the whole waveform, shifted by its own phase, so the
    // back layers travel as far as the front instead of reading one narrow
    // slice of the wave.
    const t = (local + bandIndex * 0.19) % 1;
    const wave = analysis.sampleWave(t);
    const flicker =
      Math.sin(elapsed * 0.9 + i * 0.4 + phase) * 0.1 +
      Math.sin(elapsed * 1.7 + i * 0.13 + phase) * 0.05;

    points.push({
      x: local * slotWidth,
      y: centerY - (wave * 1.1 + flicker * (0.3 + heat) + heat * 0.9) * amplitude,
      heat,
    });
  }

  return points;
}

export function paintFires(
  state: PaintState,
  frame: AnalysisFrame,
  palette: VisualizerPalette
): void {
  const { ctx, width, height, settings, analysis } = state;
  if (!settings.ribbon) {
    return;
  }

  const centerY = height * 0.5;
  const base =
    Math.min(height * 0.2, 190) *
    (0.3 + (frame.volume * 0.45 + frame.bass * 0.4 + frame.mid * 0.25) * 1.4) *
    settings.intensity;

  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  // Layered, not side by side: every band spans the full width, each one
  // lifted slightly higher and drawn a little smaller, so the flames stack
  // into one fire with readable band structure.
  for (let band = 0; band < BANDS.length; band++) {
    const energy = analysis.bandEnergy(band);
    const amplitude = base * (0.26 + energy * 1.4) * (1 - band * 0.07);
    const depth = amplitude * 1.15;
    const thickness = Math.max(10, amplitude * 1.15);
    const offsetY = (band - (BANDS.length - 1) / 2) * height * 0.012;

    // Three offset passes read as licking flame edges rather than one clean line.
    for (let pass = 0; pass < 3; pass++) {
      const alpha = pass === 0 ? 0.55 : 0.24 - pass * 0.08;
      const points = firePoints(
        state,
        band,
        width,
        amplitude * (1 - pass * 0.22),
        pass * 2.1 + band * 1.7,
        offsetY
      );

      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (const point of points) {
        ctx.lineTo(point.x, point.y);
      }
      for (let i = points.length - 1; i >= 0; i--) {
        const point = points[i];
        ctx.lineTo(
          point.x,
          centerY + offsetY + depth * (0.34 + point.heat * 0.66)
        );
      }
      ctx.closePath();

      const gradient = ctx.createLinearGradient(
        0,
        centerY + offsetY - thickness,
        0,
        centerY + offsetY + depth
      );
      gradient.addColorStop(0, toRgba(palette.secondary, 0));
      gradient.addColorStop(0.32, toRgba(palette.secondary, 0.22 * alpha));
      gradient.addColorStop(0.55, `rgba(255, 255, 255, ${0.24 * alpha})`);
      gradient.addColorStop(0.76, toRgba(palette.tertiary, 0.22 * alpha));
      gradient.addColorStop(1, toRgba(palette.tertiary, 0));

      ctx.fillStyle = gradient;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (const point of points) {
        ctx.lineTo(point.x, point.y);
      }
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.22 * alpha})`;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }

  ctx.restore();
}

export function paintEmbers(
  state: PaintState,
  frame: AnalysisFrame,
  palette: VisualizerPalette
): void {
  const { ctx, width, height, analysis } = state;
  const centerY = height * 0.5;
  const energy = frame.volume * 0.6 + frame.bass * 0.7;
  const tones: Ember["tone"][] = ["secondary", "tertiary", "white"];

  // Spawn on a time accumulator rather than per frame, so the ember rate does
  // not depend on the refresh rate and does not pop.
  state.emberAccumulator += (6 + energy * 34) / 60;
  while (state.emberAccumulator >= 1) {
    state.emberAccumulator -= 1;
    const t = Math.random();
    const magnitude = analysis.sampleSpectrum(t);

    state.embers.push({
      x: t * width,
      y: centerY + (Math.random() - 0.5) * height * 0.05,
      vx: (Math.random() - 0.5) * 8,
      vy: 16 + Math.random() * 34 + energy * 46,
      life: 1,
      maxLife: 1.1 + Math.random() * 1.6,
      size: 0.8 + Math.random() * 1.6 + magnitude * 1.2,
      tone: tones[Math.floor(Math.random() * tones.length)],
    });
  }

  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  const delta = 1 / 60;
  state.embers = state.embers.filter((ember) => {
    ember.life -= delta / ember.maxLife;
    if (ember.life <= 0) {
      return false;
    }

    ember.x += ember.vx * delta;
    ember.y -= ember.vy * delta;
    ember.vy *= 0.995;

    const fade =
      Math.min(1, (1 - ember.life) * 5) * Math.min(1, ember.life * 2.5);
    const alpha = fade * 0.5;
    const tint =
      ember.tone === "white" ? null : toRgba(palette[ember.tone], alpha);
    ctx.fillStyle = tint ?? `rgba(255, 255, 255, ${alpha})`;
    ctx.beginPath();
    ctx.arc(ember.x, ember.y, ember.size, 0, Math.PI * 2);
    ctx.fill();
    return true;
  });

  ctx.restore();
}
