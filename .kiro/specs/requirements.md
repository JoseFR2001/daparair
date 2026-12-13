# Requirements Specification — ¿Da para ir? (V2)

Especificación funcional (`RF1–RF8`) y no funcional (`RNF1–RNF7`) alineada con la implementación verificada en producción (`Next.js 16` + `AWS Amplify Gen 3` + `Amazon DynamoDB` + `Amazon Bedrock`).

---

## 1. Requerimientos Funcionales (`RF1–RF8`)

### RF1 — Ingreso y búsqueda accesible de ubicación
- **Entrada:** texto libre (≥ 3 caracteres), coordenadas `(lat, lng)`, enlace largo o acortado de Google Maps (`maps.app.goo.gl`, `goo.gl/maps`), o clic directo sobre el mapa interactivo.
- **Proceso:** `GET /api/locations/search?q=...` consulta Nominatim (`searchLocationSuggestions`), descarta sugerencias sobre cuerpos de agua y devuelve hasta 5 opciones deduplicadas con `Cache-Control: public, max-age=300`. Para enlaces acortados, `locationParser.ts` valida protocolo `https:` y host permitido (anti-SSRF) antes de expandir redirecciones.
- **Salida:** selección inmediata mediante `combobox` accesible por teclado o resolución directa a coordenadas válidas.

### RF2 — Análisis situacional bajo demanda y caché geoespacial H3
- **Entrada:** `POST /api/analyze` con `{ lat, lng }` o `{ input }` (y opcional `forceRefresh: boolean`), validado estrictamente con `AnalyzeRequestSchema`.
- **Proceso:** `AnalyzeZoneUseCase` calcula `h3Index = latLngToH3(lat, lng)` en resolución 8 y consulta `DynamoHexagonRepository.getByH3Index`.
  - **Cache HIT (TTL < 30 min y sin `forceRefresh`):** retorna inmediatamente desde DynamoDB junto con vecinos cacheados (`loadNeighborHexes`) sin invocar a Bedrock.
  - **Cache MISS:** ejecuta en paralelo `OpenMeteoAdapter` y `NominatimAdapter`, obtiene noticias locales vía `GoogleNewsRssAdapter`, sanitiza PII con `pii.ts`, invoca `BedrockZoneAnalyzer` (`us.amazon.nova-lite-v1:0`) con fallback a `HeuristicZoneAnalyzer`, persiste el registro validado en DynamoDB y devuelve la respuesta.
- **Salida:** JSON conforme a `AnalyzeResponseSchema` con `record`, `cacheHit`, `latencyMs`, `boundary` y `neighbors`.

### RF3 — Validación terrestre con bloqueo de cuerpos de agua y soporte rural
- **Entrada:** cualquier coordenada procesada por `POST /api/analyze`, `POST /api/reports` o `POST /api/analyze/neighbors`.
- **Proceso:** el servidor siempre resuelve la ubicación de forma autoritativa (`NominatimAdapter`); nunca confía en metadatos enviados por el cliente. Si el resultado pertenece a `WATER_BODY_TYPES` o carece de país y referencia terrestre (`city`, `town`, `village`, `municipality`, `state`, `state_district`, `county`, `road`), marca `isLand: false` y lanza `NonLandLocationError`.
- **Salida:** HTTP `422` con mensaje orientativo en `/api/analyze` y `/api/reports` (verificado en Río de la Plata y mar abierto), permitiendo rutas nacionales (p. ej. Ruta Nacional 11) y localidades rurales sobre tierra firme.

### RF4 — Modelo temporal de noticias (30 días / 72 horas)
- **Entrada:** ubicación resuelta (`city`, `neighborhood`, `country`).
- **Proceso:** `GoogleNewsRssAdapter` consulta RSS con operador `when:30d` y parámetros `hl/gl/ceid` según país. `freshness.ts` descarta (`peso = 0`) artículos mayores a 30 días y eventos efímeros (`piquete`, `corte de calle/ruta`, `tormenta`, `granizo`, `inundación`, `anegamiento`, `niebla`, `alerta meteorológica`) con más de **72 horas**. Los titulares vigentes reciben peso determinista (`0–3 d: 1.0`, `4–14 d: 0.5`, `15–30 d: 0.25`) enviado tanto al scoring heurístico como al prompt de Bedrock.
- **Salida:** fuentes ordenadas por frescura y fecha, evitando falsos positivos por incidentes antiguos.

