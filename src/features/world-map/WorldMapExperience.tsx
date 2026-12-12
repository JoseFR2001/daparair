'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { AnimatePresence, motion } from 'motion/react';
import { HelpCircle, Loader2, X } from 'lucide-react';
import {
  AnalyzeResponseSchema,
  CompareNeighborsResponseSchema,
  type AnalyzeRequest,
  type AnalyzeResponse,
} from '@/features/risk-analysis/types';
import { GlobeCanvas } from './GlobeCanvas';
import { LocationModal } from './LocationModal';
import { extractShareTargetRequest } from './mapHelpers';

export interface WorldMapBotContext {
  currentLocation: { lat: number; lng: number } | null;
  onSelectLocation: (lat: number, lng: number, data?: AnalyzeResponse) => void;
}

export interface WorldMapExperienceProps {
  renderBot?: (ctx: WorldMapBotContext) => ReactNode;
}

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

export function WorldMapExperience({ renderBot }: WorldMapExperienceProps = {}) {
  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showNeighbors, setShowNeighbors] = useState(false);
  const [isComparingNeighbors, setIsComparingNeighbors] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSearchOverlay, setShowSearchOverlay] = useState(false);
  const [showHowItWorks, setShowHowItWorks] = useState(false);
  const hasConsumedShareQueryRef = useRef(false);

  const handleAnalyze = useCallback(
    async (
      request: AnalyzeRequest,
      options?: { preserveNeighbors?: boolean },
    ) => {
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
        if (!response.ok) {
          const message =
            raw &&
            typeof raw === 'object' &&
            'error' in raw &&
            typeof raw.error === 'string'
              ? raw.error
              : 'No se pudo analizar la ubicación solicitada. Verifica los datos e intenta nuevamente.';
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
        setError('Error de conexión al consultar el servicio de análisis.');
      } finally {
        setIsAnalyzing(false);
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
      setShowNeighbors(false);
      return;
    }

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
      setError('Error de conexión al comparar las zonas vecinas.');
    } finally {
      setIsComparingNeighbors(false);
    }
  }, [analysis, isComparingNeighbors, showNeighbors]);

  const handleMapClick = useCallback(
    (lat: number, lng: number) => {
      void handleAnalyze({ lat, lng }, { preserveNeighbors: true });
    },
    [handleAnalyze],
  );

  const handleBotSelectLocation = useCallback(
    (lat: number, lng: number, data?: AnalyzeResponse) => {
      setShowNeighbors(false);
      if (data) {
        setError(null);
        setAnalysis(data);
        setShowSearchOverlay(false);
        return;
      }
      void handleAnalyze({ lat, lng });
    },
    [handleAnalyze],
  );

  const currentLocation = analysis
    ? { lat: analysis.record.lat, lng: analysis.record.lng }
    : null;

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#F7F8FA]">
      <AnimatePresence mode="wait">
        {!analysis ? (
          <motion.div
            key="landing-globe"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.02 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex min-h-screen w-full flex-col items-center justify-center bg-[radial-gradient(circle_at_50%_30%,#FFFFFF_0%,#F1F5F9_70%,#E2E8F0_100%)] px-4 py-8"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(15,23,42,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(15,23,42,0.035)_1px,transparent_1px)] bg-[size:44px_44px]"
            />

            <button
              type="button"
              onClick={() => setShowHowItWorks(true)}
              className="fixed top-4 right-4 z-20 inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white/95 px-3.5 text-xs font-semibold text-[#475569] shadow-sm backdrop-blur-md transition hover:border-[#CBD5E1] hover:text-[#0F172A]"
            >
              <HelpCircle className="h-4 w-4 text-[#1D4ED8]" />
              <span>¿Cómo funciona?</span>
            </button>

            {showHowItWorks ? (
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Cómo funciona ¿Da para ir?"
                onClick={() => setShowHowItWorks(false)}
                className="fixed inset-0 z-[1200] flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-[2px]"
              >
                <div
                  onClick={(event) => event.stopPropagation()}
                  className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_24px_60px_rgba(15,23,42,0.24)]"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-base font-bold text-[#0F172A]">
                      ¿Cómo funciona ¿Da para ir??
                    </h2>
                    <button
                      type="button"
                      onClick={() => setShowHowItWorks(false)}
                      aria-label="Cerrar"
                      className="rounded-lg p-1.5 text-[#64748B] transition hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <ol className="space-y-3 text-sm text-[#334155]">
                    <li className="flex gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-xs font-bold text-[#1D4ED8]">
                        1
                      </span>
                      <span>
                        <strong className="text-[#0F172A]">Elegí una zona:</strong>{' '}
                        pegá un link de Google Maps (o compartilo directo desde WhatsApp), escribí un barrio o hacé doble clic sobre tierra en el globo.
                      </span>
                    </li>
                    <li className="flex gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-xs font-bold text-[#1D4ED8]">
                        2
                      </span>
                      <span>
                        <strong className="text-[#0F172A]">Análisis por hexágono H3:</strong>{' '}
                        cruzamos clima en vivo, noticias locales y reportes anónimos de la comunidad para darte un veredicto claro y comparar alrededores.
                      </span>
                    </li>
                    <li className="flex gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-xs font-bold text-[#1D4ED8]">
                        3
                      </span>
                      <span>
                        <strong className="text-[#0F172A]">Salí directo:</strong>{' '}
                        tocá <em>Cómo ir</em> para abrir el destino al instante en Google Maps, Uber o Waze.
                      </span>
                    </li>
                  </ol>

                  <button
                    type="button"
                    onClick={() => setShowHowItWorks(false)}
                    className="mt-5 h-11 w-full rounded-xl bg-[#0F172A] text-sm font-semibold text-white transition hover:bg-[#1E293B]"
                  >
                    Entendido
                  </button>
                </div>
              </div>
            ) : null}

            <div className="relative z-10 flex w-full max-w-2xl flex-col items-center gap-4 sm:gap-6">
              <motion.div
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="w-full"
              >
                <GlobeCanvas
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
              />
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {renderBot
        ? renderBot({
            currentLocation,
            onSelectLocation: handleBotSelectLocation,
          })
        : null}
    </main>
  );
}
