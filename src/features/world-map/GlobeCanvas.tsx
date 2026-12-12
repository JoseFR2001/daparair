'use client';

import { useEffect, useRef } from 'react';
import createGlobe from 'cobe';
import { DEMO_PRESETS } from './mapHelpers';

const GLOBE_MARKERS = DEMO_PRESETS.map((preset) => ({
  location: [preset.lat, preset.lng] as [number, number],
  size: 0.06,
}));

export function GlobeCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    let animationFrameId = 0;
    let currentPhi = 1.05;
    let width = canvas.offsetWidth || 640;

    const handleResize = () => {
      if (canvasRef.current) {
        width = canvasRef.current.offsetWidth || 640;
      }
    };

    window.addEventListener('resize', handleResize);

    let globe: ReturnType<typeof createGlobe> | null = null;
    try {
      globe = createGlobe(canvas, {
        devicePixelRatio: Math.min(window.devicePixelRatio || 1, 2),
        width: width * 2,
        height: width * 2,
        phi: currentPhi,
        theta: 0.24,
        dark: 1,
        diffuse: 1.45,
        mapSamples: 18000,
        mapBrightness: 5.5,
        mapBaseBrightness: 0.08,
        baseColor: [0.06, 0.11, 0.2],
        markerColor: [0.06, 0.72, 0.5],
        glowColor: [0.05, 0.22, 0.34],
        markers: GLOBE_MARKERS,
        arcs: [
          {
            from: [DEMO_PRESETS[0].lat, DEMO_PRESETS[0].lng],
            to: [DEMO_PRESETS[1].lat, DEMO_PRESETS[1].lng],
          },
          {
            from: [DEMO_PRESETS[1].lat, DEMO_PRESETS[1].lng],
            to: [DEMO_PRESETS[2].lat, DEMO_PRESETS[2].lng],
          },
        ],
        arcColor: [0.06, 0.72, 0.5],
        arcWidth: 0.45,
        arcHeight: 0.22,
        opacity: 0.92,
      });

      const animate = () => {
        currentPhi += 0.0028;
        globe?.update({
          phi: currentPhi,
          width: width * 2,
          height: width * 2,
        });
        animationFrameId = window.requestAnimationFrame(animate);
      };

      animationFrameId = window.requestAnimationFrame(animate);
    } catch {
      globe = null;
    }

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      globe?.destroy();
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden bg-[#070B14]"
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(16,185,129,0.14),rgba(15,23,42,0.35)_45%,rgba(7,11,20,0.96)_78%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(rgba(148,163,184,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.04)_1px,transparent_1px)] bg-[size:48px_48px]" />
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative aspect-square w-[min(92vw,860px)] max-w-[860px] opacity-90">
          <canvas
            ref={canvasRef}
            className="h-full w-full"
            style={{ contain: 'layout paint size' }}
          />
        </div>
      </div>
    </div>
  );
}
