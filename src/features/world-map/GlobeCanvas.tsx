'use client';

import { useEffect, useRef } from 'react';
import createGlobe from 'cobe';
import { DEMO_PRESETS } from './mapHelpers';

const GLOBE_MARKERS = DEMO_PRESETS.map((preset) => ({
  location: [preset.lat, preset.lng] as [number, number],
  size: 0.065,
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
    let width = canvas.offsetWidth || 420;

    const handleResize = () => {
      if (canvasRef.current) {
        width = canvasRef.current.offsetWidth || 420;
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
        dark: 0,
        diffuse: 1.2,
        mapSamples: 18000,
        mapBrightness: 6,
        mapBaseBrightness: 0.05,
        baseColor: [1, 1, 1],
        markerColor: [0.11, 0.31, 0.85],
        glowColor: [0.92, 0.95, 0.99],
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
        arcColor: [0.11, 0.31, 0.85],
        arcWidth: 0.42,
        arcHeight: 0.22,
        opacity: 0.96,
      });

      const animate = () => {
        currentPhi += 0.0024;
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
      className="pointer-events-none relative mx-auto aspect-square w-[min(74vw,340px)] sm:w-[380px]"
    >
      <div className="absolute inset-4 rounded-full bg-[radial-gradient(circle,rgba(29,78,216,0.08)_0%,rgba(241,245,249,0)_72%)]" />
      <canvas
        ref={canvasRef}
        className="relative h-full w-full"
        style={{ contain: 'layout paint size' }}
      />
    </div>
  );
}
