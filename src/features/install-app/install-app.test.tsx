import { cleanup, fireEvent, render, screen } from '@testing-library/react';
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

  describe('mobile flow visual mockups', () => {
    it('renders all 3 stylized phone mockup steps with WhatsApp share, install prompt, and radar verdict', () => {
      render(<InstallAppPage />);

      expect(
        screen.getByRole('heading', {
          level: 2,
          name: /así se ve en tu celular/i,
        }),
      ).toBeTruthy();

      expect(
        screen.getByRole('heading', { level: 3, name: /^desde whatsapp$/i }),
      ).toBeTruthy();
      expect(screen.getByText('Compartir ubicación con')).toBeTruthy();

      expect(
        screen.getByRole('heading', {
          level: 3,
          name: /agregá a inicio \(0 mb\)/i,
        }),
      ).toBeTruthy();
      expect(screen.getByText('Instalar aplicación')).toBeTruthy();
      expect(screen.getByText(/en safari:.*agregar a inicio/i)).toBeTruthy();

      expect(
        screen.getByRole('heading', {
          level: 3,
          name: /decidí en 2 segundos/i,
        }),
      ).toBeTruthy();
      expect(screen.getByText('Da para ir · 18')).toBeTruthy();
      expect(screen.getByText('Cómo ir')).toBeTruthy();
      expect(screen.getByText('Google Maps')).toBeTruthy();
      expect(screen.getByText('Uber')).toBeTruthy();
      expect(screen.getByText('Waze')).toBeTruthy();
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
