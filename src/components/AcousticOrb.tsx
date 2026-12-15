import { useEffect, useRef } from 'react';
import type { VoiceStatus } from '../types';

interface AcousticOrbProps {
  status: VoiceStatus;
  levelRef: React.MutableRefObject<number>;
  isMuted?: boolean;
}

export function AcousticOrb({ status, levelRef, isMuted = false }: AcousticOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const statusRef = useRef<VoiceStatus>(status);
  const mutedRef = useRef<boolean>(isMuted);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    mutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let phase = 0;
    let smoothedLevel = 0;

    const size = 320;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const cx = size / 2;
    const cy = size / 2;

    const draw = () => {
      const currentStatus = statusRef.current;
      const muted = mutedRef.current;
      const targetLevel =
        muted && currentStatus === 'listening' ? 0 : levelRef.current;

      smoothedLevel += (targetLevel - smoothedLevel) * 0.16;
      phase += prefersReduced
        ? 0.004
        : currentStatus === 'speaking'
          ? 0.048
          : currentStatus === 'listening'
            ? 0.032
            : currentStatus === 'thinking' || currentStatus === 'connecting'
              ? 0.038
              : 0.012;

      ctx.clearRect(0, 0, size, size);

      // Color palette aligned to calm studio hardware aesthetic
      const isSpeaking = currentStatus === 'speaking';
      const isListening = currentStatus === 'listening' && !muted;
      const isActive = currentStatus !== 'idle';

      const primaryRgb = isSpeaking
        ? '96, 165, 250' // Crisp sky-blue
        : isListening
          ? '56, 189, 248' // Clear cyan-blue
          : currentStatus === 'thinking' || currentStatus === 'connecting'
            ? '129, 140, 248' // Soft indigo
            : '148, 163, 184'; // Neutral slate

      const baseRadius = 62;
      const reactiveBoost =
        isSpeaking || isListening ? smoothedLevel * 28 : 0;

      // Soft ambient halo
      const haloRadius = baseRadius + 56 + reactiveBoost * 1.1;
      const halo = ctx.createRadialGradient(
        cx,
        cy,
        baseRadius * 0.35,
        cx,
        cy,
        haloRadius
      );
      halo.addColorStop(
        0,
        `rgba(${primaryRgb}, ${isActive ? 0.24 + smoothedLevel * 0.16 : 0.08})`
      );
      halo.addColorStop(0.55, `rgba(${primaryRgb}, ${isActive ? 0.08 : 0.025})`);
      halo.addColorStop(1, `rgba(${primaryRgb}, 0)`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, haloRadius, 0, Math.PI * 2);
      ctx.fill();

      // Concentric harmonic wave rings
      const ringCount = 3;
      for (let r = 0; r < ringCount; r++) {
        const ringBase =
          baseRadius + 16 + r * 18 + reactiveBoost * (0.45 + r * 0.22);
        const alpha = isActive
          ? Math.max(0.08, 0.34 - r * 0.09 + smoothedLevel * 0.16)
          : 0.1 - r * 0.025;

        ctx.beginPath();
        const segments = 96;
        for (let i = 0; i <= segments; i++) {
          const angle = (i / segments) * Math.PI * 2;
          const waveAmp =
            isSpeaking || isListening
              ? (3 + smoothedLevel * 12) * (1 - r * 0.18)
              : currentStatus === 'thinking' || currentStatus === 'connecting'
                ? 2.6
                : 1.1;

          const wave =
            Math.sin(angle * (3 + r) + phase * (1.2 + r * 0.35)) * waveAmp +
            Math.cos(angle * (2 + r) - phase * 0.9) * (waveAmp * 0.45);

          const rad = ringBase + wave;
          const x = cx + Math.cos(angle) * rad;
          const y = cy + Math.sin(angle) * rad;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.strokeStyle = `rgba(${primaryRgb}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = r === 0 ? 1.5 : 1;
        ctx.stroke();
      }

      // Inner precision core disc
      const coreRadius =
        baseRadius +
        (isActive ? Math.sin(phase * 1.4) * 1.8 + reactiveBoost * 0.35 : 0);

      const coreGrad = ctx.createRadialGradient(
        cx - coreRadius * 0.22,
        cy - coreRadius * 0.28,
        coreRadius * 0.1,
        cx,
        cy,
        coreRadius
      );
      if (isSpeaking) {
        coreGrad.addColorStop(0, '#93c5fd');
        coreGrad.addColorStop(0.55, '#3b82f6');
        coreGrad.addColorStop(1, '#1d4ed8');
      } else if (isListening) {
        coreGrad.addColorStop(0, '#7dd3fc');
        coreGrad.addColorStop(0.55, '#0ea5e9');
        coreGrad.addColorStop(1, '#0369a1');
      } else if (currentStatus === 'thinking' || currentStatus === 'connecting') {
        coreGrad.addColorStop(0, '#a5b4fc');
        coreGrad.addColorStop(0.55, '#6366f1');
        coreGrad.addColorStop(1, '#3730a3');
      } else {
        coreGrad.addColorStop(0, '#2b313e');
        coreGrad.addColorStop(0.65, '#191d26');
        coreGrad.addColorStop(1, '#11141a');
      }

      ctx.beginPath();
      ctx.arc(cx, cy, coreRadius, 0, Math.PI * 2);
      ctx.fillStyle = coreGrad;
      ctx.fill();

      // Subtle hairline rim on core
      ctx.beginPath();
      ctx.arc(cx, cy, coreRadius, 0, Math.PI * 2);
      ctx.strokeStyle = isActive
        ? 'rgba(255, 255, 255, 0.24)'
        : 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Subtle acoustic bar meter inside the core
      const barCount = 5;
      const barGap = 8;
      const totalWidth = (barCount - 1) * barGap;
      for (let i = 0; i < barCount; i++) {
        const bx = cx - totalWidth / 2 + i * barGap;
        const centerWeight = 1 - Math.abs(i - 2) * 0.22;
        const dynamicHeight =
          isSpeaking || isListening
            ? 8 + smoothedLevel * 34 * centerWeight + Math.abs(Math.sin(phase * 1.8 + i * 0.9)) * 10
            : currentStatus === 'thinking' || currentStatus === 'connecting'
              ? 8 + Math.abs(Math.sin(phase * 2.2 + i * 0.85)) * 16 * centerWeight
              : 6 + (i === 2 ? 12 : i === 1 || i === 3 ? 6 : 2);

        const bh = Math.min(46, dynamicHeight);
        ctx.fillStyle = isActive
          ? 'rgba(255, 255, 255, 0.92)'
          : 'rgba(226, 232, 240, 0.45)';
        ctx.beginPath();
        ctx.roundRect(bx - 2, cy - bh / 2, 4, bh, 999);
        ctx.fill();
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [levelRef]);

  return (
    <div className="relative flex items-center justify-center w-[280px] h-[280px] sm:w-[320px] sm:h-[320px] select-none">
      <canvas
        ref={canvasRef}
        className="w-full h-full"
        aria-hidden="true"
      />
    </div>
  );
}
