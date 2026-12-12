'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  CloudRain,
  Database,
  ExternalLink,
  Flag,
  Search,
  ShieldCheck,
  Sparkles,
  Thermometer,
  Wind,
} from 'lucide-react';
import type { AnalyzeResponse } from '@/features/risk-analysis/types';
import {
  formatCoordinates,
  formatLatencyPill,
  formatLocationTitle,
  getCategoryMeta,
  getRiskVisualConfig,
} from './mapHelpers';
import { ReportFormPanel } from './ReportFormPanel';

export interface SituationalPanelProps {
  analysis: AnalyzeResponse;
  isAnalyzing: boolean;
  onOpenSearch: () => void;
  onReportSubmitted: (updated: AnalyzeResponse) => void;
}

export function SituationalPanel({
  analysis,
  isAnalyzing,
  onOpenSearch,
  onReportSubmitted,
}: SituationalPanelProps) {
  const [showReportForm, setShowReportForm] = useState(false);

  const { record, cacheHit, latencyMs } = analysis;
  const risk = getRiskVisualConfig(record.riskLevel);
  const latency = formatLatencyPill(cacheHit, latencyMs);
  const locationTitle = formatLocationTitle(
    record.neighborhood,
    record.city,
    record.country,
  );

  return (
    <aside
      aria-label="Resumen situacional de la zona"
      className="pointer-events-auto flex max-h-[54vh] w-full flex-col overflow-hidden rounded-2xl border border-slate-700/60 bg-[#0F172A]/90 shadow-[0_20px_60px_rgba(0,0,0,0.6)] backdrop-blur-xl md:max-h-[calc(100vh-2rem)] md:w-[410px]"
    >
      <div className="border-b border-slate-800/80 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${risk.badgeClass}`}
          >
            <span className={`h-2 w-2 rounded-full ${risk.dotClass}`} />
            {risk.label}
          </span>

          <span
            title={`Latencia observada: ${latency.detail}`}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium ${
              latency.isCached
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-sky-500/30 bg-sky-500/10 text-sky-300'
            }`}
          >
            {latency.isCached ? (
              <Database className="h-3 w-3" />
            ) : (
              <Sparkles className="h-3 w-3" />
            )}
            <span>{latency.label}</span>
            <span className="text-slate-400">· {latency.detail}</span>
          </span>
        </div>

        <div className="mt-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-bold tracking-tight text-white">
              {locationTitle}
            </h2>
            <p className="mt-0.5 font-mono text-[11px] text-slate-400">
              {formatCoordinates(record.lat, record.lng)}
            </p>
            <p className="font-mono text-[10px] text-slate-500">
              H3 · {record.h3Index}
            </p>
          </div>

          <div
            className={`flex shrink-0 flex-col items-center justify-center rounded-xl border px-3 py-1.5 ${risk.borderClass} bg-[#070B14]/80`}
          >
            <span className={`font-mono text-2xl font-bold leading-none ${risk.textClass}`}>
              {Math.round(record.riskScore)}
            </span>
            <span className="mt-0.5 font-mono text-[9px] tracking-wider text-slate-400 uppercase">
              Índice
            </span>
          </div>
        </div>
      </div>

      <div className="flex-1 space-y-3.5 overflow-y-auto p-4">
        <div className="rounded-xl border border-slate-800/90 bg-[#070B14]/75 p-3.5">
          <p className="mb-1.5 font-mono text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
            Síntesis situacional IA
          </p>
          <p className="text-xs leading-relaxed text-slate-200">
            {record.aiSummary}
          </p>
        </div>

        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] p-3.5">
          <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-wider text-emerald-300 uppercase">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Recomendación preventiva</span>
          </div>
          <p className="text-xs leading-relaxed text-emerald-100/90">
            {record.preventiveAdvice}
          </p>
        </div>

        {record.weather ? (
          <div className="rounded-xl border border-slate-800/90 bg-[#070B14]/75 p-3.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                Clima en vivo · Open-Meteo
              </span>
              {record.weather.isAlert ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] text-amber-300">
                  <AlertTriangle className="h-3 w-3" />
                  Alerta climática
                </span>
              ) : (
                <span className="text-[11px] text-slate-300">
                  {record.weather.conditionLabel}
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-lg border border-slate-800 bg-slate-900/60 px-2.5 py-2">
                <div className="flex items-center gap-1 text-[10px] text-slate-400">
                  <Thermometer className="h-3 w-3 text-emerald-400" />
                  Temp.
                </div>
                <p className="mt-0.5 font-mono text-sm font-semibold text-white">
                  {record.weather.temperatureC.toFixed(1)}°C
                </p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/60 px-2.5 py-2">
                <div className="flex items-center gap-1 text-[10px] text-slate-400">
                  <CloudRain className="h-3 w-3 text-sky-400" />
                  Lluvia
                </div>
                <p className="mt-0.5 font-mono text-sm font-semibold text-white">
                  {record.weather.precipitationMm.toFixed(1)} mm
                </p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/60 px-2.5 py-2">
                <div className="flex items-center gap-1 text-[10px] text-slate-400">
                  <Wind className="h-3 w-3 text-slate-300" />
                  Viento
                </div>
                <p className="mt-0.5 font-mono text-sm font-semibold text-white">
                  {Math.round(record.weather.windSpeedKmh)} km/h
                </p>
              </div>
            </div>
          </div>
        ) : null}

        <div className="grid grid-cols-3 gap-2">
          {(['security', 'weather', 'infrastructure'] as const).map((key) => {
            const meta = getCategoryMeta(key);
            return (
              <div
                key={key}
                className="rounded-xl border border-slate-800/90 bg-[#070B14]/75 px-3 py-2.5"
              >
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                  <span className="truncate">{meta.label}</span>
                </div>
                <p className="mt-1 font-mono text-lg font-bold text-white">
                  {record.categories[key]}
                </p>
              </div>
            );
          })}
        </div>

        {record.recentEvents.length > 0 ? (
          <div className="space-y-2">
            <p className="font-mono text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              Señales recientes ({record.recentEvents.length})
            </p>
            <ul className="space-y-1.5">
              {record.recentEvents.slice(0, 4).map((item, index) => {
                const meta = getCategoryMeta(item.type);
                return (
                  <li
                    key={`${item.date}-${index}`}
                    className="rounded-lg border border-slate-800/80 bg-[#070B14]/70 px-3 py-2 text-xs text-slate-300"
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-300">
                        <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                        {meta.label} · {item.source}
                      </span>
                      {item.url ? (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
                        >
                          Fuente
                          <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      ) : null}
                    </div>
                    <p className="mt-1 leading-snug text-slate-200">
                      {item.description}
                    </p>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}

        {showReportForm ? (
          <ReportFormPanel
            lat={record.lat}
            lng={record.lng}
            onReportSubmitted={(updated) => {
              onReportSubmitted(updated);
            }}
            onCancel={() => setShowReportForm(false)}
          />
        ) : null}
      </div>

      <div className="flex items-center gap-2 border-t border-slate-800/80 bg-[#070B14]/70 p-3">
        <button
          type="button"
          disabled={isAnalyzing}
          onClick={onOpenSearch}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-slate-500 hover:text-white disabled:opacity-60"
        >
          <Search className="h-3.5 w-3.5" />
          Otra ubicación
        </button>
        <button
          type="button"
          onClick={() => setShowReportForm((current) => !current)}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-500/15 px-3 py-2.5 text-xs font-semibold text-amber-300 border border-amber-500/35 transition hover:bg-amber-500/25"
        >
          <Flag className="h-3.5 w-3.5" />
          {showReportForm ? 'Ocultar reporte' : 'Reportar incidente'}
        </button>
      </div>
    </aside>
  );
}
