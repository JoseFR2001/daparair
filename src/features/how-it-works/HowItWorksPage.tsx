'use client';

import Link from 'next/link';
import {
  Compass,
  Moon,
  Navigation,
  Share2,
  ShieldAlert,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useAppTheme } from '@/features/theme/useAppTheme';
import { AwsArchitectureDiagram } from './AwsArchitectureDiagram';
import { BrandMark } from './BrandMark';
import { HOW_IT_WORKS_STEPS } from './data';
import { GeometryComparison } from './GeometryComparison';
import { HexClusterPreview } from './HexClusterPreview';

const STEP_ICONS = [Share2, Compass, Navigation] as const;

export function HowItWorksPage() {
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
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className={`inline-flex items-center gap-2.5 rounded-lg transition hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 ${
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

          <nav aria-label="Navegación principal" className="flex items-center gap-2.5 sm:gap-4">
            <a
              href="#pasos"
              className={`hidden text-sm font-semibold transition sm:inline ${
                isDark
                  ? 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Cómo se usa
            </a>
            <a
              href="#arquitectura"
              className={`hidden text-sm font-semibold transition sm:inline ${
                isDark
                  ? 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Arquitectura AWS
            </a>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              aria-pressed={isDark}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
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
              className={`inline-flex h-10 items-center justify-center rounded-full px-4 text-sm font-semibold text-white shadow-xs transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
                isDark
                  ? 'bg-[#3B82F6] hover:bg-[#2563EB] focus-visible:outline-[#3B82F6]'
                  : 'bg-[#1D4ED8] hover:bg-[#1E40AF] focus-visible:outline-[#1D4ED8]'
              }`}
            >
              Probar el mapa
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section
          aria-labelledby="hero-heading"
          className={`relative overflow-hidden border-b transition-colors duration-200 ${
            isDark
              ? 'border-[#1F2937] bg-[radial-gradient(circle_at_15%_15%,#111827_0%,#090E1A_65%,#050810_100%)]'
              : 'border-[#E2E8F0] bg-[radial-gradient(circle_at_15%_15%,#FFFFFF_0%,#F7F8FA_65%,#EEF2F7_100%)]'
          }`}
        >
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 bg-[size:44px_44px] ${
              isDark
                ? 'bg-[linear-gradient(rgba(248,250,252,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(248,250,252,0.04)_1px,transparent_1px)]'
                : 'bg-[linear-gradient(rgba(15,23,42,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(15,23,42,0.03)_1px,transparent_1px)]'
            }`}
          />

          <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-8 lg:py-20">
            <div className="lg:col-span-7">
              <div
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${
                  isDark
                    ? 'border-[#334155] bg-[#111827] text-[#CBD5E1]'
                    : 'border-[#CBD5E1] bg-white text-[#334155]'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    isDark ? 'bg-[#34D399]' : 'bg-[#0F766E]'
                  }`}
                />
                <span>Atlas situacional urbano y climático</span>
              </div>

              <h1
                id="hero-heading"
                className={`mt-5 max-w-[16ch] text-4xl font-extrabold tracking-[-0.03em] sm:text-5xl lg:text-[3.35rem] lg:leading-[1.06] ${
                  isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                }`}
              >
                Sabé cómo está la zona antes de salir
              </h1>

              <p
                className={`mt-5 max-w-[54ch] text-base leading-relaxed sm:text-lg ${
                  isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
                }`}
              >
                Pensado para repartidores, choferes de Uber o DiDi y personas que compran por Facebook Marketplace: revisás clima, noticias locales y reportes anónimos del barrio en segundos.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/"
                  className={`inline-flex h-12 items-center justify-center rounded-xl px-6 text-sm font-bold text-white transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
                    isDark
                      ? 'bg-[#3B82F6] shadow-[0_8px_20px_rgba(59,130,246,0.28)] hover:bg-[#2563EB] focus-visible:outline-[#3B82F6]'
                      : 'bg-[#1D4ED8] shadow-[0_8px_20px_rgba(29,78,216,0.22)] hover:bg-[#1E40AF] focus-visible:outline-[#1D4ED8]'
                  }`}
                >
                  Abrir el radar
                </Link>
                <a
                  href="#arquitectura"
                  className={`inline-flex h-12 items-center justify-center rounded-xl border px-5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
                    isDark
                      ? 'border-[#334155] bg-[#111827] text-[#F8FAFC] hover:border-[#475569] hover:bg-[#1E293B] focus-visible:outline-[#3B82F6]'
                      : 'border-[#CBD5E1] bg-white text-[#0F172A] hover:border-[#94A3B8] hover:bg-[#F8FAFC] focus-visible:outline-[#1D4ED8]'
                  }`}
                >
                  Ver arquitectura AWS
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <HexClusterPreview isDark={isDark} />
            </div>
          </div>
        </section>

        <section
          id="pasos"
          aria-labelledby="steps-heading"
          className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
        >
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-4 lg:sticky lg:top-24 lg:self-start">
              <h2
                id="steps-heading"
                className={`text-2xl font-extrabold tracking-[-0.025em] sm:text-3xl ${
                  isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                }`}
              >
                Tres pasos para decidir con datos reales
              </h2>
              <p
                className={`mt-3 text-sm leading-relaxed sm:text-base ${
                  isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
                }`}
              >
                Sin registrarte ni perder tiempo buscando en cinco pestañas. Entrás con un enlace o una dirección y salís con la ruta lista.
              </p>
            </div>

            <ol className="relative space-y-6 lg:col-span-8">
              {HOW_IT_WORKS_STEPS.map((step, index) => {
                const Icon = STEP_ICONS[index];
                const isLast = index === HOW_IT_WORKS_STEPS.length - 1;

                return (
                  <li key={step.number} className="relative flex gap-4 sm:gap-6">
                    <div className="flex flex-col items-center">
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border text-sm font-extrabold ${
                          isDark
                            ? 'border-[#1D4ED8]/60 bg-[#1E3A8A]/40 text-[#60A5FA]'
                            : 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]'
                        }`}
                      >
                        {step.number}
                      </span>
                      {!isLast ? (
                        <span
                          aria-hidden="true"
                          className={`mt-2 h-full w-px ${
                            isDark ? 'bg-[#334155]' : 'bg-[#CBD5E1]'
                          }`}
                        />
                      ) : null}
                    </div>

                    <div
                      className={`flex-1 rounded-2xl border p-5 transition-colors duration-200 sm:p-6 ${
                        isDark
                          ? 'border-[#1F2937] bg-[#111827] shadow-[0_6px_20px_rgba(0,0,0,0.28)]'
                          : 'border-[#E2E8F0] bg-white shadow-[0_6px_20px_rgba(15,23,42,0.03)]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <h3
                          className={`text-lg font-bold tracking-[-0.015em] ${
                            isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                          }`}
                        >
                          {step.title}
                        </h3>
                        <Icon
                          className={`h-5 w-5 shrink-0 ${
                            isDark ? 'text-[#3B82F6]' : 'text-[#1D4ED8]'
                          }`}
                          aria-hidden="true"
                        />
                      </div>

                      <p
                        className={`mt-2.5 text-sm leading-relaxed ${
                          isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
                        }`}
                      >
                        {step.description}
                      </p>

                      <span
                        className={`mt-3.5 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                          isDark
                            ? 'border-[#334155] bg-[#1E293B] text-[#CBD5E1]'
                            : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isDark ? 'bg-[#34D399]' : 'bg-[#0F766E]'
                          }`}
                        />
                        <span>{step.highlight}</span>
                      </span>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        <section
          id="arquitectura"
          aria-labelledby="architecture-heading"
          className={`border-y transition-colors duration-200 ${
            isDark
              ? 'border-[#1F2937] bg-[#0B1120]'
              : 'border-[#E2E8F0] bg-white'
          }`}
        >
          <div className="mx-auto max-w-6xl space-y-12 px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-7">
                <h2
                  id="architecture-heading"
                  className={`text-balance text-2xl font-extrabold tracking-[-0.025em] sm:text-3xl ${
                    isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                  }`}
                >
                  Por qué hexágonos H3 y arquitectura pre-indexada en AWS
                </h2>
                <p
                  className={`mt-3 max-w-[62ch] text-sm leading-relaxed sm:text-base ${
                    isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
                  }`}
                >
                  Pre-indexamos cada celda H3 en Amazon DynamoDB para servir lecturas en menos de 100 ms; Amazon Bedrock corre únicamente en la ingesta y al moderar reportes nuevos.
                </p>
              </div>

              <div
                className={`rounded-xl border p-4 lg:col-span-5 ${
                  isDark
                    ? 'border-[#1F2937] bg-[#111827]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC]'
                }`}
              >
                <div className="flex items-start gap-3">
                  <Sparkles
                    className={`mt-0.5 h-5 w-5 shrink-0 ${
                      isDark ? 'text-[#3B82F6]' : 'text-[#1D4ED8]'
                    }`}
                    aria-hidden="true"
                  />
                  <div
                    className={`text-xs leading-relaxed ${
                      isDark ? 'text-[#94A3B8]' : 'text-[#334155]'
                    }`}
                  >
                    <p
                      className={`font-bold ${
                        isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                      }`}
                    >
                      Privacidad y resolución uniforme
                    </p>
                    <p className="mt-1">
                      Cada hexágono H3 nivel 8 cubre ~0,7 km² y todo reporte ciudadano se anonimiza bajo la Ley 25.326 antes de persistirse.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <GeometryComparison isDark={isDark} />

            <AwsArchitectureDiagram isDark={isDark} />
          </div>
        </section>

        <section
          aria-labelledby="cta-heading"
          className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20"
        >
          <div
            className={`relative overflow-hidden rounded-3xl border px-6 py-10 text-white sm:px-10 sm:py-12 ${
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
                <h2
                  id="cta-heading"
                  className="text-balance text-2xl font-extrabold tracking-[-0.025em] text-white sm:text-3xl"
                >
                  Probalo ahora en cualquier ciudad del mundo
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
                  Pegá un link de Google Maps, escribí una dirección o explorá directamente sobre el globo interactivo.
                </p>
              </div>

              <Link
                href="/"
                className="inline-flex h-12 shrink-0 items-center justify-center rounded-xl bg-white px-6 text-sm font-bold text-[#0F172A] transition hover:bg-[#F1F5F9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Abrir ¿Da para ir?
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer
        className={`border-t transition-colors duration-200 ${
          isDark
            ? 'border-[#1F2937] bg-[#090E1A]'
            : 'border-[#E2E8F0] bg-white'
        }`}
      >
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <BrandMark className="h-7 w-7" isDark={isDark} />
            <span
              className={`text-sm font-bold ${
                isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
              }`}
            >
              ¿Da para ir?
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link
              href="/terminos"
              className={`inline-flex min-h-[44px] items-center text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
                isDark
                  ? 'text-[#CBD5E1] hover:text-[#60A5FA] focus-visible:outline-[#3B82F6]'
                  : 'text-[#334155] hover:text-[#1D4ED8] focus-visible:outline-[#1D4ED8]'
              }`}
            >
              Términos y privacidad
            </Link>

            <p
              className={`flex items-center gap-2 text-xs font-medium ${
                isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
              }`}
            >
              <ShieldAlert
                className={`h-4 w-4 shrink-0 ${
                  isDark ? 'text-[#FBBF24]' : 'text-[#B45309]'
                }`}
                aria-hidden="true"
              />
              <span>Info orientativa. Ante emergencias, llamá al 911.</span>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
