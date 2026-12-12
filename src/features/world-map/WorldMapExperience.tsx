'use client';

import { useCallback, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { AnimatePresence, motion } from 'motion/react';
import { Loader2 } from 'lucide-react';
import {
  AnalyzeResponseSchema,
  type AnalyzeRequest,
  type AnalyzeResponse,
} from '@/features/risk-analysis/types';
import { GlobeCanvas } from './GlobeCanvas';
import { LocationModal } from './LocationModal';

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
    <div className="flex h-screen w-screen items-center justify-center bg-[#070B14] text-slate-300">
      <div className="inline-flex items-center gap-2.5 rounded-xl border border-slate-800 bg-[#0F172A]/90 px-4 py-3 font-mono text-xs">
        <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
        <span>Inicializando mapa cartográfico H3...</span>
      </div>
    </div>
  ),
});

export function WorldMapExperience({ renderBot }: WorldMapExperienceProps = {}) {
  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSearchOverlay, setShowSearchOverlay] = useState(false);

  const handleAnalyze = useCallback(async (request: AnalyzeRequest) => {
    setIsAnalyzing(true);
    setError(null);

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
      setError('Error de conexión al consultar el radar situacional.');
    } finally {
      setIsAnalyzing(false);
    }
  }, []);

  const handleMapClick = useCallback(
    (lat: number, lng: number) => {
      void handleAnalyze({ lat, lng });
    },
    [handleAnalyze],
  );

  const handleBotSelectLocation = useCallback(
    (lat: number, lng: number, data?: AnalyzeResponse) => {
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
    <main className="relative min-h-screen w-full overflow-hidden bg-[#070B14]">
      <AnimatePresence mode="wait">
        {!analysis ? (
          <motion.div
            key="landing-globe"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.03 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex min-h-screen w-full items-center justify-center px-4 py-10"
          >
            <GlobeCanvas />
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-full max-w-xl"
            >
              <LocationModal
                onAnalyze={handleAnalyze}
                isLoading={isAnalyzing}
                error={error}
                variant="landing"
              />
            </motion.div>
          </motion.div>
        ) : (
          <motion.div
            key="interactive-map"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="relative h-screen w-screen"
          >
            <HexMapClient
              analysis={analysis}
              isAnalyzing={isAnalyzing}
              onMapClick={handleMapClick}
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
            className="fixed inset-0 z-[700] flex items-center justify-center bg-[#070B14]/75 px-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.25 }}
              className="w-full max-w-xl"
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
