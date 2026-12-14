# Tasks & Delivery Log — ¿Da para ir? (V1 & V2)

Bitácora de hitos completados del proyecto para el **Hackathon Código Facilito + AWS (Reto 5: Productividad laboral)**, reflejando exclusivamente la arquitectura entregada en producción.

---

## Fase V1 — Fundación Geoespacial, AWS y Despliegue

- [x] **T1 — Fundación Next.js 16 + Feature-Sliced Architecture:** inicialización de Next.js 16, React 19, TypeScript 5, Tailwind CSS 4, Leaflet, `h3-js`, `Zod` y `Vitest`, con DAG acíclico estricto en `src/features/*`.
- [x] **T2 — Dominio H3 y Adaptadores Externos:** implementación de `h3Utils.ts` (resolución 8), `locationParser.ts`, `OpenMeteoAdapter`, `NominatimAdapter` y `GoogleNewsRssAdapter` con validación Zod y timeouts acotados.
- [x] **T3 — Integración AWS (DynamoDB + Bedrock + Env estricto):** implementación de `env.ts` (sin fallbacks hardcodeados), `DynamoHexagonRepository` (compatible con AWS y DynamoDB Local vía `docker-compose.yml`) y `BedrockZoneAnalyzer` (`us.amazon.nova-lite-v1:0` vía `ConverseCommand` con fallback `HeuristicZoneAnalyzer`).
- [x] **T4 — Casos de Uso y Rutas API:** implementación de `AnalyzeZoneUseCase`, `SubmitReportUseCase`, `POST /api/analyze` y `POST /api/reports`.
- [x] **T5 — Despliegue en Producción (AWS Amplify Gen 3):** configuración de `amplify.jsonc` (`@aws-amplifygen3/adapter-nextjs`) y publicación en `https://daparair.amplify.app` (`us-east-2`).

---

## Fase V2 — Endurecimiento de Producto, Seguridad, UX y Documentación

- [x] **T6 — Integración real WhatsApp → PWA Share Target:** configuración de `public/manifest.json` (`share_target`), `extractShareTargetRequest` en `mapHelpers.ts` y guía visual dedicada en `/instalar`.
- [x] **T7 — Autocompletado accesible y filtro de agua:** creación de `GET /api/locations/search` (`locationSearch.ts`) y `LocationModal.tsx` con patrón ARIA `combobox` (*Google Modern Web Guidance*) filtrando cuerpos de agua.
- [x] **T8 — Modelo temporal estricto (30 días / 72 horas):** implementación de `freshness.ts` (`computeFreshnessWeight`, `isEphemeralHeadline`, `formatRelativeAgeEs`), operador `when:30d` con localización dinámica por país en `GoogleNewsRssAdapter` y cobertura unitaria en `freshness.test.ts`.
- [x] **T9 — Validación server-authoritative (Agua vs. Tierra + Rutas rurales):** eliminación de metadatos no confiables del cliente, detección `WATER_BODY_TYPES` en `NominatimAdapter`, rechazo HTTP `422` (`NonLandLocationError`) sobre océanos/ríos/lagos y soporte verificado en rutas nacionales y áreas rurales.
- [x] **T10 — Comparador en lote de 6 hexágonos vecinos:** incorporación de `BatchGetCommand` (`getManyByH3Indices`), `CompareNeighborsUseCase` y `POST /api/analyze/neighbors`.
- [x] **T11 — Privacidad Ley 25.326 y Seguridad:** doble capa PII (`pii.ts` previo y posterior a Bedrock), protección anti-SSRF en `locationParser.ts`, escape HTML en `mapHelpers.ts` y publicación de `/terminos` y `/como-funciona`.
- [x] **T12 — Tema Light/Dark, Semáforo Honesto y Micro-Indicador AWS/Bedrock:** unificación de `ThemeProvider`, redacción preventiva honesta y exposición en vivo del origen de análisis (`Índice H3` / `Bedrock IA`) en `SituationalPanel.tsx`.
- [x] **T13 — Calidad Multi-Agente y Suite Documental:** verificación de `109+` pruebas Vitest, auditorías de Browser QA, Arquitectura SOLID y Seguridad, creación de `docs/brand-header.svg`, `docs/documento-base.md`, `docs/adr.md`, renovación de `README.md` y sincronización completa de `.kiro/specs/*`.

---

## Extensión Móvil Android (APK Wrapper)

- [x] **M1 — Especificación y Documentación Móvil:** creación de `.kiro/specs/mobile-specs.md` (`RF-M01–RF-M06`, `RNF-M01–RNF-M04`), incorporación de `CU-09` en `docs/casos-de-uso.md` y documentación del wrapper `mobile/` y comando EAS Build en `README.md`.
- [x] **M2 — Branding, Configuración Expo y Aislamiento:** configuración de `mobile/app.json` (`com.daparair.app`, `intentFilters` `ACTION_VIEW` para `geo:`), `mobile/eas.json` (`buildType: "apk"`), activos visuales de marca y aislamiento respecto de `tsconfig.json`, `eslint.config.mjs` y `amplify.jsonc`.
- [x] **M3 — Puente de Intents `geo:` y Contenedor WebView:** implementación del parser seguro de URIs `geo:`, `mobile/src/app/+native-intent.ts`, manejo de *cold-start*/*warm-start* (`expo-linking`), lista blanca de origen en `react-native-webview`, derivación externa («Cómo ir», `tel:`, `mailto:`), `BackHandler`, vista *offline* con reintento, sincronización de tema claro/oscuro y CSS mínimo para ocultar `/instalar` manteniendo `/terminos`.
- [x] **M4 — Auditorías, Pruebas y Verificación:** pruebas unitarias del parser `geo:` y filtro de URLs (`17/17`), auditorías ciegas de Arquitectura, Seguridad WebView y QA/UX con remediación completa, verificación de cero duplicación de dependencias (Leaflet/H3/AWS SDK) y validación de aislamiento con `pnpm run check` (`112/112`) en la raíz.
