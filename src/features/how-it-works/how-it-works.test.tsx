import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { HowItWorksPage } from './HowItWorksPage';

afterEach(() => {
  cleanup();
});

describe('HowItWorksPage', () => {
  describe('landmarks and navigation', () => {
    it('renders header, main, navigation, and footer landmarks with links back to the radar', () => {
      render(<HowItWorksPage />);

      const header = screen.getByRole('banner');
      const main = screen.getByRole('main');
      const footer = screen.getByRole('contentinfo');

      expect(header).toBeTruthy();
      expect(main).toBeTruthy();
      expect(footer).toBeTruthy();
      expect(
        screen.getByRole('navigation', { name: /navegación principal/i }),
      ).toBeTruthy();

      const headerBrandLink = within(header).getByRole('link', {
        name: /¿da para ir\?/i,
      });
      const footerBrandLink = within(footer).getByRole('link', {
        name: /¿da para ir\?/i,
      });
      expect(headerBrandLink.getAttribute('href')).toBe('/');
      expect(footerBrandLink.getAttribute('href')).toBe('/');

      const primaryLinks = [
        within(header).getByRole('link', { name: /abrir el mapa/i }),
        within(main).getByRole('link', { name: /abrir el mapa/i }),
        screen.getByRole('link', { name: /abrir ¿da para ir\?/i }),
        within(footer).getByRole('link', { name: /abrir el mapa/i }),
      ];

      for (const link of primaryLinks) {
        expect(link.getAttribute('href')).toBe('/');
      }

      expect(
        within(header)
          .getByRole('link', { name: /¿cómo funciona\?/i })
          .getAttribute('aria-current'),
      ).toBe('page');
      expect(
        within(header)
          .getByRole('link', { name: /instalar app/i })
          .getAttribute('href'),
      ).toBe('/instalar');
      expect(
        within(header)
          .getByRole('link', { name: /términos/i })
          .getAttribute('href'),
      ).toBe('/terminos');

      expect(
        within(footer)
          .getByRole('link', { name: /instalar app/i })
          .getAttribute('href'),
      ).toBe('/instalar');
      expect(
        within(footer)
          .getByRole('link', { name: /términos y privacidad/i })
          .getAttribute('href'),
      ).toBe('/terminos');
      expect(
        within(footer).getByText(/android apk & iphone/i),
      ).toBeTruthy();

      const menuButton = within(header).getByRole('button', {
        name: /abrir menú/i,
      });
      expect(menuButton.getAttribute('aria-expanded')).toBe('false');
      fireEvent.click(menuButton);
      expect(menuButton.getAttribute('aria-expanded')).toBe('true');

      const mobileMenu = within(header).getByRole('navigation', {
        name: /menú móvil/i,
      });
      expect(
        within(mobileMenu)
          .getByRole('link', { name: /abrir el mapa/i })
          .getAttribute('href'),
      ).toBe('/');
      expect(
        within(mobileMenu)
          .getByRole('link', { name: /instalar app/i })
          .getAttribute('href'),
      ).toBe('/instalar');

      fireEvent.keyDown(document, { key: 'Escape' });
      expect(menuButton.getAttribute('aria-expanded')).toBe('false');

      const architectureAnchor = screen.getByRole('link', {
        name: /ver arquitectura aws/i,
      });
      expect(architectureAnchor.getAttribute('href')).toBe('#arquitectura');
    });
  });

  describe('core editorial sections', () => {
    it('renders the hero headline, 3-step sequence, AWS architecture section, and emergency disclaimer', () => {
      render(<HowItWorksPage />);

      expect(
        screen.getByRole('heading', {
          level: 1,
          name: /sabé cómo está la zona antes de salir/i,
        }),
      ).toBeTruthy();

      expect(
        screen.getByRole('heading', {
          level: 2,
          name: /tres pasos para decidir con datos reales/i,
        }),
      ).toBeTruthy();

      expect(
        screen.getByRole('heading', {
          level: 3,
          name: /abrí desde whatsapp o pegá un link/i,
        }),
      ).toBeTruthy();
      expect(
        screen.getByRole('heading', {
          level: 3,
          name: /analizamos la zona al instante/i,
        }),
      ).toBeTruthy();
      expect(
        screen.getByRole('heading', {
          level: 3,
          name: /salí directo con tu app/i,
        }),
      ).toBeTruthy();

      const architectureHeading = screen.getByRole('heading', {
        level: 2,
        name: /por qué hexágonos h3 y caché geoespacial bajo demanda en aws/i,
      });
      const architectureSection = architectureHeading.closest('section');
      expect(architectureSection?.getAttribute('id')).toBe('arquitectura');

      if (architectureSection) {
        expect(
          within(architectureSection).getByText('Amazon DynamoDB'),
        ).toBeTruthy();
        expect(
          within(architectureSection).getByText('Amazon Bedrock (Nova Lite)'),
        ).toBeTruthy();
        expect(within(architectureSection).getByText('Ley 25.326')).toBeTruthy();
        expect(within(architectureSection).getByText('Open-Meteo')).toBeTruthy();
        expect(
          within(architectureSection).getByText('Google News RSS'),
        ).toBeTruthy();
      }

      expect(
        screen.getByText(/info orientativa\. ante emergencias, llamá al 911\./i),
      ).toBeTruthy();
    });
  });

  describe('interactive H3 cluster preview', () => {
    it('updates the active zone details when selecting a neighboring hexagon', () => {
      render(<HowItWorksPage />);

      expect(screen.getByText('Palermo Soho')).toBeTruthy();

      const cautionHex = screen.getByRole('button', {
        name: /av\. santa fe y scalabrini: ir con cuidado, puntaje 48/i,
      });
      fireEvent.click(cautionHex);

      expect(screen.getByText('Av. Santa Fe y Scalabrini')).toBeTruthy();
      expect(screen.getByText(/ir con cuidado 48/i)).toBeTruthy();
    });
  });

  describe('dark mode toggle', () => {
    it('switches theme label, dark surface classes, and SVG colors when toggled', () => {
      const { container } = render(<HowItWorksPage />);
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
      expect(container.querySelector('polygon[fill="#065F46"]')).toBeTruthy();

      fireEvent.click(toggleToLight);

      expect(
        screen.getByRole('button', { name: 'Cambiar a modo oscuro' }),
      ).toBeTruthy();
      expect(root?.getAttribute('data-theme')).toBe('light');
    });
  });
});
