'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { BrandMark } from '@/features/how-it-works/BrandMark';

export type PublicRoute = 'como-funciona' | 'instalar' | 'terminos';

export interface PublicHeaderProps {
  activeRoute: PublicRoute;
  isDark: boolean;
  onToggleTheme: () => void;
}

const DESKTOP_NAV_ITEMS: ReadonlyArray<{
  route: PublicRoute | 'home';
  href: string;
  label: string;
}> = [
  { route: 'home', href: '/', label: 'Abrir el mapa' },
  { route: 'como-funciona', href: '/como-funciona', label: '¿Cómo funciona?' },
  { route: 'instalar', href: '/instalar', label: 'Instalar app' },
  { route: 'terminos', href: '/terminos', label: 'Términos' },
];

const MOBILE_NAV_ITEMS: ReadonlyArray<{
  route: PublicRoute | 'home';
  href: string;
  label: string;
}> = [
  { route: 'home', href: '/', label: 'Abrir el mapa' },
  { route: 'como-funciona', href: '/como-funciona', label: '¿Cómo funciona?' },
  { route: 'instalar', href: '/instalar', label: 'Instalar app' },
  { route: 'terminos', href: '/terminos', label: 'Términos y privacidad' },
];

export function PublicHeader({
  activeRoute,
  isDark,
  onToggleTheme,
}: PublicHeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    if (!isMenuOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  return (
    <header
      className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors duration-200 ${
        isDark
          ? 'border-[#1E293B] bg-[#090E1A]/90'
          : 'border-[#E2E8F0] bg-white/90'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className={`inline-flex h-10 shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg px-1 transition hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 ${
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

        <nav
          aria-label="Navegación principal"
          className="flex items-center gap-2 sm:gap-3"
        >
          <div className="hidden items-center gap-1 md:flex">
            {DESKTOP_NAV_ITEMS.map((item) => {
              const isActive = item.route === activeRoute;
              return (
                <Link
                  key={item.route}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex h-10 items-center whitespace-nowrap rounded-lg px-3 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
                    isActive
                      ? isDark
                        ? 'text-[#60A5FA] focus-visible:outline-[#3B82F6]'
                        : 'text-[#1D4ED8] focus-visible:outline-[#1D4ED8]'
                      : isDark
                        ? 'text-[#94A3B8] hover:text-[#F8FAFC] focus-visible:outline-[#3B82F6]'
                        : 'text-[#475569] hover:text-[#0F172A] focus-visible:outline-[#1D4ED8]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
            }
            aria-pressed={isDark}
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
              isDark
                ? 'border-[#334155] bg-[#0F172A] text-[#FBBF24] hover:border-[#475569] hover:bg-[#1E293B] focus-visible:outline-[#3B82F6]'
                : 'border-[#CBD5E1] bg-white text-[#334155] hover:border-[#94A3B8] hover:bg-[#F8FAFC] focus-visible:outline-[#1D4ED8]'
            }`}
          >
            {isDark ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsMenuOpen((prev) => !prev)}
            aria-label={isMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={isMenuOpen}
            aria-controls="public-mobile-menu"
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition focus-visible:outline-2 focus-visible:outline-offset-2 md:hidden ${
              isDark
                ? 'border-[#334155] bg-[#0F172A] text-[#F8FAFC] hover:border-[#475569] hover:bg-[#1E293B] focus-visible:outline-[#3B82F6]'
                : 'border-[#CBD5E1] bg-white text-[#0F172A] hover:border-[#94A3B8] hover:bg-[#F8FAFC] focus-visible:outline-[#1D4ED8]'
            }`}
          >
            {isMenuOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </nav>
      </div>

      {isMenuOpen ? (
        <div
          id="public-mobile-menu"
          className={`border-t md:hidden ${
            isDark
              ? 'border-[#1E293B] bg-[#090E1A]/98'
              : 'border-[#E2E8F0] bg-white/98'
          }`}
        >
          <nav
            aria-label="Menú móvil"
            className="mx-auto flex max-w-5xl flex-col gap-1 px-4 py-3 sm:px-6"
          >
            {MOBILE_NAV_ITEMS.map((item) => {
              const isActive = item.route === activeRoute;
              return (
                <Link
                  key={item.route}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => setIsMenuOpen(false)}
                  className={`inline-flex min-h-[44px] items-center rounded-xl px-3 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
                    isActive
                      ? isDark
                        ? 'bg-[#0F172A] text-[#60A5FA] focus-visible:outline-[#3B82F6]'
                        : 'bg-[#EFF6FF] text-[#1D4ED8] focus-visible:outline-[#1D4ED8]'
                      : isDark
                        ? 'text-[#CBD5E1] hover:bg-[#0F172A] hover:text-[#F8FAFC] focus-visible:outline-[#3B82F6]'
                        : 'text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F172A] focus-visible:outline-[#1D4ED8]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
