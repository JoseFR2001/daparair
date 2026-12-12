'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Flag,
  Hexagon,
  Loader2,
  Navigation,
  ShieldCheck,
} from 'lucide-react';
import type { AnalyzeResponse } from '@/features/risk-analysis/types';
import {
  buildNavigationLinks,
  formatLocationTitle,
  getCategoryMeta,
  getRiskVisualConfig,
} from './mapHelpers';
import { ReportFormPanel } from './ReportFormPanel';

export interface SituationalPanelProps {
  analysis: AnalyzeResponse;
  showNeighbors: boolean;
  isComparingNeighbors: boolean;
  onCompareNeighbors: () => void;
  onReportSubmitted: (updated: AnalyzeResponse) => void;
}

export function SituationalPanel({
  analysis,
  showNeighbors,
  isComparingNeighbors,
  onCompareNeighbors,
  onReportSubmitted,
}: SituationalPanelProps) {
  const [showReportForm, setShowReportForm] = useState(false);
  const [isMobileExpanded, setIsMobileExpanded] = useState(true);
  const [showNavMenu, setShowNavMenu] = useState(false);
  const [copiedLocation, setCopiedLocation] = useState(false);

  const navMenuRef = useRef<HTMLDivElement | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!showNavMenu) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (
        navMenuRef.current &&
        !navMenuRef.current.contains(event.target as Node)
      ) {
        setShowNavMenu(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowNavMenu(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [showNavMenu]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const { record, cacheHit } = analysis;
  const risk = getRiskVisualConfig(record.riskLevel);
  const sources = record.sources;
  const locationTitle = formatLocationTitle(
    record.neighborhood,
    record.city,
    record.country,
  );
  const navLinks = buildNavigationLinks(record.lat, record.lng, locationTitle);
  const activeCategories = (
    ['security', 'weather', 'infrastructure'] as const
  ).filter((key) => record.categories[key] > 0);

  const handleCopyLocation = async () => {
    const text = `${record.lat.toFixed(5)}, ${record.lng.toFixed(5)} (${locationTitle})`;
    try {
      await navigator.clipboard?.writeText(text);
      setCopiedLocation(true);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopiedLocation(false);
      }, 2000);
    } catch {
      setCopiedLocation(false);
    }
  };

  return (
    <aside
      aria-label="Resumen situacional de la zona"
      className="pointer-events-auto w-full max-w-2xl overflow-visible rounded-2xl border border-[#E2E8F0] bg-white/96 shadow-[0_16px_48px_rgba(15,23,42,0.12)] backdrop-blur-md"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#E2E8F0] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm font-bold ${risk.badgeClass}`}
          >
            <span className={`h-2.5 w-2.5 rounded-full ${risk.dotClass}`} />
            <span>{risk.label}</span>
          </span>
          <span className="text-sm font-semibold tabular-nums text-[#0F172A]">
            {Math.round(record.riskScore)}/100
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="hidden flex-wrap items-center gap-1.5 sm:flex">
            {activeCategories.length === 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F7F8FA] px-2.5 py-1 text-xs font-medium text-[#475569]">
                <span className="h-2 w-2 rounded-full bg-[#0D9488]" />
                <span>Sin alertas activas</span>
              </span>
            ) : (
              activeCategories.map((key) => {
                const meta = getCategoryMeta(key);
                return (
                  <span
                    key={key}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F7F8FA] px-2.5 py-1 text-xs font-medium text-[#475569]"
                  >
                    <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                    <span>{meta.label}</span>
                    <span className="font-semibold tabular-nums text-[#0F172A]">
                      {record.categories[key]}
                    </span>
                  </span>
                );
              })
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsMobileExpanded((prev) => !prev)}
            aria-label={isMobileExpanded ? 'Contraer panel' : 'Expandir panel'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] text-[#475569] sm:hidden"
          >
            {isMobileExpanded ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronUp className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      <div
        className={`${
          isMobileExpanded ? 'block' : 'hidden'
        } max-h-[46vh] space-y-3 overflow-y-auto px-4 py-3.5 sm:block sm:max-h-[40vh]`}
      >
        <p className="line-clamp-3 text-sm leading-relaxed text-[#0F172A]">
          {record.aiSummary}
        </p>

        <div className="flex items-start gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-3 py-2.5">
          <ShieldCheck
            className={`mt-0.5 h-4 w-4 shrink-0 ${risk.textClass}`}
          />
          <p className="text-xs leading-relaxed text-[#475569]">
            <span className="font-semibold text-[#0F172A]">
              Recomendación:{' '}
            </span>
            {record.preventiveAdvice}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:hidden">
          {activeCategories.length === 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F7F8FA] px-2.5 py-1 text-xs font-medium text-[#475569]">
              <span className="h-2 w-2 rounded-full bg-[#0D9488]" />
              <span>Sin alertas activas</span>
            </span>
          ) : (
            activeCategories.map((key) => {
              const meta = getCategoryMeta(key);
              return (
                <span
                  key={key}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F7F8FA] px-2.5 py-1 text-xs font-medium text-[#475569]"
                >
                  <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                  <span>{meta.label}</span>
                  <span className="font-semibold tabular-nums text-[#0F172A]">
                    {record.categories[key]}
                  </span>
                </span>
              );
            })
          )}
        </div>

        {sources.length > 0 ? (
          <div className="flex gap-2 overflow-x-auto pb-1 sm:hidden">
            {sources.slice(0, 4).map((source, index) => {
              const meta = getCategoryMeta(source.category);
              return (
                <a
                  key={`${source.url}-${index}`}
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex max-w-[220px] shrink-0 items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs text-[#0F172A]"
                >
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${meta.dotClass}`}
                  />
                  <span className="truncate font-medium">{source.title}</span>
                  <ExternalLink className="h-3 w-3 shrink-0 text-[#64748B]" />
                </a>
              );
            })}
          </div>
        ) : null}

        {showReportForm ? (
          <ReportFormPanel
            lat={record.lat}
            lng={record.lng}
            onReportSubmitted={onReportSubmitted}
            onCancel={() => setShowReportForm(false)}
          />
        ) : null}
      </div>

      <div
        className={`${
          isMobileExpanded ? 'flex' : 'hidden'
        } flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] px-4 py-3 sm:flex`}
      >
        <span className="text-xs text-[#64748B]">
          {cacheHit ? 'Cache DynamoDB' : 'Actualizado recién'}
        </span>

        <div className="flex flex-wrap items-center gap-2">
          <div ref={navMenuRef} className="relative">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={showNavMenu}
              onClick={() => setShowNavMenu((current) => !current)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                showNavMenu
                  ? 'border-[#0D9488]/45 bg-[#ECFDF5] text-[#0F766E]'
                  : 'border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#0D9488]/45 hover:bg-[#F8FAFC]'
              }`}
            >
              <Navigation className="h-3.5 w-3.5 text-[#0D9488]" />
              <span>Ir con...</span>
              <ChevronUp
                className={`h-3.5 w-3.5 text-[#64748B] transition-transform ${
                  showNavMenu ? 'rotate-180' : ''
                }`}
              />
            </button>

            {showNavMenu && typeof document !== 'undefined'
              ? createPortal(
                  <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Elegir aplicación para ir"
                    onClick={() => setShowNavMenu(false)}
                    className="fixed inset-0 z-[1200] flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-[2px]"
                  >
                    <div
                      onClick={(event) => event.stopPropagation()}
                      className="w-full max-w-xs rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-[0_24px_60px_rgba(15,23,42,0.28)]"
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <div className="min-w-0 pr-2">
                          <h3 className="text-sm font-bold text-[#0F172A]">
                            Ir a esta zona con...
                          </h3>
                          <p className="truncate text-xs text-[#64748B]">
                            {locationTitle}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowNavMenu(false)}
                          aria-label="Cerrar"
                          className="rounded-lg p-1.5 text-[#64748B] transition hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                        >
                          ✕
                        </button>
                      </div>

                      <div className="space-y-2">
                        <a
                          href={navLinks.googleMaps}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setShowNavMenu(false)}
                          className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm font-semibold text-[#0F172A] transition hover:border-[#1D4ED8]/40 hover:bg-[#EFF6FF]"
                        >
                          <span>Google Maps</span>
                          <ExternalLink className="h-4 w-4 text-[#1D4ED8]" />
                        </a>
                        <a
                          href={navLinks.uber}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setShowNavMenu(false)}
                          className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm font-semibold text-[#0F172A] transition hover:border-[#0F172A]/40 hover:bg-[#F1F5F9]"
                        >
                          <span>Uber</span>
                          <ExternalLink className="h-4 w-4 text-[#0F172A]" />
                        </a>
                        <a
                          href={navLinks.waze}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setShowNavMenu(false)}
                          className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm font-semibold text-[#0F172A] transition hover:border-[#0D9488]/40 hover:bg-[#ECFDF5]"
                        >
                          <span>Waze</span>
                          <ExternalLink className="h-4 w-4 text-[#0D9488]" />
                        </a>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          void handleCopyLocation();
                        }}
                        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#CBD5E1] px-3 py-2 text-xs font-medium text-[#475569] transition hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                      >
                        {copiedLocation ? (
                          <Check className="h-3.5 w-3.5 text-[#0D9488]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 text-[#64748B]" />
                        )}
                        <span>
                          {copiedLocation
                            ? '¡Ubicación copiada!'
                            : 'Copiar ubicación (DiDi / otros)'}
                        </span>
                      </button>
                    </div>
                  </div>,
                  document.body,
                )
              : null}
          </div>

          <button
            type="button"
            disabled={isComparingNeighbors}
            onClick={onCompareNeighbors}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition disabled:opacity-60 ${
              showNeighbors
                ? 'border-[#CBD5E1] bg-[#F1F5F9] text-[#0F172A] hover:bg-[#E2E8F0]'
                : 'border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#1D4ED8]/45 hover:bg-[#F8FAFC]'
            }`}
          >
            {isComparingNeighbors ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1D4ED8]" />
            ) : (
              <Hexagon className="h-3.5 w-3.5 text-[#1D4ED8]" />
            )}
            <span>
              {isComparingNeighbors
                ? 'Comparando...'
                : showNeighbors
                  ? 'Ocultar alrededores'
                  : 'Comparar alrededores'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowReportForm((current) => !current)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              showReportForm
                ? 'border-[#CBD5E1] bg-[#F1F5F9] text-[#0F172A]'
                : 'border-[#1D4ED8]/25 bg-[#EFF6FF] text-[#1D4ED8] hover:border-[#1D4ED8]/45 hover:bg-[#DBEAFE]'
            }`}
          >
            <Flag className="h-3.5 w-3.5" />
            <span>
              {showReportForm ? 'Ocultar formulario' : 'Reportar incidente'}
            </span>
          </button>
        </div>
      </div>
    </aside>
  );
}
