'use client';

import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CloudSun,
  Cpu,
  Database,
  Loader2,
  MapPin,
  MessageSquareText,
  Radar,
  Send,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  AnalyzeResponseSchema,
  type AnalyzeRequest,
  type AnalyzeResponse,
  type RiskLevel,
} from '@/features/risk-analysis/types';
import { formatBotReply, type FormattedBotReply } from './formatBotReply';

export interface BotSimulatorProps {
  onSelectLocation: (lat: number, lng: number, data?: AnalyzeResponse) => void;
  currentLocation?: { lat: number; lng: number } | null;
  isDark?: boolean;
}

interface QuickChip {
  id: string;
  label: string;
  userMessage: string;
  payload: AnalyzeRequest;
}

type ChatMessage =
  | {
      id: string;
      sender: 'bot';
      kind: 'welcome' | 'error';
      text: string;
      timestamp: string;
    }
  | {
      id: string;
      sender: 'user';
      text: string;
      timestamp: string;
    }
  | {
      id: string;
      sender: 'bot';
      kind: 'analysis';
      formatted: FormattedBotReply;
      raw: AnalyzeResponse;
      timestamp: string;
    };

const SAMPLE_CHIPS: QuickChip[] = [
  {
    id: 'formosa-centro',
    label: '📍 Formosa Centro',
    userMessage: '📍 Formosa Centro',
    payload: { lat: -26.1849, lng: -58.1731 },
  },
  {
    id: 'obelisco-ba',
    label: '📍 Obelisco BA',
    userMessage: '📍 Obelisco BA',
    payload: { lat: -34.6037, lng: -58.3816 },
  },
];

const SEMAPHORE_STYLES: Record<RiskLevel, string> = {
  LOW: 'bg-[#ECFDF5] text-[#0F766E] border-[#0D9488]/30',
  MODERATE: 'bg-[#FFFBEB] text-[#B45309] border-[#D97706]/35',
  HIGH: 'bg-[#FFF1F2] text-[#BE123C] border-[#E11D48]/35',
};

