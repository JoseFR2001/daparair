'use client';

import Link from 'next/link';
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
  Newspaper,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import type { AnalyzeResponse, RiskLevel } from '@/features/risk-analysis/types';
import { useAppTheme } from '@/features/theme/useAppTheme';
import {
  buildNavigationLinks,
  formatAnalysisSourceBadge,
  formatLocationTitle,
  getCategoryMeta,
  getRiskVisualConfig,
} from './mapHelpers';
import { ReportFormPanel } from './ReportFormPanel';

export interface SituationalPanelProps {
  analysis: AnalyzeResponse;
  destination?: {
    lat: number;
    lng: number;
    label: string;
  };
  showNeighbors: boolean;
  isComparingNeighbors: boolean;
  showNavMenu: boolean;
  onSetNavMenuOpen: (open: boolean) => void;
  onCompareNeighbors: () => void;
  onOpenNews?: () => void;
  onReportSubmitted: (updated: AnalyzeResponse) => void;
}

const DARK_RISK_BADGE_MAP: Record<RiskLevel, string> = {
  LOW: 'bg-[#0D9488]/15 text-[#5EEAD4] border-[#0D9488]/40',
  MODERATE: 'bg-[#D97706]/15 text-[#FCD34D] border-[#D97706]/40',
  HIGH: 'bg-[#E11D48]/15 text-[#FDA4AF] border-[#E11D48]/40',
};

const DARK_RISK_TEXT_MAP: Record<RiskLevel, string> = {
  LOW: 'text-[#2DD4BF]',
  MODERATE: 'text-[#FBBF24]',
  HIGH: 'text-[#FB7185]',
};

