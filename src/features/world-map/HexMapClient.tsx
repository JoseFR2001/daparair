'use client';

import 'leaflet/dist/leaflet.css';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import L from 'leaflet';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  CloudSun,
  Loader2,
  MapPin,
  Moon,
  Newspaper,
  Search,
  Sun,
  X,
} from 'lucide-react';
import {
  AnalyzeResponseSchema,
  type AnalyzeResponse,
  type NeighborHex,
} from '@/features/risk-analysis/types';
import { useAppTheme } from '@/features/theme/useAppTheme';
import {
  escapeHtml,
  formatLocationTitle,
  getRiskVisualConfig,
  isValidBoundary,
} from './mapHelpers';
import { NewsSourceCard } from './NewsSourceCard';
import { SituationalPanel } from './SituationalPanel';

export interface HexMapClientProps {
  analysis: AnalyzeResponse;
  isAnalyzing: boolean;
  showNeighbors: boolean;
  isComparingNeighbors: boolean;
  onCompareNeighbors: () => void;
  onMapClick: (lat: number, lng: number) => void;
  onBackToGlobe: () => void;
  onOpenSearch: () => void;
  onReportSubmitted: (updated: AnalyzeResponse) => void;
}

const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

export default function HexMapClient({
  analysis,
  isAnalyzing,
  showNeighbors,
  isComparingNeighbors,
  onCompareNeighbors,
  onMapClick,
  onBackToGlobe,
  onOpenSearch,
  onReportSubmitted,
}: HexMapClientProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const overlayGroupRef = useRef<L.LayerGroup | null>(null);
  const onMapClickRef = useRef(onMapClick);
  const showNeighborsRef = useRef(showNeighbors);
  const lastFlyKeyRef = useRef<string>('');
  const inspectRequestIdRef = useRef(0);
  const newsCloseButtonRef = useRef<HTMLButtonElement | null>(null);
  const { isDark, toggleTheme } = useAppTheme();
  const [showNavMenu, setShowNavMenu] = useState(false);
  const [showNewsModal, setShowNewsModal] = useState(false);
  const [expandedDesktopNewsH3, setExpandedDesktopNewsH3] = useState<
    string | null
  >(null);
  const [isInspectingNeighbor, setIsInspectingNeighbor] = useState(false);
  const [inspectedState, setInspectedState] = useState<{
    anchorH3Index: string;
    neighborH3Index: string;
    data: AnalyzeResponse;
  } | null>(null);
  const activeInspected =
    showNeighbors &&
    inspectedState?.anchorH3Index === analysis.record.h3Index
      ? inspectedState
      : null;
  const activePanelAnalysis = activeInspected?.data ?? analysis;
  const selectedNeighborH3 = activeInspected?.neighborH3Index ?? null;
  const initialCenterRef = useRef<[number, number]>([
    analysis.record.lat,
    analysis.record.lng,
  ]);

  const handleInspectNeighbor = useCallback(
    async (anchorH3Index: string, neighbor: NeighborHex) => {
      const requestId = ++inspectRequestIdRef.current;
      setIsInspectingNeighbor(true);
      try {
        const response = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lat: neighbor.lat, lng: neighbor.lng }),
        });
        if (!response.ok || requestId !== inspectRequestIdRef.current) {
          return;
        }
        const raw: unknown = await response.json().catch(() => null);
        const parsed = AnalyzeResponseSchema.safeParse(raw);
        if (!parsed.success || requestId !== inspectRequestIdRef.current) {
          return;
        }
        setInspectedState({
          anchorH3Index,
          neighborH3Index: neighbor.h3Index,
          data: parsed.data,
        });
      } catch {
        // Keep current panel state if neighbor inspection fails
      } finally {
        if (requestId === inspectRequestIdRef.current) {
          setIsInspectingNeighbor(false);
        }
      }
    },
    [],
  );

  const handleInspectNeighborRef = useRef(handleInspectNeighbor);
  useEffect(() => {
    handleInspectNeighborRef.current = handleInspectNeighbor;
  }, [handleInspectNeighbor]);

  useEffect(() => {
    onMapClickRef.current = onMapClick;
  }, [onMapClick]);

  useEffect(() => {
    showNeighborsRef.current = showNeighbors;
    if (!showNeighbors) {
      inspectRequestIdRef.current += 1;
    }
    return () => {
      inspectRequestIdRef.current += 1;
    };
  }, [showNeighbors]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) {
      return;
    }

    const map = L.map(container, {
      center: initialCenterRef.current,
      zoom: 15,
      zoomControl: false,
      doubleClickZoom: false,
      worldCopyJump: true,
    });

    L.tileLayer(OSM_TILE_URL, {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    L.control.zoom({ position: 'topright' }).addTo(map);

    const overlayGroup = L.layerGroup().addTo(map);
    overlayGroupRef.current = overlayGroup;
    mapRef.current = map;

    map.on('dblclick', (event: L.LeafletMouseEvent) => {
      if (showNeighborsRef.current) {
        return;
      }
      onMapClickRef.current(event.latlng.lat, event.latlng.lng);
    });

    return () => {
      map.off();
      map.remove();
      mapRef.current = null;
      overlayGroupRef.current = null;
      lastFlyKeyRef.current = '';
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const overlayGroup = overlayGroupRef.current;
    if (!map || !overlayGroup) {
      return;
    }

    const { record, boundary, neighbors } = analysis;
    const visual = getRiskVisualConfig(record.riskLevel);

    overlayGroup.clearLayers();

    if (showNeighbors) {
      for (const neighbor of neighbors ?? []) {
        if (!isValidBoundary(neighbor.boundary)) {
          continue;
        }

        const neighborLatLngs: L.LatLngExpression[] = neighbor.boundary.map(
          ([lat, lng]) => [lat, lng],
        );

        const isSelectedNeighbor = selectedNeighborH3 === neighbor.h3Index;
        const effectiveRiskLevel =
          isSelectedNeighbor && activeInspected
            ? activeInspected.data.record.riskLevel
            : neighbor.riskLevel;
        const effectiveRiskScore =
          isSelectedNeighbor && activeInspected
            ? activeInspected.data.record.riskScore
            : neighbor.riskScore;

        if (effectiveRiskLevel) {
          const neighborVisual = getRiskVisualConfig(effectiveRiskLevel);
          const neighborScore = Math.round(effectiveRiskScore ?? 0);
          const polygon = L.polygon(neighborLatLngs, {
            color: neighborVisual.hex,
            weight: isSelectedNeighbor ? 3.5 : 1.5,
            opacity: isSelectedNeighbor ? 1 : 0.78,
            fillColor: neighborVisual.hex,
            fillOpacity: isSelectedNeighbor ? 0.3 : 0.16,
          }).addTo(overlayGroup);

          polygon.bindTooltip(
            `${escapeHtml(neighborVisual.label)} · ${neighborScore} — Tocar para ver abajo`,
            { sticky: true, direction: 'top', opacity: 0.96 },
          );

          polygon.on('click', (event: L.LeafletMouseEvent) => {
            L.DomEvent.stopPropagation(event);
            void handleInspectNeighborRef.current(record.h3Index, neighbor);
          });
        } else {
          const polygon = L.polygon(neighborLatLngs, {
            color: isSelectedNeighbor ? '#1D4ED8' : '#64748B',
            dashArray: isSelectedNeighbor ? undefined : '5, 6',
            weight: isSelectedNeighbor ? 3 : 1.5,
            opacity: isSelectedNeighbor ? 0.95 : 0.65,
            fillColor: isSelectedNeighbor ? '#1D4ED8' : '#64748B',
            fillOpacity: isSelectedNeighbor ? 0.16 : 0.04,
          }).addTo(overlayGroup);

          polygon.bindTooltip('Zona vecina — Tocar para analizar', {
            sticky: true,
            direction: 'top',
            opacity: 0.95,
          });

          polygon.on('click', (event: L.LeafletMouseEvent) => {
            L.DomEvent.stopPropagation(event);
            void handleInspectNeighborRef.current(record.h3Index, neighbor);
          });
        }
      }
    }

    if (isValidBoundary(boundary)) {
      const latLngs: L.LatLngExpression[] = boundary.map(([lat, lng]) => [
        lat,
        lng,
      ]);

      if (showNeighbors) {
        L.polygon(latLngs, {
          color: '#FFFFFF',
          weight: visual.strokeWeight + 5,
          opacity: 0.72,
          fill: false,
          interactive: false,
        }).addTo(overlayGroup);
      }

      const centerPolygon = L.polygon(latLngs, {
        color: visual.hex,
        weight: showNeighbors ? visual.strokeWeight + 1.5 : visual.strokeWeight,
        opacity: showNeighbors ? 1 : 0.92,
        fillColor: visual.hex,
        fillOpacity: showNeighbors
          ? Math.min(visual.fillOpacity + 0.08, 0.42)
          : visual.fillOpacity,
      }).addTo(overlayGroup);

      centerPolygon.on('click', (event: L.LeafletMouseEvent) => {
        if (!showNeighborsRef.current) {
          return;
        }
        L.DomEvent.stopPropagation(event);
        inspectRequestIdRef.current += 1;
        setIsInspectingNeighbor(false);
        setInspectedState(null);
      });

      centerPolygon.on('dblclick', (event: L.LeafletMouseEvent) => {
        L.DomEvent.stopPropagation(event);
        setShowNavMenu(true);
      });
    }

    const buildScorePinIcon = (
      pinColor: string,
      inkColor: string,
      score: number,
      ringBg: string,
    ) =>
      L.divIcon({
        className: 'daparair-verdict-marker',
        iconSize: [44, 54],
        iconAnchor: [22, 50],
        html: `
          <div style="position:relative;width:44px;height:54px;display:flex;align-items:flex-end;justify-content:center;pointer-events:none;">
            <span class="radar-ring" style="position:absolute;bottom:2px;width:28px;height:28px;border-radius:9999px;background:${ringBg};border:1.5px solid ${pinColor};"></span>
            <svg width="40" height="50" viewBox="0 0 40 50" fill="none" xmlns="http://www.w3.org/2000/svg" style="position:relative;filter:drop-shadow(0 6px 12px rgba(15,23,42,0.28));">
              <path d="M20 2C10.06 2 2 10.06 2 20C2 32.5 20 48 20 48C20 48 38 32.5 38 20C38 10.06 29.94 2 20 2Z" fill="${pinColor}" stroke="#FFFFFF" stroke-width="2.5" stroke-linejoin="round"/>
              <circle cx="20" cy="19.5" r="11.5" fill="#FFFFFF"/>
              <text x="20" y="23.5" text-anchor="middle" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-size="12.5" font-weight="800" fill="${inkColor}">${score}</text>
            </svg>
          </div>
        `,
      });

    const mainRoundedScore = Math.round(record.riskScore);
    const activeRecord = activePanelAnalysis.record;
    const isInspectingOther = activeRecord.h3Index !== record.h3Index;

    // Main destination pin ALWAYS stays anchored at the original location with its own color and score
    L.marker([record.lat, record.lng], {
      icon: buildScorePinIcon(
        visual.hex,
        visual.inkHex,
        mainRoundedScore,
        visual.ringBg,
      ),
      interactive: false,
      zIndexOffset: 250,
    }).addTo(overlayGroup);

    // When a neighbor hexagon is selected in Compare mode, show a second pin at that neighbor's center
    if (isInspectingOther) {
      const neighborVisual = getRiskVisualConfig(activeRecord.riskLevel);
      const neighborRoundedScore = Math.round(activeRecord.riskScore);
      L.marker([activeRecord.lat, activeRecord.lng], {
        icon: buildScorePinIcon(
          neighborVisual.hex,
          neighborVisual.inkHex,
          neighborRoundedScore,
          neighborVisual.ringBg,
        ),
        interactive: false,
        zIndexOffset: 320,
      }).addTo(overlayGroup);
    }

    const hexCenter: L.LatLngExpression = isValidBoundary(boundary)
      ? L.latLngBounds(boundary).getCenter()
      : [record.lat, record.lng];

    const flyKey = `${record.h3Index}:${showNeighbors}`;
    if (lastFlyKeyRef.current !== flyKey) {
      const prevFlyKey = lastFlyKeyRef.current;
      lastFlyKeyRef.current = flyKey;
      const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

      if (showNeighbors) {
        const allPoints: L.LatLngExpression[] = [];
        if (isValidBoundary(boundary)) {
          for (const [lat, lng] of boundary) {
            allPoints.push([lat, lng]);
          }
        }
        for (const neighbor of neighbors ?? []) {
          if (isValidBoundary(neighbor.boundary)) {
            for (const [lat, lng] of neighbor.boundary) {
              allPoints.push([lat, lng]);
            }
          }
        }

        const bounds =
          allPoints.length > 0
            ? L.latLngBounds(allPoints)
            : L.latLngBounds([
                [record.lat, record.lng],
                [record.lat, record.lng],
              ]);
        const fitZoom = Math.min(
          14,
          map.getBoundsZoom(
            bounds,
            false,
            L.point(28, isMobile ? 220 : 120),
          ),
        );
        const currentZoom = map.getZoom();

        // Only zoom out if the user is closer than needed to frame all hexagons;
        // if already zoomed out further, preserve their current zoom level.
        if (currentZoom > fitZoom) {
          const targetCenter = map.unproject(
            map
              .project(hexCenter, fitZoom)
              .add([0, isMobile ? 80 : 100]),
            fitZoom,
          );

          map.flyTo(targetCenter, fitZoom, {
            duration: 0.9,
            easeLinearity: 0.25,
          });
        }
      } else {
        const isSameHexToggleOff = prevFlyKey === `${record.h3Index}:true`;
        if (!isSameHexToggleOff) {
          const targetZoom = 15;
          const targetCenter = isMobile
            ? map.unproject(
                map.project(hexCenter, targetZoom).add([0, 96]),
                targetZoom,
              )
            : map.unproject(
                map.project(hexCenter, targetZoom).add([0, 85]),
                targetZoom,
              );

          if (!prevFlyKey) {
            map.setView(targetCenter, targetZoom, { animate: false });
          } else {
            map.flyTo(targetCenter, targetZoom, {
              duration: 1.0,
              easeLinearity: 0.25,
            });
          }
        }
      }
    }
  }, [analysis, activeInspected, activePanelAnalysis, showNeighbors, selectedNeighborH3]);

  useEffect(() => {
    if (!showNewsModal) {
      return;
    }
    newsCloseButtonRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowNewsModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showNewsModal]);

  const { record } = activePanelAnalysis;
  const newsSources = record.sources;
  const isDesktopNewsExpanded = expandedDesktopNewsH3 === record.h3Index;
  const visibleDesktopNews = isDesktopNewsExpanded
    ? newsSources
    : newsSources.slice(0, 4);
  const hiddenDesktopNewsCount = Math.max(0, newsSources.length - 4);
  const referenceNowMs = Date.parse(record.updatedAt);
  const relativeTimeNowMs = Number.isFinite(referenceNowMs)
    ? referenceNowMs
    : undefined;
  const locationTitle = formatLocationTitle(
    record.neighborhood,
    record.city,
    record.country,
  );

  return (
    <div
      data-theme={isDark ? 'dark' : 'light'}
      className={`relative h-screen w-screen overflow-hidden transition-colors duration-200 ${
        isDark ? 'bg-[#090E1A]' : 'bg-[#E2E8F0]'
      }`}
    >
      <div
        ref={containerRef}
        style={{ backgroundColor: isDark ? '#090E1A' : '#E2E8F0' }}
        className="relative z-0 isolate h-full w-full"
        aria-label="Mapa interactivo de precaución situacional"
      />

      <div className="pointer-events-none fixed left-3 right-3 top-3 z-[500] flex flex-nowrap items-start justify-between gap-2 sm:left-4 sm:right-20 sm:top-4 sm:justify-start">
        <div className="pointer-events-auto flex min-w-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onBackToGlobe}
            aria-label="Volver al globo"
            title="Volver al globo"
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border backdrop-blur-md transition ${
              isDark
                ? 'border-[#1E293B] bg-[#0F172A]/95 text-[#94A3B8] shadow-[0_8px_24px_rgba(0,0,0,0.45)] hover:border-[#334155] hover:bg-[#1E293B] hover:text-[#F8FAFC]'
                : 'border-[#E2E8F0] bg-white/95 text-[#475569] shadow-[0_8px_24px_rgba(15,23,42,0.08)] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
            }`}
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            disabled={isAnalyzing}
            onClick={onOpenSearch}
            aria-label="Buscar otra ubicación"
            title="Buscar otra ubicación"
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center gap-2 rounded-2xl border px-0 text-sm font-semibold backdrop-blur-md transition disabled:opacity-60 sm:w-auto sm:max-w-[360px] sm:justify-start sm:px-3.5 ${
              isDark
                ? 'border-[#1E293B] bg-[#0F172A]/95 text-[#F8FAFC] shadow-[0_8px_24px_rgba(0,0,0,0.45)] hover:border-[#334155] hover:bg-[#1E293B]'
                : 'border-[#E2E8F0] bg-white/95 text-[#0F172A] shadow-[0_8px_24px_rgba(15,23,42,0.08)] hover:border-[#CBD5E1] hover:bg-[#F8FAFC]'
            }`}
          >
            {isAnalyzing ? (
              <Loader2
                className={`h-4 w-4 shrink-0 animate-spin ${
                  isDark ? 'text-[#3B82F6]' : 'text-[#1D4ED8]'
                }`}
              />
            ) : (
              <>
                <Search className="h-4 w-4 shrink-0 sm:hidden" />
                <MapPin
                  className={`hidden h-4 w-4 shrink-0 sm:inline ${
                    isDark ? 'text-[#3B82F6]' : 'text-[#1D4ED8]'
                  }`}
                />
              </>
            )}
            <span className="hidden truncate sm:inline">
              {isAnalyzing ? 'Analizando zona...' : locationTitle}
            </span>
            <Search
              className={`ml-0.5 hidden h-3.5 w-3.5 shrink-0 sm:inline ${
                isDark ? 'text-[#94A3B8]' : 'text-[#64748B]'
              }`}
            />
          </button>
        </div>

        <div className="pointer-events-auto flex shrink-0 items-start gap-1.5">
          {record.weather ? (
            <div
              className={`inline-flex h-10 items-center gap-2 rounded-2xl border px-3 text-xs font-medium backdrop-blur-md ${
                record.weather.isAlert
                  ? isDark
                    ? 'border-[#D97706]/50 bg-[#451A03]/90 text-[#FCD34D] shadow-[0_8px_24px_rgba(0,0,0,0.45)]'
                    : 'border-[#D97706]/40 bg-[#FFFBEB]/95 text-[#B45309] shadow-[0_8px_24px_rgba(15,23,42,0.08)]'
                  : isDark
                    ? 'border-[#1E293B] bg-[#0F172A]/95 text-[#F8FAFC] shadow-[0_8px_24px_rgba(0,0,0,0.45)]'
                    : 'border-[#E2E8F0] bg-white/95 text-[#0F172A] shadow-[0_8px_24px_rgba(15,23,42,0.08)]'
              }`}
            >
              {record.weather.isAlert ? (
                <AlertTriangle
                  className={`h-4 w-4 shrink-0 ${
                    isDark ? 'text-[#FBBF24]' : 'text-[#D97706]'
                  }`}
                />
              ) : (
                <CloudSun
                  className={`h-4 w-4 shrink-0 ${
                    isDark ? 'text-[#3B82F6]' : 'text-[#1D4ED8]'
                  }`}
                />
              )}
              <span className="font-bold tabular-nums">
                {record.weather.temperatureC.toFixed(0)}°C
              </span>
              <span
                className={`hidden sm:inline ${
                  record.weather.isAlert
                    ? isDark
                      ? 'text-[#FDE68A]'
                      : 'text-[#B45309]'
                    : isDark
                      ? 'text-[#94A3B8]'
                      : 'text-[#475569]'
                }`}
              >
                {record.weather.conditionLabel}
              </span>
            </div>
          ) : null}

          <div className="flex flex-col items-end gap-1.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
              }
              aria-pressed={isDark}
              title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border backdrop-blur-md transition ${
                isDark
                  ? 'border-[#1E293B] bg-[#0F172A]/95 text-[#FBBF24] shadow-[0_8px_24px_rgba(0,0,0,0.45)] hover:border-[#334155] hover:bg-[#1E293B]'
                  : 'border-[#E2E8F0] bg-white/95 text-[#334155] shadow-[0_8px_24px_rgba(15,23,42,0.08)] hover:border-[#CBD5E1] hover:bg-[#F8FAFC]'
              }`}
            >
              {isDark ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowNewsModal(true)}
              aria-label={
                newsSources.length > 0
                  ? `Ver ${newsSources.length} noticias públicas de la zona`
                  : 'Ver noticias públicas de la zona'
              }
              title="Noticias públicas de la zona"
              className={`inline-flex h-10 w-10 items-center justify-center rounded-2xl border backdrop-blur-md transition lg:hidden ${
                isDark
                  ? 'border-[#1E293B] bg-[#0F172A]/95 text-[#F8FAFC] shadow-[0_8px_24px_rgba(0,0,0,0.45)] hover:border-[#334155] hover:bg-[#1E293B]'
                  : 'border-[#E2E8F0] bg-white/95 text-[#0F172A] shadow-[0_8px_24px_rgba(15,23,42,0.08)] hover:bg-[#F1F5F9]'
              }`}
            >
              <Newspaper
                className={`h-4 w-4 shrink-0 ${
                  newsSources.length > 0
                    ? isDark
                      ? 'text-[#3B82F6]'
                      : 'text-[#1D4ED8]'
                    : isDark
                      ? 'text-[#94A3B8]'
                      : 'text-[#64748B]'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {newsSources.length > 0 ? (
        <aside
          aria-label="Noticias públicas de la zona"
          className="pointer-events-auto fixed right-4 top-24 z-[510] hidden max-h-[calc(100vh-7.5rem)] w-72 flex-col gap-2 overflow-y-auto pr-0.5 lg:flex"
        >
          {visibleDesktopNews.map((source, index) => (
            <NewsSourceCard
              key={`desktop-${source.url}-${index}`}
              source={source}
              isDark={isDark}
              relativeTimeNowMs={relativeTimeNowMs}
              variant="sidebar"
            />
          ))}

          {hiddenDesktopNewsCount > 0 ? (
            <button
              type="button"
              onClick={() =>
                setExpandedDesktopNewsH3((prev) =>
                  prev === record.h3Index ? null : record.h3Index,
                )
              }
              aria-expanded={isDesktopNewsExpanded}
              className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-2xl border px-3 py-2 text-xs font-semibold backdrop-blur-md transition ${
                isDark
                  ? 'border-[#1E293B] bg-[#0F172A]/95 text-[#60A5FA] shadow-[0_8px_24px_rgba(0,0,0,0.45)] hover:border-[#334155] hover:bg-[#1E293B]'
                  : 'border-[#E2E8F0] bg-white/96 text-[#1D4ED8] shadow-[0_8px_24px_rgba(15,23,42,0.1)] hover:bg-[#F8FAFC]'
              }`}
            >
              {isDesktopNewsExpanded ? (
                <>
                  <span>Ver menos noticias</span>
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                </>
              ) : (
                <>
                  <span>
                    Ver {hiddenDesktopNewsCount}{' '}
                    {hiddenDesktopNewsCount === 1 ? 'noticia más' : 'noticias más'}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                </>
              )}
            </button>
          ) : null}
        </aside>
      ) : null}

      <div className="pointer-events-none fixed inset-x-0 bottom-16 z-[500] flex justify-center px-3 sm:bottom-5 sm:px-4">
        <SituationalPanel
          analysis={activePanelAnalysis}
          destination={{
            lat: analysis.record.lat,
            lng: analysis.record.lng,
            label: formatLocationTitle(
              analysis.record.neighborhood,
              analysis.record.city,
              analysis.record.country,
            ),
          }}
          showNeighbors={showNeighbors}
          isComparingNeighbors={
            isComparingNeighbors || (showNeighbors && isInspectingNeighbor)
          }
          showNavMenu={showNavMenu}
          onSetNavMenuOpen={setShowNavMenu}
          onCompareNeighbors={onCompareNeighbors}
          onOpenNews={() => setShowNewsModal(true)}
          onReportSubmitted={(updated) => {
            if (
              activeInspected &&
              updated.record.h3Index === activeInspected.neighborH3Index
            ) {
              setInspectedState({
                anchorH3Index: activeInspected.anchorH3Index,
                neighborH3Index: activeInspected.neighborH3Index,
                data: updated,
              });
              return;
            }
            onReportSubmitted(updated);
          }}
        />
      </div>

      {showNewsModal && typeof document !== 'undefined'
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="news-modal-title"
              onClick={() => setShowNewsModal(false)}
              className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs lg:hidden"
            >
              <div
                onClick={(event) => event.stopPropagation()}
                className={`flex max-h-[80vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border shadow-2xl ${
                  isDark
                    ? 'border-[#1E293B] bg-[#0F172A]/95 text-[#F8FAFC]'
                    : 'border-[#E2E8F0] bg-white text-[#0F172A]'
                }`}
              >
                <div
                  className={`flex items-center justify-between gap-3 border-b px-4 py-3.5 ${
                    isDark ? 'border-[#1F2937]' : 'border-[#E2E8F0]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        isDark
                          ? 'bg-[#1E293B] text-[#60A5FA]'
                          : 'bg-[#EFF6FF] text-[#1D4ED8]'
                      }`}
                    >
                      <Newspaper className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h2
                        id="news-modal-title"
                        className="truncate text-sm font-bold"
                      >
                        Noticias de la zona
                      </h2>
                      <p
                        className={`truncate text-xs ${
                          isDark ? 'text-[#94A3B8]' : 'text-[#64748B]'
                        }`}
                      >
                        {locationTitle} · {newsSources.length}{' '}
                        {newsSources.length === 1 ? 'fuente' : 'fuentes'} (últimos
                        30 días)
                      </p>
                    </div>
                  </div>
                  <button
                    ref={newsCloseButtonRef}
                    type="button"
                    onClick={() => setShowNewsModal(false)}
                    aria-label="Cerrar noticias"
                    className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition ${
                      isDark
                        ? 'text-[#94A3B8] hover:bg-[#1E293B] hover:text-[#F8FAFC]'
                        : 'text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
                    }`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-2.5 overflow-y-auto p-4">
                  {newsSources.length > 0 ? (
                    newsSources.map((source, index) => (
                      <NewsSourceCard
                        key={`${source.url}-${index}`}
                        source={source}
                        isDark={isDark}
                        relativeTimeNowMs={relativeTimeNowMs}
                        variant="modal"
                      />
                    ))
                  ) : (
                    <div
                      className={`rounded-xl border px-4 py-6 text-center text-xs leading-relaxed ${
                        isDark
                          ? 'border-[#1F2937] bg-[#0B1220] text-[#94A3B8]'
                          : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]'
                      }`}
                    >
                      Sin noticias públicas registradas en los últimos 30 días
                      para esta zona. La evaluación actual se basa en clima en
                      tiempo real y señales locales.
                    </div>
                  )}
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
