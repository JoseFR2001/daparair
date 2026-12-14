'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { HelpCircle, Loader2, Moon, Smartphone, Sun } from 'lucide-react';
import {
  AnalyzeResponseSchema,
  CompareNeighborsResponseSchema,
  type AnalyzeRequest,
  type AnalyzeResponse,
} from '@/features/risk-analysis/types';
import { useAppTheme } from '@/features/theme/useAppTheme';
import { GlobeCanvas } from './GlobeCanvas';
import { LocationModal } from './LocationModal';
import { extractShareTargetRequest } from './mapHelpers';

const HexMapClient = dynamic(() => import('./HexMapClient'), {
  ssr: false,
  loading: () => (
    <div className="flex h-screen w-screen items-center justify-center bg-[#F7F8FA] text-[#475569]">
      <div className="inline-flex items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-sm font-medium shadow-sm">
        <Loader2 className="h-4 w-4 animate-spin text-[#1D4ED8]" />
        <span>Cargando mapa...</span>
      </div>
    </div>
  ),
});

export function WorldMapExperience() {
  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showNeighbors, setShowNeighbors] = useState(false);
  const [isComparingNeighbors, setIsComparingNeighbors] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSearchOverlay, setShowSearchOverlay] = useState(false);
  const { isDark, toggleTheme } = useAppTheme();
  const hasConsumedShareQueryRef = useRef(false);
  const analyzeRequestIdRef = useRef(0);
  const compareRequestIdRef = useRef(0);

  const handleAnalyze = useCallback(
    async (
      request: AnalyzeRequest,
      options?: { preserveNeighbors?: boolean },
    ) => {
      const requestId = ++analyzeRequestIdRef.current;
      compareRequestIdRef.current += 1;
      setIsComparingNeighbors(false);
      setIsAnalyzing(true);
      setError(null);
      if (!options?.preserveNeighbors) {
        setShowNeighbors(false);
      }

      try {
        const response = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(request),
        });

        const raw: unknown = await response.json().catch(() => null);
        if (requestId !== analyzeRequestIdRef.current) {
          return;
        }
        if (!response.ok) {
          const message =
            raw &&
            typeof raw === 'object' &&
            'error' in raw &&
            typeof raw.error === 'string'
              ? raw.error
              : 'No se pudo analizar la ubicación solicitada. Verificá los datos e intentá nuevamente.';
          setError(message);
          return;
        }

        const parsed = AnalyzeResponseSchema.safeParse(raw);
        if (!parsed.success) {
          setError('La respuesta del servidor no tiene el formato esperado.');
          return;
        }

        setAnalysis(parsed.data);
        setShowSearchOverlay(false);
      } catch {
        if (requestId === analyzeRequestIdRef.current) {
          setError('Error de conexión al consultar el servicio de análisis.');
        }
      } finally {
        if (requestId === analyzeRequestIdRef.current) {
          setIsAnalyzing(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    if (hasConsumedShareQueryRef.current) {
      return;
    }

    const shareRequest = extractShareTargetRequest(window.location.search);
    if (!shareRequest) {
      hasConsumedShareQueryRef.current = true;
      return;
    }

    const timerId = window.setTimeout(() => {
      hasConsumedShareQueryRef.current = true;
      window.history.replaceState({}, '', window.location.pathname);
      void handleAnalyze(shareRequest);
    }, 0);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [handleAnalyze]);

  const handleCompareNeighbors = useCallback(async () => {
    if (!analysis || isComparingNeighbors) {
      return;
    }

    if (showNeighbors) {
      compareRequestIdRef.current += 1;
      setIsComparingNeighbors(false);
      setShowNeighbors(false);
      return;
    }

    const requestId = ++compareRequestIdRef.current;
    const targetH3Index = analysis.record.h3Index;
    setIsComparingNeighbors(true);
    setError(null);

    try {
      const response = await fetch('/api/analyze/neighbors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ h3Index: targetH3Index }),
      });

      const raw: unknown = await response.json().catch(() => null);
      if (requestId !== compareRequestIdRef.current) {
        return;
      }
      if (!response.ok) {
        const message =
          raw &&
          typeof raw === 'object' &&
          'error' in raw &&
          typeof raw.error === 'string'
            ? raw.error
            : 'No se pudieron comparar las zonas vecinas.';
        setError(message);
        return;
      }

      const parsed = CompareNeighborsResponseSchema.safeParse(raw);
      if (!parsed.success) {
        setError('La respuesta del servidor no tiene el formato esperado.');
        return;
      }

      setAnalysis((current) =>
        current && current.record.h3Index === targetH3Index
          ? { ...current, neighbors: parsed.data.neighbors }
          : current,
      );
      setShowNeighbors(true);
    } catch {
      if (requestId === compareRequestIdRef.current) {
        setError('Error de conexión al comparar las zonas vecinas.');
      }
    } finally {
      if (requestId === compareRequestIdRef.current) {
        setIsComparingNeighbors(false);
      }
    }
  }, [analysis, isComparingNeighbors, showNeighbors]);

  const handleMapClick = useCallback(
    (lat: number, lng: number) => {
      void handleAnalyze({ lat, lng }, { preserveNeighbors: true });
    },
    [handleAnalyze],
  );

  return (
    <main
      data-theme={isDark ? 'dark' : 'light'}
      className={`relative min-h-screen w-full overflow-hidden transition-colors duration-200 ${
        isDark ? 'bg-[#090E1A]' : 'bg-[#F7F8FA]'
      }`}
    >
      <AnimatePresence mode="wait">
        {!analysis ? (
          <motion.div
            key="landing-globe"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.02 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className={`relative flex min-h-screen w-full flex-col items-center justify-center px-4 py-8 transition-colors duration-200 ${
              isDark
                ? 'bg-[radial-gradient(circle_at_50%_30%,#111827_0%,#090E1A_68%,#050810_100%)]'
                : 'bg-[radial-gradient(circle_at_50%_30%,#FFFFFF_0%,#F1F5F9_70%,#E2E8F0_100%)]'
            }`}
          >
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 bg-[size:44px_44px] ${
                isDark
                  ? 'bg-[linear-gradient(rgba(248,250,252,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(248,250,252,0.04)_1px,transparent_1px)]'
                  : 'bg-[linear-gradient(rgba(15,23,42,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(15,23,42,0.035)_1px,transparent_1px)]'
              }`}
            />

            <Link
              href="/instalar"
              className={`fixed top-4 left-4 z-20 inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold shadow-sm backdrop-blur-md transition ${
                isDark
                  ? 'border-[#334155] bg-[#111827]/95 text-[#CBD5E1] hover:border-[#475569] hover:text-[#F8FAFC]'
                  : 'border-[#E2E8F0] bg-white/95 text-[#475569] hover:border-[#CBD5E1] hover:text-[#0F172A]'
              }`}
            >
              <Smartphone
                className={`h-4 w-4 ${isDark ? 'text-[#3B82F6]' : 'text-[#1D4ED8]'}`}
                aria-hidden="true"
              />
              <span>Instalar app</span>
            </Link>

            <div className="fixed top-4 right-4 z-20 flex items-center gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                aria-pressed={isDark}
                className={`inline-flex h-10 w-10 items-center justify-center rounded-full border shadow-sm backdrop-blur-md transition ${
                  isDark
                    ? 'border-[#334155] bg-[#111827]/95 text-[#FBBF24] hover:border-[#475569] hover:bg-[#1E293B]'
                    : 'border-[#E2E8F0] bg-white/95 text-[#334155] hover:border-[#CBD5E1] hover:bg-[#F8FAFC]'
                }`}
              >
                {isDark ? (
                  <Sun className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              <Link
                href="/como-funciona"
                data-apk-help="true"
                aria-label="¿Cómo funciona?"
                title="¿Cómo funciona?"
                className={`inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold shadow-sm backdrop-blur-md transition ${
                  isDark
                    ? 'border-[#334155] bg-[#111827]/95 text-[#CBD5E1] hover:border-[#475569] hover:text-[#F8FAFC]'
                    : 'border-[#E2E8F0] bg-white/95 text-[#475569] hover:border-[#CBD5E1] hover:text-[#0F172A]'
                }`}
              >
                <HelpCircle
                  className={`h-4 w-4 ${isDark ? 'text-[#3B82F6]' : 'text-[#1D4ED8]'}`}
                  aria-hidden="true"
                />
                <span>¿Cómo funciona?</span>
              </Link>
            </div>

            <div className="relative z-10 flex w-full max-w-2xl flex-col items-center gap-4 sm:gap-6">
              <motion.div
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="w-full"
              >
                <GlobeCanvas
                  key={isDark ? 'globe-dark' : 'globe-light'}
                  isDark={isDark}
                  onSelectPoint={(lat, lng) => {
                    void handleAnalyze({ lat, lng });
                  }}
                />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                className="w-full"
              >
                <LocationModal
                  onAnalyze={handleAnalyze}
                  isLoading={isAnalyzing}
                  error={error}
                  variant="landing"
                  isDark={isDark}
                />
              </motion.div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="interactive-map"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="relative h-screen w-screen"
          >
            <HexMapClient
              analysis={analysis}
              isAnalyzing={isAnalyzing}
              showNeighbors={showNeighbors}
              isComparingNeighbors={isComparingNeighbors}
              onCompareNeighbors={() => {
                void handleCompareNeighbors();
              }}
              onMapClick={handleMapClick}
              onBackToGlobe={() => {
                analyzeRequestIdRef.current += 1;
                compareRequestIdRef.current += 1;
                setIsAnalyzing(false);
                setIsComparingNeighbors(false);
                setAnalysis(null);
                setShowNeighbors(false);
              }}
              onOpenSearch={() => {
                setError(null);
                setShowSearchOverlay(true);
              }}
              onReportSubmitted={(updated) => setAnalysis(updated)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {analysis && showSearchOverlay ? (
          <motion.div
            key="search-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[700] flex items-center justify-center bg-[#0F172A]/35 px-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.22 }}
              className="w-full max-w-2xl"
            >
              <LocationModal
                onAnalyze={handleAnalyze}
                isLoading={isAnalyzing}
                error={error}
                onClose={() => setShowSearchOverlay(false)}
                variant="overlay"
                isDark={isDark}
              />
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </main>
  );
}
