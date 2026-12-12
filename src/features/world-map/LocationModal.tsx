'use client';

import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Compass,
  Loader2,
  MapPin,
  Radar,
  Search,
  X,
} from 'lucide-react';
import type { AnalyzeRequest } from '@/features/risk-analysis/types';
import {
  buildAnalyzePayload,
  DEMO_PRESETS,
  type DemoPreset,
} from './mapHelpers';

export interface LocationModalProps {
  onAnalyze: (request: AnalyzeRequest) => Promise<void> | void;
  isLoading: boolean;
  error: string | null;
  onClose?: () => void;
  variant?: 'landing' | 'overlay';
}

export function LocationModal({
  onAnalyze,
  isLoading,
  error,
  onClose,
  variant = 'landing',
}: LocationModalProps) {
  const [query, setQuery] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      setValidationError(
        'Ingresa un enlace de Google Maps, coordenadas o el nombre de una ciudad.',
      );
      return;
    }
    setValidationError(null);
    void onAnalyze(buildAnalyzePayload(trimmed));
  };

  const handlePresetClick = (preset: DemoPreset) => {
    setValidationError(null);
    setQuery(preset.label);
    void onAnalyze({ lat: preset.lat, lng: preset.lng });
  };

  const displayError = validationError ?? error;

  return (
    <section
      aria-label="Buscador de ubicación"
      className="relative w-full max-w-xl rounded-2xl border border-slate-700/60 bg-[#0F172A]/82 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:p-8"
    >
      {variant === 'overlay' && onClose ? (
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar buscador"
          className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700/70 bg-slate-900/70 text-slate-300 transition hover:border-slate-500 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      ) : null}

      <div className="mb-5 flex items-center gap-2.5">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-medium tracking-wider text-emerald-300 uppercase">
          <Radar className="h-3.5 w-3.5" />
          Radar Situacional H3
        </span>
        <span className="font-mono text-[11px] text-slate-400">
          AWS Bedrock · DynamoDB
        </span>
      </div>

      <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
        ¿DaParaIr?
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-base">
        Consulta el índice preventivo urbano y climático de cualquier zona del
        mundo antes de desplazarte.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-3" noValidate>
        <label htmlFor="location-input" className="sr-only">
          Enlace de Google Maps, coordenadas o ciudad
        </label>
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="location-input"
              name="locationQuery"
              type="text"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                if (validationError) {
                  setValidationError(null);
                }
              }}
              disabled={isLoading}
              placeholder="Link de Google Maps, coords o ciudad"
              className="h-12 w-full rounded-xl border border-slate-700/80 bg-[#070B14]/85 pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-500 transition focus:border-emerald-400/70 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:opacity-60"
            />
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analizando...
              </>
            ) : (
              <>
                <Compass className="h-4 w-4" />
                Analizar zona
              </>
            )}
          </button>
        </div>

        {displayError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{displayError}</span>
          </div>
        ) : null}
      </form>

      <div className="mt-6 border-t border-slate-800/80 pt-5">
        <p className="mb-3 font-mono text-[11px] font-medium tracking-wider text-slate-400 uppercase">
          Accesos rápidos de demostración
        </p>
        <div className="flex flex-wrap gap-2">
          {DEMO_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              disabled={isLoading}
              onClick={() => handlePresetClick(preset)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/75 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-emerald-500/50 hover:bg-slate-800/90 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              <MapPin className="h-3.5 w-3.5 text-emerald-400" />
              <span>{preset.label}</span>
            </button>
          ))}
        </div>
      </div>

      <p className="mt-5 text-[11px] leading-relaxed text-slate-500">
        Orientación preventiva basada en clima en vivo, fuentes públicas y
        reportes anonimizados (Ley 25.326). No reemplaza al 911 ni a servicios
        de emergencia.
      </p>
    </section>
  );
}