export function SituationalPanel({
  analysis,
  destination,
  showNeighbors,
  isComparingNeighbors,
  showNavMenu,
  onSetNavMenuOpen,
  onCompareNeighbors,
  onOpenNews,
  onReportSubmitted,
}: SituationalPanelProps) {
  const { isDark } = useAppTheme();
  const [showReportForm, setShowReportForm] = useState(false);
  const [isMobileExpanded, setIsMobileExpanded] = useState(false);
  const [expandedAdviceH3, setExpandedAdviceH3] = useState<string | null>(null);
  const [copiedLocation, setCopiedLocation] = useState(false);

  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!showNavMenu) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onSetNavMenuOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [showNavMenu, onSetNavMenuOpen]);

  useEffect(() => {
    if (!showReportForm) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowReportForm(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [showReportForm]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const { record } = analysis;
  const isAdviceExpanded = expandedAdviceH3 === record.h3Index;
  const risk = getRiskVisualConfig(record.riskLevel);
  const sourceBadge = formatAnalysisSourceBadge(
    analysis.cacheHit,
    analysis.latencyMs,
  );
  const sources = record.sources;
  const locationTitle = formatLocationTitle(
    record.neighborhood,
    record.city,
    record.country,
  );
  const navTarget = destination ?? {
    lat: record.lat,
    lng: record.lng,
    label: locationTitle,
  };
  const navLinks = buildNavigationLinks(
    navTarget.lat,
    navTarget.lng,
    navTarget.label,
  );
  const activeCategories = (
    ['security', 'weather', 'infrastructure'] as const
  ).filter((key) => record.categories[key] > 0);

  const handleCopyLocation = async () => {
    const text = `${navTarget.lat.toFixed(5)}, ${navTarget.lng.toFixed(5)} (${navTarget.label})`;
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

  const handleToggleReportForm = () => {
    setShowReportForm((current) => !current);
  };

  return (
    <aside
      aria-label="Resumen situacional de la zona"
      className={`pointer-events-auto w-full max-w-2xl overflow-visible rounded-2xl border backdrop-blur-md transition-colors duration-200 ${
        isDark
          ? 'border-[#1E293B] bg-[#0F172A]/95 shadow-[0_16px_48px_rgba(0,0,0,0.5)]'
          : 'border-[#E2E8F0] bg-white/96 shadow-[0_16px_48px_rgba(15,23,42,0.12)]'
      }`}
    >
      <div
        className={`flex flex-nowrap items-start justify-between gap-2.5 border-b px-4 py-3 ${
          isDark ? 'border-[#1F2937]' : 'border-[#E2E8F0]'
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm font-bold ${
                isDark ? DARK_RISK_BADGE_MAP[record.riskLevel] : risk.badgeClass
              }`}
            >
              <span className={`h-2.5 w-2.5 rounded-full ${risk.dotClass}`} />
              <span>{risk.label}</span>
            </span>
            <span
              className={`text-sm font-semibold tabular-nums ${
                isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
              }`}
            >
              {Math.round(record.riskScore)}/100
            </span>
          </div>
          <p
            className={`mt-1 text-xs leading-snug ${
              isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
            }`}
          >
            {risk.subtitle}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <div className="hidden flex-wrap items-center gap-1.5 sm:flex">
            {activeCategories.length === 0 ? (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                  isDark
                    ? 'border-[#1F2937] bg-[#1E293B] text-[#94A3B8]'
                    : 'border-[#E2E8F0] bg-[#F7F8FA] text-[#475569]'
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-[#0D9488]" />
                <span>Sin alertas activas</span>
              </span>
            ) : (
              activeCategories.map((key) => {
                const meta = getCategoryMeta(key);
                return (
                  <span
                    key={key}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                      isDark
                        ? 'border-[#1F2937] bg-[#1E293B] text-[#94A3B8]'
                        : 'border-[#E2E8F0] bg-[#F7F8FA] text-[#475569]'
                    }`}
                  >
                    <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                    <span>{meta.label}</span>
                    <span
                      className={`font-semibold tabular-nums ${
                        isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                      }`}
                    >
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
            aria-expanded={isMobileExpanded}
            className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition sm:hidden ${
              isDark
                ? 'border-[#1F2937] bg-[#1E293B] text-[#94A3B8] hover:text-[#F8FAFC]'
                : 'border-[#E2E8F0] bg-[#F7F8FA] text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            <span>{isMobileExpanded ? 'Ocultar' : 'Ver detalle'}</span>
            {isMobileExpanded ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {!isMobileExpanded ? (
        <p
          className={`line-clamp-1 px-4 pt-2.5 text-xs leading-relaxed sm:hidden ${
            isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
          }`}
        >
          {record.aiSummary}
        </p>
      ) : null}

      <div
        className={`${
          isMobileExpanded ? 'block' : 'hidden'
        } max-h-[30vh] space-y-3 overflow-y-auto px-4 py-3.5 sm:block sm:max-h-[36vh]`}
      >
        <p
          className={`text-sm leading-relaxed ${
            isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
          }`}
        >
          {record.aiSummary}
        </p>

        <button
          type="button"
          onClick={() =>
            setExpandedAdviceH3((prev) =>
              prev === record.h3Index ? null : record.h3Index,
            )
          }
          aria-expanded={isAdviceExpanded}
          className={`group flex w-full items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left transition ${
            isDark
              ? 'border-[#1F2937] bg-[#0B1220] hover:border-[#334155]'
              : 'border-[#E2E8F0] bg-[#F7F8FA] hover:border-[#CBD5E1]'
          }`}
        >
          <ShieldCheck
            className={`mt-0.5 h-4 w-4 shrink-0 ${
              isDark ? DARK_RISK_TEXT_MAP[record.riskLevel] : risk.textClass
            }`}
          />
          <p
            className={`${
              isAdviceExpanded ? '' : 'line-clamp-1'
            } min-w-0 flex-1 text-xs leading-relaxed ${
              isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
            }`}
          >
            <span
              className={`font-semibold ${
                isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
              }`}
            >
              Recomendación:{' '}
            </span>
            {record.preventiveAdvice}
          </p>
          <span
            aria-hidden="true"
            className={`mt-0.5 shrink-0 transition ${
              isDark
                ? 'text-[#94A3B8] group-hover:text-[#F8FAFC]'
                : 'text-[#64748B] group-hover:text-[#0F172A]'
            }`}
          >
            {isAdviceExpanded ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </span>
        </button>

        <div className="flex flex-wrap items-center gap-1.5 sm:hidden">
          {activeCategories.length === 0 ? (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                isDark
                  ? 'border-[#1F2937] bg-[#1E293B] text-[#94A3B8]'
                  : 'border-[#E2E8F0] bg-[#F7F8FA] text-[#475569]'
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-[#0D9488]" />
              <span>Sin alertas activas</span>
            </span>
          ) : (
            activeCategories.map((key) => {
              const meta = getCategoryMeta(key);
              return (
                <span
                  key={key}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                    isDark
                      ? 'border-[#1F2937] bg-[#1E293B] text-[#94A3B8]'
                      : 'border-[#E2E8F0] bg-[#F7F8FA] text-[#475569]'
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                  <span>{meta.label}</span>
                  <span
                    className={`font-semibold tabular-nums ${
                      isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                    }`}
                  >
                    {record.categories[key]}
                  </span>
                </span>
              );
            })
          )}
        </div>

        {sources.length > 0 && onOpenNews ? (
          <button
            type="button"
            onClick={onOpenNews}
            className={`inline-flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition lg:hidden ${
              isDark
                ? 'border-[#1F2937] bg-[#0B1220] text-[#60A5FA] hover:border-[#3B82F6]/50 hover:bg-[#1E293B]'
                : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#1D4ED8] hover:border-[#1D4ED8]/40 hover:bg-[#EFF6FF]'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Newspaper className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                Ver {sources.length}{' '}
                {sources.length === 1 ? 'noticia pública' : 'noticias públicas'}
              </span>
            </span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </button>
        ) : (
          <p
            className={`text-[11px] leading-relaxed ${
              isDark ? 'text-[#94A3B8]' : 'text-[#64748B]'
            }`}
          >
            Evaluación basada en clima en tiempo real y señales locales (sin
            noticias públicas en los últimos 30 días).
          </p>
        )}
      </div>

      <div
        className={`border-t px-4 py-3 ${
          isDark ? 'border-[#1F2937]' : 'border-[#E2E8F0]'
        }`}
      >
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div
            className={`${
              isMobileExpanded ? 'flex' : 'hidden'
            } order-2 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 sm:order-1 sm:flex sm:justify-start`}
          >
            <span
              title={sourceBadge.title}
              aria-label={sourceBadge.title}
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                sourceBadge.isCached
                  ? isDark
                    ? 'border-[#0D9488]/40 bg-[#0D9488]/15 text-[#5EEAD4]'
                    : 'border-[#0D9488]/30 bg-[#ECFDF5] text-[#0F766E]'
                  : isDark
                    ? 'border-[#3B82F6]/40 bg-[#3B82F6]/15 text-[#93C5FD]'
                    : 'border-[#1D4ED8]/25 bg-[#EFF6FF] text-[#1D4ED8]'
              }`}
            >
              {sourceBadge.isCached ? (
                <Zap aria-hidden="true" className="h-3 w-3 shrink-0" />
              ) : (
                <Sparkles aria-hidden="true" className="h-3 w-3 shrink-0" />
              )}
              <span>{sourceBadge.label}</span>
            </span>
            <span
              aria-hidden="true"
              className={`hidden sm:inline ${
                isDark ? 'text-[#334155]' : 'text-[#CBD5E1]'
              }`}
            >
              ·
            </span>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={showReportForm}
              onClick={handleToggleReportForm}
              className={`inline-flex items-center gap-1.5 text-xs font-medium transition ${
                isDark
                  ? 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <Flag aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Reportar incidente</span>
            </button>
            <span
              aria-hidden="true"
              className={`hidden sm:inline ${
                isDark ? 'text-[#334155]' : 'text-[#CBD5E1]'
              }`}
            >
              ·
            </span>
            <Link
              href="/terminos"
              className={`text-xs font-medium underline underline-offset-4 transition focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 ${
                isDark
                  ? 'text-[#CBD5E1] hover:text-[#F8FAFC] focus-visible:outline-[#3B82F6]'
                  : 'text-[#475569] hover:text-[#0F172A] focus-visible:outline-[#1D4ED8]'
              }`}
            >
              Aviso orientativo · Términos
            </Link>
          </div>

          <div className="order-1 grid w-full grid-cols-2 gap-2 sm:order-2 sm:flex sm:w-auto sm:items-center">
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={showNavMenu}
              onClick={() => onSetNavMenuOpen(!showNavMenu)}
              className={`inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-semibold transition sm:order-2 sm:w-auto ${
                isDark
                  ? 'bg-[#F8FAFC] text-[#0F172A] hover:bg-[#E2E8F0]'
                  : 'bg-[#0F172A] text-white hover:bg-[#1E293B]'
              }`}
            >
              <Navigation className="h-4 w-4" />
              <span>Cómo ir</span>
            </button>

            <button
              type="button"
              disabled={isComparingNeighbors}
              onClick={onCompareNeighbors}
              className={`inline-flex h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border px-4 text-sm font-semibold transition disabled:opacity-60 sm:order-1 sm:w-auto ${
                isDark
                  ? showNeighbors
                    ? 'border-[#334155] bg-[#1E293B] text-[#F8FAFC] hover:bg-[#334155]'
                    : 'border-[#1F2937] bg-[#0B1220] text-[#F8FAFC] hover:bg-[#1E293B]'
                  : showNeighbors
                    ? 'border-[#CBD5E1] bg-[#F1F5F9] text-[#0F172A] hover:bg-[#E2E8F0]'
                    : 'border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F8FAFC]'
              }`}
            >
              {isComparingNeighbors ? (
                <Loader2
                  className={`h-4 w-4 animate-spin ${
                    isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
                  }`}
                />
              ) : (
                <Hexagon
                  className={`h-4 w-4 ${
                    isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
                  }`}
                />
              )}
              <span>
                {isComparingNeighbors
                  ? 'Comparando...'
                  : showNeighbors
                    ? 'Ocultar vecinos'
                    : 'Comparar'}
              </span>
            </button>
          </div>
        </div>

        {showReportForm && typeof document !== 'undefined'
          ? createPortal(
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Reportar incidente en esta zona"
                onClick={() => setShowReportForm(false)}
                className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
              >
                <div
                  onClick={(event) => event.stopPropagation()}
                  className="w-full max-w-md"
                >
                  <ReportFormPanel
                    lat={record.lat}
                    lng={record.lng}
                    onReportSubmitted={onReportSubmitted}
                    onCancel={() => setShowReportForm(false)}
                  />
                </div>
              </div>,
              document.body,
            )
          : null}

        {showNavMenu && typeof document !== 'undefined'
          ? createPortal(
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Elegir aplicación para ir"
                onClick={() => onSetNavMenuOpen(false)}
                className={`fixed inset-0 z-[1200] flex items-center justify-center p-4 backdrop-blur-[2px] ${
                  isDark ? 'bg-black/65' : 'bg-slate-950/40'
                }`}
              >
                <div
                  onClick={(event) => event.stopPropagation()}
                  className={`w-full max-w-xs rounded-2xl border p-4 ${
                    isDark
                      ? 'border-[#1E293B] bg-[#0F172A]/95 shadow-[0_24px_60px_rgba(0,0,0,0.6)]'
                      : 'border-[#E2E8F0] bg-white shadow-[0_24px_60px_rgba(15,23,42,0.28)]'
                  }`}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <div className="min-w-0 pr-2">
                      <h3
                        className={`text-sm font-bold ${
                          isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                        }`}
                      >
                        Ir a esta zona con...
                      </h3>
                      <p
                        className={`truncate text-xs ${
                          isDark ? 'text-[#94A3B8]' : 'text-[#64748B]'
                        }`}
                      >
                        {navTarget.label}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSetNavMenuOpen(false)}
                      aria-label="Cerrar"
                      className={`rounded-lg p-1.5 transition ${
                        isDark
                          ? 'text-[#94A3B8] hover:bg-[#1E293B] hover:text-[#F8FAFC]'
                          : 'text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
                      }`}
                    >
                      ✕
                    </button>
                  </div>

                  <div className="space-y-2">
                    <a
                      href={navLinks.googleMaps}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => onSetNavMenuOpen(false)}
                      className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                        isDark
                          ? 'border-[#1F2937] bg-[#0B1220] text-[#F8FAFC] hover:border-[#3B82F6]/50 hover:bg-[#1E293B]'
                          : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:border-[#1D4ED8]/40 hover:bg-[#EFF6FF]'
                      }`}
                    >
                      <span>Google Maps</span>
                      <ExternalLink
                        className={`h-4 w-4 ${
                          isDark ? 'text-[#60A5FA]' : 'text-[#1D4ED8]'
                        }`}
                      />
                    </a>
                    <a
                      href={navLinks.uber}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => onSetNavMenuOpen(false)}
                      className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                        isDark
                          ? 'border-[#1F2937] bg-[#0B1220] text-[#F8FAFC] hover:border-[#64748B]/50 hover:bg-[#1E293B]'
                          : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:border-[#0F172A]/40 hover:bg-[#F1F5F9]'
                      }`}
                    >
                      <span>Uber</span>
                      <ExternalLink
                        className={`h-4 w-4 ${
                          isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                        }`}
                      />
                    </a>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      void handleCopyLocation();
                    }}
                    className={`mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed px-3 py-2 text-xs font-medium transition ${
                      isDark
                        ? 'border-[#334155] text-[#94A3B8] hover:bg-[#1E293B] hover:text-[#F8FAFC]'
                        : 'border-[#CBD5E1] text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                    }`}
                  >
                    {copiedLocation ? (
                      <Check
                        className={`h-3.5 w-3.5 ${
                          isDark ? 'text-[#2DD4BF]' : 'text-[#0D9488]'
                        }`}
                      />
                    ) : (
                      <Copy
                        className={`h-3.5 w-3.5 ${
                          isDark ? 'text-[#94A3B8]' : 'text-[#64748B]'
                        }`}
                      />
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
    </aside>
  );
}
