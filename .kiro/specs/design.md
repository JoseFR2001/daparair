# Design System & UX Specification — ¿Da para ir? (V2)

Guía de diseño visual, arquitectura de experiencia de usuario, accesibilidad y lenguaje de interfaz para la versión V2 en producción.

---

## 1. Principios de Diseño

1. **Decisión en segundos:** la señal principal (semáforo + ubicación + resumen breve) ocupa la jerarquía superior sin obligar a leer bloques extensos.
2. **Semáforo honesto y no estigmatizante:** el estado `LOW` nunca promete riesgo cero; comunica ausencia de alertas públicas recientes con recomendación preventiva neutral.
3. **Observabilidad transparente:** el usuario y el evaluador técnico ven en tiempo real si el análisis provino de la caché pre-indexada en DynamoDB o de una síntesis fresca con Amazon Bedrock.
4. **Accesibilidad primero:** contraste WCAG AA en temas Claro y Oscuro, navegación completa por teclado y soporte móvil con una mano (`390×844`) y escritorio (`1280×800`).

---

## 2. Sistema de Temas (Light & Dark Unificados)

- **Gestión centralizada:** `ThemeProvider` y `useAppTheme` (`src/features/theme/`) sincronizan las preferencias de tema entre mapa Leaflet, panel situacional, modal de búsqueda y páginas secundarias (`/como-funciona`, `/instalar`, `/terminos`).
- **Identidad de marca (`public/icon.svg`, `docs/brand-header.svg`):** doble hexágono concéntrico en azul cobalto (`#1D4ED8`) y verde esmeralda (`#0D9488`) sobre fondo neutro claro (`#F7F8FA` / `#F8FAFC`).

---

## 3. Semáforo Honesto y Categorías (`mapHelpers.ts`)

| Nivel (`RiskLevel`) | Puntaje | Etiqueta UI | Subtítulo | Color principal |
|---|---|---|---|---|
| **`LOW`** | `0 – 34` | **Da para ir** | Sin alertas públicas recientes | Esmeralda `#0D9488` |
| **`MODERATE`** | `35 – 64` | **Ir con cuidado** | Alertas o antecedentes recientes en la zona | Ámbar `#D97706` |
| **`HIGH`** | `65 – 100` | **Mejor evitar** | Incidentes graves o alerta climática activa | Carmesí `#E11D48` |

### Etiquetas de Categorías

- **Seguridad (`security`):** acento `#E11D48`
- **Clima (`weather`):** acento `#1D4ED8`
- **Infraestructura (`infrastructure`):** acento `#D97706`

---

## 4. Componentes e Interacciones Clave

### Búsqueda con Autocompletado Accesible (`LocationModal.tsx`)
- Sigue los lineamientos de **Google Modern Web Guidance**: patrón ARIA `combobox` / `listbox` / `option`, navegación con flechas (`ArrowUp`, `ArrowDown`, `Enter`, `Escape`), estado `aria-expanded` y `aria-activedescendant`, *debounce* de consulta y descarte automático de sugerencias sobre agua.
- Acepta también pegado directo de coordenadas, enlaces largos/cortos de Google Maps y atajos de demostración (`DEMO_PRESETS`: Formosa, Palermo Buenos Aires, CDMX Centro).

### Mapa Interactivo y Vista Global (`HexMapClient.tsx`, `GlobeCanvas.tsx`)
- **Estado inicial:** presentación global ligera con `cobe` y acceso inmediato a búsqueda o ejemplos.
- **Estado activo:** mapa 2D interactivo en **Leaflet** con polígono hexagonal H3 principal, anillo opcional de 6 vecinos comparados en lote y clic en cualquier punto terrestre para re-analizar.

### Panel Situacional (`SituationalPanel.tsx`)
- **Escritorio (`1280×800`):** panel lateral estructurado con semáforo, métricas climáticas, resumen de IA, consejo preventivo, listado de fuentes verificables con antigüedad relativa (`formatRelativeAgeEs`), botones de acción y formulario desplegable de reporte ciudadano (`ReportFormPanel.tsx`).
- **Móvil (`390×844`):** hoja inferior colapsable (*peek mode*) que mantiene el mapa despejado y expande el detalle completo bajo demanda.
- **Indicador en vivo AWS / Bedrock:** micro-insignia compacta en el pie del panel que muestra el origen real de la lectura:
  - **Cache HIT (DynamoDB):** insignia sutil con icono de rayo — **`Índice H3 · XX ms`** (lectura pre-indexada en Amazon DynamoDB).
  - **Cache MISS (Bedrock):** insignia sutil con icono de destello — **`Bedrock IA · X.X s`** (zona sintetizada en vivo con Amazon Bedrock).
- **Navegación externa (`buildNavigationLinks`):** accesos directos en un clic a **Google Maps**, **Waze** y **Uber**, más copiado rápido de coordenadas con confirmación visual.

---

## 5. Mapa de Rutas de Experiencia

| Ruta | Función UX |
|---|---|
| **`/`** | Radar interactivo principal, receptor de PWA Share Target, comparador de vecinos y reporte ciudadano. |
| **`/como-funciona`** | Explicación visual del flujo de 3 pasos, comparación geométrica H3 vs. grilla cuadrada y diagrama interactivo AWS. |
| **`/instalar`** | Flujo paso a paso con visuales móviles para instalar la PWA en Android (Share Target desde WhatsApp) e iPhone (Safari). |
| **`/terminos`** | Condiciones orientativas de uso, aviso 911, política de frescura temporal (`30d / 72h`) y privacidad Ley 25.326. |
