import Link from 'next/link';
import {
  Compass,
  Navigation,
  Share2,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { AwsArchitectureDiagram } from './AwsArchitectureDiagram';
import { BrandMark } from './BrandMark';
import { HOW_IT_WORKS_STEPS } from './data';
import { GeometryComparison } from './GeometryComparison';
import { HexClusterPreview } from './HexClusterPreview';

const STEP_ICONS = [Share2, Compass, Navigation] as const;

export function HowItWorksPage() {
  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#0F172A]">
      <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 rounded-lg text-[#0F172A] transition hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
          >
            <BrandMark className="h-8 w-8" />
            <span className="text-base font-extrabold tracking-[-0.02em]">
              ¿Da para ir?
            </span>
          </Link>

          <nav aria-label="Navegación principal" className="flex items-center gap-3 sm:gap-5">
            <a
              href="#pasos"
              className="hidden text-sm font-semibold text-[#475569] transition hover:text-[#0F172A] sm:inline"
            >
              Cómo se usa
            </a>
            <a
              href="#arquitectura"
              className="hidden text-sm font-semibold text-[#475569] transition hover:text-[#0F172A] sm:inline"
            >
              Arquitectura AWS
            </a>
            <Link
              href="/"
              className="inline-flex h-10 items-center justify-center rounded-full bg-[#1D4ED8] px-4 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1E40AF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
            >
              Probar el mapa
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section
          aria-labelledby="hero-heading"
          className="relative overflow-hidden border-b border-[#E2E8F0] bg-[radial-gradient(circle_at_15%_15%,#FFFFFF_0%,#F7F8FA_65%,#EEF2F7_100%)]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(15,23,42,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(15,23,42,0.03)_1px,transparent_1px)] bg-[size:44px_44px]"
          />

          <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-8 lg:py-20">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#CBD5E1] bg-white px-3 py-1 text-xs font-semibold text-[#334155]">
                <span className="h-2 w-2 rounded-full bg-[#0F766E]" />
                <span>Atlas situacional urbano y climático</span>
              </div>

              <h1
                id="hero-heading"
                className="mt-5 max-w-[16ch] text-4xl font-extrabold tracking-[-0.03em] text-[#0F172A] sm:text-5xl lg:text-[3.35rem] lg:leading-[1.06]"
              >
                Sabé cómo está la zona antes de salir
              </h1>

              <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-[#475569] sm:text-lg">
                Pensado para repartidores, choferes de Uber o DiDi y personas que compran por Facebook Marketplace: revisás clima, noticias locales y reportes anónimos del barrio en segundos.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/"
                  className="inline-flex h-12 items-center justify-center rounded-xl bg-[#1D4ED8] px-6 text-sm font-bold text-white shadow-[0_8px_20px_rgba(29,78,216,0.22)] transition hover:bg-[#1E40AF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
                >
                  Abrir el radar
                </Link>
                <a
                  href="#arquitectura"
                  className="inline-flex h-12 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-5 text-sm font-semibold text-[#0F172A] transition hover:border-[#94A3B8] hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
                >
                  Ver arquitectura AWS
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <HexClusterPreview />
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
                className="text-2xl font-extrabold tracking-[-0.025em] text-[#0F172A] sm:text-3xl"
              >
                Tres pasos para decidir con datos reales
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#475569] sm:text-base">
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
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] text-sm font-extrabold text-[#1D4ED8]">
                        {step.number}
                      </span>
                      {!isLast ? (
                        <span
                          aria-hidden="true"
                          className="mt-2 h-full w-px bg-[#CBD5E1]"
                        />
                      ) : null}
                    </div>

                    <div className="flex-1 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_6px_20px_rgba(15,23,42,0.03)] sm:p-6">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-lg font-bold tracking-[-0.015em] text-[#0F172A]">
                          {step.title}
                        </h3>
                        <Icon
                          className="h-5 w-5 shrink-0 text-[#1D4ED8]"
                          aria-hidden="true"
                        />
                      </div>

                      <p className="mt-2.5 text-sm leading-relaxed text-[#475569]">
                        {step.description}
                      </p>

                      <span className="mt-3.5 inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-[#334155]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#0F766E]" />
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
          className="border-y border-[#E2E8F0] bg-white"
        >
          <div className="mx-auto max-w-6xl space-y-12 px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-7">
                <h2
                  id="architecture-heading"
                  className="text-balance text-2xl font-extrabold tracking-[-0.025em] text-[#0F172A] sm:text-3xl"
                >
                  Por qué hexágonos H3 y arquitectura pre-indexada en AWS
                </h2>
                <p className="mt-3 max-w-[62ch] text-sm leading-relaxed text-[#475569] sm:text-base">
                  Pre-indexamos cada celda H3 en Amazon DynamoDB para servir lecturas en menos de 100 ms; Amazon Bedrock corre únicamente en la ingesta y al moderar reportes nuevos.
                </p>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 lg:col-span-5">
                <div className="flex items-start gap-3">
                  <Sparkles
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#1D4ED8]"
                    aria-hidden="true"
                  />
                  <div className="text-xs leading-relaxed text-[#334155]">
                    <p className="font-bold text-[#0F172A]">
                      Privacidad y resolución uniforme
                    </p>
                    <p className="mt-1">
                      Cada hexágono H3 nivel 8 cubre ~0,7 km² y todo reporte ciudadano se anonimiza bajo la Ley 25.326 antes de persistirse.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <GeometryComparison />

            <AwsArchitectureDiagram />
          </div>
        </section>

        <section
          aria-labelledby="cta-heading"
          className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20"
        >
          <div className="relative overflow-hidden rounded-3xl border border-[#1E293B] bg-[#0F172A] px-6 py-10 text-white shadow-[0_20px_50px_rgba(15,23,42,0.16)] sm:px-10 sm:py-12">
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-1.5 bg-[linear-gradient(90deg,#0F766E_0%,#1D4ED8_55%,#B45309_100%)]"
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

      <footer className="border-t border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <BrandMark className="h-7 w-7" />
            <span className="text-sm font-bold text-[#0F172A]">
              ¿Da para ir?
            </span>
          </div>

          <p className="flex items-center gap-2 text-xs font-medium text-[#475569]">
            <ShieldAlert
              className="h-4 w-4 shrink-0 text-[#B45309]"
              aria-hidden="true"
            />
            <span>Info orientativa. Ante emergencias, llamá al 911.</span>
          </p>
        </div>
      </footer>
    </div>
  );
}
