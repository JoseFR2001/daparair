'use client';

import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import {
  Crosshair,
  ExternalLink,
  Loader2,
  Newspaper,
} from 'lucide-react';
import type { AnalyzeResponse } from '@/features/risk-analysis/types';
import {
  escapeHtml,
  getCategoryMeta,
  getRiskVisualConfig,
  isValidBoundary,
} from './mapHelpers';
import { SituationalPanel } from './SituationalPanel';

export interface HexMapClientProps {
  analysis: AnalyzeResponse;
  isAnalyzing: boolean;
  onMapClick: (lat: number, lng: number) => void;
  onOpenSearch: () => void;
  onReportSubmitted: (updated: AnalyzeResponse) => void;
}

const DARK_TILE_URL =
  'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';

export default function HexMapClient({
  analysis,
  isAnalyzing,
  onMapClick,
  onOpenSearch,
  onReportSubmitted,
}: HexMapClientProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const overlayGroupRef = useRef<L.LayerGroup | null>(null);
  const onMapClickRef = useRef(onMapClick);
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
      worldCopyJump: true,
    });

    L.tileLayer(DARK_TILE_URL, {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 19,
    }).addTo(map);

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const overlayGroup = L.layerGroup().addTo(map);
    overlayGroupRef.current = overlayGroup;
    mapRef.current = map;

    map.on('click', (event: L.LeafletMouseEvent) => {
      onMapClickRef.current(event.latlng.lat, event.latlng.lng);
    });

    return () => {
      map.off();
      map.remove();
      mapRef.current = null;
      overlayGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const overlayGroup = overlayGroupRef.current;
    if (!map || !overlayGroup) {
      return;
    }

    const { record, boundary } = analysis;
    const visual = getRiskVisualConfig(record.riskLevel);

    overlayGroup.clearLayers();

    if (isValidBoundary(boundary)) {
      const latLngs: L.LatLngExpression[] = boundary.map(([lat, lng]) => [
        lat,
        lng,
      ]);
      L.polygon(latLngs, {
        color: visual.hex,
        weight: visual.strokeWeight,
        opacity: 0.95,
        fillColor: visual.hex,
        fillOpacity: visual.fillOpacity,
      }).addTo(overlayGroup);
    }

    const safeLabel = escapeHtml(visual.label);
    const roundedScore = Math.round(record.riskScore);

    const radarIcon = L.divIcon({
      className: 'daparair-radar-marker',
      iconSize: [210, 64],
      iconAnchor: [105, 32],
      html: `
        <div style="position:relative;display:flex;align-items:center;justify-content:center;width:210px;height:64px;pointer-events:none;">
          <span class="radar-ring" style="position:absolute;width:46px;height:46px;border-radius:9999px;background:${visual.ringBg};border:1.5px solid ${visual.hex};"></span>
          <div style="position:relative;display:inline-flex;align-items:center;gap:8px;padding:6px 12px;border-radius:9999px;background:rgba(7,11,20,0.92);border:1.5px solid ${visual.hex};box-shadow:0 10px 28px rgba(0,0,0,0.65);backdrop-filter:blur(8px);white-space:nowrap;">
            <span style="width:9px;height:9px;border-radius:9999px;background:${visual.hex};box-shadow:0 0 10px ${visual.hex};"></span>
            <span style="font-size:12px;font-weight:700;color:#f8fafc;letter-spacing:0.01em;">${safeLabel}</span>
            <span style="font-family:var(--font-jetbrains-mono),monospace;font-size:12px;font-weight:700;color:${visual.hex};">${roundedScore}/100</span>
          </div>
        </div>
      `,
    });

    L.marker([record.lat, record.lng], {
      icon: radarIcon,
      interactive: false,
    }).addTo(overlayGroup);

    map.flyTo([record.lat, record.lng], 14, {
      duration: 1.35,
      easeLinearity: 0.25,
    });
  }, [analysis]);

  const sources = analysis.record.sources;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#070B14]">
      <div
        ref={containerRef}
        className="h-full w-full"
        aria-label="Mapa interactivo de precaución situacional"
      />

      <div className="pointer-events-none fixed inset-x-0 top-0 z-[500] flex flex-wrap items-start justify-between gap-3 p-3 sm:p-4">
        <div className="hidden md:block">
          <SituationalPanel
            analysis={analysis}
            isAnalyzing={isAnalyzing}
            onOpenSearch={onOpenSearch}
            onReportSubmitted={onReportSubmitted}
          />
        </div>

        <div className="pointer-events-auto ml-auto flex max-w-full flex-col items-end gap-2 sm:max-w-md">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-700/70 bg-[#0F172A]/88 px-3.5 py-1.5 text-xs text-slate-200 shadow-lg backdrop-blur-md">
            {isAnalyzing ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
                <span>Analizando nueva celda H3...</span>
              </>
            ) : (
              <>
                <Crosshair className="h-3.5 w-3.5 text-emerald-400" />
                <span>Haz clic en cualquier punto del mapa para analizar</span>
              </>
            )}
          </div>

          {sources.length > 0 ? (
            <div
              aria-label="Fuentes periodísticas encontradas"
              className="flex max-h-52 flex-wrap justify-end gap-1.5 overflow-y-auto"
            >
              {sources.slice(0, 5).map((source, index) => {
                const meta = getCategoryMeta(source.category);
                return (
                  <a
                    key={`${source.url}-${index}`}
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex max-w-[280px] items-center gap-2 rounded-xl border border-slate-700/75 bg-[#0F172A]/88 px-3 py-2 text-left text-xs text-slate-200 shadow-lg backdrop-blur-md transition hover:border-emerald-400/60 hover:bg-slate-900"
                  >
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${meta.dotClass}`}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-slate-100 group-hover:text-emerald-300">
                        {source.title}
                      </span>
                      <span className="block truncate font-mono text-[10px] text-slate-400">
                        {source.source} · {meta.label}
                      </span>
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-emerald-300" />
                  </a>
                );
              })}
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-800/80 bg-[#0F172A]/80 px-3 py-1.5 text-[11px] text-slate-400 backdrop-blur-md">
              <Newspaper className="h-3.5 w-3.5 text-slate-500" />
              <span>Sin titulares críticos recientes en esta celda</span>
            </div>
          )}
        </div>
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[500] p-3 md:hidden">
        <SituationalPanel
          analysis={analysis}
          isAnalyzing={isAnalyzing}
          onOpenSearch={onOpenSearch}
          onReportSubmitted={onReportSubmitted}
        />
      </div>
    </div>
  );
}
