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
import { useAppTheme } from '@/features/theme/useAppTheme';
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
  const { isDark } = useAppTheme();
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
      setError('Describí brevemente el incidente (al menos 8 caracteres).');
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
            : 'No se pudo procesar el reporte. Intentá nuevamente.';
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
      className={`space-y-3 rounded-2xl border p-4 ${
        isDark
          ? 'border-[#1E293B] bg-[#0F172A]/95 shadow-[0_24px_60px_rgba(0,0,0,0.6)]'
          : 'border-[#E2E8F0] bg-white shadow-[0_24px_60px_rgba(15,23,42,0.28)]'
      }`}
    >
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <div
            className={`flex items-center gap-2 text-sm font-bold ${
              isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
            }`}
          >
            <ShieldAlert
              className={`h-4 w-4 shrink-0 ${isDark ? 'text-[#FBBF24]' : 'text-[#B45309]'}`}
            />
            <span>Reportar incidente en esta zona</span>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className={`shrink-0 rounded-lg px-2 py-1 text-xs font-medium transition ${
              isDark
                ? 'text-[#94A3B8] hover:bg-[#1E293B] hover:text-[#F8FAFC]'
                : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
            }`}
          >
            Cerrar
          </button>
        </div>
        <p
          className={`text-[11px] leading-snug ${
            isDark ? 'text-[#94A3B8]' : 'text-[#64748B]'
          }`}
        >
          Reporte anónimo, filtrado por IA y temporal (se renueva con la caché de
          30 minutos de la zona). Máx. 3 reportes cada 10 min.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {REPORT_CATEGORIES.map((item) => {
          const meta = getCategoryMeta(item);
          const isSelected = category === item;
          return (
            <button
              key={item}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setCategory(item)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                isSelected
                  ? isDark
                    ? 'border-[#3B82F6] bg-[#1D4ED8]/20 text-[#93C5FD]'
                    : 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1E40AF]'
                  : isDark
                    ? 'border-[#1F2937] bg-[#111827] text-[#94A3B8] hover:border-[#334155] hover:text-[#F8FAFC]'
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
          maxLength={1000}
          value={description}
          onChange={(event) => {
            setDescription(event.target.value);
            if (error) {
              setError(null);
            }
            if (successMessage) {
              setSuccessMessage(null);
            }
            if (rejectionMessage) {
              setRejectionMessage(null);
            }
          }}
          disabled={isSubmitting}
          placeholder="Ej.: Semáforo sin funcionar o calle anegada. Evitá incluir nombres o patentes."
          className={`w-full resize-none rounded-xl border p-2.5 text-xs focus:outline-none focus:ring-2 disabled:opacity-60 ${
            isDark
              ? 'border-[#1F2937] bg-[#111827] text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#3B82F6] focus:ring-[#3B82F6]/20'
              : 'border-[#E2E8F0] bg-white text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:ring-[#1D4ED8]/15'
          }`}
        />
      </div>

      {error ? (
        <div
          role="alert"
          className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${
            isDark
              ? 'border-[#E11D48]/40 bg-[#4C0519]/60 text-[#FDA4AF]'
              : 'border-[#E11D48]/25 bg-[#FFF1F2] text-[#BE123C]'
          }`}
        >
          <AlertCircle
            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
              isDark ? 'text-[#FB7185]' : 'text-[#E11D48]'
            }`}
          />
          <span>{error}</span>
        </div>
      ) : null}

      {rejectionMessage ? (
        <div
          role="status"
          className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${
            isDark
              ? 'border-[#D97706]/40 bg-[#451A03]/60 text-[#FCD34D]'
              : 'border-[#D97706]/30 bg-[#FFFBEB] text-[#B45309]'
          }`}
        >
          <Info
            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
              isDark ? 'text-[#FBBF24]' : 'text-[#D97706]'
            }`}
          />
          <span>{rejectionMessage}</span>
        </div>
      ) : null}

      {successMessage ? (
        <div
          role="status"
          className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${
            isDark
              ? 'border-[#0D9488]/40 bg-[#042F2E]/60 text-[#5EEAD4]'
              : 'border-[#0D9488]/30 bg-[#ECFDF5] text-[#0F766E]'
          }`}
        >
          <CheckCircle2
            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
              isDark ? 'text-[#2DD4BF]' : 'text-[#0D9488]'
            }`}
          />
          <span>{successMessage}</span>
        </div>
      ) : null}

      <div className="flex items-center justify-end gap-2">
        <button
          type="submit"
          disabled={isSubmitting}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-60 ${
            isDark
              ? 'bg-[#2563EB] hover:bg-[#1D4ED8]'
              : 'bg-[#1D4ED8] hover:bg-[#1E40AF]'
          }`}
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
