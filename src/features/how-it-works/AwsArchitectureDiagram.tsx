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

export function AwsArchitectureDiagram() {
  return (
    <div
      aria-label="Diagrama de arquitectura en AWS de ¿Da para ir?"
      className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_12px_32px_rgba(15,23,42,0.05)] sm:p-7"
    >
      <div className="border-b border-[#F1F5F9] pb-4">
        <h3 className="text-base font-bold text-[#0F172A]">
          Flujo de lectura rápida e indexación bajo demanda
        </h3>
        <p className="mt-1 text-sm text-[#475569]">
          Separación entre consultas de baja latencia y procesamiento asíncrono de fuentes externas.
        </p>
      </div>

      <div className="mt-6 grid gap-2 lg:grid-cols-[1fr_auto_1fr_auto_1.45fr] lg:gap-x-3 lg:gap-y-0">
        <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4 lg:self-center">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1D4ED8]">
              <Globe className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold text-[#0F172A]">
                Next.js + AWS Amplify
              </p>
              <p className="text-xs text-[#475569]">
                PWA, globo 3D y mapa H3
              </p>
            </div>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-[#475569]">
            Recibe enlaces compartidos desde WhatsApp o coordenadas y solicita el análisis de la celda.
          </p>
        </div>

        <div
          className="flex items-center justify-center py-1 lg:hidden"
          aria-hidden="true"
        >
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-semibold text-[#475569]">
            <ArrowDown className="h-3 w-3 text-[#64748B]" />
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
              stroke="#94A3B8"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/60 p-4 lg:self-center">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1D4ED8] text-white">
              <Server className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold text-[#0F172A]">
                API Routes / Lambda
              </p>
              <p className="text-xs text-[#1E40AF]">
                Orquestación y scoring H3
              </p>
            </div>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-[#334155]">
            Convierte latitud y longitud a clave H3 nivel 8, consulta el índice y solo dispara ingesta si la celda expiró o entra un reporte nuevo.
          </p>
        </div>

        <div
          className="flex items-center justify-center gap-2 py-1 lg:hidden"
          aria-hidden="true"
        >
          <div className="inline-flex items-center gap-1 rounded-full border border-[#99F6E4] bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#0F766E]">
            <ArrowDown className="h-3 w-3" />
            <span>Lectura</span>
          </div>
          <div className="inline-flex items-center gap-1 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-semibold text-[#92400E]">
            <ArrowDown className="h-3 w-3" />
            <span>Ingesta</span>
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
              stroke="#0F766E"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M2 98H22C30 98 30 148 40 148H82M82 148L75 143M82 148L75 153"
              stroke="#B45309"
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
              fill="#FFFFFF"
              stroke="#99F6E4"
              strokeWidth="1"
            />
            <text
              x="51"
              y="34"
              textAnchor="middle"
              className="fill-[#0F766E] text-[10px] font-bold"
            >
              Lectura
            </text>
            <rect
              x="25"
              y="156"
              width="52"
              height="18"
              rx="9"
              fill="#FFFFFF"
              stroke="#FDE68A"
              strokeWidth="1"
            />
            <text
              x="51"
              y="168"
              textAnchor="middle"
              className="fill-[#92400E] text-[10px] font-bold"
            >
              Ingesta
            </text>
          </svg>
        </div>

        <div className="space-y-3.5">
          <div className="rounded-xl border border-[#99F6E4] bg-[#ECFDF5]/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0F766E] text-white">
                  <Database className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0F172A]">
                    Amazon DynamoDB
                  </p>
                  <p className="text-xs font-medium text-[#0F766E]">
                    Índice precomputado por h3Index
                  </p>
                </div>
              </div>
              <span className="shrink-0 whitespace-nowrap rounded-md bg-white px-2 py-0.5 text-xs font-bold text-[#0F766E] ring-1 ring-[#99F6E4]">
                &lt; 100 ms
              </span>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-[#334155]">
              Lee el veredicto y los 6 vecinos por clave primaria en milisegundos, sin esperar scraping ni inferencia en vivo.
            </p>
          </div>

          <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB]/80 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#B45309] text-white">
                  <Cpu className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0F172A]">
                    Amazon Bedrock (Nova Lite)
                  </p>
                  <p className="text-xs font-medium text-[#92400E]">
                    Solo en ingesta y nuevos reportes
                  </p>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-white px-2 py-0.5 text-xs font-semibold text-[#92400E] ring-1 ring-[#FDE68A]">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Ley 25.326</span>
              </span>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-[#334155]">
              Resume contexto público y modera reportes ciudadanos descartando datos personales antes de guardar en DynamoDB.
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
                stroke="#B45309"
                strokeWidth="1.75"
                strokeDasharray="3 3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M152 26V15C152 11 146 11 134 11H100"
                stroke="#B45309"
                strokeWidth="1.75"
                strokeDasharray="3 3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div className="inline-flex items-center gap-1 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-semibold text-[#92400E] sm:hidden">
              <ArrowUp className="h-3 w-3" />
              <span>Ingesta hacia Bedrock</span>
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <div className="flex items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
              <Cloud className="h-4 w-4 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
              <div>
                <p className="text-xs font-bold text-[#0F172A]">Open-Meteo</p>
                <p className="text-[11px] text-[#475569]">Clima y alertas locales</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
              <Newspaper className="h-4 w-4 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
              <div>
                <p className="text-xs font-bold text-[#0F172A]">
                  Google News RSS
                </p>
                <p className="text-[11px] text-[#475569]">Diarios y fuentes públicas</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
