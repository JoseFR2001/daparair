'use client';

import Link from 'next/link';
import {
  Clock,
  CloudSun,
  FileWarning,
  Hexagon,
  Lock,
  Moon,
  Newspaper,
  Scale,
  ShieldAlert,
  Sun,
  Users,
} from 'lucide-react';
import { BrandMark } from '@/features/how-it-works/BrandMark';
import { useAppTheme } from '@/features/theme/useAppTheme';

const VERDICT_LEGEND = [
  {
    id: 'low',
    label: 'Da para ir',
    meaning: 'Sin alertas públicas recientes',
    dotClassLight: 'bg-[#0F766E]',
    dotClassDark: 'bg-[#34D399]',
    badgeLight: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]',
    badgeDark: 'border-[#065F46] bg-[#064E3B]/45 text-[#6EE7B7]',
  },
  {
    id: 'moderate',
    label: 'Ir con cuidado',
    meaning: 'Alertas o antecedentes recientes en la zona',
    dotClassLight: 'bg-[#B45309]',
    dotClassDark: 'bg-[#FBBF24]',
    badgeLight: 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]',
    badgeDark: 'border-[#92400E] bg-[#78350F]/45 text-[#FDE68A]',
  },
  {
    id: 'high',
    label: 'Mejor evitar',
    meaning: 'Incidentes graves o alerta climática activa',
    dotClassLight: 'bg-[#BE123C]',
    dotClassDark: 'bg-[#FB7185]',
    badgeLight: 'border-[#FECDD3] bg-[#FFF1F2] text-[#9F1239]',
    badgeDark: 'border-[#9F1239] bg-[#881337]/45 text-[#FDA4AF]',
  },
] as const;

const RADAR_SOURCES = [
  {
    id: 'weather',
    title: 'Clima en tiempo real (Open-Meteo)',
    description:
      'Temperatura, lluvia, viento, calor extremo y niebla densa evaluados en vivo para la coordenada consultada.',
    icon: CloudSun,
  },
  {
    id: 'news',
    title: 'Prensa pública local (30 días / 72 horas)',
    description:
      'Noticias públicas locales con ventana máxima de 30 días y decaimiento temporal. Los eventos efímeros —como piquetes, cortes de calle o tormentas— caducan automáticamente a las 72 horas.',
    icon: Newspaper,
  },
  {
    id: 'community',
    title: 'Reportes comunitarios anónimos',
    description:
      'Avisos recientes de personas que circularon por la zona, filtrados y anonimizados antes de impactar el puntaje.',
    icon: Users,
  },
] as const;

const PRIVACY_PILLARS = [
  {
    id: 'no-account',
    title: 'Sin registro ni cuentas personales',
    description:
      'Podés consultar cualquier ubicación sin crear usuarios, contraseñas ni perfiles.',
  },
  {
    id: 'no-gps',
    title: 'Sin rastreo GPS persistente',
    description:
      'No guardamos recorridos ni historial personal de dónde estuviste. Las consultas se indexan solo por celda geográfica agregada.',
  },
  {
    id: 'pii-redaction',
    title: 'Anonimización automática (Ley 25.326)',
    description:
      'Antes de persistir cualquier reporte en Amazon DynamoDB se eliminan nombres propios, patentes, DNI, teléfonos y alturas catastrales exactas.',
  },
] as const;

