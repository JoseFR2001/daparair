import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { TermsPage } from './TermsPage';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe('TermsPage', () => {
  describe('landmarks and navigation', () => {
    it('renders header, main, navigation, and footer landmarks with accessible links back to / and /como-funciona', () => {
      render(<TermsPage />);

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
      const headerMapLink = within(header).getByRole('link', {
        name: /abrir el mapa/i,
      });
      expect(headerBrandLink.getAttribute('href')).toBe('/');
      expect(headerMapLink.getAttribute('href')).toBe('/');
      expect(headerBrandLink.className).toContain('h-10');
      expect(headerMapLink.className).toContain('h-10');
      expect(
        within(header)
          .getByRole('link', { name: /términos/i })
          .getAttribute('aria-current'),
      ).toBe('page');

      const menuButton = within(header).getByRole('button', {
        name: /abrir menú/i,
      });
      expect(menuButton.getAttribute('aria-expanded')).toBe('false');
      fireEvent.click(menuButton);
      expect(menuButton.getAttribute('aria-expanded')).toBe('true');
      expect(
        within(header).getByRole('navigation', { name: /menú móvil/i }),
      ).toBeTruthy();
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(menuButton.getAttribute('aria-expanded')).toBe('false');

      const mainMapLink = within(main).getByRole('link', {
        name: /abrir el mapa/i,
      });
      const mainHowItWorksLink = within(main).getByRole('link', {
        name: /¿cómo funciona\?/i,
      });
      expect(mainMapLink.getAttribute('href')).toBe('/');
      expect(mainHowItWorksLink.getAttribute('href')).toBe('/como-funciona');
      expect(mainMapLink.className).toContain('min-h-[44px]');
      expect(mainHowItWorksLink.className).toContain('min-h-[44px]');

      const footerBrandLink = within(footer).getByRole('link', {
        name: /¿da para ir\?/i,
      });
      const footerMapLink = within(footer).getByRole('link', {
        name: /abrir el mapa/i,
      });
      const footerHowItWorksLink = within(footer).getByRole('link', {
        name: /¿cómo funciona\?/i,
      });
      const footerInstallLink = within(footer).getByRole('link', {
        name: /instalar app/i,
      });
      const footerTermsLink = within(footer).getByRole('link', {
        name: /términos y privacidad/i,
      });
      expect(footerBrandLink.getAttribute('href')).toBe('/');
      expect(footerMapLink.getAttribute('href')).toBe('/');
      expect(footerHowItWorksLink.getAttribute('href')).toBe('/como-funciona');
      expect(footerInstallLink.getAttribute('href')).toBe('/instalar');
      expect(footerTermsLink.getAttribute('href')).toBe('/terminos');
      expect(footerTermsLink.getAttribute('aria-current')).toBe('page');
      expect(footerMapLink.className).toContain('min-h-[44px]');
      expect(footerHowItWorksLink.className).toContain('min-h-[44px]');
      expect(footerInstallLink.className).toContain('min-h-[44px]');
      expect(footerTermsLink.className).toContain('min-h-[44px]');
      expect(within(footer).getByText(/android apk & iphone/i)).toBeTruthy();
    });
  });

  describe('heading hierarchy and legal sections', () => {
    it('renders a single h1 followed by sequential h2 headings covering orientative disclaimer, data freshness, and Law 25.326 privacy', () => {
      render(<TermsPage />);

      const main = screen.getByRole('main');
      const footer = screen.getByRole('contentinfo');

      const h1Headings = screen.getAllByRole('heading', { level: 1 });
      expect(h1Headings).toHaveLength(1);
      expect(h1Headings[0].textContent).toMatch(/términos de uso y privacidad/i);

      expect(
        screen.getByRole('heading', {
          level: 2,
          name: /información orientativa y responsabilidad/i,
        }),
      ).toBeTruthy();
      expect(
        screen.getByRole('heading', {
          level: 2,
          name: /cómo funciona el radar y frescura de datos/i,
        }),
      ).toBeTruthy();
      expect(
        screen.getByRole('heading', {
          level: 2,
          name: /privacidad y ley 25\.326 \(argentina\)/i,
        }),
      ).toBeTruthy();

      expect(within(main).getByText('Da para ir')).toBeTruthy();
      expect(within(main).getByText('Ir con cuidado')).toBeTruthy();
      expect(within(main).getByText('Mejor evitar')).toBeTruthy();
      expect(
        within(main).getByText(/no es una fuente oficial de verdad/i),
      ).toBeTruthy();
      expect(within(main).getByText('911')).toBeTruthy();
      expect(
        within(footer).getByText(
          /info orientativa\. ante emergencias, llamá al 911\./i,
        ),
      ).toBeTruthy();

      expect(within(main).getByText(/open-meteo/i)).toBeTruthy();
      expect(
        within(main).getByText(/últimos 30 días/i),
      ).toBeTruthy();
      expect(
        within(main).getByText(/vencen automáticamente a las 72 horas/i),
      ).toBeTruthy();
      expect(within(main).getByText(/índice hexagonal h3/i)).toBeTruthy();

      expect(
        within(main).getByText(/sin registro ni cuentas personales/i),
      ).toBeTruthy();
      expect(
        within(main).getByText(/sin rastreo gps persistente/i),
      ).toBeTruthy();
      expect(
        within(main).getByText(/eliminamos automáticamente nombres propios, patentes, dni/i),
      ).toBeTruthy();
      expect(
        within(main).getByText(/ley 25\.326 de protección de datos personales/i),
      ).toBeTruthy();
    });
  });

  describe('dark mode toggle', () => {
    it('switches theme attributes, aria-pressed state, and surface classes when toggled', () => {
      const { container } = render(<TermsPage />);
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
