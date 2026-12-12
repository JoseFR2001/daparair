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
          neighbors: parsed.data.neighbors,
        });
        setDescription('');
        setSuccessMessage(
          'Reporte validado, anonimizado y reflejado en la zona.',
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
      className="space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] p-3.5"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A]">
          <ShieldAlert className="h-4 w-4 text-[#B45309]" />
          <span>Reportar incidente en esta zona</span>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs font-medium text-[#475569] transition hover:text-[#0F172A]"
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
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                isSelected
                  ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1E40AF]'
                  : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1] hover:text-[#0F172A]'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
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
          rows={2}
          value={description}
          onChange={(event) => {
            setDescription(event.target.value);
            if (error) {
              setError(null);
            }
          }}
          disabled={isSubmitting}
          placeholder="Ej.: Semáforo sin funcionar o calle anegada. Evita incluir nombres o patentes."
          className="w-full resize-none rounded-xl border border-[#E2E8F0] bg-white p-2.5 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15 disabled:opacity-60"
        />
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-[#E11D48]/25 bg-[#FFF1F2] px-3 py-2 text-xs text-[#BE123C]"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E11D48]" />
          <span>{error}</span>
        </div>
      ) : null}

      {rejectionMessage ? (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-[#D97706]/30 bg-[#FFFBEB] px-3 py-2 text-xs text-[#B45309]"
        >
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D97706]" />
          <span>{rejectionMessage}</span>
        </div>
      ) : null}

      {successMessage ? (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-[#0D9488]/30 bg-[#ECFDF5] px-3 py-2 text-xs text-[#0F766E]"
        >
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0D9488]" />
          <span>{successMessage}</span>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] text-[#64748B]">
          Tu reporte es 100% anónimo.
        </span>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Enviando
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
