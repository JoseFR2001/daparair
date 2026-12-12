'use client';

import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Info,
  Loader2,
  Send,
  ShieldAlert,
} from 'lucide-react';
import {
  SubmitReportResponseSchema,
  type AnalyzeResponse,
} from '@/features/risk-analysis/types';
import { getCategoryMeta, type ReportableCategory } from './mapHelpers';

export interface ReportFormPanelProps {
  lat: number;
  lng: number;
  onReportSubmitted: (updated: AnalyzeResponse) => void;
  onCancel: () => void;
}

const REPORT_CATEGORIES: readonly ReportableCategory[] = [
  'security',
  'weather',
  'infrastructure',
];

export function ReportFormPanel({
  lat,
  lng,
  onReportSubmitted,
  onCancel,
}: ReportFormPanelProps) {
  const [category, setCategory] = useState<ReportableCategory>('infrastructure');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [rejectionMessage, setRejectionMessage] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = description.trim();
    if (trimmed.length < 8) {
      setError('Describe brevemente el incidente (al menos 8 caracteres).');
      return;
    }

    setError(null);
    setSuccessMessage(null);
    setRejectionMessage(null);
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lat,
          lng,
          description: trimmed,
          category,
        }),
      });

      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          payload &&
          typeof payload === 'object' &&
          'error' in payload &&
          typeof payload.error === 'string'
            ? payload.error
            : 'No se pudo procesar el reporte. Intenta nuevamente.';
        setError(message);
        return;
      }

      const parsed = SubmitReportResponseSchema.safeParse(payload);
      if (!parsed.success) {
        setError('La respuesta del servidor no tiene el formato esperado.');
        return;
      }

      if (!parsed.data.accepted) {
        setRejectionMessage(parsed.data.message);
        return;
      }

      if (parsed.data.record && parsed.data.boundary) {
        onReportSubmitted({
          record: parsed.data.record,
          cacheHit: parsed.data.cacheHit,
          latencyMs: parsed.data.latencyMs,
          boundary: parsed.data.boundary,
        });
        setDescription('');
        setSuccessMessage(
          'Reporte validado, anonimizado y reflejado en el hexágono.',
        );
      } else {
        setRejectionMessage(parsed.data.message);
      }
    } catch {
      setError('Error de conexión al enviar el reporte ciudadano.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 rounded-xl border border-slate-700/70 bg-[#070B14]/85 p-3.5"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
          <ShieldAlert className="h-4 w-4 text-amber-400" />
          <span>Reportar incidente en esta celda</span>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="text-[11px] text-slate-400 transition hover:text-slate-200"
        >
          Cerrar
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {REPORT_CATEGORIES.map((item) => {
          const meta = getCategoryMeta(item);
          const isSelected = category === item;
          return (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition ${
                isSelected
                  ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200'
                  : 'border-slate-700/70 bg-slate-900/70 text-slate-400 hover:text-slate-200'
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
              {meta.label}
            </button>
          );
        })}
      </div>

      <div>
        <label htmlFor="report-description" className="sr-only">
          Descripción del incidente
        </label>
        <textarea
          id="report-description"
          rows={3}
          value={description}
          onChange={(event) => {
            setDescription(event.target.value);
            if (error) {
              setError(null);
            }
          }}
          disabled={isSubmitting}
          placeholder="Ej.: Semáforo sin funcionar y calle anegada por lluvia intensa. Evita incluir nombres o patentes."
          className="w-full resize-none rounded-lg border border-slate-700/80 bg-slate-950/90 p-2.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-400/70 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:opacity-60"
        />
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 py-2 text-[11px] text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      ) : null}

      {rejectionMessage ? (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-2 text-[11px] text-amber-200"
        >
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
          <span>{rejectionMessage}</span>
        </div>
      ) : null}

      {successMessage ? (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-2 text-[11px] text-emerald-200"
        >
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
          <span>{successMessage}</span>
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] text-slate-500">
          Anonimizado por IA · Ley 25.326
        </span>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Enviando...
            </>
          ) : (
            <>
              <Send className="h-3.5 w-3.5" />
              Enviar reporte
            </>
          )}
        </button>
      </div>
    </form>
  );
}
