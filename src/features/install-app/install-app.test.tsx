import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { InstallAppPage } from './InstallAppPage';

afterEach(() => {
  cleanup();
});

describe('InstallAppPage', () => {
  describe('landmarks and navigation', () => {
    it('renders header, main, navigation, and footer landmarks with links back to /', () => {
      render(<InstallAppPage />);

      const header = screen.getByRole('banner');
      const footer = screen.getByRole('contentinfo');

      expect(header).toBeTruthy();
      expect(screen.getByRole('main')).toBeTruthy();
      expect(footer).toBeTruthy();
      expect(
        screen.getByRole('navigation', { name: /navegación principal/i }),
      ).toBeTruthy();

      const headerBrandLink = within(header).getByRole('link', {
        name: /¿da para ir\?/i,
      });
      const headerMapLink = within(header).getByRole('link', {
        name: /abrir el mapa/i,
      });
      expect(headerBrandLink.getAttribute('href')).toBe('/');
      expect(headerMapLink.getAttribute('href')).toBe('/');

      const footerMapLink = within(footer).getByRole('link', {
        name: /abrir el mapa/i,
      });
      const howItWorksLink = within(footer).getByRole('link', {
        name: /¿cómo funciona\?/i,
      });
      const installAnchorLink = within(footer).getByRole('link', {
        name: /instalar app/i,
      });
      const termsLink = within(footer).getByRole('link', {
        name: /términos y privacidad/i,
      });

      expect(footerMapLink.getAttribute('href')).toBe('/');
      expect(howItWorksLink.getAttribute('href')).toBe('/como-funciona');
      expect(installAnchorLink.getAttribute('href')).toBe('#guia-instalacion');
      expect(termsLink.getAttribute('href')).toBe('/terminos');

      expect(footerMapLink.className).toContain('min-h-[44px]');
      expect(howItWorksLink.className).toContain('min-h-[44px]');
      expect(installAnchorLink.className).toContain('min-h-[44px]');
      expect(termsLink.className).toContain('min-h-[44px]');

      expect(
        within(footer).getByText(
          /radar situacional urbano y climático para decidir antes de salir\./i,
        ),
      ).toBeTruthy();
      expect(
        within(footer).getByText(
          /info orientativa\. ante emergencias, llamá al 911\./i,
        ),
      ).toBeTruthy();
      expect(
        within(footer).getByText(/pwa · android & iphone/i),
      ).toBeTruthy();
    });
  });

  describe('Android and iPhone install instructions', () => {
    it('renders the hero heading, trust strip, Android and iPhone guides, and omits the redundant benefits section', () => {
      render(<InstallAppPage />);

      expect(
        screen.getByRole('heading', {
          level: 1,
          name: /instalá ¿da para ir\? en tu celular/i,
        }),
      ).toBeTruthy();

      expect(
        screen.getByText(
          /0 mb, sin tiendas ni apk\. en android aparece directo en compartir de whatsapp; en iphone se abre a pantalla completa\./i,
        ),
      ).toBeTruthy();

      expect(screen.getByText('0 MB')).toBeTruthy();
      expect(screen.getByText('sin APK ni tiendas')).toBeTruthy();
      expect(screen.getByText('1 toque')).toBeTruthy();
      expect(screen.getByText('desde WhatsApp')).toBeTruthy();
      expect(screen.getByText('15 seg')).toBeTruthy();
      expect(screen.getByText('de instalación')).toBeTruthy();
      expect(screen.getByText('100%')).toBeTruthy();
      expect(screen.getByText('siempre actualizada')).toBeTruthy();

      expect(
        screen.queryByRole('heading', {
          level: 2,
          name: /por qué conviene instalarla/i,
        }),
      ).toBeNull();

      expect(
        screen.getByText(/tarda menos de 15 segundos\. sin descargas\./i),
      ).toBeTruthy();

      expect(
        screen.getByRole('heading', {
          level: 3,
          name: /android \(chrome\)/i,
        }),
      ).toBeTruthy();
      expect(
        screen.getByText(/ubicación en whatsapp → compartir → ¿da para ir\?/i),
      ).toBeTruthy();

      const whatsappBadge = screen.getByText('Menú WhatsApp');
      expect(whatsappBadge.className).toContain('whitespace-nowrap');
      expect(whatsappBadge.className).toContain('shrink-0');

      expect(
        screen.getByRole('heading', {
          level: 3,
          name: /iphone \(safari\)/i,
        }),
      ).toBeTruthy();
      expect(screen.getByText('Pantalla completa')).toBeTruthy();
      expect(screen.getByText('En 2 toques')).toBeTruthy();
      expect(screen.getByText(/compartir → agregar a inicio/i)).toBeTruthy();

      const androidTab = screen.getByRole('tab', { name: 'Android' });
      const iphoneTab = screen.getByRole('tab', { name: 'iPhone' });
      expect(androidTab.getAttribute('aria-selected')).toBe('true');
      expect(iphoneTab.getAttribute('aria-selected')).toBe('false');

      fireEvent.click(iphoneTab);
      expect(androidTab.getAttribute('aria-selected')).toBe('false');
      expect(iphoneTab.getAttribute('aria-selected')).toBe('true');
    });
  });

  describe('hero split and visual asset', () => {
    it('renders the hero image with top-right framing, primary CTA only, and omits the generic PWA eyebrow pill', () => {
      render(<InstallAppPage />);

      expect(screen.queryByText(/^app web progresiva \(pwa\)$/i)).toBeNull();

      const heroImage = screen.getByRole('img', {
        name: /ilustración 3d de un repartidor usando ¿da para ir\? sobre un mapa hexagonal/i,
      });
      expect(heroImage).toBeTruthy();
      expect(heroImage.getAttribute('src')).toContain('install-hero-3d.jpg');
      expect(heroImage.className).toContain('object-cover');
      expect(heroImage.className).toContain('object-right');

      const installCta = screen.getByRole('link', { name: /instalar ahora/i });
      expect(installCta.getAttribute('href')).toBe('#guia-instalacion');

      expect(screen.queryByRole('link', { name: /ver pasos/i })).toBeNull();
    });
  });

  describe('mobile flow visual mockups', () => {
    it('renders all 3 phone mockup steps in chronological order: install, WhatsApp share, and radar decision', () => {
      render(<InstallAppPage />);

      expect(
        screen.getByRole('heading', {
          level: 2,
          name: /así se ve en tu celular/i,
        }),
      ).toBeTruthy();

      expect(screen.getByText('Deslizá para ver los 3 pasos →')).toBeTruthy();

      const step1 = screen
        .getByRole('heading', {
          level: 3,
          name: /^agregá a inicio \(0 mb\)$/i,
        })
        .closest('article');
      const step2 = screen
        .getByRole('heading', {
          level: 3,
          name: /^compartí desde whatsapp$/i,
        })
        .closest('article');
      const step3 = screen
        .getByRole('heading', {
          level: 3,
          name: /^decidí en 2 segundos$/i,
        })
        .closest('article');

      expect(step1).not.toBeNull();
      expect(step2).not.toBeNull();
      expect(step3).not.toBeNull();

      expect(within(step1 as HTMLElement).getByText('Paso 1')).toBeTruthy();
      expect(
        within(step1 as HTMLElement).getByText('Instalar aplicación'),
      ).toBeTruthy();
      expect(within(step1 as HTMLElement).getByText('Cancelar')).toBeTruthy();
      expect(within(step1 as HTMLElement).getByText('Instalar')).toBeTruthy();
      expect(
        within(step1 as HTMLElement).queryByText(/en safari/i),
      ).toBeNull();

      expect(within(step2 as HTMLElement).getByText('Paso 2')).toBeTruthy();
      expect(
        within(step2 as HTMLElement).getByText('Cliente · Marketplace'),
      ).toBeTruthy();
      expect(
        within(step2 as HTMLElement).getByText('Compartir ubicación con'),
      ).toBeTruthy();
      expect(
        within(step2 as HTMLElement).getByText('Google Maps'),
      ).toBeTruthy();

      expect(within(step3 as HTMLElement).getByText('Paso 3')).toBeTruthy();
      expect(
        within(step3 as HTMLElement).getByText('Da para ir · 18'),
      ).toBeTruthy();
      expect(
        within(step3 as HTMLElement).getByText('Sin incidentes recientes. 22 °C.'),
      ).toBeTruthy();
      expect(within(step3 as HTMLElement).getByText('Cómo ir')).toBeTruthy();
      expect(within(step3 as HTMLElement).getByText('Comparar')).toBeTruthy();

      expect(
        (step1 as HTMLElement).compareDocumentPosition(step2 as HTMLElement) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(
        (step2 as HTMLElement).compareDocumentPosition(step3 as HTMLElement) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });
  });

  describe('dark mode toggle', () => {
    it('switches theme attributes and surface classes when toggled', () => {
      const { container } = render(<InstallAppPage />);
      const root = container.firstElementChild as HTMLElement | null;

      expect(root?.getAttribute('data-theme')).toBe('light');
      expect(root?.className).toContain('bg-[#F7F8FA]');

      const toggleToDark = screen.getByRole('button', {
        name: 'Cambiar a modo oscuro',
      });
      expect(toggleToDark.getAttribute('aria-pressed')).toBe('false');

      fireEvent.click(toggleToDark);

      const toggleToLight = screen.getByRole('button', {
        name: 'Cambiar a modo claro',
      });
      expect(toggleToLight.getAttribute('aria-pressed')).toBe('true');
      expect(root?.getAttribute('data-theme')).toBe('dark');
      expect(root?.className).toContain('bg-[#090E1A]');
      expect(document.documentElement.style.backgroundColor).toBe(
        document.body.style.backgroundColor,
      );

      fireEvent.click(toggleToLight);

      expect(
        screen.getByRole('button', { name: 'Cambiar a modo oscuro' }),
      ).toBeTruthy();
      expect(root?.getAttribute('data-theme')).toBe('light');
    });
  });
});
