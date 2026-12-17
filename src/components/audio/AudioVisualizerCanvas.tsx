import { useEffect, useRef } from 'react';
import type { AudioMetrics } from '../../types/visuals';

interface AudioVisualizerCanvasProps {
  audioRef: React.MutableRefObject<AudioMetrics>;
  bpm: number;
  paused?: boolean;
  height?: number;
}

const BAND_LABELS = ['SUB', 'GRV', 'M-B', 'MED', 'M-A', 'AGU', 'AIR'];

export function AudioVisualizerCanvas({
  audioRef,
  bpm,
  paused = false,
  height = 92,
}: AudioVisualizerCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastDraw = 0;

    const draw = (now: number) => {
      const m = audioRef.current;
      const isIdle = paused || m.source === 'none';
      const minInterval = isIdle ? 250 : 33; // ~30fps active, ~4fps idle for near-zero CPU overhead

      if (now - lastDraw >= minInterval) {
        lastDraw = now;
        const w = canvas.width;
        const h = canvas.height;
        ctx.fillStyle = '#070707';
        ctx.fillRect(0, 0, w, h);

        // Subtle editorial grid lines
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, h * 0.5);
        ctx.lineTo(w, h * 0.5);
        ctx.stroke();

        // Left 46%: Spectrum + Waveform
        const specW = Math.floor(w * 0.46);
        const barCount = 32;
        const barW = Math.max(2, specW / barCount - 1);
        for (let i = 0; i < barCount; i++) {
          const val = (m.bins[i * 4] ?? 0) / 255;
          const bh = Math.max(1, val * (h - 18));
          ctx.fillStyle = val > 0.78 ? '#FF2A1A' : val > 0.45 ? '#A80D12' : '#5E0B10';
          ctx.fillRect(4 + i * (barW + 1), h - 14 - bh, barW, bh);
        }

        // Waveform overlay
        ctx.strokeStyle = '#F4F1EC';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let i = 0; i < 64; i++) {
          const sample = ((m.waveform[i * 2] ?? 128) - 128) / 128;
          const x = 4 + (i / 63) * (specW - 8);
          const y = h * 0.42 + sample * (h * 0.34);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Middle 34%: 7 Frequency Bands (Sub -> Air)
        const bandStartX = specW + 10;
        const bandAreaW = Math.floor(w * 0.34);
        const bands = m.bands;
        const bVals = [
          bands?.subBass ?? m.bass,
          bands?.bass ?? m.bass,
          bands?.lowMid ?? m.mid * 0.8,
          bands?.mid ?? m.mid,
          bands?.highMid ?? m.mid * 0.9,
          bands?.treble ?? m.treble,
          bands?.air ?? m.treble * 0.7,
        ];
        const bw = Math.floor(bandAreaW / 7) - 3;
        for (let i = 0; i < 7; i++) {
          const x = bandStartX + i * (bw + 3);
          const v = Math.max(0, Math.min(1, bVals[i] ?? 0));
          const bh = v * (h - 22);
          ctx.fillStyle = 'rgba(255,255,255,0.06)';
          ctx.fillRect(x, 6, bw, h - 22);
          ctx.fillStyle = v > 0.85 ? '#FF2A1A' : i < 2 ? '#FF2A1A' : i < 5 ? '#FFB020' : '#50C878';
          ctx.fillRect(x, 6 + (h - 22 - bh), bw, bh);
          ctx.fillStyle = '#A9A5A0';
          ctx.font = '600 8px "Roboto Condensed", sans-serif';
          ctx.fillText(BAND_LABELS[i] ?? '', x, h - 4);
        }

        // Right 18%: RMS, Peak, Beat & BPM HUD
        const hudX = bandStartX + bandAreaW + 10;
        const rms = m.rms ?? m.volume;
        const peak = m.peak ?? m.volume;
        const beat = m.beat ?? 0;

        // Beat dot
        ctx.fillStyle = beat > 0.35 ? '#FF2A1A' : 'rgba(255,255,255,0.14)';
        ctx.beginPath();
        ctx.arc(hudX + 8, 15, 5 + beat * 2.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#F4F1EC';
        ctx.font = '700 10px "Roboto Condensed", sans-serif';
        ctx.fillText(`${Math.round(m.detectedBpm ?? bpm)} BPM`, hudX + 18, 18);

        // RMS bar
        ctx.fillStyle = '#A9A5A0';
        ctx.font = '600 8px "Roboto Condensed", sans-serif';
        ctx.fillText(`RMS ${Math.round(rms * 100)}%`, hudX, 38);
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.fillRect(hudX, 42, w - hudX - 6, 6);
        ctx.fillStyle = '#50C878';
        ctx.fillRect(hudX, 42, (w - hudX - 6) * Math.min(1, rms), 6);

        // Peak bar + Clipping LED
        ctx.fillStyle = m.clipping ? '#FF4D4D' : '#A9A5A0';
        ctx.fillText(m.clipping ? 'CLIP!' : `PICO ${Math.round(peak * 100)}%`, hudX, 62);
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.fillRect(hudX, 66, w - hudX - 6, 6);
        ctx.fillStyle = m.clipping ? '#FF4D4D' : '#FFB020';
        ctx.fillRect(hudX, 66, (w - hudX - 6) * Math.min(1, peak), 6);

        ctx.fillStyle = '#A9A5A0';
        ctx.fillText('ONDA / FFT', 4, h - 4);
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [audioRef, bpm, paused]);

  return (
    <canvas
      ref={canvasRef}
      width={560}
      height={height}
      aria-label="Visualizador de audio en tiempo real: forma de onda, espectro y 7 bandas"
      className="w-full rounded-[3px] border border-white/12 bg-[#070707] block"
      style={{ height: `${height}px` }}
    />
  );
}
