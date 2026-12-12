'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowDown,
  CheckCircle2,
  Download,
  HardDrive,
  MessageCircle,
  Moon,
  PlusSquare,
  RefreshCw,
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

const BENEFITS = [
  {
    id: 'whatsapp',
    icon: MessageCircle,
    title: '1 toque desde WhatsApp',
    description:
      'En Android, ¿Da para ir? aparece directo en tu menú Compartir para evaluar una ubicación al instante.',
  },
  {
    id: 'lightweight',
    icon: HardDrive,
    title: '0 MB / sin APK',
    description:
      'Es una app web progresiva (PWA): no bajás instaladores externos ni pasás por tiendas.',
  },
  {
    id: 'updated',
    icon: RefreshCw,
    title: 'Siempre actualizada',
    description:
      'Recibe mejoras de mapa, alertas y clima automáticamente cada vez que la abrís.',
  },
] as const;

export function InstallAppPage() {
  const { isDark, toggleTheme } = useAppTheme();
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installStatus, setInstallStatus] = useState<InstallStatus>('idle');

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
          className={`relative overflow-hidden border-b transition-colors duration-200 ${
            isDark
              ? 'border-[#1F2937] bg-[radial-gradient(circle_at_20%_15%,#111827_0%,#090E1A_65%,#050810_100%)]'
              : 'border-[#E2E8F0] bg-[radial-gradient(circle_at_20%_15%,#FFFFFF_0%,#F7F8FA_65%,#EEF2F7_100%)]'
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

          <div className="relative mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <h1
                  id="install-hero-heading"
                  className={`text-3xl font-extrabold tracking-[-0.03em] sm:text-5xl sm:leading-[1.08] ${
                    isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                  }`}
                >
                  Instalá ¿Da para ir? en tu celular
                </h1>

                <p
                  className={`mt-4 text-base leading-relaxed sm:text-lg ${
                    isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
                  }`}
                >
                  Ocupa 0 MB, no requiere tiendas ni APK y suma{' '}
                  <strong
                    className={isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'}
                  >
                    ¿Da para ir?
                  </strong>{' '}
                  directo al menú{' '}
                  <strong
                    className={isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'}
                  >
                    Compartir de WhatsApp
                  </strong>{' '}
                  en Android.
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
                      className={`inline-flex h-12 items-center gap-2 rounded-xl px-6 text-sm font-semibold text-white shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60 ${
                        isDark
                          ? 'bg-[#3B82F6] hover:bg-[#2563EB] focus-visible:outline-[#3B82F6]'
                          : 'bg-[#1D4ED8] hover:bg-[#1E40AF] focus-visible:outline-[#1D4ED8]'
                      }`}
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
                      className={`inline-flex h-12 items-center gap-2 rounded-xl border px-4 text-sm font-semibold ${
                        isDark
                          ? 'border-[#065F46] bg-[#064E3B]/40 text-[#34D399]'
                          : 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>Ya está instalada en este dispositivo</span>
                    </div>
                  ) : (
                    <a
                      href="#guia-instalacion"
                      className={`inline-flex h-12 items-center gap-2 rounded-xl px-6 text-sm font-semibold text-white shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
                        isDark
                          ? 'bg-[#3B82F6] hover:bg-[#2563EB] focus-visible:outline-[#3B82F6]'
                          : 'bg-[#1D4ED8] hover:bg-[#1E40AF] focus-visible:outline-[#1D4ED8]'
                      }`}
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      <span>Instalar ahora</span>
                    </a>
                  )}

                  <a
                    href="#pasos"
                    className={`inline-flex h-12 items-center gap-2 rounded-xl border px-5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
                      isDark
                        ? 'border-[#334155] bg-[#111827] text-[#E2E8F0] hover:border-[#475569] hover:bg-[#1E293B] focus-visible:outline-[#3B82F6]'
                        : 'border-[#CBD5E1] bg-white text-[#0F172A] hover:border-[#94A3B8] hover:bg-[#F8FAFC] focus-visible:outline-[#1D4ED8]'
                    }`}
                  >
                    <span>Ver pasos</span>
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </a>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div
                  className={`overflow-hidden rounded-3xl border shadow-2xl transition-colors duration-200 ${
                    isDark
                      ? 'border-[#1E293B] bg-[#0F172A] shadow-black/50'
                      : 'border-[#E2E8F0] bg-white shadow-slate-900/15'
                  }`}
                >
                  <Image
                    src="/install-hero.jpg"
                    alt="Teléfono con ¿Da para ir? instalado y listo para consultar zonas desde WhatsApp"
                    width={1200}
                    height={900}
                    priority
                    className="block h-auto w-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        <MobileFlowVisuals isDark={isDark} />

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
              Elegí las instrucciones según tu teléfono. Tarda menos de 15
              segundos.
            </p>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <article
              aria-labelledby="android-guide-heading"
              className={`flex flex-col rounded-2xl border p-6 transition-colors duration-200 ${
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
              aria-labelledby="iphone-guide-heading"
              className={`flex flex-col rounded-2xl border p-6 transition-colors duration-200 ${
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
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    isDark
                      ? 'bg-[#1E293B] text-[#CBD5E1]'
                      : 'bg-[#F1F5F9] text-[#475569]'
                  }`}
                >
                  Acceso rápido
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
                  Resumen rápido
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

        <section
          aria-labelledby="benefits-heading"
          className={`border-t transition-colors duration-200 ${
            isDark
              ? 'border-[#1F2937] bg-[#0D1424]'
              : 'border-[#E2E8F0] bg-white'
          }`}
        >
          <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
            <h2
              id="benefits-heading"
              className={`text-xl font-bold tracking-[-0.02em] sm:text-2xl ${
                isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
              }`}
            >
              Por qué conviene instalarla
            </h2>

            <div className="mt-6 grid gap-5 sm:grid-cols-3">
              {BENEFITS.map((benefit) => {
                const Icon = benefit.icon;
                return (
                  <div
                    key={benefit.id}
                    className={`rounded-2xl border p-5 transition-colors duration-200 ${
                      isDark
                        ? 'border-[#1F2937] bg-[#111827]'
                        : 'border-[#E2E8F0] bg-[#F7F8FA]'
                    }`}
                  >
                    <div
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${
                        isDark
                          ? 'bg-[#1E293B] text-[#3B82F6]'
                          : 'bg-[#EFF6FF] text-[#1D4ED8]'
                      }`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3
                      className={`mt-4 text-base font-bold ${
                        isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                      }`}
                    >
                      {benefit.title}
                    </h3>
                    <p
                      className={`mt-1.5 text-sm leading-relaxed ${
                        isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
                      }`}
                    >
                      {benefit.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer
        className={`border-t transition-colors duration-200 ${
          isDark
            ? 'border-[#1F2937] bg-[#090E1A] text-[#94A3B8]'
            : 'border-[#E2E8F0] bg-[#F7F8FA] text-[#64748B]'
        }`}
      >
        <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-3 px-4 py-6 text-xs sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <p>Info orientativa. Ante emergencias, llamá al 911.</p>
          <div className="flex items-center gap-4">
            <Link
              href="/como-funciona"
              className={`font-semibold transition ${
                isDark
                  ? 'text-[#CBD5E1] hover:text-[#F8FAFC]'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              ¿Cómo funciona?
            </Link>
            <Link
              href="/"
              className={`font-semibold transition ${
                isDark
                  ? 'text-[#3B82F6] hover:text-[#60A5FA]'
                  : 'text-[#1D4ED8] hover:text-[#1E40AF]'
              }`}
            >
              Volver al mapa
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
