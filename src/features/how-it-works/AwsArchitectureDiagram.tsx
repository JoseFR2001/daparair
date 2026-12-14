import {
  ArrowDown,
  ArrowUp,
  Cloud,
  Cpu,
  Database,
  Globe,
  Newspaper,
  Server,
  ShieldCheck,
} from 'lucide-react';

interface AwsArchitectureDiagramProps {
  isDark?: boolean;
}

export function AwsArchitectureDiagram({
  isDark = false,
}: AwsArchitectureDiagramProps) {
  return (
    <div
      aria-label="Diagrama de arquitectura en AWS de ¿Da para ir?"
      className={`rounded-2xl border p-5 transition-colors duration-200 sm:p-7 ${
        isDark
          ? 'border-[#1F2937] bg-[#111827] shadow-[0_12px_32px_rgba(0,0,0,0.4)]'
          : 'border-[#E2E8F0] bg-white shadow-[0_12px_32px_rgba(15,23,42,0.05)]'
      }`}
    >
      <div
        className={`border-b pb-4 ${
          isDark ? 'border-[#1F2937]' : 'border-[#F1F5F9]'
        }`}
      >
        <h3
          className={`text-base font-bold ${
            isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
          }`}
        >
          Lectura desde caché (&lt;100 ms) vs. análisis en vivo
        </h3>
        <p
          className={`mt-1 text-sm ${
            isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
          }`}
        >
          Caché geoespacial bajo demanda (TTL 30 min) para respuestas instantáneas y análisis en vivo solo cuando la celda expira o entra un reporte nuevo.
        </p>
      </div>

      <div className="mt-6 grid gap-2 lg:grid-cols-[1fr_auto_1fr_auto_1.45fr] lg:gap-x-3 lg:gap-y-0">
        <div
          className={`rounded-xl border p-4 lg:self-center ${
            isDark
              ? 'border-[#334155] bg-[#1E293B]'
              : 'border-[#CBD5E1] bg-[#F8FAFC]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                isDark
                  ? 'bg-[#1E3A8A]/50 text-[#3B82F6]'
                  : 'bg-[#EFF6FF] text-[#1D4ED8]'
              }`}
            >
              <Globe className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p
                className={`text-sm font-bold ${
                  isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                }`}
              >
                Next.js + AWS Amplify
              </p>
              <p
                className={`text-xs ${
                  isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
                }`}
              >
                PWA, globo 3D y mapa H3
              </p>
            </div>
          </div>
          <p
            className={`mt-3 text-xs leading-relaxed ${
              isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
            }`}
          >
            Recibe enlaces compartidos desde WhatsApp o coordenadas y solicita el análisis de la celda.
          </p>
        </div>

        <div
          className="flex items-center justify-center py-1 lg:hidden"
          aria-hidden="true"
        >
          <div
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
              isDark
                ? 'border-[#334155] bg-[#1E293B] text-[#94A3B8]'
                : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]'
            }`}
          >
            <ArrowDown
              className={`h-3 w-3 ${isDark ? 'text-[#94A3B8]' : 'text-[#64748B]'}`}
            />
            <span>Consulta H3</span>
          </div>
        </div>

        <div
          className="hidden items-center justify-center lg:flex lg:self-center"
          aria-hidden="true"
        >
          <svg width="32" height="24" viewBox="0 0 32 24" fill="none">
            <path
              d="M2 12H28M28 12L21 6M28 12L21 18"
              stroke={isDark ? '#64748B' : '#94A3B8'}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <div
          className={`rounded-xl border p-4 lg:self-center ${
            isDark
              ? 'border-[#1D4ED8]/60 bg-[#1E3A8A]/25'
              : 'border-[#BFDBFE] bg-[#EFF6FF]/60'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white ${
                isDark ? 'bg-[#3B82F6]' : 'bg-[#1D4ED8]'
              }`}
            >
              <Server className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p
                className={`text-sm font-bold ${
                  isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                }`}
              >
                API Routes / Lambda
              </p>
              <p
                className={`text-xs ${
                  isDark ? 'text-[#60A5FA]' : 'text-[#1E40AF]'
                }`}
              >
                Orquestación y scoring H3
              </p>
            </div>
          </div>
          <p
            className={`mt-3 text-xs leading-relaxed ${
              isDark ? 'text-[#CBD5E1]' : 'text-[#334155]'
            }`}
          >
            Convierte latitud y longitud a clave H3 nivel 8, consulta la caché geoespacial bajo demanda (TTL 30 min) y solo dispara análisis en vivo si la celda expiró o entra un reporte nuevo.
          </p>
        </div>

        <div
          className="flex items-center justify-center gap-2 py-1 lg:hidden"
          aria-hidden="true"
        >
          <div
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
              isDark
                ? 'border-[#065F46] bg-[#064E3B] text-[#34D399]'
                : 'border-[#99F6E4] bg-[#ECFDF5] text-[#0F766E]'
            }`}
          >
            <ArrowDown className="h-3 w-3" />
            <span>Caché</span>
          </div>
          <div
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
              isDark
                ? 'border-[#78350F] bg-[#451A03] text-[#FBBF24]'
                : 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]'
            }`}
          >
            <ArrowDown className="h-3 w-3" />
            <span>En vivo</span>
          </div>
        </div>

        <div
          className="hidden items-center justify-center lg:flex lg:self-stretch"
          aria-hidden="true"
        >
          <svg
            width="86"
            height="196"
            viewBox="0 0 86 196"
            fill="none"
            className="h-full max-h-[220px] w-[86px]"
          >
            <path
              d="M2 98H22C30 98 30 48 40 48H82M82 48L75 43M82 48L75 53"
              stroke={isDark ? '#34D399' : '#0F766E'}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M2 98H22C30 98 30 148 40 148H82M82 148L75 143M82 148L75 153"
              stroke={isDark ? '#FBBF24' : '#B45309'}
              strokeWidth="2"
              strokeDasharray="4 3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect
              x="25"
              y="22"
              width="52"
              height="18"
              rx="9"
              fill={isDark ? '#064E3B' : '#FFFFFF'}
              stroke={isDark ? '#34D399' : '#99F6E4'}
              strokeWidth="1"
            />
            <text
              x="51"
              y="34"
              textAnchor="middle"
              fill={isDark ? '#34D399' : '#0F766E'}
              className="text-[10px] font-bold"
            >
              Caché
            </text>
            <rect
              x="25"
              y="156"
              width="52"
              height="18"
              rx="9"
              fill={isDark ? '#451A03' : '#FFFFFF'}
              stroke={isDark ? '#FBBF24' : '#FDE68A'}
              strokeWidth="1"
            />
            <text
              x="51"
              y="168"
              textAnchor="middle"
              fill={isDark ? '#FBBF24' : '#92400E'}
              className="text-[10px] font-bold"
            >
              En vivo
            </text>
          </svg>
        </div>

        <div className="space-y-3.5">
          <div
            className={`rounded-xl border p-4 ${
              isDark
                ? 'border-[#065F46] bg-[#064E3B]/30'
                : 'border-[#99F6E4] bg-[#ECFDF5]/70'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white ${
                    isDark ? 'bg-[#059669]' : 'bg-[#0F766E]'
                  }`}
                >
                  <Database className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p
                    className={`text-sm font-bold ${
                      isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                    }`}
                  >
                    Amazon DynamoDB
                  </p>
                  <p
                    className={`text-xs font-medium ${
                      isDark ? 'text-[#34D399]' : 'text-[#0F766E]'
                    }`}
                  >
                    Caché geoespacial por h3Index (TTL 30 min)
                  </p>
                </div>
              </div>
              <span
                className={`shrink-0 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-bold ring-1 ${
                  isDark
                    ? 'bg-[#064E3B] text-[#34D399] ring-[#059669]'
                    : 'bg-white text-[#0F766E] ring-[#99F6E4]'
                }`}
              >
                &lt; 100 ms
              </span>
            </div>
            <p
              className={`mt-2.5 text-xs leading-relaxed ${
                isDark ? 'text-[#CBD5E1]' : 'text-[#334155]'
              }`}
            >
              Sirve lecturas desde caché (&lt;100 ms) para la celda y los 6 vecinos del modo Comparar, evitando reconsultar fuentes externas durante 30 minutos.
            </p>
          </div>

          <div
            className={`rounded-xl border p-4 ${
              isDark
                ? 'border-[#78350F] bg-[#451A03]/35'
                : 'border-[#FDE68A] bg-[#FFFBEB]/80'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white ${
                    isDark ? 'bg-[#D97706]' : 'bg-[#B45309]'
                  }`}
                >
                  <Cpu className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p
                    className={`text-sm font-bold ${
                      isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                    }`}
                  >
                    Amazon Bedrock (Nova Lite)
                  </p>
                  <p
                    className={`text-xs font-medium ${
                      isDark ? 'text-[#FBBF24]' : 'text-[#92400E]'
                    }`}
                  >
                    En análisis en vivo y nuevos reportes
                  </p>
                </div>
              </div>
              <span
                className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ${
                  isDark
                    ? 'bg-[#451A03] text-[#FBBF24] ring-[#78350F]'
                    : 'bg-white text-[#92400E] ring-[#FDE68A]'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Ley 25.326</span>
              </span>
            </div>
            <p
              className={`mt-2.5 text-xs leading-relaxed ${
                isDark ? 'text-[#CBD5E1]' : 'text-[#334155]'
              }`}
            >
              Resume noticias públicas (ventana de 30 días, decaimiento efímero de 72 h) y modera reportes ciudadanos descartando datos personales antes de guardar en DynamoDB.
            </p>
          </div>
        </div>

        <div className="lg:col-start-5">
          <div className="flex flex-col items-center py-1" aria-hidden="true">
            <svg
              width="200"
              height="28"
              viewBox="0 0 200 28"
              fill="none"
              className="hidden w-full max-w-[240px] sm:block"
            >
              <path
                d="M48 26V15C48 11 54 11 66 11H100V3M100 3L95 8M100 3L105 8"
                stroke={isDark ? '#FBBF24' : '#B45309'}
                strokeWidth="1.75"
                strokeDasharray="3 3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M152 26V15C152 11 146 11 134 11H100"
                stroke={isDark ? '#FBBF24' : '#B45309'}
                strokeWidth="1.75"
                strokeDasharray="3 3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold sm:hidden ${
                isDark
                  ? 'border-[#78350F] bg-[#451A03] text-[#FBBF24]'
                  : 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]'
              }`}
            >
              <ArrowUp className="h-3 w-3" />
              <span>Análisis en vivo hacia Bedrock</span>
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <div
              className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 ${
                isDark
                  ? 'border-[#334155] bg-[#1E293B]'
                  : 'border-[#E2E8F0] bg-[#F8FAFC]'
              }`}
            >
              <Cloud
                className={`h-4 w-4 shrink-0 ${
                  isDark ? 'text-[#3B82F6]' : 'text-[#1D4ED8]'
                }`}
                aria-hidden="true"
              />
              <div>
                <p
                  className={`text-xs font-bold ${
                    isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                  }`}
                >
                  Open-Meteo
                </p>
                <p
                  className={`text-[11px] ${
                    isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
                  }`}
                >
                  Clima y alertas locales
                </p>
              </div>
            </div>
            <div
              className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 ${
                isDark
                  ? 'border-[#334155] bg-[#1E293B]'
                  : 'border-[#E2E8F0] bg-[#F8FAFC]'
              }`}
            >
              <Newspaper
                className={`h-4 w-4 shrink-0 ${
                  isDark ? 'text-[#3B82F6]' : 'text-[#1D4ED8]'
                }`}
                aria-hidden="true"
              />
              <div>
                <p
                  className={`text-xs font-bold ${
                    isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                  }`}
                >
                  Google News RSS
                </p>
                <p
                  className={`text-[11px] ${
                    isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
                  }`}
                >
                  Diarios y fuentes públicas
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
