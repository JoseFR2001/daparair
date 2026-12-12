import type { ReactNode } from 'react';
import {
  Car,
  Compass,
  Copy,
  MapPin,
  MoreVertical,
  Navigation,
  Send,
  Share,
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

function WhatsAppShareMockup({ isDark }: { isDark: boolean }) {
  return (
    <div className="flex flex-1 flex-col justify-between">
      <div className="flex flex-col">
        <div
          className={`flex items-center gap-2 border-b px-3 py-2 ${
            isDark
              ? 'border-[#1E293B] bg-[#0F172A]'
              : 'border-[#E2E8F0] bg-[#ECFDF5]'
          }`}
        >
          <span
            aria-hidden="true"
            className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${
              isDark
                ? 'bg-[#065F46] text-[#A7F3D0]'
                : 'bg-[#047857] text-white'
            }`}
          >
            F
          </span>
          <div className="min-w-0 leading-tight">
            <p
              className={`truncate text-[11px] font-bold ${
                isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
              }`}
            >
              Fede · Salida
            </p>
            <p
              className={`text-[9px] ${
                isDark ? 'text-[#34D399]' : 'text-[#047857]'
              }`}
            >
              en línea
            </p>
          </div>
        </div>

        <div className="px-3 pt-2.5">
          <div
            className={`w-[86%] rounded-2xl rounded-tl-sm border p-1.5 shadow-xs ${
              isDark
                ? 'border-[#1E293B] bg-[#111827]'
                : 'border-[#E2E8F0] bg-white'
            }`}
          >
            <div
              className={`relative h-20 overflow-hidden rounded-xl ${
                isDark ? 'bg-[#0F1C2E]' : 'bg-[#E6F4EA]'
              }`}
            >
              <svg
                viewBox="0 0 200 84"
                fill="none"
                aria-hidden="true"
                className="h-full w-full"
              >
                <path
                  d="M0 24L200 12M0 58L200 46M48 0L60 84M132 0L120 84"
                  stroke={isDark ? '#1E3A5F' : '#CBD5E1'}
                  strokeWidth="6"
                />
                <path
                  d="M12 72L90 36L188 64"
                  stroke={isDark ? '#334155' : '#FFFFFF'}
                  strokeWidth="3.5"
                />
                <circle
                  cx="102"
                  cy="40"
                  r="14"
                  fill={isDark ? '#3B82F6' : '#1D4ED8'}
                  fillOpacity="0.22"
                />
                <circle
                  cx="102"
                  cy="40"
                  r="5.5"
                  fill={isDark ? '#3B82F6' : '#1D4ED8'}
                />
                <circle cx="102" cy="40" r="2" fill="#FFFFFF" />
              </svg>
              <span
                className={`absolute bottom-1.5 left-1.5 rounded-md px-1.5 py-0.5 text-[9px] font-semibold ${
                  isDark
                    ? 'bg-[#090E1A]/85 text-[#E2E8F0]'
                    : 'bg-white/90 text-[#0F172A]'
                }`}
              >
                Palermo Soho
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between px-1">
              <span
                className={`text-[10px] font-medium ${
                  isDark ? 'text-[#CBD5E1]' : 'text-[#334155]'
                }`}
              >
                ¿Nos vemos acá?
              </span>
              <span
                className={`text-[9px] tabular-nums ${
                  isDark ? 'text-[#64748B]' : 'text-[#94A3B8]'
                }`}
              >
                20:14
              </span>
            </div>
          </div>
        </div>
      </div>

      <div
        className={`relative z-10 rounded-t-2xl border-t px-3 pt-2.5 pb-3 shadow-[0_-10px_28px_rgba(15,23,42,0.18)] ${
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

        <div className="mt-2.5 grid grid-cols-4 gap-1.5 text-center">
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
                className={`absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full border-2 ${
                  isDark
                    ? 'border-[#111827] bg-[#34D399]'
                    : 'border-white bg-[#10B981]'
                }`}
              />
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
            { label: 'Maps', icon: MapPin },
            { label: 'Enviar', icon: Send },
            { label: 'Copiar', icon: Copy },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="flex flex-col items-center opacity-70"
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

function AddToHomeMockup({ isDark }: { isDark: boolean }) {
  return (
    <div className="flex flex-1 flex-col justify-between px-3 pt-1 pb-2.5">
      <div
        className={`flex items-center justify-between rounded-xl border px-2.5 py-1.5 ${
          isDark
            ? 'border-[#1E293B] bg-[#111827]'
            : 'border-[#E2E8F0] bg-white'
        }`}
      >
        <div className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={`h-2 w-2 rounded-full ${
              isDark ? 'bg-[#34D399]' : 'bg-[#10B981]'
            }`}
          />
          <span
            className={`text-[10px] font-medium ${
              isDark ? 'text-[#CBD5E1]' : 'text-[#334155]'
            }`}
          >
            dapara.ir
          </span>
        </div>
        <MoreVertical
          className={`h-3.5 w-3.5 ${
            isDark ? 'text-[#94A3B8]' : 'text-[#64748B]'
          }`}
          aria-hidden="true"
        />
      </div>

      <div className="my-2.5 grid grid-cols-4 gap-2.5 px-1.5">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div key={idx} className="flex flex-col items-center gap-1">
            <span
              aria-hidden="true"
              className={`h-10 w-10 rounded-2xl ${
                isDark ? 'bg-[#1E293B]/75' : 'bg-[#E2E8F0]/80'
              }`}
            />
            <span
              aria-hidden="true"
              className={`h-1.5 w-7 rounded-full ${
                isDark ? 'bg-[#1E293B]' : 'bg-[#E2E8F0]'
              }`}
            />
          </div>
        ))}
        <div className="flex flex-col items-center gap-1">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-2xl shadow-sm ring-2 ${
              isDark
                ? 'bg-[#1E293B] ring-[#3B82F6]/70'
                : 'bg-white ring-[#1D4ED8]/60'
            }`}
          >
            <BrandMark className="h-8 w-8" isDark={isDark} />
          </div>
          <span
            className={`text-[8.5px] font-bold tracking-tight ${
              isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
            }`}
          >
            ¿Da para ir?
          </span>
        </div>
      </div>

      <div className="space-y-2">
        <div
          className={`rounded-2xl border p-3 shadow-sm ${
            isDark
              ? 'border-[#334155] bg-[#111827]'
              : 'border-[#CBD5E1] bg-white'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <BrandMark className="h-9 w-9 shrink-0" isDark={isDark} />
            <div className="min-w-0">
              <p
                className={`text-xs font-bold ${
                  isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                }`}
              >
                Instalar aplicación
              </p>
              <p
                className={`text-[10px] ${
                  isDark ? 'text-[#94A3B8]' : 'text-[#64748B]'
                }`}
              >
                ¿Da para ir? · 0 MB
              </p>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-end gap-2">
            <span
              className={`px-2 py-1 text-[10px] font-semibold ${
                isDark ? 'text-[#94A3B8]' : 'text-[#64748B]'
              }`}
            >
              Ahora no
            </span>
            <span
              className={`rounded-lg px-3 py-1 text-[10px] font-bold text-white ${
                isDark ? 'bg-[#3B82F6]' : 'bg-[#1D4ED8]'
              }`}
            >
              Instalar
            </span>
          </div>
        </div>

        <div
          className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-[10px] font-medium ${
            isDark
              ? 'border-[#1E293B] bg-[#0F172A] text-[#CBD5E1]'
              : 'border-[#E2E8F0] bg-[#F1F5F9] text-[#334155]'
          }`}
        >
          <Share
            className={`h-3 w-3 shrink-0 ${
              isDark ? 'text-[#60A5FA]' : 'text-[#1D4ED8]'
            }`}
            aria-hidden="true"
          />
          <span>En Safari: &ldquo;Agregar a inicio&rdquo;</span>
        </div>
      </div>
    </div>
  );
}

function RadarDecisionMockup({ isDark }: { isDark: boolean }) {
  return (
    <div className="flex flex-1 flex-col justify-between">
      <div
        className={`relative flex-1 overflow-hidden ${
          isDark ? 'bg-[#091322]' : 'bg-[#EAF2FA]'
        }`}
      >
        <svg
          viewBox="0 0 260 190"
          fill="none"
          aria-hidden="true"
          className="h-full w-full"
        >
          <path
            d="M0 44L260 22M0 112L260 90M0 164L260 148M56 0L76 190M184 0L168 190"
            stroke={isDark ? '#16263E' : '#D5E3F2'}
            strokeWidth="5"
          />
          <polygon
            points="72,46 102,64 102,98 72,116 42,98 42,64"
            fill={isDark ? '#1E293B' : '#FFFFFF'}
            fillOpacity="0.45"
            stroke={isDark ? '#334155' : '#CBD5E1'}
            strokeWidth="1.5"
          />
          <polygon
            points="188,52 218,70 218,104 188,122 158,104 158,70"
            fill={isDark ? '#1E293B' : '#FFFFFF'}
            fillOpacity="0.45"
            stroke={isDark ? '#334155' : '#CBD5E1'}
            strokeWidth="1.5"
          />
          <polygon
            points="130,38 172,62 172,110 130,134 88,110 88,62"
            fill={isDark ? '#10B981' : '#059669'}
            fillOpacity={isDark ? '0.26' : '0.2'}
            stroke={isDark ? '#34D399' : '#047857'}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle
            cx="130"
            cy="86"
            r="7"
            fill={isDark ? '#34D399' : '#047857'}
          />
          <circle cx="130" cy="86" r="2.5" fill="#FFFFFF" />
        </svg>

        <div className="absolute top-2.5 right-2.5 left-2.5 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold tabular-nums shadow-xs ${
              isDark
                ? 'border-[#065F46] bg-[#064E3B]/90 text-[#34D399]'
                : 'border-[#A7F3D0] bg-[#ECFDF5]/95 text-[#047857]'
            }`}
          >
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-current"
            />
            Da para ir · 18
          </span>
          <span
            className={`rounded-full px-2 py-1 text-[9.5px] font-semibold tabular-nums ${
              isDark
                ? 'bg-[#0F172A]/85 text-[#CBD5E1]'
                : 'bg-white/90 text-[#334155]'
            }`}
          >
            22°C
          </span>
        </div>
      </div>

      <div
        className={`relative z-10 rounded-t-2xl border-t px-3 pt-2.5 pb-3 shadow-[0_-10px_28px_rgba(15,23,42,0.16)] ${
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

        <div className="flex items-center justify-between">
          <div>
            <p
              className={`text-[11px] font-bold ${
                isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
              }`}
            >
              Palermo Soho
            </p>
            <p
              className={`text-[9.5px] ${
                isDark ? 'text-[#94A3B8]' : 'text-[#64748B]'
              }`}
            >
              Sin alertas activas · Tránsito fluido
            </p>
          </div>
        </div>

        <p
          className={`mt-2.5 text-[9.5px] font-bold tracking-wider uppercase ${
            isDark ? 'text-[#94A3B8]' : 'text-[#64748B]'
          }`}
        >
          Cómo ir
        </p>

        <div className="mt-1.5 grid grid-cols-3 gap-1.5">
          {[
            { label: 'Google Maps', icon: Navigation },
            { label: 'Uber', icon: Car },
            { label: 'Waze', icon: Compass },
          ].map((provider) => {
            const Icon = provider.icon;
            return (
              <div
                key={provider.label}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-1 py-2 text-center ${
                  isDark
                    ? 'border-[#1E293B] bg-[#0F172A] text-[#E2E8F0]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A]'
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 ${
                    isDark ? 'text-[#60A5FA]' : 'text-[#1D4ED8]'
                  }`}
                  aria-hidden="true"
                />
                <span className="text-[9px] leading-none font-semibold">
                  {provider.label}
                </span>
              </div>
            );
          })}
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

        <div className="-mx-4 mt-8 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-3 lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-7 lg:overflow-visible lg:px-0 lg:pb-0">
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
            description="Mirá el hexágono del radar y abrí la ruta directo en Google Maps, Uber o Waze."
          >
            <RadarDecisionMockup isDark={isDark} />
          </PhoneFrame>
        </div>
      </div>
    </section>
  );
}