function getCurrentTimeLabel(): string {
  return new Date().toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function createInitialMessages(): ChatMessage[] {
  return [
    {
      id: 'welcome-message',
      sender: 'bot',
      kind: 'welcome',
      text: '¡Hola! Pasame una zona o un link de Google Maps y te digo al toque si da para ir.',
      timestamp: 'Ahora',
    },
  ];
}

export function BotSimulator({
  onSelectLocation,
  currentLocation = null,
  isDark = false,
}: BotSimulatorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(createInitialMessages);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const messageSeqRef = useRef(0);

  const nextMessageId = (prefix: string) => {
    messageSeqRef.current += 1;
    return `${prefix}-${messageSeqRef.current}`;
  };

  const scrollToBottom = () => {
    requestAnimationFrame(() => {
      if (typeof messagesEndRef.current?.scrollIntoView === 'function') {
        messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
      }
    });
  };

  const runAnalysis = async (userText: string, payload: AnalyzeRequest) => {
    if (isLoading) {
      return;
    }

    const userMsg: ChatMessage = {
      id: nextMessageId('user'),
      sender: 'user',
      text: userText,
      timestamp: getCurrentTimeLabel(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);
    scrollToBottom();

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const body: unknown = await response.json();

      if (!response.ok) {
        const errorMessage =
          typeof body === 'object' &&
          body !== null &&
          'error' in body &&
          typeof (body as { error: unknown }).error === 'string'
            ? (body as { error: string }).error
            : 'No fue posible analizar esa ubicación. Verifica el enlace o intenta con otra zona.';

        setMessages((prev) => [
          ...prev,
          {
            id: nextMessageId('error'),
            sender: 'bot',
            kind: 'error',
            text: errorMessage,
            timestamp: getCurrentTimeLabel(),
          },
        ]);
        return;
      }

      const parsed = AnalyzeResponseSchema.safeParse(body);
      if (!parsed.success) {
        setMessages((prev) => [
          ...prev,
          {
            id: nextMessageId('error'),
            sender: 'bot',
            kind: 'error',
            text: 'La respuesta del radar tuvo un formato inesperado. Intenta nuevamente.',
            timestamp: getCurrentTimeLabel(),
          },
        ]);
        return;
      }

      const formatted = formatBotReply(parsed.data);
      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          sender: 'bot',
          kind: 'analysis',
          formatted,
          raw: parsed.data,
          timestamp: getCurrentTimeLabel(),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          sender: 'bot',
          kind: 'error',
          text: 'Ocurrió un error de conexión al consultar el servicio de análisis.',
          timestamp: getCurrentTimeLabel(),
        },
      ]);
    } finally {
      setIsLoading(false);
      scrollToBottom();
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed || isLoading) {
      return;
    }
    setInputValue('');
    void runAnalysis(trimmed, { input: trimmed });
  };

  const handleChipClick = (chip: QuickChip) => {
    void runAnalysis(chip.userMessage, chip.payload);
  };

  const chips: QuickChip[] = currentLocation
    ? [
        {
          id: 'current-location',
          label: '📍 Usar ubicación actual',
          userMessage: '📍 Ubicación actual',
          payload: { lat: currentLocation.lat, lng: currentLocation.lng },
        },
        ...SAMPLE_CHIPS,
      ]
    : SAMPLE_CHIPS;

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="bot-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            aria-hidden="true"
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 z-[1090] bg-slate-950/20 backdrop-blur-[1px]"
          />
        )}
      </AnimatePresence>

      <div className="fixed bottom-4 right-4 z-[1100] flex flex-col items-end sm:bottom-5 sm:right-5">
        <AnimatePresence>
          {isOpen && (
            <motion.section
              key="bot-drawer"
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.96 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              aria-label="Simulador de Bot ¿Da para ir?"
              className={`mb-3 flex h-[540px] max-h-[78vh] w-[360px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border transition-colors ${
                isDark
                  ? 'border-[#1F2937] bg-[#0F172A] text-[#F8FAFC] shadow-[0_20px_60px_rgba(0,0,0,0.55)]'
                  : 'border-[#E2E8F0] bg-white text-[#0F172A] shadow-[0_20px_60px_rgba(15,23,42,0.16)]'
              }`}
            >
              <header
                className={`flex items-center justify-between border-b px-4 py-3 ${
                  isDark
                    ? 'border-[#1F2937] bg-[#111827]'
                    : 'border-[#E2E8F0] bg-[#F7F8FA]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`relative flex h-9 w-9 items-center justify-center rounded-full ring-1 ${
                      isDark
                        ? 'bg-[#1E293B] text-[#3B82F6] ring-[#3B82F6]/30'
                        : 'bg-[#EFF6FF] text-[#1D4ED8] ring-[#1D4ED8]/20'
                    }`}
                  >
                    <Radar className="h-5 w-5" />
                    <span
                      className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 ${
                        isDark
                          ? 'border-[#111827] bg-[#34D399]'
                          : 'border-[#F7F8FA] bg-[#0D9488]'
                      }`}
                    />
                  </div>
                  <div>
                    <h2
                      className={`text-sm font-semibold tracking-tight ${
                        isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                      }`}
                    >
                      ¿Da para ir? Bot
                    </h2>
                    <p
                      className={`text-[11px] font-medium ${
                        isDark ? 'text-[#34D399]' : 'text-[#0F766E]'
                      }`}
                    >
                      Asistente en línea
                    </p>
                  </div>
                </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Cerrar simulador"
                className={`rounded-lg p-1.5 transition-colors ${
                  isDark
                    ? 'text-[#94A3B8] hover:bg-[#1E293B] hover:text-[#F8FAFC]'
                    : 'text-[#64748B] hover:bg-[#E2E8F0]/60 hover:text-[#0F172A]'
                }`}
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <div
              className={`flex-1 space-y-3 overflow-y-auto px-3.5 py-4 ${
                isDark ? 'bg-[#090E1A]' : 'bg-[#F7F8FA]'
              }`}
            >
              {messages.map((message) => {
                if (message.sender === 'user') {
                  return (
                    <div key={message.id} className="flex justify-end">
                      <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-[#1D4ED8] px-3.5 py-2 text-xs leading-relaxed text-white shadow-xs">
                        <p className="break-words">{message.text}</p>
                        <span className="mt-1 block text-right text-[10px] text-white/75">
                          {message.timestamp}
                        </span>
                      </div>
                    </div>
                  );
                }

                if (message.kind === 'welcome' || message.kind === 'error') {
                  return (
                    <div key={message.id} className="flex justify-start">
                      <div
                        className={`max-w-[88%] rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${
                          message.kind === 'error'
                            ? 'border border-[#E11D48]/30 bg-[#FFF1F2] text-[#BE123C]'
                            : isDark
                              ? 'border border-[#1F2937] bg-[#111827] text-[#F8FAFC]'
                              : 'border border-[#E2E8F0] bg-white text-[#0F172A]'
                        }`}
                      >
                        <p>{message.text}</p>
                        <span className="mt-1 block text-right text-[10px] text-[#64748B]">
                          {message.timestamp}
                        </span>
                      </div>
                    </div>
                  );
                }

                if (message.kind !== 'analysis') {
                  return null;
                }

                const { formatted, raw } = message;
                return (
                  <div key={message.id} className="flex justify-start">
                    <div className="w-[92%] space-y-2.5 rounded-2xl rounded-tl-sm border border-[#E2E8F0] bg-white p-3.5 text-xs text-[#0F172A] shadow-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${SEMAPHORE_STYLES[formatted.riskLevel]}`}
                        >
                          {formatted.semaphoreBadge}
                        </span>
                        <span className="font-semibold tabular-nums text-[11px] text-[#475569]">
                          Riesgo {formatted.riskScore}/100
                        </span>
                      </div>

                      <div>
                        <p className="font-semibold text-[#0F172A]">
                          {formatted.locationTitle}
                        </p>
                        <p className="text-[10px] tabular-nums text-[#64748B]">
                          {formatted.coordinatesLabel}
                        </p>
                      </div>

                      <p className="leading-relaxed text-[#334155]">
                        {formatted.aiSummary}
                      </p>

                      <div className="rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] p-2.5">
                        <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-[#0F766E]">
                          <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                          <span>Recomendación preventiva</span>
                        </div>
                        <p className="leading-relaxed text-[#475569]">
                          {formatted.preventiveAdvice}
                        </p>
                      </div>

                      {formatted.weatherLine && (
                        <div className="flex items-center gap-1.5 rounded-lg bg-[#EFF6FF] px-2.5 py-1.5 text-[11px] font-medium text-[#1E40AF]">
                          <CloudSun className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8]" />
                          <span>{formatted.weatherLine}</span>
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                            formatted.cacheHit
                              ? 'bg-[#ECFDF5] text-[#0F766E]'
                              : 'bg-[#EFF6FF] text-[#1D4ED8]'
                          }`}
                        >
                          {formatted.cacheHit ? (
                            <Database className="h-3 w-3" />
                          ) : (
                            <Cpu className="h-3 w-3" />
                          )}
                          {formatted.sourceBadge}
                        </span>
                        <span className="text-[10px] tabular-nums text-[#64748B]">
                          {formatted.latencyLabel} ({message.timestamp})
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onSelectLocation(raw.record.lat, raw.record.lng, raw)
                        }
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#1D4ED8]/25 bg-[#EFF6FF] px-3 py-2 text-xs font-semibold text-[#1D4ED8] transition-colors hover:bg-[#DBEAFE]"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        <span>Ver en el mapa</span>
                      </button>
                    </div>
                  </div>
                );
              })}

              {isLoading && (
                <div className="flex justify-start">
                  <div className="inline-flex items-center gap-2 rounded-2xl rounded-tl-sm border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-xs text-[#475569] shadow-xs">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1D4ED8]" />
                    <span>Analizando señales de la zona...</span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            <div
              className={`border-t px-3 py-2.5 ${
                isDark
                  ? 'border-[#1F2937] bg-[#111827]'
                  : 'border-[#E2E8F0] bg-white'
              }`}
            >
              <div className="mb-2 flex flex-wrap gap-1.5">
                {chips.map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleChipClick(chip)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                      isDark
                        ? 'border-[#1F2937] bg-[#1E293B] text-[#E2E8F0] hover:border-[#3B82F6]/50 hover:bg-[#1E3A8A]/40 hover:text-[#60A5FA]'
                        : 'border-[#E2E8F0] bg-[#F7F8FA] text-[#0F172A] hover:border-[#1D4ED8]/40 hover:bg-[#EFF6FF] hover:text-[#1D4ED8]'
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="flex items-center gap-2">
                <input
                  id="bot-simulator-input"
                  name="botQuery"
                  type="text"
                  value={inputValue}
                  onChange={(event) => setInputValue(event.target.value)}
                  disabled={isLoading}
                  placeholder="Escribí una zona o pegá un link"
                  aria-label="Ubicación o enlace de Google Maps"
                  className={`flex-1 rounded-xl border px-3 py-2 text-xs focus:outline-none disabled:opacity-50 ${
                    isDark
                      ? 'border-[#1F2937] bg-[#090E1A] text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#3B82F6] focus:bg-[#111827]'
                      : 'border-[#E2E8F0] bg-[#F7F8FA] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:bg-white'
                  }`}
                />
                <button
                  type="submit"
                  disabled={isLoading || inputValue.trim().length === 0}
                  aria-label="Enviar consulta"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1D4ED8] text-white transition-colors hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:bg-[#E2E8F0] disabled:text-[#94A3B8]"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className={`flex items-center gap-2.5 rounded-full border px-4 py-2.5 text-sm font-semibold transition-colors ${
          isDark
            ? 'border-[#1F2937] bg-[#111827] text-[#F8FAFC] shadow-[0_10px_30px_rgba(0,0,0,0.45)] hover:border-[#3B82F6]/60 hover:bg-[#1E293B]'
            : 'border-[#E2E8F0] bg-white text-[#0F172A] shadow-[0_10px_30px_rgba(15,23,42,0.12)] hover:border-[#1D4ED8]/45 hover:bg-[#F7F8FA]'
        }`}
      >
        <span
          className={`relative flex h-6 w-6 items-center justify-center rounded-full ${
            isDark
              ? 'bg-[#3B82F6]/15 text-[#3B82F6]'
              : 'bg-[#1D4ED8] text-white'
          }`}
        >
          {isOpen ? (
            <X className="h-4 w-4" />
          ) : (
            <MessageSquareText className="h-4 w-4" />
          )}
        </span>
        <span>Probar Bot</span>
      </motion.button>
      </div>
    </>
  );
}
