'use client';

import { useState, type FormEvent } from 'react';
import { AlertCircle, ArrowRight, Loader2, MapPin, Search, X } from 'lucide-react';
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
      className="relative w-full max-w-2xl rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_16px_48px_rgba(15,23,42,0.08)] sm:p-7"
    >
      {variant === 'overlay' && onClose ? (
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar buscador"
          className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] text-[#475569] transition hover:border-[#CBD5E1] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
        >
          <X className="h-4 w-4" />
        </button>
      ) : null}

      <div className="pr-10">
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
          ¿Da para ir?
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
          Pegá un enlace de Google Maps o escribí una zona para ver clima,
          incidentes y fuentes recientes.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3" noValidate>
        <label htmlFor="location-input" className="sr-only">
          Enlace de Google Maps, coordenadas o ciudad
        </label>
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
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
              placeholder="Enlace de Google Maps, coordenadas o ciudad"
              className="h-12 w-full rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] pl-10 pr-4 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition focus:border-[#1D4ED8] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#1D4ED8]/15 disabled:opacity-60"
            />
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1E40AF] focus:outline-none focus:ring-3 focus:ring-[#1D4ED8]/30 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analizando
              </>
            ) : (
              <>
                <span>Analizar</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>

        {displayError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-[#E11D48]/25 bg-[#FFF1F2] px-3.5 py-2.5 text-xs text-[#BE123C]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E11D48]" />
            <span>{displayError}</span>
          </div>
        ) : null}
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {DEMO_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            disabled={isLoading}
            onClick={() => handlePresetClick(preset)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F7F8FA] px-3.5 py-1.5 text-xs font-medium text-[#0F172A] transition hover:border-[#1D4ED8]/40 hover:bg-[#EFF6FF] hover:text-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <MapPin className="h-3.5 w-3.5 text-[#1D4ED8]" />
            <span>{preset.label}</span>
          </button>
        ))}
      </div>

      <p className="mt-4 text-xs text-[#64748B]">
        Orientación preventiva basada en clima y fuentes públicas. No reemplaza
        al 911 ni a servicios de emergencia.
      </p>
    </section>
  );
}
