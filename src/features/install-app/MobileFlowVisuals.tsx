import type { ReactNode } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCheck,
  Copy,
  Lock,
  MapPin,
  Moon,
  MoreVertical,
  Phone,
  Search,
  Wifi,
} from 'lucide-react';
import { BrandMark } from '@/features/how-it-works/BrandMark';

interface MobileFlowVisualsProps {
  isDark: boolean;
}

interface PhoneFrameProps {
  isDark: boolean;
  stepNumber: number;
  title: string;
  description: string;
  children: ReactNode;
}

function PhoneFrame({
  isDark,
  stepNumber,
  title,
  description,
  children,
}: PhoneFrameProps) {
  return (
    <article
      aria-labelledby={`mobile-flow-step-${stepNumber}`}
      className="flex w-[288px] shrink-0 snap-center flex-col items-center lg:w-auto"
    >
      <div className="mb-4 w-full text-left">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-bold tracking-wide uppercase ${
              isDark
                ? 'bg-[#1E293B] text-[#60A5FA]'
                : 'bg-[#EFF6FF] text-[#1D4ED8]'
            }`}
          >
            Paso {stepNumber}
          </span>
        </div>
        <h3
          id={`mobile-flow-step-${stepNumber}`}
          className={`mt-2 text-base font-bold tracking-[-0.01em] ${
            isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
          }`}
        >
          {title}
        </h3>
        <p
          className={`mt-1 text-xs leading-relaxed ${
            isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
          }`}
        >
          {description}
        </p>
      </div>

      <div
        className={`relative w-full max-w-[284px] rounded-[34px] border-[5px] p-1.5 transition-colors duration-200 ${
          isDark
            ? 'border-[#334155] bg-[#020617] shadow-[0_24px_60px_rgba(0,0,0,0.55)]'
            : 'border-[#1E293B] bg-[#0F172A] shadow-[0_20px_50px_rgba(15,23,42,0.16)]'
        }`}
      >
        <div
          className={`relative flex h-[396px] flex-col overflow-hidden rounded-[26px] transition-colors duration-200 ${
            isDark ? 'bg-[#0B1220] text-[#F8FAFC]' : 'bg-[#F8FAFC] text-[#0F172A]'
          }`}
        >
          <div
            className={`relative z-20 flex h-7 shrink-0 items-center justify-between px-4 text-[10px] font-semibold ${
              isDark ? 'text-[#CBD5E1]' : 'text-[#334155]'
            }`}
          >
            <span className="tabular-nums">9:41</span>
            <span
              aria-hidden="true"
              className="h-3.5 w-16 rounded-full bg-[#020617]"
            />
            <span className="flex items-center gap-1" aria-hidden="true">
              <Wifi className="h-2.5 w-2.5" />
              <span className="inline-block h-2 w-4 rounded-[3px] border border-current p-[1px]">
                <span className="block h-full w-3/4 rounded-[1px] bg-current" />
              </span>
            </span>
          </div>

          <div className="relative flex flex-1 flex-col overflow-hidden">
            {children}
          </div>

          <div
            aria-hidden="true"
            className="flex h-4 shrink-0 items-center justify-center"
          >
            <span
              className={`h-1 w-20 rounded-full ${
                isDark ? 'bg-[#334155]' : 'bg-[#CBD5E1]'
              }`}
            />
          </div>
        </div>
      </div>
    </article>
  );
}

function AddToHomeMockup({ isDark }: { isDark: boolean }) {
  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div
        className={`flex items-center gap-2 border-b px-2.5 py-2 ${
          isDark
            ? 'border-[#1E293B] bg-[#161B22]'
            : 'border-[#E2E8F0] bg-[#FFFFFF]'
        }`}
      >
        <div
          className={`flex min-w-0 flex-1 items-center gap-1.5 rounded-full px-2.5 py-1 ${
            isDark ? 'bg-[#21262D] text-[#E2E8F0]' : 'bg-[#F1F3F4] text-[#202124]'
          }`}
        >
          <Lock
            className={`h-2.5 w-2.5 shrink-0 ${
              isDark ? 'text-[#94A3B8]' : 'text-[#5F6368]'
            }`}
            aria-hidden="true"
          />
          <span className="truncate text-[9.5px] font-medium">
            daparair.amplify.app
          </span>
        </div>

        <span
          aria-hidden="true"
          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border-[1.5px] text-[8.5px] font-bold tabular-nums ${
            isDark
              ? 'border-[#94A3B8] text-[#CBD5E1]'
              : 'border-[#5F6368] text-[#3C4043]'
          }`}
        >
          1
        </span>

        <MoreVertical
          className={`h-3.5 w-3.5 shrink-0 ${
            isDark ? 'text-[#94A3B8]' : 'text-[#5F6368]'
          }`}
          aria-hidden="true"
        />
      </div>

      <div className="relative flex flex-1 flex-col justify-end overflow-hidden p-3">
        <div
          aria-hidden="true"
          className={`absolute inset-0 ${
            isDark ? 'bg-[#091322]' : 'bg-[#EAF1F8]'
          }`}
        >
          <svg
            viewBox="0 0 260 320"
            fill="none"
            className="h-full w-full opacity-70"
          >
            <rect
              x="24"
              y="32"
              width="66"
              height="48"
              rx="6"
              fill={isDark ? '#0E2438' : '#D5E9DB'}
            />
            <rect
              x="160"
              y="120"
              width="74"
              height="52"
              rx="6"
              fill={isDark ? '#111D30' : '#DCE6F2'}
            />
            <path
              d="M0 78H260M0 164H260M0 248H260M98 0V320M184 0V320"
              stroke={isDark ? '#1A2D46' : '#FFFFFF'}
              strokeWidth="6"
            />
            <polygon
              points="130,68 164,88 164,128 130,148 96,128 96,88"
              fill={isDark ? '#10B981' : '#059669'}
              fillOpacity="0.22"
              stroke={isDark ? '#34D399' : '#059669'}
              strokeWidth="2"
            />
          </svg>
        </div>

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[#020617]/50 backdrop-blur-[1px]"
        />

        <div
          className={`relative z-10 mb-1 rounded-2xl border p-3.5 shadow-xl ${
            isDark
              ? 'border-[#334155] bg-[#1F242D] text-[#F8FAFC]'
              : 'border-[#E2E8F0] bg-white text-[#202124]'
          }`}
        >
          <p
            className={`text-[12.5px] font-bold tracking-[-0.01em] ${
              isDark ? 'text-[#F8FAFC]' : 'text-[#202124]'
            }`}
          >
            Instalar aplicación
          </p>

          <div className="mt-3 flex items-center gap-2.5">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                isDark
                  ? 'border-[#334155] bg-[#0F172A]'
                  : 'border-[#E2E8F0] bg-[#F8FAFC]'
              }`}
            >
              <BrandMark className="h-7 w-7" isDark={isDark} />
            </div>
            <div className="min-w-0">
              <p
                className={`truncate text-[11.5px] font-semibold ${
                  isDark ? 'text-[#F8FAFC]' : 'text-[#202124]'
                }`}
              >
                ¿Da para ir?
              </p>
              <p
                className={`truncate text-[9.5px] ${
                  isDark ? 'text-[#94A3B8]' : 'text-[#5F6368]'
                }`}
              >
                daparair.amplify.app
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-end gap-2">
            <span
              className={`rounded-full px-3 py-1.5 text-[10.5px] font-semibold ${
                isDark ? 'text-[#93C5FD]' : 'text-[#1A73E8]'
              }`}
            >
              Cancelar
            </span>
            <span
              className={`rounded-full px-4 py-1.5 text-[10.5px] font-semibold text-white shadow-xs ${
                isDark ? 'bg-[#3B82F6]' : 'bg-[#1A73E8]'
              }`}
            >
              Instalar
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function WhatsAppShareMockup({ isDark }: { isDark: boolean }) {
  return (
    <div
      className={`flex flex-1 flex-col justify-between overflow-hidden ${
        isDark ? 'bg-[#0B141A]' : 'bg-[#ECE5DD]'
      }`}
    >
      <div className="flex flex-1 flex-col">
        <div
          className={`flex items-center justify-between gap-2 px-2.5 py-2 text-white ${
            isDark ? 'bg-[#1F2C34]' : 'bg-[#075E54]'
          }`}
        >
          <div className="flex min-w-0 items-center gap-1.5">
            <ArrowLeft className="h-3.5 w-3.5 shrink-0 text-white/90" aria-hidden="true" />
            <span
              aria-hidden="true"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/20 text-[10px] font-bold text-white"
            >
              C
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-[10.5px] font-bold text-white">
                Cliente · Marketplace
              </p>
              <p className="text-[8.5px] text-emerald-200">en línea</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 text-white/85" aria-hidden="true">
            <Phone className="h-3 w-3" />
            <MoreVertical className="h-3.5 w-3.5" />
          </div>
        </div>

        <div
          className="relative flex-1 px-2.5 pt-2.5"
          style={{
            backgroundImage: isDark
              ? 'radial-gradient(rgba(255,255,255,0.04) 1px, transparent 1px)'
              : 'radial-gradient(rgba(15,23,42,0.06) 1px, transparent 1px)',
            backgroundSize: '12px 12px',
          }}
        >
          <div
            className={`w-[88%] rounded-xl rounded-tl-xs p-1.5 shadow-xs ${
              isDark ? 'bg-[#202C33] text-[#E9EDEF]' : 'bg-white text-[#111B21]'
            }`}
          >
            <div
              className={`relative h-[78px] overflow-hidden rounded-lg ${
                isDark ? 'bg-[#132234]' : 'bg-[#EFF3F6]'
              }`}
            >
              <svg
                viewBox="0 0 200 84"
                fill="none"
                aria-hidden="true"
                className="h-full w-full"
              >
                <rect
                  x="12"
                  y="10"
                  width="46"
                  height="26"
                  rx="4"
                  fill={isDark ? '#14332A' : '#CBEAD3'}
                />
                <rect
                  x="140"
                  y="44"
                  width="48"
                  height="28"
                  rx="4"
                  fill={isDark ? '#1B2D42' : '#E2E8F0'}
                />
                <path
                  d="M0 40H200M0 68H200M68 0V84M132 0V84"
                  stroke={isDark ? '#243B55' : '#FFFFFF'}
                  strokeWidth="5"
                />
                <path
                  d="M0 22H200M100 0V84"
                  stroke={isDark ? '#1D324A' : '#DDE5EE'}
                  strokeWidth="2.5"
                />
                <circle
                  cx="100"
                  cy="40"
                  r="13"
                  fill="#3B82F6"
                  fillOpacity="0.24"
                />
                <circle cx="100" cy="40" r="5" fill="#2563EB" />
                <circle cx="100" cy="40" r="2" fill="#FFFFFF" />
              </svg>
              <span
                className={`absolute bottom-1.5 left-1.5 rounded-md px-1.5 py-0.5 text-[8.5px] font-semibold shadow-xs ${
                  isDark
                    ? 'bg-[#090E1A]/90 text-[#E2E8F0]'
                    : 'bg-white/95 text-[#0F172A]'
                }`}
              >
                Palermo Soho, CABA
              </span>
            </div>

            <p className="mt-1.5 px-0.5 text-[9.5px] leading-snug font-medium">
              Te paso la ubicación para la entrega
            </p>
            <div className="mt-0.5 flex items-center justify-end gap-1 px-0.5">
              <span
                className={`text-[8.5px] tabular-nums ${
                  isDark ? 'text-[#8696A0]' : 'text-[#667781]'
                }`}
              >
                20:14
              </span>
              <CheckCheck
                className="h-3 w-3 text-[#53BDEB]"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>
      </div>

      <div
        className={`relative z-10 rounded-t-2xl border-t px-3 pt-2 pb-3 shadow-[0_-10px_28px_rgba(15,23,42,0.22)] ${
          isDark
            ? 'border-[#334155] bg-[#111827]'
            : 'border-[#E2E8F0] bg-white'
        }`}
      >
        <div className="mb-2 flex justify-center" aria-hidden="true">
          <span
            className={`h-1 w-8 rounded-full ${
              isDark ? 'bg-[#334155]' : 'bg-[#CBD5E1]'
            }`}
          />
        </div>

        <p
          className={`text-[10px] font-semibold ${
            isDark ? 'text-[#94A3B8]' : 'text-[#64748B]'
          }`}
        >
          Compartir ubicación con
        </p>

        <div className="mt-2.5 grid grid-cols-3 gap-2 text-center">
          <div className="flex flex-col items-center">
            <div
              className={`relative flex h-11 w-11 items-center justify-center rounded-2xl ring-2 ring-offset-2 ${
                isDark
                  ? 'bg-[#1E293B] ring-[#3B82F6] ring-offset-[#111827]'
                  : 'bg-[#EFF6FF] ring-[#1D4ED8] ring-offset-white'
              }`}
            >
              <BrandMark className="h-8 w-8" isDark={isDark} />
              <span
                aria-hidden="true"
                className={`absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full border-2 text-white ${
                  isDark
                    ? 'border-[#111827] bg-[#10B981]'
                    : 'border-white bg-[#10B981]'
                }`}
              >
                <Check className="h-2.5 w-2.5 stroke-[3]" />
              </span>
            </div>
            <span
              className={`mt-1.5 text-[9px] leading-tight font-bold ${
                isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
              }`}
            >
              ¿Da para ir?
            </span>
          </div>

          {[
            { label: 'Google Maps', icon: MapPin },
            { label: 'Copiar', icon: Copy },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="flex flex-col items-center opacity-75"
              >
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
                    isDark
                      ? 'bg-[#1E293B] text-[#94A3B8]'
                      : 'bg-[#F1F5F9] text-[#64748B]'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <span
                  className={`mt-1.5 text-[9px] leading-tight font-medium ${
                    isDark ? 'text-[#94A3B8]' : 'text-[#64748B]'
                  }`}
                >
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function RadarDecisionMockup({ isDark }: { isDark: boolean }) {
  return (
    <div className="flex flex-1 flex-col justify-between overflow-hidden">
      <div
        className={`relative flex-1 overflow-hidden ${
          isDark ? 'bg-[#091322]' : 'bg-[#EEF3F8]'
        }`}
      >
        <svg
          viewBox="0 0 260 220"
          fill="none"
          aria-hidden="true"
          className="h-full w-full"
        >
          <rect
            x="16"
            y="54"
            width="52"
            height="42"
            rx="5"
            fill={isDark ? '#112925' : '#D5EBD9'}
          />
          <rect
            x="194"
            y="132"
            width="50"
            height="46"
            rx="5"
            fill={isDark ? '#122033' : '#E2E8F0'}
          />
          <rect
            x="22"
            y="132"
            width="46"
            height="44"
            rx="5"
            fill={isDark ? '#122033' : '#E2E8F0'}
          />
          <rect
            x="194"
            y="54"
            width="48"
            height="42"
            rx="5"
            fill={isDark ? '#122033' : '#E2E8F0'}
          />
          <path
            d="M0 44H260M0 112H260M0 184H260M76 0V220M184 0V220"
            stroke={isDark ? '#1B2F4A' : '#FFFFFF'}
            strokeWidth="6"
          />
          <path
            d="M0 78H260M0 148H260M130 0V220"
            stroke={isDark ? '#15253C' : '#DFE7F0'}
            strokeWidth="2.5"
          />
          <polygon
            points="130,60 176,86 176,138 130,164 84,138 84,86"
            fill={isDark ? '#10B981' : '#10B981'}
            fillOpacity={isDark ? '0.26' : '0.22'}
            stroke={isDark ? '#34D399' : '#059669'}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        </svg>

        <div className="absolute top-2.5 right-2 left-2 flex items-center justify-between gap-1.5">
          <div
            className={`flex min-w-0 flex-1 items-center justify-between gap-1.5 rounded-full border px-2.5 py-1 shadow-sm ${
              isDark
                ? 'border-[#334155] bg-[#0F172A]/95 text-[#F8FAFC]'
                : 'border-[#E2E8F0] bg-white/95 text-[#0F172A]'
            }`}
          >
            <span className="flex min-w-0 items-center gap-1.5">
              <ArrowLeft
                className={`h-2.5 w-2.5 shrink-0 ${
                  isDark ? 'text-[#94A3B8]' : 'text-[#64748B]'
                }`}
                aria-hidden="true"
              />
              <span className="truncate text-[9.5px] font-semibold">
                Palermo Soho
              </span>
            </span>
            <Search
              className={`h-2.5 w-2.5 shrink-0 ${
                isDark ? 'text-[#94A3B8]' : 'text-[#64748B]'
              }`}
              aria-hidden="true"
            />
          </div>

          <div
            className={`flex shrink-0 items-center gap-1 rounded-full border px-2 py-1 text-[9px] font-semibold tabular-nums shadow-sm ${
              isDark
                ? 'border-[#334155] bg-[#0F172A]/95 text-[#E2E8F0]'
                : 'border-[#E2E8F0] bg-white/95 text-[#334155]'
            }`}
          >
            <span>22°C</span>
            <Moon
              className={`h-2.5 w-2.5 ${
                isDark ? 'text-[#FBBF24]' : 'text-[#64748B]'
              }`}
              aria-hidden="true"
            />
          </div>
        </div>

        <div className="pointer-events-none absolute inset-0 flex items-center justify-center pt-5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold tabular-nums shadow-md ${
              isDark
                ? 'border-[#34D399]/60 bg-[#0F172A]/95 text-[#F8FAFC]'
                : 'border-white bg-white/95 text-[#0F172A]'
            }`}
          >
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-[#10B981]"
            />
            Da para ir · 18
          </span>
        </div>
      </div>

      <div
        className={`relative z-10 rounded-t-2xl border-t px-3 pt-2 pb-3 shadow-[0_-10px_28px_rgba(15,23,42,0.16)] ${
          isDark
            ? 'border-[#334155] bg-[#111827]'
            : 'border-[#E2E8F0] bg-white'
        }`}
      >
        <div className="mb-2 flex justify-center" aria-hidden="true">
          <span
            className={`h-1 w-8 rounded-full ${
              isDark ? 'bg-[#334155]' : 'bg-[#CBD5E1]'
            }`}
          />
        </div>

        <p
          className={`text-[10.5px] font-medium ${
            isDark ? 'text-[#CBD5E1]' : 'text-[#334155]'
          }`}
        >
          Sin incidentes recientes. 22 °C.
        </p>

        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <span
            className={`flex h-8 items-center justify-center rounded-xl text-[10.5px] font-bold shadow-xs ${
              isDark
                ? 'bg-[#F8FAFC] text-[#0F172A]'
                : 'bg-[#0F172A] text-white'
            }`}
          >
            Cómo ir
          </span>
          <span
            className={`flex h-8 items-center justify-center rounded-xl border text-[10.5px] font-semibold ${
              isDark
                ? 'border-[#334155] bg-[#0F172A] text-[#F8FAFC]'
                : 'border-[#CBD5E1] bg-white text-[#0F172A]'
            }`}
          >
            Comparar
          </span>
        </div>
      </div>
    </div>
  );
}

