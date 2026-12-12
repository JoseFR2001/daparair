'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import { CloudSun, MapPin, Navigation, Share2 } from 'lucide-react';
import {
  PREVIEW_HEX_CELLS,
  STATUS_STYLES,
  STATUS_STYLES_DARK,
  type PreviewHexCell,
} from './data';

const HEX_RADIUS = 43;

interface HexClusterPreviewProps {
  isDark?: boolean;
}

function buildFlatTopHexPoints(cx: number, cy: number, radius: number): string {
  const points: string[] = [];
  for (let i = 0; i < 6; i += 1) {
    const angle = (Math.PI / 180) * (60 * i);
    const x = cx + radius * Math.cos(angle);
    const y = cy + radius * Math.sin(angle);
    points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return points.join(' ');
}

export function HexClusterPreview({ isDark = false }: HexClusterPreviewProps) {
  const [selectedId, setSelectedId] = useState<string>('center');
  const activeCell: PreviewHexCell =
    PREVIEW_HEX_CELLS.find((cell) => cell.id === selectedId) ?? PREVIEW_HEX_CELLS[0];
  const palette = isDark ? STATUS_STYLES_DARK : STATUS_STYLES;
  const activeStyle = palette[activeCell.status];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
      className={`relative overflow-hidden rounded-2xl border transition-colors duration-200 ${
        isDark
          ? 'border-[#1F2937] bg-[#111827] shadow-[0_18px_45px_rgba(0,0,0,0.45)]'
          : 'border-[#E2E8F0] bg-white shadow-[0_18px_45px_rgba(15,23,42,0.07)]'
      }`}
    >
      <div
        className={`flex flex-col gap-1 border-b px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${
          isDark
            ? 'border-[#1F2937] bg-[#1E293B]'
            : 'border-[#E2E8F0] bg-[#F8FAFC]'
        }`}
      >
        <div
          className={`flex items-center gap-2 text-xs font-semibold ${
            isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
          }`}
        >
          <MapPin
            className={`h-3.5 w-3.5 shrink-0 ${
              isDark ? 'text-[#3B82F6]' : 'text-[#1D4ED8]'
            }`}
            aria-hidden="true"
          />
          <span>Vista previa del clúster H3</span>
        </div>
        <span
          className={`text-xs font-medium ${
            isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
          }`}
        >
          Tocá cualquier hexágono
        </span>
      </div>

      <div
        className={`relative px-4 pt-5 pb-3 ${
          isDark
            ? 'bg-[radial-gradient(circle_at_50%_45%,#111827_0%,#0B1120_70%,#090E1A_100%)]'
            : 'bg-[radial-gradient(circle_at_50%_45%,#FFFFFF_0%,#F8FAFC_70%,#F1F5F9_100%)]'
        }`}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-[size:24px_24px] ${
            isDark
              ? 'bg-[linear-gradient(rgba(248,250,252,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(248,250,252,0.04)_1px,transparent_1px)]'
              : 'bg-[linear-gradient(rgba(15,23,42,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(15,23,42,0.03)_1px,transparent_1px)]'
          }`}
        />

        <svg
          viewBox="0 0 340 300"
          role="img"
          aria-label="Clúster interactivo de siete hexágonos H3 mostrando el destino central Da para ir 18 y seis zonas vecinas"
          className="relative z-10 mx-auto h-auto w-full max-w-[330px]"
        >
          {PREVIEW_HEX_CELLS.map((cell) => {
            const isSelected = cell.id === activeCell.id;
            const style = palette[cell.status];
            const points = buildFlatTopHexPoints(cell.cx, cell.cy, HEX_RADIUS);

            return (
              <g
                key={cell.id}
                role="button"
                tabIndex={0}
                aria-label={`${cell.label}: ${cell.verdict}, puntaje ${cell.score}`}
                aria-pressed={isSelected}
                onClick={() => setSelectedId(cell.id)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    setSelectedId(cell.id);
                  }
                }}
                className="cursor-pointer outline-none focus-visible:opacity-90"
              >
                <polygon
                  points={points}
                  fill={isSelected ? style.fillActive : style.fill}
                  stroke={
                    isSelected
                      ? isDark
                        ? '#3B82F6'
                        : '#1D4ED8'
                      : style.stroke
                  }
                  strokeWidth={isSelected ? 3 : 1.75}
                  strokeLinejoin="round"
                  className="transition-colors duration-150"
                />

                {cell.isCenter ? (
                  <text
                    x={cell.cx}
                    y={cell.cy - 10}
                    textAnchor="middle"
                    fill={isDark ? '#34D399' : '#0F766E'}
                    className="text-[9.5px] font-bold"
                  >
                    Da para ir
                  </text>
                ) : null}

                <text
                  x={cell.cx}
                  y={cell.isCenter ? cell.cy + 14 : cell.cy + 6}
                  textAnchor="middle"
                  fill={style.stroke}
                  className="text-[19px] font-extrabold tabular-nums"
                >
                  {cell.score}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div
        className={`border-t px-4 py-4 ${
          isDark
            ? 'border-[#1F2937] bg-[#111827]'
            : 'border-[#E2E8F0] bg-white'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p
              className={`text-sm font-bold ${
                isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
              }`}
            >
              {activeCell.label}
            </p>
            <p
              className={`mt-0.5 flex items-center gap-1.5 text-xs ${
                isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
              }`}
            >
              <CloudSun
                className={`h-3.5 w-3.5 ${
                  isDark ? 'text-[#3B82F6]' : 'text-[#1D4ED8]'
                }`}
                aria-hidden="true"
              />
              <span>{activeCell.weatherNote}</span>
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold ${activeStyle.badgeBg} ${activeStyle.badgeText} ${activeStyle.badgeBorder}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${activeStyle.dot}`} />
            <span>
              {activeCell.verdict} {activeCell.score}
            </span>
          </span>
        </div>

        <p
          className={`mt-2.5 text-xs leading-relaxed ${
            isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
          }`}
        >
          {activeCell.contextNote}
        </p>

        <div
          className={`mt-4 grid grid-cols-3 gap-2 border-t pt-3 ${
            isDark ? 'border-[#1F2937]' : 'border-[#F1F5F9]'
          }`}
        >
          <div
            className={`flex flex-col items-center justify-center gap-1 text-center text-[11px] font-semibold sm:flex-row sm:gap-1.5 ${
              isDark ? 'text-[#CBD5E1]' : 'text-[#334155]'
            }`}
          >
            <Share2
              className={`h-3.5 w-3.5 shrink-0 ${
                isDark ? 'text-[#3B82F6]' : 'text-[#1D4ED8]'
              }`}
              aria-hidden="true"
            />
            <span className="whitespace-nowrap">1. Compartís link</span>
          </div>
          <div
            className={`flex flex-col items-center justify-center gap-1 text-center text-[11px] font-semibold sm:flex-row sm:gap-1.5 ${
              isDark ? 'text-[#CBD5E1]' : 'text-[#334155]'
            }`}
          >
            <MapPin
              className={`h-3.5 w-3.5 shrink-0 ${
                isDark ? 'text-[#34D399]' : 'text-[#0F766E]'
              }`}
              aria-hidden="true"
            />
            <span className="whitespace-nowrap">2. Cruza H3</span>
          </div>
          <div
            className={`flex flex-col items-center justify-center gap-1 text-center text-[11px] font-semibold sm:flex-row sm:gap-1.5 ${
              isDark ? 'text-[#CBD5E1]' : 'text-[#334155]'
            }`}
          >
            <Navigation
              className={`h-3.5 w-3.5 shrink-0 ${
                isDark ? 'text-[#3B82F6]' : 'text-[#1D4ED8]'
              }`}
              aria-hidden="true"
            />
            <span className="whitespace-nowrap">3. Salís con tu app</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