export function TermsPage() {
  const { isDark, toggleTheme } = useAppTheme();

  return (
    <div
      data-theme={isDark ? 'dark' : 'light'}
      className={`min-h-screen transition-colors duration-200 ${
        isDark
          ? 'bg-[#090E1A] text-[#F8FAFC]'
          : 'bg-[#F7F8FA] text-[#0F172A]'
      }`}
    >
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors duration-200 ${
          isDark
            ? 'border-[#1F2937] bg-[#090E1A]/90'
            : 'border-[#E2E8F0] bg-white/90'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className={`inline-flex min-h-[44px] items-center gap-2.5 rounded-lg px-1 transition hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 ${
              isDark
                ? 'text-[#F8FAFC] focus-visible:outline-[#3B82F6]'
                : 'text-[#0F172A] focus-visible:outline-[#1D4ED8]'
            }`}
          >
            <BrandMark className="h-8 w-8" isDark={isDark} />
            <span className="text-base font-extrabold tracking-[-0.02em]">
              ¿Da para ir?
            </span>
          </Link>

          <nav
            aria-label="Navegación principal"
            className="flex items-center gap-2.5 sm:gap-3"
          >
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
              }
              aria-pressed={isDark}
              className={`inline-flex h-11 w-11 items-center justify-center rounded-full border transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
                isDark
                  ? 'border-[#334155] bg-[#111827] text-[#FBBF24] hover:border-[#475569] hover:bg-[#1E293B] focus-visible:outline-[#3B82F6]'
                  : 'border-[#CBD5E1] bg-white text-[#334155] hover:border-[#94A3B8] hover:bg-[#F8FAFC] focus-visible:outline-[#1D4ED8]'
              }`}
            >
              {isDark ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <Link
              href="/"
              className={`inline-flex min-h-[44px] items-center justify-center rounded-full px-4 text-sm font-semibold text-white shadow-xs transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
                isDark
                  ? 'bg-[#3B82F6] hover:bg-[#2563EB] focus-visible:outline-[#3B82F6]'
                  : 'bg-[#1D4ED8] hover:bg-[#1E40AF] focus-visible:outline-[#1D4ED8]'
              }`}
            >
              Abrir el mapa
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section
          className={`border-b transition-colors duration-200 ${
            isDark
              ? 'border-[#1F2937] bg-[radial-gradient(circle_at_15%_15%,#111827_0%,#090E1A_65%,#050810_100%)]'
              : 'border-[#E2E8F0] bg-[radial-gradient(circle_at_15%_15%,#FFFFFF_0%,#F7F8FA_65%,#EEF2F7_100%)]'
          }`}
        >
          <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
            <div
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${
                isDark
                  ? 'border-[#334155] bg-[#111827] text-[#CBD5E1]'
                  : 'border-[#CBD5E1] bg-white text-[#334155]'
              }`}
            >
              <Scale
                className={`h-3.5 w-3.5 ${
                  isDark ? 'text-[#60A5FA]' : 'text-[#1D4ED8]'
                }`}
                aria-hidden="true"
              />
              <span>Transparencia, alcance y privacidad</span>
            </div>

            <h1
              className={`mt-4 max-w-[22ch] text-3xl font-extrabold tracking-[-0.03em] sm:text-5xl sm:leading-[1.08] ${
                isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
              }`}
            >
              Términos de uso y privacidad
            </h1>

            <p
              className={`mt-4 max-w-[62ch] text-base leading-relaxed sm:text-lg ${
                isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
              }`}
            >
              ¿Da para ir? reúne señales públicas recientes para ayudarte a
              decidir antes de salir. Acá explicamos con claridad qué cubre el
              semáforo, cómo vence la información y cómo protegemos tus datos.
            </p>
          </div>
        </section>

        <div className="mx-auto max-w-5xl space-y-10 px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <section
            id="naturaleza-orientativa"
            className={`rounded-2xl border p-6 transition-colors duration-200 sm:p-8 ${
              isDark
                ? 'border-[#1F2937] bg-[#111827]'
                : 'border-[#E2E8F0] bg-white shadow-[0_8px_28px_rgba(15,23,42,0.04)]'
            }`}
          >
            <div className="flex items-start gap-3">
              <FileWarning
                className={`mt-0.5 h-6 w-6 shrink-0 ${
                  isDark ? 'text-[#FBBF24]' : 'text-[#B45309]'
                }`}
                aria-hidden="true"
              />
              <div>
                <h2
                  className={`text-xl font-extrabold tracking-[-0.02em] sm:text-2xl ${
                    isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                  }`}
                >
                  Naturaleza orientativa y limitación de responsabilidad
                </h2>
                <p
                  className={`mt-3 text-sm leading-relaxed sm:text-base ${
                    isDark ? 'text-[#CBD5E1]' : 'text-[#334155]'
                  }`}
                >
                  El semáforo de ¿Da para ir? resume señales públicas recientes
                  para ofrecer contexto rápido antes de desplazarte.{' '}
                  <strong
                    className={
                      isDark
                        ? 'font-semibold text-[#F8FAFC]'
                        : 'font-semibold text-[#0F172A]'
                    }
                  >
                    No es una fuente oficial de verdad, no garantiza ausencia de
                    riesgo ni seguridad absoluta
                  </strong>{' '}
                  y nunca reemplaza tu propio criterio ni la atención de los
                  servicios de emergencia.
                </p>
              </div>
            </div>

            <ul className="mt-6 grid gap-3 sm:grid-cols-3">
              {VERDICT_LEGEND.map((item) => (
                <li
                  key={item.id}
                  className={`rounded-xl border p-4 ${
                    isDark
                      ? 'border-[#1F2937] bg-[#090E1A]'
                      : 'border-[#E2E8F0] bg-[#F8FAFC]'
                  }`}
                >
                  <span
                    className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-bold ${
                      isDark ? item.badgeDark : item.badgeLight
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`h-2 w-2 rounded-full ${
                        isDark ? item.dotClassDark : item.dotClassLight
                      }`}
                    />
                    <span>{item.label}</span>
                  </span>
                  <p
                    className={`mt-2.5 text-sm leading-relaxed ${
                      isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
                    }`}
                  >
                    {item.meaning}
                  </p>
                </li>
              ))}
            </ul>

            <div
              className={`mt-6 flex items-start gap-3 rounded-xl border p-4 ${
                isDark
                  ? 'border-[#92400E]/60 bg-[#78350F]/25 text-[#FDE68A]'
                  : 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]'
              }`}
            >
              <ShieldAlert
                className="mt-0.5 h-5 w-5 shrink-0"
                aria-hidden="true"
              />
              <p className="text-sm leading-relaxed font-medium">
                Ante cualquier situación de peligro o emergencia real, comunicate
                de inmediato con el <strong>911</strong> o con las autoridades
                locales.
              </p>
            </div>
          </section>

          <section
            id="frescura-de-datos"
            className={`rounded-2xl border p-6 transition-colors duration-200 sm:p-8 ${
              isDark
                ? 'border-[#1F2937] bg-[#111827]'
                : 'border-[#E2E8F0] bg-white shadow-[0_8px_28px_rgba(15,23,42,0.04)]'
            }`}
          >
            <div className="flex items-start gap-3">
              <Clock
                className={`mt-0.5 h-6 w-6 shrink-0 ${
                  isDark ? 'text-[#60A5FA]' : 'text-[#1D4ED8]'
                }`}
                aria-hidden="true"
              />
              <div>
                <h2
                  className={`text-xl font-extrabold tracking-[-0.02em] sm:text-2xl ${
                    isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                  }`}
                >
                  Cómo funciona el radar y frescura de datos
                </h2>
                <p
                  className={`mt-3 text-sm leading-relaxed sm:text-base ${
                    isDark ? 'text-[#CBD5E1]' : 'text-[#334155]'
                  }`}
                >
                  Combinamos tres fuentes abiertas y las ponderamos según su
                  antigüedad para evitar alertas vencidas o titulares viejos que
                  distorsionen el estado actual del lugar.
                </p>
              </div>
            </div>

            <ul className="mt-6 grid gap-4 md:grid-cols-3">
              {RADAR_SOURCES.map((source) => {
                const Icon = source.icon;
                return (
                  <li
                    key={source.id}
                    className={`rounded-xl border p-4 ${
                      isDark
                        ? 'border-[#1F2937] bg-[#090E1A]'
                        : 'border-[#E2E8F0] bg-[#F8FAFC]'
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 ${
                        isDark ? 'text-[#60A5FA]' : 'text-[#1D4ED8]'
                      }`}
                      aria-hidden="true"
                    />
                    <h3
                      className={`mt-3 text-base font-bold ${
                        isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                      }`}
                    >
                      {source.title}
                    </h3>
                    <p
                      className={`mt-2 text-sm leading-relaxed ${
                        isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
                      }`}
                    >
                      {source.description}
                    </p>
                  </li>
                );
              })}
            </ul>

            <div
              className={`mt-6 flex items-start gap-3 rounded-xl border p-4 ${
                isDark
                  ? 'border-[#1F2937] bg-[#090E1A]'
                  : 'border-[#E2E8F0] bg-[#F8FAFC]'
              }`}
            >
              <Hexagon
                className={`mt-0.5 h-5 w-5 shrink-0 ${
                  isDark ? 'text-[#34D399]' : 'text-[#0F766E]'
                }`}
                aria-hidden="true"
              />
              <p
                className={`text-sm leading-relaxed ${
                  isDark ? 'text-[#CBD5E1]' : 'text-[#334155]'
                }`}
              >
                <strong
                  className={
                    isDark
                      ? 'font-semibold text-[#F8FAFC]'
                      : 'font-semibold text-[#0F172A]'
                  }
                >
                  Índice hexagonal H3 (~0,7 km²):
                </strong>{' '}
                cada análisis se agrupa en celdas H3 de resolución 8 para
                mantener precisión barrial sin exponer domicilios puntuales y
                permitir comparaciones rápidas entre sectores vecinos.
              </p>
            </div>
          </section>

          <section
            id="privacidad-ley-25326"
            className={`rounded-2xl border p-6 transition-colors duration-200 sm:p-8 ${
              isDark
                ? 'border-[#1F2937] bg-[#111827]'
                : 'border-[#E2E8F0] bg-white shadow-[0_8px_28px_rgba(15,23,42,0.04)]'
            }`}
          >
            <div className="flex items-start gap-3">
              <Lock
                className={`mt-0.5 h-6 w-6 shrink-0 ${
                  isDark ? 'text-[#34D399]' : 'text-[#0F766E]'
                }`}
                aria-hidden="true"
              />
              <div>
                <h2
                  className={`text-xl font-extrabold tracking-[-0.02em] sm:text-2xl ${
                    isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                  }`}
                >
                  Privacidad y Ley 25.326 (Argentina)
                </h2>
                <p
                  className={`mt-3 text-sm leading-relaxed sm:text-base ${
                    isDark ? 'text-[#CBD5E1]' : 'text-[#334155]'
                  }`}
                >
                  Diseñamos el sistema bajo el principio de minimización de
                  datos y anonimización previa, en cumplimiento con la{' '}
                  <strong
                    className={
                      isDark
                        ? 'font-semibold text-[#F8FAFC]'
                        : 'font-semibold text-[#0F172A]'
                    }
                  >
                    Ley 25.326 de Protección de Datos Personales
                  </strong>{' '}
                  de la República Argentina.
                </p>
              </div>
            </div>

            <ul className="mt-6 grid gap-4 md:grid-cols-3">
              {PRIVACY_PILLARS.map((pillar) => (
                <li
                  key={pillar.id}
                  className={`rounded-xl border p-4 ${
                    isDark
                      ? 'border-[#1F2937] bg-[#090E1A]'
                      : 'border-[#E2E8F0] bg-[#F8FAFC]'
                  }`}
                >
                  <h3
                    className={`text-base font-bold ${
                      isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                    }`}
                  >
                    {pillar.title}
                  </h3>
                  <p
                    className={`mt-2 text-sm leading-relaxed ${
                      isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
                    }`}
                  >
                    {pillar.description}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <section
            className={`relative overflow-hidden rounded-3xl border px-6 py-8 text-white sm:px-10 sm:py-10 ${
              isDark
                ? 'border-[#334155] bg-[#111827] shadow-[0_20px_50px_rgba(0,0,0,0.45)]'
                : 'border-[#1E293B] bg-[#0F172A] shadow-[0_20px_50px_rgba(15,23,42,0.16)]'
            }`}
          >
            <div
              aria-hidden="true"
              className={`absolute inset-x-0 top-0 h-1.5 ${
                isDark
                  ? 'bg-[linear-gradient(90deg,#34D399_0%,#3B82F6_55%,#FBBF24_100%)]'
                  : 'bg-[linear-gradient(90deg,#0F766E_0%,#1D4ED8_55%,#B45309_100%)]'
              }`}
            />
            <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-xl">
                <h2 className="text-xl font-extrabold tracking-[-0.02em] text-white sm:text-2xl">
                  Volvé al radar con toda la información clara
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
                  Consultá una dirección en el mapa o conocé en detalle la
                  arquitectura serverless en AWS detrás de cada análisis.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-white px-5 text-sm font-bold text-[#0F172A] transition hover:bg-[#F1F5F9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  Abrir el mapa
                </Link>
                <Link
                  href="/como-funciona"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#475569] bg-transparent px-5 text-sm font-semibold text-white transition hover:bg-[#1E293B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  ¿Cómo funciona?
                </Link>
              </div>
            </div>
          </section>
        </div>
      </main>

      <footer
        className={`border-t py-10 transition-colors duration-200 ${
          isDark
            ? 'border-[#1F2937] bg-[#090E1A] text-[#94A3B8]'
            : 'border-[#E2E8F0] bg-white text-[#475569]'
        }`}
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="inline-flex items-center gap-2.5">
              <BrandMark className="h-7 w-7" isDark={isDark} />
              <span
                className={`text-sm font-bold ${
                  isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                }`}
              >
                ¿Da para ir?
              </span>
            </div>

            <nav
              aria-label="Enlaces del pie de página"
              className="-mx-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm md:mx-0"
            >
              <Link
                href="/"
                className={`inline-flex min-h-[44px] items-center px-2 font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  isDark
                    ? 'text-[#F8FAFC] hover:text-[#60A5FA] focus-visible:outline-[#3B82F6]'
                    : 'text-[#0F172A] hover:text-[#1D4ED8] focus-visible:outline-[#1D4ED8]'
                }`}
              >
                Abrir el mapa
              </Link>
              <Link
                href="/como-funciona"
                className={`inline-flex min-h-[44px] items-center px-2 font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  isDark
                    ? 'text-[#CBD5E1] hover:text-[#F8FAFC] focus-visible:outline-[#3B82F6]'
                    : 'text-[#475569] hover:text-[#0F172A] focus-visible:outline-[#1D4ED8]'
                }`}
              >
                ¿Cómo funciona?
              </Link>
              <Link
                href="/instalar"
                className={`inline-flex min-h-[44px] items-center px-2 font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  isDark
                    ? 'text-[#CBD5E1] hover:text-[#F8FAFC] focus-visible:outline-[#3B82F6]'
                    : 'text-[#475569] hover:text-[#0F172A] focus-visible:outline-[#1D4ED8]'
                }`}
              >
                Instalar app
              </Link>
            </nav>
          </div>

          <div
            className={`mt-6 flex flex-col items-start justify-between gap-2 border-t pt-6 text-xs sm:flex-row sm:items-center ${
              isDark
                ? 'border-[#1F2937] text-[#94A3B8]'
                : 'border-[#E2E8F0] text-[#475569]'
            }`}
          >
            <p>Info orientativa. Ante emergencias, llamá al 911.</p>
            <p className="font-medium">Ley 25.326 · Datos anónimos</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
