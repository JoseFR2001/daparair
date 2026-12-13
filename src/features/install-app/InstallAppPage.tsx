'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  CheckCircle2,
  Download,
  Moon,
  PlusSquare,
  Share,
  Sun,
} from 'lucide-react';
import { BrandMark } from '@/features/how-it-works/BrandMark';
import { useAppTheme } from '@/features/theme/useAppTheme';
import { MobileFlowVisuals } from './MobileFlowVisuals';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt: () => Promise<void>;
}

type InstallStatus = 'idle' | 'prompt-ready' | 'installing' | 'installed';
type PlatformTab = 'android' | 'iphone';

const FLOATING_STATS = [
  {
    id: 'size',
    value: '0 MB',
    label: 'sin APK ni tiendas',
  },
  {
    id: 'whatsapp',
    value: '1 toque',
    label: 'desde WhatsApp',
  },
  {
    id: 'speed',
    value: '15 seg',
    label: 'de instalación',
  },
  {
    id: 'freshness',
    value: '100%',
    label: 'siempre actualizada',
  },
] as const;

export function InstallAppPage() {
  const { isDark, toggleTheme } = useAppTheme();
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installStatus, setInstallStatus] = useState<InstallStatus>('idle');
  const [selectedPlatform, setSelectedPlatform] =
    useState<PlatformTab>('android');

  useEffect(() => {
    const isStandalone =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(display-mode: standalone)').matches;

    if (isStandalone) {
      const timerId = window.setTimeout(() => {
        setInstallStatus('installed');
      }, 0);
      return () => {
        window.clearTimeout(timerId);
      };
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
      setInstallStatus('prompt-ready');
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setInstallStatus('installed');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt,
      );
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) {
      return;
    }

    setInstallStatus('installing');
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setInstallStatus('installed');
      } else {
        setInstallStatus('prompt-ready');
      }
    } catch {
      setInstallStatus('idle');
    } finally {
      setDeferredPrompt(null);
    }
  };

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
              Abrir el mapa
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section
          aria-labelledby="install-hero-heading"
          className={`relative flex min-h-[520px] items-center overflow-hidden border-b bg-[#090E1A] sm:min-h-[580px] lg:min-h-[620px] ${
            isDark ? 'border-[#1F2937]' : 'border-[#E2E8F0]'
          }`}
        >
          <div className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-full max-w-[1360px] -translate-x-1/2 sm:block">
            <Image
              src="/install-hero-3d.jpg"
              alt="Ilustración 3D de un repartidor usando ¿Da para ir? sobre un mapa hexagonal"
              fill
              priority
              className="object-cover object-right"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#090E1A] via-[#090E1A]/55 to-transparent"
            />
            <div
              aria-hidden="true"
              className="absolute inset-y-0 right-0 hidden w-28 bg-gradient-to-l from-[#090E1A] to-transparent xl:block"
            />
          </div>

          <div className="relative z-10 mx-auto w-full max-w-5xl px-4 pb-16 pt-12 sm:px-6 sm:pb-24 sm:pt-20 lg:px-8">
            <div className="max-w-xl">
              <h1
                id="install-hero-heading"
                className="text-3xl font-extrabold tracking-[-0.03em] text-white sm:text-5xl sm:leading-[1.08]"
              >
                Instalá ¿Da para ir? en tu celular
              </h1>

              <p className="mt-4 text-base leading-relaxed text-slate-200 sm:text-lg">
                0 MB, sin tiendas ni APK. En Android aparece directo en
                Compartir de WhatsApp; en iPhone se abre a pantalla completa.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                {installStatus === 'prompt-ready' ||
                installStatus === 'installing' ? (
                  <button
                    type="button"
                    disabled={installStatus === 'installing'}
                    onClick={() => {
                      void handleInstallClick();
                    }}
                    className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#3B82F6] px-6 text-sm font-semibold text-white shadow-lg shadow-blue-950/30 transition hover:bg-[#2563EB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6] disabled:opacity-60"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {installStatus === 'installing'
                        ? 'Abriendo instalador...'
                        : 'Instalar ahora'}
                    </span>
                  </button>
                ) : installStatus === 'installed' ? (
                  <div
                    role="status"
                    className="inline-flex h-12 items-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-950/75 px-4 text-sm font-semibold text-emerald-300 backdrop-blur-md"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>Ya está instalada en este dispositivo</span>
                  </div>
                ) : (
                  <a
                    href="#guia-instalacion"
                    className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#3B82F6] px-6 text-sm font-semibold text-white shadow-lg shadow-blue-950/30 transition hover:bg-[#2563EB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>Instalar ahora</span>
                  </a>
                )}
              </div>

              <div className="relative mt-8 aspect-[16/10] w-full overflow-hidden rounded-2xl border border-white/10 sm:hidden">
                <Image
                  src="/install-hero-3d.jpg"
                  alt=""
                  aria-hidden="true"
                  fill
                  priority
                  className="object-cover object-right"
                />
              </div>
            </div>
          </div>
        </section>

        <section
          aria-label="Métricas de instalación"
          className="relative z-20 mx-auto -mt-10 max-w-5xl px-4 sm:px-6 lg:px-8"
        >
          <ul
            className={`grid grid-cols-2 gap-6 rounded-3xl border px-6 py-6 transition-colors duration-200 sm:px-10 md:grid-cols-4 ${
              isDark
                ? 'border-[#1F2937] bg-[#111827] shadow-[0_20px_50px_rgba(0,0,0,0.45)]'
                : 'border-[#E2E8F0] bg-white shadow-[0_18px_45px_rgba(15,23,42,0.12)]'
            }`}
          >
            {FLOATING_STATS.map((stat) => (
              <li key={stat.id} className="flex flex-col gap-1">
                <span
                  className={`text-2xl font-extrabold tracking-tight sm:text-3xl ${
                    isDark ? 'text-[#60A5FA]' : 'text-[#1D4ED8]'
                  }`}
                >
                  {stat.value}
                </span>
                <span
                  className={`text-sm ${
                    isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
                  }`}
                >
                  {stat.label}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section
          id="guia-instalacion"
          aria-labelledby="guide-heading"
          className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8"
        >
          <div className="max-w-2xl">
            <h2
              id="guide-heading"
              className={`text-2xl font-bold tracking-[-0.02em] sm:text-3xl ${
                isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
              }`}
            >
              Instalación en 2 pasos
            </h2>
            <p
              className={`mt-2 text-sm leading-relaxed sm:text-base ${
                isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
              }`}
            >
              Tarda menos de 15 segundos. Sin descargas.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Elegí tu sistema operativo"
            className={`mt-6 grid grid-cols-2 gap-1 rounded-xl border p-1 md:hidden ${
              isDark
                ? 'border-[#1F2937] bg-[#111827]'
                : 'border-[#E2E8F0] bg-[#EEF2F7]'
            }`}
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedPlatform === 'android'}
              aria-controls="android-guide-panel"
              onClick={() => setSelectedPlatform('android')}
              className={`min-h-[44px] rounded-lg px-3 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
                selectedPlatform === 'android'
                  ? isDark
                    ? 'bg-[#1E293B] text-[#F8FAFC] shadow-xs focus-visible:outline-[#3B82F6]'
                    : 'bg-white text-[#0F172A] shadow-xs focus-visible:outline-[#1D4ED8]'
                  : isDark
                    ? 'text-[#94A3B8] hover:text-[#E2E8F0] focus-visible:outline-[#3B82F6]'
                    : 'text-[#475569] hover:text-[#0F172A] focus-visible:outline-[#1D4ED8]'
              }`}
            >
              Android
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={selectedPlatform === 'iphone'}
              aria-controls="iphone-guide-panel"
              onClick={() => setSelectedPlatform('iphone')}
              className={`min-h-[44px] rounded-lg px-3 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
                selectedPlatform === 'iphone'
                  ? isDark
                    ? 'bg-[#1E293B] text-[#F8FAFC] shadow-xs focus-visible:outline-[#3B82F6]'
                    : 'bg-white text-[#0F172A] shadow-xs focus-visible:outline-[#1D4ED8]'
                  : isDark
                    ? 'text-[#94A3B8] hover:text-[#E2E8F0] focus-visible:outline-[#3B82F6]'
                    : 'text-[#475569] hover:text-[#0F172A] focus-visible:outline-[#1D4ED8]'
              }`}
            >
              iPhone
            </button>
          </div>

          <div className="mt-6 grid gap-6 md:mt-8 md:grid-cols-2">
            <article
              id="android-guide-panel"
              aria-labelledby="android-guide-heading"
              className={`${
                selectedPlatform === 'android' ? 'flex' : 'hidden md:flex'
              } flex-col rounded-2xl border p-6 transition-colors duration-200 ${
                isDark
                  ? 'border-[#1F2937] bg-[#111827]'
                  : 'border-[#E2E8F0] bg-white shadow-[0_8px_28px_rgba(15,23,42,0.05)]'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <h3
                  id="android-guide-heading"
                  className={`text-lg font-bold ${
                    isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                  }`}
                >
                  Android (Chrome)
                </h3>
                <span
                  className={`whitespace-nowrap shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                    isDark
                      ? 'bg-[#064E3B]/50 text-[#34D399]'
                      : 'bg-[#ECFDF5] text-[#047857]'
                  }`}
                >
                  Menú WhatsApp
                </span>
              </div>

              <ol className="mt-5 space-y-4">
                <li className="flex items-start gap-3">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${
                      isDark ? 'bg-[#3B82F6]' : 'bg-[#1D4ED8]'
                    }`}
                  >
                    1
                  </span>
                  <div className="text-sm leading-relaxed">
                    <p
                      className={`font-semibold ${
                        isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                      }`}
                    >
                      Abrí el menú de Chrome (⋮)
                    </p>
                    <p className={isDark ? 'text-[#94A3B8]' : 'text-[#475569]'}>
                      Tocá los tres puntos en la esquina superior derecha de
                      Chrome.
                    </p>
                  </div>
                </li>

                <li className="flex items-start gap-3">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${
                      isDark ? 'bg-[#3B82F6]' : 'bg-[#1D4ED8]'
                    }`}
                  >
                    2
                  </span>
                  <div className="text-sm leading-relaxed">
                    <p
                      className={`font-semibold ${
                        isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                      }`}
                    >
                      Tocá &ldquo;Instalar aplicación&rdquo;
                    </p>
                    <p className={isDark ? 'text-[#94A3B8]' : 'text-[#475569]'}>
                      Confirmá en el diálogo y el ícono se agrega a tu pantalla
                      de inicio.
                    </p>
                  </div>
                </li>
              </ol>

              <div
                className={`mt-6 rounded-xl border p-4 ${
                  isDark
                    ? 'border-[#1F2937] bg-[#090E1A]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC]'
                }`}
              >
                <p
                  className={`text-xs font-semibold uppercase tracking-wider ${
                    isDark ? 'text-[#3B82F6]' : 'text-[#1D4ED8]'
                  }`}
                >
                  Cómo compartir desde WhatsApp
                </p>
                <p
                  className={`mt-1.5 text-sm font-medium ${
                    isDark ? 'text-[#E2E8F0]' : 'text-[#0F172A]'
                  }`}
                >
                  Ubicación en WhatsApp → Compartir → ¿Da para ir?
                </p>
              </div>
            </article>

            <article
              id="iphone-guide-panel"
              aria-labelledby="iphone-guide-heading"
              className={`${
                selectedPlatform === 'iphone' ? 'flex' : 'hidden md:flex'
              } flex-col rounded-2xl border p-6 transition-colors duration-200 ${
                isDark
                  ? 'border-[#1F2937] bg-[#111827]'
                  : 'border-[#E2E8F0] bg-white shadow-[0_8px_28px_rgba(15,23,42,0.05)]'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <h3
                  id="iphone-guide-heading"
                  className={`text-lg font-bold ${
                    isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                  }`}
                >
                  iPhone (Safari)
                </h3>
                <span
                  className={`whitespace-nowrap shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                    isDark
                      ? 'bg-[#1E293B] text-[#CBD5E1]'
                      : 'bg-[#F1F5F9] text-[#475569]'
                  }`}
                >
                  Pantalla completa
                </span>
              </div>

              <ol className="mt-5 space-y-4">
                <li className="flex items-start gap-3">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${
                      isDark ? 'bg-[#3B82F6]' : 'bg-[#1D4ED8]'
                    }`}
                  >
                    1
                  </span>
                  <div className="text-sm leading-relaxed">
                    <p
                      className={`inline-flex items-center gap-1.5 font-semibold ${
                        isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                      }`}
                    >
                      <span>Tocá el botón Compartir</span>
                      <Share className="h-3.5 w-3.5" aria-hidden="true" />
                    </p>
                    <p className={isDark ? 'text-[#94A3B8]' : 'text-[#475569]'}>
                      Está en la barra inferior de Safari (el cuadrado con la
                      flecha hacia arriba).
                    </p>
                  </div>
                </li>

                <li className="flex items-start gap-3">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${
                      isDark ? 'bg-[#3B82F6]' : 'bg-[#1D4ED8]'
                    }`}
                  >
                    2
                  </span>
                  <div className="text-sm leading-relaxed">
                    <p
                      className={`inline-flex items-center gap-1.5 font-semibold ${
                        isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                      }`}
                    >
                      <span>Elegí &ldquo;Agregar a inicio&rdquo;</span>
                      <PlusSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    </p>
                    <p className={isDark ? 'text-[#94A3B8]' : 'text-[#475569]'}>
                      Confirmá con &ldquo;Agregar&rdquo; y abrí el radar a
                      pantalla completa como una app nativa.
                    </p>
                  </div>
                </li>
              </ol>

              <div
                className={`mt-6 rounded-xl border p-4 ${
                  isDark
                    ? 'border-[#1F2937] bg-[#090E1A]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC]'
                }`}
              >
                <p
                  className={`text-xs font-semibold uppercase tracking-wider ${
                    isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
                  }`}
                >
                  En 2 toques
                </p>
                <p
                  className={`mt-1.5 text-sm font-medium ${
                    isDark ? 'text-[#E2E8F0]' : 'text-[#0F172A]'
                  }`}
                >
                  Compartir → Agregar a inicio
                </p>
              </div>
            </article>
          </div>
        </section>

        <MobileFlowVisuals isDark={isDark} />
      </main>

      <footer
        className={`border-t py-12 transition-colors duration-200 ${
          isDark
            ? 'border-[#1F2937] bg-[#090E1A] text-[#94A3B8]'
            : 'border-[#E2E8F0] bg-[#F7F8FA] text-[#64748B]'
        }`}
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-start">
            <div className="max-w-sm">
              <div className="inline-flex items-center gap-2.5">
                <BrandMark className="h-8 w-8" isDark={isDark} />
                <span
                  className={`text-base font-extrabold tracking-[-0.02em] ${
                    isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                  }`}
                >
                  ¿Da para ir?
                </span>
              </div>
              <p
                className={`mt-3 text-sm leading-relaxed ${
                  isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
                }`}
              >
                Radar situacional urbano y climático para decidir antes de
                salir.
              </p>
            </div>

            <nav
              aria-label="Enlaces del pie de página"
              className="-mx-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm md:mx-0 md:justify-end"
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
              <a
                href="#guia-instalacion"
                className={`inline-flex min-h-[44px] items-center px-2 font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  isDark
                    ? 'text-[#60A5FA] hover:text-[#93C5FD] focus-visible:outline-[#3B82F6]'
                    : 'text-[#1D4ED8] hover:text-[#1E40AF] focus-visible:outline-[#1D4ED8]'
                }`}
              >
                Instalar app
              </a>
              <Link
                href="/terminos"
                className={`inline-flex min-h-[44px] items-center px-2 font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  isDark
                    ? 'text-[#CBD5E1] hover:text-[#F8FAFC] focus-visible:outline-[#3B82F6]'
                    : 'text-[#475569] hover:text-[#0F172A] focus-visible:outline-[#1D4ED8]'
                }`}
              >
                Términos y privacidad
              </Link>
            </nav>
          </div>

          <div
            className={`mt-8 flex flex-col items-start justify-between gap-2 border-t pt-6 text-xs sm:flex-row sm:items-center ${
              isDark
                ? 'border-[#1F2937] text-[#64748B]'
                : 'border-[#E2E8F0] text-[#64748B]'
            }`}
          >
            <p>Info orientativa. Ante emergencias, llamá al 911.</p>
            <p className="font-medium">PWA · Android &amp; iPhone</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
