'use client';

import { useEffect, useRef } from 'react';
import createGlobe from 'cobe';
import { DEMO_PRESETS } from './mapHelpers';

const GLOBE_MARKERS = DEMO_PRESETS.map((preset) => ({
  location: [preset.lat, preset.lng] as [number, number],
  size: 0.065,
}));

export interface GlobeCanvasProps {
  onSelectPoint?: (lat: number, lng: number) => void;
  isDark?: boolean;
}

const GLOBE_RADIUS_RATIO = 0.8;

export function projectCanvasPointToLatLng(
  clientX: number,
  clientY: number,
  rect: Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>,
  phi: number,
  theta: number,
): { lat: number; lng: number } | null {
  const halfW = rect.width / 2;
  const halfH = rect.height / 2;
  const nx = (clientX - rect.left - halfW) / (halfW * GLOBE_RADIUS_RATIO);
  const ny = -(clientY - rect.top - halfH) / (halfH * GLOBE_RADIUS_RATIO);
  const r2 = nx * nx + ny * ny;
  if (r2 > 1) {
    return null;
  }

  // Exact 3D inverse of Cobe's vertex/fragment pipeline:
  // 1) Invert X-rotation by theta (d = R_x(theta) * b => b = R_x(-theta) * d)
  const nz = Math.sqrt(1 - r2);
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);
  const bx = nx;
  const by = cosT * ny + sinT * nz;
  const bz = -sinT * ny + cosT * nz;

  // 2) Invert Y-rotation by phi (b = R_y(phi) * a => a = R_y(-phi) * b)
  const cosP = Math.cos(phi);
  const sinP = Math.sin(phi);
  const ax = cosP * bx - sinP * bz;
  const ay = by;
  const az = sinP * bx + cosP * bz;

  // 3) Invert Cobe's I([lat, lng]) = [cos(lat)*cos(lng), sin(lat), -cos(lat)*sin(lng)]
  const lat = Math.asin(Math.max(-1, Math.min(1, ay))) * (180 / Math.PI);
  const lng = Math.atan2(-az, ax) * (180 / Math.PI);

  return {
    lat: Number(lat.toFixed(4)),
    lng: Number(lng.toFixed(4)),
  };
}

export function GlobeCanvas({ onSelectPoint, isDark = false }: GlobeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onSelectPointRef = useRef(onSelectPoint);

  useEffect(() => {
    onSelectPointRef.current = onSelectPoint;
  }, [onSelectPoint]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    let animationFrameId = 0;
    let currentPhi = 5.65;
    let currentTheta = -0.25;
    let width = canvas.offsetWidth || 420;
    let pointerDown = false;
    let pauseUntil = 0;
    let lastX = 0;
    let lastY = 0;

    const handlePointerDown = (event: PointerEvent) => {
      pointerDown = true;
      lastX = event.clientX;
      lastY = event.clientY;
      canvas.setPointerCapture(event.pointerId);
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!pointerDown) {
        return;
      }
      const deltaX = event.clientX - lastX;
      const deltaY = event.clientY - lastY;
      lastX = event.clientX;
      lastY = event.clientY;
      currentPhi += deltaX * 0.008;
      currentTheta = Math.max(-0.85, Math.min(0.85, currentTheta + deltaY * 0.006));
    };

    const handlePointerUp = (event: PointerEvent) => {
      pointerDown = false;
      pauseUntil = performance.now() + 1000;
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
    };

    const handleDoubleClick = (event: MouseEvent) => {
      const coords = projectCanvasPointToLatLng(
        event.clientX,
        event.clientY,
        canvas.getBoundingClientRect(),
        currentPhi,
        currentTheta,
      );
      if (coords) {
        onSelectPointRef.current?.(coords.lat, coords.lng);
      }
    };

    const handleResize = () => {
      if (canvasRef.current) {
        width = canvasRef.current.offsetWidth || 420;
      }
    };

    window.addEventListener('resize', handleResize);
    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerup', handlePointerUp);
    canvas.addEventListener('pointercancel', handlePointerUp);
    canvas.addEventListener('dblclick', handleDoubleClick);

    let globe: ReturnType<typeof createGlobe> | null = null;
    try {
      globe = createGlobe(canvas, {
        devicePixelRatio: Math.min(window.devicePixelRatio || 1, 2),
        width: width * 2,
        height: width * 2,
        phi: currentPhi,
        theta: currentTheta,
        dark: isDark ? 1 : 0,
        diffuse: isDark ? 1.4 : 1.2,
        mapSamples: 18000,
        mapBrightness: 6,
        mapBaseBrightness: 0.05,
        baseColor: isDark ? [0.12, 0.18, 0.3] : [1, 1, 1],
        markerColor: isDark ? [0.23, 0.51, 0.96] : [0.11, 0.31, 0.85],
        glowColor: isDark ? [0.06, 0.11, 0.22] : [0.92, 0.95, 0.99],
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
        arcColor: isDark ? [0.23, 0.51, 0.96] : [0.11, 0.31, 0.85],
        arcWidth: 0.42,
        arcHeight: 0.22,
        opacity: 0.96,
      });

      const animate = () => {
        if (!pointerDown && performance.now() >= pauseUntil) {
          currentPhi += 0.0024;
        }
        globe?.update({
          phi: currentPhi,
          theta: currentTheta,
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
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerup', handlePointerUp);
      canvas.removeEventListener('pointercancel', handlePointerUp);
      canvas.removeEventListener('dblclick', handleDoubleClick);
      globe?.destroy();
    };
  }, [isDark]);

  return (
    <div className="flex flex-col items-center">
      <div
        aria-label="Globo 3D interactivo"
        className="relative mx-auto aspect-square w-[min(74vw,340px)] sm:w-[380px]"
      >
        <div
          className={`pointer-events-none absolute inset-4 rounded-full ${
            isDark
              ? 'bg-[radial-gradient(circle,rgba(59,130,246,0.16)_0%,rgba(9,14,26,0)_72%)]'
              : 'bg-[radial-gradient(circle,rgba(29,78,216,0.08)_0%,rgba(241,245,249,0)_72%)]'
          }`}
        />
        <canvas
          ref={canvasRef}
          className="relative h-full w-full cursor-grab touch-none select-none active:cursor-grabbing"
          style={{ contain: 'layout paint size' }}
        />
      </div>
      <p
        className={`mt-2 text-center text-xs transition-colors ${
          isDark ? 'text-[#94A3B8]' : 'text-[#64748B]'
        }`}
      >
        Arrastrá para girar · Doble clic sobre tierra para analizar
      </p>
    </div>
  );
}
