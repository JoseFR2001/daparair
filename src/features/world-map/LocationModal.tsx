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
  isDark?: boolean;
}

export function LocationModal({
  onAnalyze,
  isLoading,
  error,
  onClose,
  variant = 'landing',
  isDark = false,
}: LocationModalProps) {
  const [query, setQuery] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      setValidationError(
        'Ingresá un link de Google Maps, coordenadas o el nombre de una zona.',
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
      className={`relative w-full max-w-2xl rounded-2xl border p-5 transition-colors duration-200 sm:p-7 ${
        isDark
          ? 'border-[#1F2937] bg-[#111827] shadow-[0_16px_48px_rgba(0,0,0,0.45)]'
          : 'border-[#E2E8F0] bg-white shadow-[0_16px_48px_rgba(15,23,42,0.08)]'
      }`}
    >
      {variant === 'overlay' && onClose ? (
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar buscador"
          className={`absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-xl border transition ${
            isDark
              ? 'border-[#334155] bg-[#1E293B] text-[#94A3B8] hover:border-[#475569] hover:bg-[#334155] hover:text-[#F8FAFC]'
              : 'border-[#E2E8F0] bg-[#F7F8FA] text-[#475569] hover:border-[#CBD5E1] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
          }`}
        >
          <X className="h-4 w-4" />
        </button>
      ) : null}

      <div className="pr-10">
        <h1
          className={`text-2xl font-bold tracking-tight sm:text-3xl ${
            isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
          }`}
        >
          ¿Da para ir?
        </h1>
        <p
          className={`mt-1.5 text-sm leading-relaxed ${
            isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
          }`}
        >
          Pegá un link de Google Maps o escribí una zona para saber cómo está
          antes de salir.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3" noValidate>
        <label htmlFor="location-input" className="sr-only">
          Enlace de Google Maps, coordenadas o ciudad
        </label>
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${
                isDark ? 'text-[#94A3B8]' : 'text-[#64748B]'
              }`}
            />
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
              placeholder="Pegá un link de Maps o escribí un barrio"
              className={`h-12 w-full rounded-xl border pl-10 pr-4 text-sm transition focus:outline-none focus:ring-3 disabled:opacity-60 ${
                isDark
                  ? 'border-[#334155] bg-[#090E1A] text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#3B82F6] focus:bg-[#090E1A] focus:ring-[#3B82F6]/25'
                  : 'border-[#E2E8F0] bg-[#F7F8FA] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:bg-white focus:ring-[#1D4ED8]/15'
              }`}
            />
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className={`inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold text-white shadow-sm transition focus:outline-none focus:ring-3 disabled:cursor-not-allowed disabled:opacity-60 ${
              isDark
                ? 'bg-[#3B82F6] hover:bg-[#2563EB] focus:ring-[#3B82F6]/35'
                : 'bg-[#1D4ED8] hover:bg-[#1E40AF] focus:ring-[#1D4ED8]/30'
            }`}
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
            className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
              isDark
                ? 'border-[#FB7185]/30 bg-[#4C0519]/50 text-[#FDA4AF]'
                : 'border-[#E11D48]/25 bg-[#FFF1F2] text-[#BE123C]'
            }`}
          >
            <AlertCircle
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                isDark ? 'text-[#FB7185]' : 'text-[#E11D48]'
              }`}
            />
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
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
              isDark
                ? 'border-[#1F2937] bg-[#090E1A] text-[#E2E8F0] hover:border-[#3B82F6]/50 hover:bg-[#1E293B] hover:text-[#93C5FD]'
                : 'border-[#E2E8F0] bg-[#F7F8FA] text-[#0F172A] hover:border-[#1D4ED8]/40 hover:bg-[#EFF6FF] hover:text-[#1D4ED8]'
            }`}
          >
            <MapPin
              className={`h-3.5 w-3.5 ${
                isDark ? 'text-[#3B82F6]' : 'text-[#1D4ED8]'
              }`}
            />
            <span>{preset.label}</span>
          </button>
        ))}
      </div>

      <p
        className={`mt-4 text-xs ${
          isDark ? 'text-[#94A3B8]' : 'text-[#64748B]'
        }`}
      >
        Info orientativa. Ante emergencias, llamá al 911.
      </p>
    </section>
  );
}
