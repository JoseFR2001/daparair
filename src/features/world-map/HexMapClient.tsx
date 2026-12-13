'use client';

import 'leaflet/dist/leaflet.css';
import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  AlertTriangle,
  ArrowLeft,
  CloudSun,
  ExternalLink,
  Loader2,
  MapPin,
  Moon,
  Search,
  Sun,
} from 'lucide-react';
import { formatRelativeAgeEs } from '@/features/risk-analysis/freshness';
import type { AnalyzeResponse } from '@/features/risk-analysis/types';
import { useAppTheme } from '@/features/theme/useAppTheme';
import {
  escapeHtml,
  formatLocationTitle,
  getCategoryMeta,
  getRiskVisualConfig,
  isValidBoundary,
} from './mapHelpers';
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
  initialMapStyle?: 'streets' | 'dark';
}

const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const DARK_GRAY_BASE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}';
const DARK_GRAY_REF_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}';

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
  const tileGroupRef = useRef<L.LayerGroup | null>(null);
  const overlayGroupRef = useRef<L.LayerGroup | null>(null);
  const onMapClickRef = useRef(onMapClick);
  const { isDark, toggleTheme } = useAppTheme();
  const [showNavMenu, setShowNavMenu] = useState(false);
  const initialCenterRef = useRef<[number, number]>([
    analysis.record.lat,
    analysis.record.lng,
  ]);

  useEffect(() => {
    onMapClickRef.current = onMapClick;
  }, [onMapClick]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) {
      return;
    }

    const map = L.map(container, {
      center: initialCenterRef.current,
      zoom: 13,
      zoomControl: false,
      doubleClickZoom: false,
      worldCopyJump: true,
    });

    const tileGroup = L.layerGroup().addTo(map);
    tileGroupRef.current = tileGroup;

    L.control.zoom({ position: 'topright' }).addTo(map);

    const overlayGroup = L.layerGroup().addTo(map);
    overlayGroupRef.current = overlayGroup;
    mapRef.current = map;

    map.on('dblclick', (event: L.LeafletMouseEvent) => {
      onMapClickRef.current(event.latlng.lat, event.latlng.lng);
    });

    return () => {
      map.off();
      map.remove();
      mapRef.current = null;
      tileGroupRef.current = null;
      overlayGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const tileGroup = tileGroupRef.current;
    if (!tileGroup) {
      return;
    }
    tileGroup.clearLayers();
    if (isDark) {
      L.tileLayer(DARK_GRAY_BASE_URL, {
        attribution: 'Tiles &copy; Esri',
        maxZoom: 16,
        maxNativeZoom: 16,
      }).addTo(tileGroup);
      L.tileLayer(DARK_GRAY_REF_URL, {
        maxZoom: 16,
        maxNativeZoom: 16,
      }).addTo(tileGroup);
    } else {
      L.tileLayer(OSM_TILE_URL, {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(tileGroup);
    }
  }, [isDark]);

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

        if (neighbor.riskLevel) {
          const neighborVisual = getRiskVisualConfig(neighbor.riskLevel);
          const neighborScore = Math.round(neighbor.riskScore ?? 0);
          const polygon = L.polygon(neighborLatLngs, {
            color: neighborVisual.hex,
            weight: 1.5,
            opacity: 0.78,
            fillColor: neighborVisual.hex,
            fillOpacity: 0.16,
          }).addTo(overlayGroup);

          polygon.bindTooltip(
            `${escapeHtml(neighborVisual.label)} · ${neighborScore} — Tocar para ver`,
            { sticky: true, direction: 'top', opacity: 0.96 },
          );

          polygon.on('click', (event: L.LeafletMouseEvent) => {
            L.DomEvent.stopPropagation(event);
            onMapClickRef.current(neighbor.lat, neighbor.lng);
          });
        } else {
          const polygon = L.polygon(neighborLatLngs, {
            color: '#64748B',
            dashArray: '5, 6',
            weight: 1.5,
            opacity: 0.65,
            fillColor: '#64748B',
            fillOpacity: 0.04,
          }).addTo(overlayGroup);

          polygon.bindTooltip('Tocar para analizar zona vecina', {
            sticky: true,
            direction: 'top',
            opacity: 0.95,
          });

          polygon.on('click', (event: L.LeafletMouseEvent) => {
            L.DomEvent.stopPropagation(event);
            onMapClickRef.current(neighbor.lat, neighbor.lng);
          });
        }
      }
    }

    if (isValidBoundary(boundary)) {
      const latLngs: L.LatLngExpression[] = boundary.map(([lat, lng]) => [
        lat,
        lng,
      ]);
      const centerPolygon = L.polygon(latLngs, {
        color: visual.hex,
        weight: visual.strokeWeight,
        opacity: 0.92,
        fillColor: visual.hex,
        fillOpacity: visual.fillOpacity,
      }).addTo(overlayGroup);

      centerPolygon.on('dblclick', (event: L.LeafletMouseEvent) => {
        L.DomEvent.stopPropagation(event);
        setShowNavMenu(true);
      });
    }

    const safeLabel = escapeHtml(visual.label);
    const roundedScore = Math.round(record.riskScore);

    const verdictIcon = L.divIcon({
      className: 'daparair-verdict-marker',
      iconSize: [220, 64],
      iconAnchor: [110, 32],
      html: `
        <div style="position:relative;display:flex;align-items:center;justify-content:center;width:220px;height:64px;pointer-events:none;">
          <span class="radar-ring" style="position:absolute;width:44px;height:44px;border-radius:9999px;background:${visual.ringBg};border:1.5px solid ${visual.hex};"></span>
          <div style="position:relative;display:inline-flex;align-items:center;gap:8px;padding:6px 10px 6px 12px;border-radius:9999px;background:#ffffff;border:2px solid ${visual.hex};box-shadow:0 8px 24px rgba(15,23,42,0.16);white-space:nowrap;">
            <span style="width:9px;height:9px;border-radius:9999px;background:${visual.hex};"></span>
            <span style="font-size:13px;font-weight:700;color:#0f172a;">${safeLabel}</span>
            <span style="font-size:12px;font-weight:700;color:${visual.inkHex};background:${visual.surfaceHex};padding:2px 7px;border-radius:9999px;">${roundedScore}</span>
          </div>
        </div>
      `,
    });

    L.marker([record.lat, record.lng], {
      icon: verdictIcon,
      interactive: false,
    }).addTo(overlayGroup);

    const targetZoom = showNeighbors ? 13 : 14;
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    const targetCenter = isMobile
      ? map.unproject(
          map.project([record.lat, record.lng], targetZoom).add([0, 90]),
          targetZoom,
        )
      : L.latLng(record.lat, record.lng);

    map.flyTo(targetCenter, targetZoom, {
      duration: 1.25,
      easeLinearity: 0.25,
    });
  }, [analysis, showNeighbors]);

  const { record } = analysis;
  const referenceNowMs = Date.parse(record.updatedAt);
  const relativeTimeNowMs = Number.isFinite(referenceNowMs)
    ? referenceNowMs
    : undefined;
  const locationTitle = formatLocationTitle(
    record.neighborhood,
    record.city,
    record.country,
  );
  const sources = record.sources;

  return (
    <div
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

      <div className="pointer-events-none fixed left-3 right-3 top-3 z-[500] flex flex-wrap items-center justify-between gap-2 sm:left-4 sm:right-20 sm:top-4 sm:justify-start">
        <div className="pointer-events-auto flex min-w-0 max-w-full items-center gap-1.5">
          <button
            type="button"
            onClick={onBackToGlobe}
            aria-label="Volver al globo"
            title="Volver al globo"
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border backdrop-blur-md transition ${
              isDark
                ? 'border-[#1F2937] bg-[#111827]/95 text-[#94A3B8] shadow-[0_8px_24px_rgba(0,0,0,0.4)] hover:bg-[#1E293B] hover:text-[#F8FAFC]'
                : 'border-[#E2E8F0] bg-white/95 text-[#475569] shadow-[0_8px_24px_rgba(15,23,42,0.08)] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
            }`}
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            disabled={isAnalyzing}
            onClick={onOpenSearch}
            aria-label="Cambiar zona"
            title="Cambiar zona"
            className={`inline-flex h-10 min-w-0 max-w-[calc(100vw-8rem)] items-center gap-2 rounded-2xl border px-3.5 text-sm font-semibold backdrop-blur-md transition disabled:opacity-60 sm:max-w-[340px] ${
              isDark
                ? 'border-[#1F2937] bg-[#111827]/95 text-[#F8FAFC] shadow-[0_8px_24px_rgba(0,0,0,0.4)] hover:border-[#334155] hover:bg-[#1E293B]'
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
              <MapPin
                className={`h-4 w-4 shrink-0 ${
                  isDark ? 'text-[#3B82F6]' : 'text-[#1D4ED8]'
                }`}
              />
            )}
            <span className="truncate">
              {isAnalyzing ? 'Analizando zona...' : locationTitle}
            </span>
            <Search
              className={`ml-0.5 h-3.5 w-3.5 shrink-0 ${
                isDark ? 'text-[#94A3B8]' : 'text-[#64748B]'
              }`}
            />
          </button>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          {record.weather ? (
            <div
              className={`inline-flex h-10 items-center gap-2 rounded-2xl border px-3 text-xs font-medium backdrop-blur-md ${
                record.weather.isAlert
                  ? isDark
                    ? 'border-[#D97706]/50 bg-[#451A03]/90 text-[#FCD34D] shadow-[0_8px_24px_rgba(0,0,0,0.4)]'
                    : 'border-[#D97706]/40 bg-[#FFFBEB]/95 text-[#B45309] shadow-[0_8px_24px_rgba(15,23,42,0.08)]'
                  : isDark
                    ? 'border-[#1F2937] bg-[#111827]/95 text-[#F8FAFC] shadow-[0_8px_24px_rgba(0,0,0,0.4)]'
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

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            aria-pressed={isDark}
            title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            className={`inline-flex h-10 items-center gap-1.5 rounded-2xl border px-3 text-xs font-semibold backdrop-blur-md transition ${
              isDark
                ? 'border-[#1F2937] bg-[#111827]/95 text-[#F8FAFC] shadow-[0_8px_24px_rgba(0,0,0,0.4)] hover:bg-[#1E293B]'
                : 'border-[#E2E8F0] bg-white/95 text-[#0F172A] shadow-[0_8px_24px_rgba(15,23,42,0.08)] hover:bg-[#F1F5F9]'
            }`}
          >
            {isDark ? (
              <>
                <Sun className="h-4 w-4 text-[#FBBF24]" />
                <span className="hidden sm:inline">Claro</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-[#475569]" />
                <span className="hidden sm:inline">Oscuro</span>
              </>
            )}
          </button>
        </div>
      </div>

      {sources.length > 0 ? (
        <div
          aria-label="Fuentes periodísticas encontradas"
          className="pointer-events-none fixed right-3 top-24 z-[500] hidden max-h-[46vh] w-[264px] flex-col gap-2 overflow-y-auto sm:right-4 sm:flex"
        >
          {sources.slice(0, 4).map((source, index) => {
            const meta = getCategoryMeta(source.category);
            const relativeAge = formatRelativeAgeEs(
              source.publishedAt,
              relativeTimeNowMs,
            );
            return (
              <a
                key={`${source.url}-${index}`}
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`pointer-events-auto group flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left backdrop-blur-md transition ${
                  isDark
                    ? 'border-[#1F2937] bg-[#111827]/95 shadow-[0_6px_20px_rgba(0,0,0,0.35)] hover:border-[#3B82F6]/50 hover:bg-[#1E293B]'
                    : 'border-[#E2E8F0] bg-white/95 shadow-[0_6px_20px_rgba(15,23,42,0.08)] hover:border-[#1D4ED8]/45 hover:bg-white'
                }`}
              >
                <span
                  className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${meta.dotClass}`}
                />
                <span className="min-w-0 flex-1">
                  <span
                    className={`line-clamp-2 text-xs font-semibold leading-snug ${
                      isDark
                        ? 'text-[#F8FAFC] group-hover:text-[#60A5FA]'
                        : 'text-[#0F172A] group-hover:text-[#1D4ED8]'
                    }`}
                  >
                    {source.title}
                  </span>
                  <span
                    className={`mt-0.5 flex items-center gap-1.5 text-[11px] ${
                      isDark ? 'text-[#94A3B8]' : 'text-[#64748B]'
                    }`}
                  >
                    <span className="truncate">{source.source}</span>
                    <span aria-hidden="true">·</span>
                    <span className="shrink-0">{relativeAge}</span>
                  </span>
                </span>
                <ExternalLink
                  aria-hidden="true"
                  className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                    isDark
                      ? 'text-[#64748B] group-hover:text-[#60A5FA]'
                      : 'text-[#94A3B8] group-hover:text-[#1D4ED8]'
                  }`}
                />
              </a>
            );
          })}
        </div>
      ) : null}

      <div className="pointer-events-none fixed inset-x-0 bottom-16 z-[500] flex justify-center px-3 sm:bottom-5 sm:px-4">
        <SituationalPanel
          analysis={analysis}
          showNeighbors={showNeighbors}
          isComparingNeighbors={isComparingNeighbors}
          showNavMenu={showNavMenu}
          onSetNavMenuOpen={setShowNavMenu}
          onCompareNeighbors={onCompareNeighbors}
          onReportSubmitted={onReportSubmitted}
        />
      </div>
    </div>
  );
}