export function MobileFlowVisuals({ isDark }: MobileFlowVisualsProps) {
  return (
    <section
      id="pasos"
      aria-labelledby="mobile-flow-heading"
      className={`border-b transition-colors duration-200 ${
        isDark
          ? 'border-[#1F2937] bg-[#0D1424]'
          : 'border-[#E2E8F0] bg-white'
      }`}
    >
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="max-w-2xl">
          <h2
            id="mobile-flow-heading"
            className={`text-2xl font-bold tracking-[-0.02em] sm:text-3xl ${
              isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
            }`}
          >
            Así se ve en tu celular
          </h2>
          <p
            className={`mt-2 text-sm leading-relaxed sm:text-base ${
              isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
            }`}
          >
            Instalala en segundos, compartí cualquier ubicación desde WhatsApp y
            decidí antes de salir.
          </p>
        </div>

        <p
          className={`mt-6 text-xs font-medium lg:hidden ${
            isDark ? 'text-[#94A3B8]' : 'text-[#64748B]'
          }`}
        >
          Deslizá para ver los 3 pasos →
        </p>

        <div className="-mx-4 mt-3 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-3 lg:mx-0 lg:mt-8 lg:grid lg:grid-cols-3 lg:gap-7 lg:overflow-visible lg:px-0 lg:pb-0">
          <PhoneFrame
            isDark={isDark}
            stepNumber={1}
            title="Agregá a inicio (0 MB)"
            description="Instalá desde Chrome o Safari en segundos y accedé como una app nativa."
          >
            <AddToHomeMockup isDark={isDark} />
          </PhoneFrame>

          <PhoneFrame
            isDark={isDark}
            stepNumber={2}
            title="Compartí desde WhatsApp"
            description="Tocá una ubicación del chat y elegí ¿Da para ir? directo en el menú Compartir."
          >
            <WhatsAppShareMockup isDark={isDark} />
          </PhoneFrame>

          <PhoneFrame
            isDark={isDark}
            stepNumber={3}
            title="Decidí en 2 segundos"
            description="Mirá el hexágono del radar, evaluá la zona y abrí tu ruta o compará alternativas."
          >
            <RadarDecisionMockup isDark={isDark} />
          </PhoneFrame>
        </div>
      </div>
    </section>
  );
}
