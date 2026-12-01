import { useCallback, useEffect, useRef } from "react";

import {
  AnalyserFrameSource,
  PrecomputedFrameSource,
  type AnalysisFrame,
  type SongAnalysis,
} from "@/modules/visualizers/core";
import { usePlayback } from "@/hooks/usePlayback";
import { getSongAnalysisRepository } from "@/modules/visualizers/lib/analysis/songAnalysisRepository";

/**
 * Bridges playback to `AnalysisFrame`s.
 *
 * A live analyser is preferred: it is the real signal. When there is none —
 * a DRM-protected stream isolates its samples, so no analyser can attach — a
 * stored `SongAnalysis` for the playing song drives the visuals from its
 * playback position instead. With neither, the frame is silent.
 *
 * The analyser is created lazily by the playback provider, so the source is
 * rebuilt whenever the analyser identity changes (first play, or a recreated
 * audio context). The returned reader is called from the render loop, never
 * from React state, so a 60fps visualizer causes no re-renders.
 */
export function useAnalysisFrameReader(): () => AnalysisFrame {
  const { getAnalyser, getCurrentTime, getDuration, nowPlaying } = usePlayback();
  const sourceRef = useRef<AnalyserFrameSource | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const precomputedRef = useRef<PrecomputedFrameSource | null>(null);
  const analysisRef = useRef<SongAnalysis | null>(null);

  useEffect(
    () => () => {
      sourceRef.current?.dispose();
      sourceRef.current = null;
      analyserRef.current = null;
      precomputedRef.current?.dispose();
      precomputedRef.current = null;
      analysisRef.current = null;
    },
    []
  );

  // Load the stored analysis for the playing song. A miss is normal: the song
  // may not have been analysed yet, and a live analyser makes it unnecessary.
  useEffect(() => {
    const songId = nowPlaying?.id;
    analysisRef.current = null;
    precomputedRef.current?.dispose();
    precomputedRef.current = null;
    if (!songId) return;

    let cancelled = false;
    void getSongAnalysisRepository()
      .get(songId)
      .then((analysis) => {
        if (cancelled || !analysis) return;
        analysisRef.current = analysis;
      })
      .catch(() => {
        // A missing table or a read failure just means no precomputed frames.
      });

    return () => {
      cancelled = true;
    };
  }, [nowPlaying?.id]);

  return useCallback(() => {
    const analyser = getAnalyser();

    if (analyser !== analyserRef.current) {
      sourceRef.current?.dispose();
      sourceRef.current = new AnalyserFrameSource(analyser);
      analyserRef.current = analyser;
    }

    const source = sourceRef.current ?? new AnalyserFrameSource(null);
    const frame = source.read(getCurrentTime(), getDuration());

    // A live analyser is the real signal; only fall back when it is absent.
    if (analyser) return frame;

    const analysis = analysisRef.current;
    if (!analysis) return frame;

    if (!precomputedRef.current) {
      precomputedRef.current = new PrecomputedFrameSource(analysis);
    }
    return precomputedRef.current.read(frame.currentTime, frame.duration);
  }, [getAnalyser, getCurrentTime, getDuration]);
}
