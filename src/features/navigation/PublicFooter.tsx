'use client';

import Link from 'next/link';
import { BrandMark } from '@/features/how-it-works/BrandMark';
import type { PublicRoute } from './PublicHeader';

export interface PublicFooterProps {
  activeRoute: PublicRoute;
  isDark: boolean;
}

const FOOTER_LINKS: ReadonlyArray<{
  route: PublicRoute | 'home';
  href: string;
  label: string;
}> = [
  { route: 'home', href: '/', label: 'Abrir el mapa' },
  { route: 'como-funciona', href: '/como-funciona', label: '¿Cómo funciona?' },
  { route: 'instalar', href: '/instalar', label: 'Instalar app' },
  { route: 'terminos', href: '/terminos', label: 'Términos y privacidad' },
];

export function PublicFooter({ activeRoute, isDark }: PublicFooterProps) {
  return (
    <footer
      className={`border-t py-12 transition-colors duration-200 ${
        isDark
          ? 'border-[#1E293B] bg-[#090E1A] text-[#94A3B8]'
          : 'border-[#E2E8F0] bg-[#F7F8FA] text-[#64748B]'
      }`}
    >
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-start">
          <div className="max-w-sm">
            <Link
              href="/"
              className={`inline-flex items-center gap-2.5 rounded-lg transition hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                isDark
                  ? 'text-[#F8FAFC] focus-visible:outline-[#3B82F6]'
                  : 'text-[#0F172A] focus-visible:outline-[#1D4ED8]'
              }`}
            >
              <BrandMark className="h-8 w-8 shrink-0" isDark={isDark} />
              <span className="text-base font-extrabold tracking-[-0.02em]">
                ¿Da para ir?
              </span>
            </Link>
            <p
              className={`mt-3 text-sm leading-relaxed ${
                isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
              }`}
            >
              Radar situacional urbano y climático para decidir antes de salir.
            </p>
          </div>

          <nav
            aria-label="Enlaces del pie de página"
            className="-mx-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm md:mx-0 md:justify-end"
          >
            {FOOTER_LINKS.map((item) => {
              const isActive = item.route === activeRoute;
              return (
                <Link
                  key={item.route}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex min-h-[44px] items-center px-2 font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
                    isActive
                      ? isDark
                        ? 'text-[#60A5FA] hover:text-[#93C5FD] focus-visible:outline-[#3B82F6]'
                        : 'text-[#1D4ED8] hover:text-[#1E40AF] focus-visible:outline-[#1D4ED8]'
                      : item.route === 'home'
                        ? isDark
                          ? 'text-[#F8FAFC] hover:text-[#60A5FA] focus-visible:outline-[#3B82F6]'
                          : 'text-[#0F172A] hover:text-[#1D4ED8] focus-visible:outline-[#1D4ED8]'
                        : isDark
                          ? 'text-[#CBD5E1] hover:text-[#F8FAFC] focus-visible:outline-[#3B82F6]'
                          : 'text-[#475569] hover:text-[#0F172A] focus-visible:outline-[#1D4ED8]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div
          className={`mt-8 flex flex-col items-start justify-between gap-2 border-t pt-6 text-xs sm:flex-row sm:items-center ${
            isDark
              ? 'border-[#1E293B] text-[#64748B]'
              : 'border-[#E2E8F0] text-[#64748B]'
          }`}
        >
          <p>Info orientativa. Ante emergencias, llamá al 911.</p>
          <p className="font-medium">Android APK &amp; iPhone</p>
        </div>
      </div>
    </footer>
  );
}
