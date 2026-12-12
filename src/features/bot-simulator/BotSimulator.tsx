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
    label: '📍 Pin: Formosa Centro',
    userMessage: '📍 Pin compartido: Formosa Centro (-26.1849, -58.1731)',
    payload: { lat: -26.1849, lng: -58.1731 },
  },
  {
    id: 'obelisco-ba',
    label: '📍 Pin: Obelisco BA',
    userMessage: '📍 Pin compartido: Obelisco BA (-34.6037, -58.3816)',
    payload: { lat: -34.6037, lng: -58.3816 },
  },
];

const SEMAPHORE_STYLES: Record<RiskLevel, string> = {
  LOW: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  MODERATE: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  HIGH: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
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
      text: 'Hola. Soy el asistente situacional de ¿DaParaIr?. Envíame un pin GPS, un enlace de Google Maps, coordenadas o el nombre de una ciudad para evaluar el riesgo urbano y climático al instante.',
      timestamp: 'Ahora',
    },
  ];
}

export function BotSimulator({
  onSelectLocation,
  currentLocation = null,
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
          userMessage: `📍 Ubicación actual (${currentLocation.lat.toFixed(4)}, ${currentLocation.lng.toFixed(4)})`,
          payload: { lat: currentLocation.lat, lng: currentLocation.lng },
        },
        ...SAMPLE_CHIPS,
      ]
    : SAMPLE_CHIPS;

  return (
    <div className="fixed bottom-5 right-5 z-[1100] flex flex-col items-end">
      <AnimatePresence>
        {isOpen && (
          <motion.section
            key="bot-drawer"
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            aria-label="Simulador de Bot ¿DaParaIr?"
            className="mb-3 flex h-[560px] max-h-[80vh] w-[360px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-emerald-500/20 bg-[#0b141a] text-slate-100 shadow-2xl shadow-black/60"
          >
            <header className="flex items-center justify-between border-b border-white/10 bg-[#111b21] px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="relative flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/40">
                  <Radar className="h-5 w-5" />
                  <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#111b21] bg-emerald-400" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold tracking-tight text-white">
                    ¿DaParaIr? Bot
                  </h2>
                  <p className="text-[11px] text-emerald-400/90">
                    En línea · Radar Urbano y Climático
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Cerrar simulador"
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="flex-1 space-y-3 overflow-y-auto px-3.5 py-4">
              {messages.map((message) => {
                if (message.sender === 'user') {
                  return (
                    <div key={message.id} className="flex justify-end">
                      <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-[#005c4b] px-3.5 py-2 text-xs leading-relaxed text-emerald-50 shadow-sm">
                        <p className="break-words">{message.text}</p>
                        <span className="mt-1 block text-right text-[10px] text-emerald-200/70">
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
                        className={`max-w-[88%] rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-xs leading-relaxed shadow-sm ${
                          message.kind === 'error'
                            ? 'border border-rose-500/30 bg-rose-950/50 text-rose-200'
                            : 'border border-white/5 bg-[#202c33] text-slate-200'
                        }`}
                      >
                        <p>{message.text}</p>
                        <span className="mt-1 block text-right text-[10px] text-slate-400">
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
                    <div className="w-[92%] space-y-2.5 rounded-2xl rounded-tl-sm border border-white/10 bg-[#202c33] p-3.5 text-xs text-slate-200 shadow-md">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${SEMAPHORE_STYLES[formatted.riskLevel]}`}
                        >
                          {formatted.semaphoreBadge}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">
                          Riesgo {formatted.riskScore}/100
                        </span>
                      </div>

                      <div>
                        <p className="font-semibold text-white">
                          {formatted.locationTitle}
                        </p>
                        <p className="font-mono text-[10px] text-slate-400">
                          {formatted.coordinatesLabel}
                        </p>
                      </div>

                      <p className="leading-relaxed text-slate-200">
                        {formatted.aiSummary}
                      </p>

                      <div className="rounded-xl border border-white/5 bg-[#111b21]/80 p-2.5">
                        <div className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-emerald-300">
                          <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                          <span>Recomendación preventiva</span>
                        </div>
                        <p className="leading-relaxed text-slate-300">
                          {formatted.preventiveAdvice}
                        </p>
                      </div>

                      {formatted.weatherLine && (
                        <div className="flex items-center gap-1.5 rounded-lg bg-sky-500/10 px-2.5 py-1.5 text-[11px] text-sky-200">
                          <CloudSun className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                          <span>{formatted.weatherLine}</span>
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[10px] font-medium ${
                            formatted.cacheHit
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-violet-500/15 text-violet-300'
                          }`}
                        >
                          {formatted.cacheHit ? (
                            <Database className="h-3 w-3" />
                          ) : (
                            <Cpu className="h-3 w-3" />
                          )}
                          {formatted.sourceBadge}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {formatted.latencyLabel} · {message.timestamp}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onSelectLocation(raw.record.lat, raw.record.lng, raw)
                        }
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500/20 px-3 py-2 text-xs font-medium text-emerald-300 ring-1 ring-emerald-500/30 transition-colors hover:bg-emerald-500/30 hover:text-emerald-200"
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
                  <div className="inline-flex items-center gap-2 rounded-2xl rounded-tl-sm border border-white/5 bg-[#202c33] px-3.5 py-2.5 text-xs text-slate-300">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
                    <span>Analizando señales de la zona...</span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            <div className="border-t border-white/10 bg-[#111b21] px-3 py-2.5">
              <div className="mb-2 flex flex-wrap gap-1.5">
                {chips.map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleChipClick(chip)}
                    className="rounded-full border border-emerald-500/25 bg-[#202c33] px-2.5 py-1 text-[11px] font-medium text-emerald-200 transition-colors hover:border-emerald-400/50 hover:bg-emerald-500/15 disabled:cursor-not-allowed disabled:opacity-50"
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
                  placeholder="Enlace de Google Maps, coordenadas o ciudad..."
                  aria-label="Ubicación o enlace de Google Maps"
                  className="flex-1 rounded-xl border border-white/10 bg-[#2a3942] px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:border-emerald-500/60 focus:outline-none disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={isLoading || inputValue.trim().length === 0}
                  aria-label="Enviar consulta"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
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
        className="flex items-center gap-2.5 rounded-full border border-emerald-400/40 bg-[#111b21] px-4 py-3 text-sm font-semibold text-white shadow-xl shadow-emerald-950/50 transition-colors hover:border-emerald-400 hover:bg-[#18252d]"
      >
        <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
          {isOpen ? (
            <X className="h-4 w-4" />
          ) : (
            <MessageSquareText className="h-4 w-4" />
          )}
        </span>
        <span>Probar Bot</span>
      </motion.button>
    </div>
  );
}