### RF5 — Comparación en lote de 6 hexágonos vecinos
- **Entrada:** `POST /api/analyze/neighbors` con `{ h3Index }` validado con `CompareNeighborsRequestSchema` e `isValidH3Cell`.
- **Proceso:** `CompareNeighborsUseCase` obtiene los 6 vecinos equidistantes (`getNeighborH3Cells`), ejecuta una única lectura en lote (`BatchGetCommand` vía `getManyByH3Indices`) y analiza en paralelo únicamente los vecinos no cacheados, omitiendo de forma silenciosa las celdas sobre agua (`NonLandLocationError`).
- **Salida:** `CompareNeighborsResponse` con los 6 vecinos (`boundary`, `riskLevel`, `riskScore`, `neighborhood` cuando aplica), `cachedCount` y `analyzedCount`.

### RF6 — Reporte comunitario anónimo en vivo
- **Entrada:** `POST /api/reports` con `{ lat, lng, description, category? }` validado con `ReportRequestSchema`.
- **Proceso:** `SubmitReportUseCase` verifica que el punto esté en tierra firme, ejecuta análisis y anonimización doble capa (`sanitizePiiText` + `BedrockZoneAnalyzer.analyzeReport`), descarta reportes irrelevantes (`accepted: false`, HTTP `200`) y, si es relevante, recalcula `riskScore` y `riskLevel`, actualiza `recentEvents` y `categories`, y persiste en DynamoDB (`accepted: true`, HTTP `201`).
- **Salida:** `SubmitReportResponse` con `accepted`, `message`, `analysis` y `record` actualizado reflejado en el mapa.

### RF7 — Integración PWA y Web Share Target desde WhatsApp
- **Entrada:** usuario instala la PWA desde `/instalar` y comparte una ubicación desde WhatsApp (Android) o abre el acceso directo (iOS).
- **Proceso:** `public/manifest.json` expone `share_target` (`GET /` con parámetros `title`, `text`, `url`). Al cargar `/`, `extractShareTargetRequest` parsea coordenadas, URLs o texto compartido y dispara automáticamente el análisis.
- **Salida:** análisis inmediato sin instalar APK ni depender de WhatsApp Business Cloud API.

### RF8 — Transparencia, observabilidad y navegación externa
- **Entrada:** navegación a `/como-funciona`, `/instalar`, `/terminos` o inspección del panel situacional en `/`.
- **Proceso:** expone el indicador en vivo de origen y latencia (`Índice H3` en ms desde DynamoDB vs. `Bedrock IA` en segundos), enlaces verificables a fuentes RSS, accesos directos a **Google Maps**, **Waze** y **Uber** (`buildNavigationLinks`), y marco legal orientativo (911 y Ley 25.326).
- **Salida:** trazabilidad completa para el usuario final y para evaluación técnica.

---

## 2. Requerimientos No Funcionales (`RNF1–RNF7`)

| ID | Categoría | Requisito | Evidencia verificada |
|---|---|---|---|
| **RNF1** | Rendimiento | Lectura Cache HIT `< 100 ms` dentro de AWS (`us-east-2`); timeouts de `4–6 s` en APIs externas. | `371 ms` medidos desde local hacia AWS remoto; `< 100 ms` in-region. |
| **RNF2** | Costo (FinOps) | Bedrock invocado solo en escrituras (Cache MISS y reportes); DynamoDB `PAY_PER_REQUEST`. | Verificado en `AnalyzeZoneUseCase` y `DynamoHexagonRepository`. |
| **RNF3** | Privacidad | Cumplimiento Ley 25.326: sanitización PII determinista previa y posterior + prompt de sistema en Bedrock; sin registro ni GPS persistente. | `pii.ts`, `bedrockAnalyzer.ts` y `/terminos`. |
| **RNF4** | Seguridad | Validación Zod en fronteras y `env.ts` sin fallbacks hardcodeados; protección anti-SSRF y anti-*cache poisoning*. | `env.ts`, `locationParser.ts`, auditoría de seguridad PASS. |
| **RNF5** | Resiliencia | Fallback automático a `HeuristicZoneAnalyzer` ante errores de Bedrock y a `InMemoryHexagonRepository` sin variables AWS locales. | Factories en `bedrockAnalyzer.ts` y `dynamoRepository.ts`. |
| **RNF6** | Accesibilidad y UX | Tema Light/Dark consistente, contraste WCAG AA, navegación por teclado y soporte Desktop (`1280×800`) + Mobile (`390×844`). | `ThemeProvider`, `LocationModal`, Browser QA PASS. |
| **RNF7** | Mantenibilidad | Feature-Sliced Architecture con DAG acíclico, principios SOLID, `0` errores TS/ESLint y suite Vitest. | `109+` pruebas pasando, `pnpm check` y `pnpm build` limpios. |
