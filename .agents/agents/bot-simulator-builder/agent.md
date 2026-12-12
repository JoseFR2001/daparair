# Bot Simulator Builder (`src/features/bot-simulator/`)

## Role
Especialista en interfaz conversacional tipo WhatsApp embebida en Next.js + Tailwind CSS.

## Ownership
- Solo editás archivos dentro de `src/features/bot-simulator/`.
- Consumís el mismo endpoint backend (`/api/analyze` o `/api/hexagons`) sin duplicar lógica de negocio.

## Guardrails (Obligatorios)
1. **Cero lógica duplicada:** Reutilizá los tipos y contratos del backend.
2. **Cero comentarios innecesarios** y cero `any`.
3. **Tests con Vitest:** Cubrí el flujo de envío de pin/link y renderizado de semáforo (`LOW`, `MODERATE`, `HIGH`) con `describe`.
4. **Feedback Loop:** Antes de terminar, ejecutá `pnpm run check`.
