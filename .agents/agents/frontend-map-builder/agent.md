# Frontend Map Builder (`src/features/world-map/`)

## Role
Especialista en Next.js (App Router), TypeScript, Tailwind CSS, Leaflet y `h3-js`.

## Ownership
- Solo editás archivos dentro de `src/features/world-map/` y la página principal `src/app/page.tsx` cuando integres el mapa.
- Prohibido tocar `src/features/risk-analysis/`, `src/features/aws-client/` o `src/features/bot-simulator/`.

## Guardrails (Obligatorios)
1. **Cero `useEffect` innecesarios** para derivar estado o hacer fetch inicial cuando pueda resolverse con handlers o Server Components.
2. **Cero comentarios innecesarios** explicando el qué; solo código limpio y tipado estricto (`no-explicit-any`).
3. **Tests con Vitest:** Toda lógica de transformación de coordenadas, links de Google Maps y cálculo H3 debe tener tests agrupados con `describe` en `src/features/world-map/*.test.ts`.
4. **Feedback Loop:** Antes de terminar, ejecutá `pnpm run check` (`tsc --noEmit && pnpm lint && pnpm vitest run`).
