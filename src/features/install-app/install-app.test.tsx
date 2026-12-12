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

      expect(screen.getByRole('banner')).toBeTruthy();
      expect(screen.getByRole('main')).toBeTruthy();
      expect(screen.getByRole('contentinfo')).toBeTruthy();
      expect(
        screen.getByRole('navigation', { name: /navegación principal/i }),
      ).toBeTruthy();

      const homeLinks = [
        screen.getByRole('link', { name: /¿da para ir\?/i }),
        screen.getByRole('link', { name: /abrir el mapa/i }),
        screen.getByRole('link', { name: /volver al mapa/i }),
      ];

      for (const link of homeLinks) {
        expect(link.getAttribute('href')).toBe('/');
      }
    });
  });

  describe('Android and iPhone install instructions', () => {
    it('renders the hero heading, Android Chrome and WhatsApp guide, iPhone Safari guide, and benefits strip', () => {
      render(<InstallAppPage />);

      expect(
        screen.getByRole('heading', {
          level: 1,
          name: /instalá ¿da para ir\? en tu celular/i,
        }),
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
      expect(screen.getByText(/compartir → agregar a inicio/i)).toBeTruthy();

      expect(
        screen.getByRole('heading', {
          level: 2,
          name: /por qué conviene instalarla/i,
        }),
      ).toBeTruthy();
      expect(screen.getByText('1 toque desde WhatsApp')).toBeTruthy();
      expect(screen.getByText('0 MB / sin APK')).toBeTruthy();
      expect(screen.getByText('Siempre actualizada')).toBeTruthy();
    });
  });

  describe('hero split and visual asset', () => {
    it('renders the hero image, primary CTA, quick-jump link, and omits the generic PWA eyebrow pill', () => {
      render(<InstallAppPage />);

      expect(screen.queryByText(/^app web progresiva \(pwa\)$/i)).toBeNull();

      const heroImage = screen.getByRole('img', {
        name: /teléfono con ¿da para ir\? instalado y listo para consultar zonas desde whatsapp/i,
      });
      expect(heroImage).toBeTruthy();

      const installCta = screen.getByRole('link', { name: /instalar ahora/i });
      expect(installCta.getAttribute('href')).toBe('#guia-instalacion');

      const stepsJump = screen.getByRole('link', { name: /ver pasos/i });
      expect(stepsJump.getAttribute('href')).toBe('#pasos');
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
      expect(
        within(step1 as HTMLElement).getByText(/en safari:.*agregar a inicio/i),
      ).toBeTruthy();

      expect(within(step2 as HTMLElement).getByText('Paso 2')).toBeTruthy();
      expect(
        within(step2 as HTMLElement).getByText('Compartir ubicación con'),
      ).toBeTruthy();

      expect(within(step3 as HTMLElement).getByText('Paso 3')).toBeTruthy();
      expect(
        within(step3 as HTMLElement).getByText('Da para ir · 18'),
      ).toBeTruthy();
      expect(within(step3 as HTMLElement).getByText('Cómo ir')).toBeTruthy();
      expect(
        within(step3 as HTMLElement).getByText('Google Maps'),
      ).toBeTruthy();
      expect(within(step3 as HTMLElement).getByText('Uber')).toBeTruthy();
      expect(within(step3 as HTMLElement).getByText('Waze')).toBeTruthy();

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

      fireEvent.click(toggleToLight);

      expect(
        screen.getByRole('button', { name: 'Cambiar a modo oscuro' }),
      ).toBeTruthy();
      expect(root?.getAttribute('data-theme')).toBe('light');
    });
  });
});
