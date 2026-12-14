# Documento Base de Ingeniería — ¿Da para ir?

**Especificación técnica integral del radar situacional urbano y climático sobre AWS.**  
Este documento unifica el contexto de negocio, los requerimientos verificados, el modelo geoespacial-temporal, la arquitectura cloud y los controles de privacidad y calidad de la versión **V2** desplegada en producción.

---

## 1. Metadatos del Proyecto

| Atributo | Valor |
|---|---|
| **Nombre del sistema** | ¿Da para ir? (`daparair`) |
| **Competencia / Reto** | Hackathon Código Facilito + AWS — **Reto 5: Productividad laboral** |
| **Producción** | [https://daparair.amplify.app](https://daparair.amplify.app) (`AWS Amplify Gen 3 · us-east-2`) |
| **Stack principal** | Next.js 16.5, React 19, TypeScript 5, Tailwind CSS 4, Uber H3 (`h3-js`), Leaflet, Zod 4, Vitest 5 |
| **Servicios AWS** | AWS Amplify Gen 3, Amazon DynamoDB (`HexagonRiskIndex`), Amazon Bedrock (`us.amazon.nova-lite-v1:0`), IAM |
| **Autor** | José Francisco Rafael Mendoza ([@JoseFR2001](https://github.com/JoseFR2001)) |
| **Documentos relacionados** | [`README.md`](../README.md) · [`docs/adr.md`](adr.md) · [`.kiro/specs/architecture.md`](../.kiro/specs/architecture.md) |

---

## 2. Problemática y Justificación

### Contexto operativo

Quienes trabajan en movilidad y servicios de última milla —repartidores, conductores de aplicaciones, técnicos a domicilio y vendedores que coordinan entregas presenciales— toman decenas de decisiones de traslado cada jornada bajo presión de tiempo. Aceptar un pedido o viaje sin conocer el contexto climático, vial o de incidentes recientes en el destino implica riesgos físicos, demoras no compensadas y pérdida directa de ingresos.

### Cuatro brechas críticas en las herramientas actuales

1. **Fragmentación informativa:** evaluar una zona exige consultar por separado mapas, pronóstico meteorológico, portales de noticias locales y grupos de mensajería.
2. **Contaminación por noticias obsoletas:** los buscadores web devuelven incidentes de meses o años atrás sin distinguir si un corte de calle, piquete o tormenta sigue vigente.
3. **Ineficiencia de los chatbots LLM en vivo:** invocar modelos generativos en cada consulta agrega latencia de varios segundos, respuestas no deterministas y costos proporcionales al volumen de consultas.
4. **Riesgo de privacidad en reportes comunitarios:** los canales informales (grupos de chat o redes sociales) exponen patentes, nombres propios, documentos y direcciones exactas sin controles legales.

### Propuesta de valor

**¿Da para ir?** reemplaza esa verificación manual de varios minutos por una consulta unificada en segundos mediante **Write-Time AI Enrichment**: indexa señales públicas y reportes anonimizados por celda hexagonal **H3 (resolución 8, ~0,7 km²)** en **Amazon DynamoDB**, reservando **Amazon Bedrock** exclusivamente para sintetizar celdas vencidas o nuevos reportes.

---

## 3. Usuarios Objetivo

| Perfil de usuario | Situación habitual | Dolor principal | Valor que obtiene |
|---|---|---|---|
| **Repartidores (PedidosYa, Rappi, mensajería)** | Reciben un punto de entrega en un barrio desconocido o con lluvia inminente. | Decidir en segundos si aceptar el envío o anticipar desvíos. | Comparte la ubicación desde WhatsApp o busca la zona y obtiene semáforo, clima y resumen en segundos. |
| **Conductores (Uber, DiDi, remises)** | Evalúan traslados nocturnos o corredores con posibles cortes y anegamientos. | Falta de visibilidad rápida de cortes recientes y zonas alternativas cercanas. | Consulta la celda destino y compara los 6 hexágonos vecinos en un clic. |
| **Técnicos a domicilio y ventas de Marketplace** | Coordinan visitas o entregas en puntos no habituales. | Incertidumbre sobre condiciones del entorno sin estigmatizar barrios. | Revisa alertas recientes verificables con enlaces a fuentes públicas y navegación directa. |
| **Ciudadanos en traslados cotidianos** | Planifican una salida o recorrido por una zona nueva. | Sobrecarga informativa y alertas desactualizadas. | Semáforo claro, consejo preventivo neutral y reporte comunitario anónimo. |

---

## 4. Objetivo General y Objetivos Específicos

### Objetivo General

Proveer una plataforma web y PWA de consulta geoespacial rápida, auditable y respetuosa de la privacidad sobre AWS que sintetice señales climáticas, periodísticas recientes y comunitarias para mejorar la toma de decisiones previa al traslado.

### Matriz de Objetivos Específicos y Trazabilidad

| ID | Objetivo específico | Evidencia verificable en el repositorio |
|---|---|---|
| **OE1** | Consolidar señales de clima, noticias locales y reportes en una sola pantalla y desde WhatsApp (PWA Share Target). | `public/manifest.json`, `src/app/instalar/page.tsx`, `src/features/world-map/WorldMapExperience.tsx` |
| **OE2** | Servir consultas pre-indexadas en `< 100 ms` dentro de AWS usando celdas H3 resolución 8 y lecturas en lote. | `src/features/aws-client/dynamoRepository.ts` (`GetCommand`, `BatchGetCommand`), `src/features/risk-analysis/h3Utils.ts` |
| **OE3** | Eliminar falsos positivos por desactualización mediante decaimiento temporal `72 h / 30 días`. | `src/features/risk-analysis/freshness.ts`, `src/features/risk-analysis/adapters/googleNewsRssAdapter.ts` |
| **OE4** | Garantizar integridad geográfica bloqueando cuerpos de agua sin afectar rutas ni zonas rurales. | `src/features/risk-analysis/adapters/nominatimAdapter.ts`, `src/features/risk-analysis/analyzeZoneUseCase.ts` |
| **OE5** | Cumplir la Ley 25.326 mediante anonimización en doble capa y ausencia de rastreo persistente. | `src/features/risk-analysis/pii.ts`, `src/features/aws-client/bedrockAnalyzer.ts`, `src/app/terminos/page.tsx` |
| **OE6** | Sostener calidad de ingeniería con arquitectura modular SOLID, Zod estricto y pruebas automatizadas. | `src/features/risk-analysis/ports.ts`, `src/features/aws-client/env.ts`, `109+` tests en Vitest |

---

## 5. Alcances y Límites

### Qué SÍ hace el sistema

- Analiza cualquier punto terrestre del mundo a partir de texto con autocompletado, coordenadas `(lat, lng)`, enlaces completos o acortados de Google Maps, clic en el mapa o ubicación compartida vía PWA Share Target.
- Combina datos en vivo de **Open-Meteo**, geocodificación de **Nominatim**, titulares locales de **Google News RSS** (`when:30d`) y reportes comunitarios anónimos.
- Calcula un índice orientativo (`LOW` / `MODERATE` / `HIGH`) presentado con lenguaje honesto (`Da para ir`, `Ir con cuidado`, `Mejor evitar`) sin prometer riesgo cero.
- Expone el origen y tiempo real de cada respuesta (`Índice H3` desde DynamoDB vs. `Bedrock IA` en síntesis en vivo) y permite comparar los 6 hexágonos adyacentes.

### Qué NO hace el sistema

- **No reemplaza al 911 ni a servicios oficiales de emergencia:** es una herramienta orientativa preventiva.
- **No realiza scraping invasivo de diarios:** consume exclusivamente RSS público con ventana acotada y timeouts estrictos.
- **No estigmatiza barrios ni clasifica zonas como "prohibidas":** emite recomendaciones preventivas neutras respaldadas por fuentes visibles.
- **No requiere cuentas de usuario ni almacena historial personal o GPS en segundo plano.**
- **No analiza cuerpos de agua abiertos (océanos, ríos, lagos):** responde HTTP `422` para prevenir resultados espurios.

---

## 6. Requerimientos Funcionales y No Funcionales

### Requerimientos Funcionales (`RF1–RF8`)

| ID | Requerimiento | Criterio de aceptación verificado |
|---|---|---|
| **RF1** | **Ingreso y búsqueda accesible de ubicación** | Soporta autocompletado accesible (`GET /api/locations/search`), coordenadas directas, enlaces de Google Maps (`maps.app.goo.gl`, `goo.gl/maps`, URLs largas) y clic en mapa. |
| **RF2** | **Análisis situacional bajo demanda y caché H3** | `POST /api/analyze` calcula el `h3Index` (resolución 8), sirve desde DynamoDB si el TTL (30 min) está vigente o ingesta fuentes + Bedrock en caso de Cache MISS. |
| **RF3** | **Validación terrestre y bloqueo de cuerpos de agua** | Rechaza coordenadas sobre océanos, ríos o lagos con HTTP `422` (`NonLandLocationError`) mientras permite rutas, autopistas y localidades rurales en tierra firme. |
| **RF4** | **Filtrado temporal de noticias (30 días / 72 horas)** | Consulta RSS con `when:30d`, aplica localización por país, descarta eventos efímeros mayores a 72 horas y pondera por antigüedad (`1.0 / 0.5 / 0.25`). |
| **RF5** | **Comparación en lote de 6 hexágonos vecinos** | `POST /api/analyze/neighbors` recupera celdas vecinas en un `BatchGetCommand` y analiza únicamente los vecinos terrestres no cacheados, omitiendo agua sin fallar. |
| **RF6** | **Reporte ciudadano anónimo en vivo** | `POST /api/reports` valida relevancia, anonimiza PII en doble capa, recalcula el puntaje/nivel del hexágono y persiste el evento actualizado en DynamoDB. |
| **RF7** | **Integración PWA, Share Target y APK Android (`DaParaIr.apk`)** | `public/manifest.json` registra `share_target` (`GET /` con `url`, `text`, `title`) y la extensión móvil en `mobile/` (`DaParaIr.apk`, release `v1.0.0-android`) registra el *intent* `geo:` para «Abrir con» desde WhatsApp, ambos guiados en `/instalar`. |
| **RF8** | **Transparencia, observabilidad y navegación externa** | Ofrece `/como-funciona`, `/terminos`, indicador en vivo `Índice H3` / `Bedrock IA` y accesos directos a Google Maps, Waze y Uber. |

### Requerimientos No Funcionales (`RNF1–RNF7`)

| ID | Atributo | Requisito medible |
|---|---|---|
| **RNF1** | **Latencia de lectura** | Lectura pre-indexada `< 100 ms` dentro de AWS (`us-east-2`) para Cache HIT; timeouts acotados (`4–6 s`) en adaptadores externos. |
| **RNF2** | **Eficiencia de costos (FinOps)** | Inferencia de Amazon Bedrock acotada únicamente a escrituras (Cache MISS y reportes), con DynamoDB en modo `PAY_PER_REQUEST`. |
| **RNF3** | **Privacidad (Ley 25.326)** | Sanitización determinista previa y posterior (`pii.ts`) + instrucciones de sistema en Bedrock; sin PII persistida ni cuentas de usuario. |
| **RNF4** | **Seguridad en fronteras** | Validación estricta con Zod en todas las rutas API y `env.ts`; lista blanca anti-SSRF en `locationParser.ts`; validación geográfica *server-authoritative*. |
| **RNF5** | **Resiliencia y degradación controlada** | Fallback automático a `HeuristicZoneAnalyzer` ante errores de Bedrock y degradación segura a `InMemoryHexagonRepository` si falta configuración local. |
| **RNF6** | **Accesibilidad y UX responsive** | Soporte Light/Dark unificado (`ThemeProvider`), contraste WCAG AA, `combobox` accesible por teclado y soporte móvil (`390×844`) + escritorio (`1280×800`). |
| **RNF7** | **Mantenibilidad y verificabilidad** | Arquitectura Feature-Sliced con DAG acíclico, principios SOLID, `0` errores de TypeScript/ESLint y suite automatizada en Vitest (`109+` pruebas). |

---

## 7. Modelo Geoespacial H3 y Decaimiento Temporal

### Indexación Geoespacial

- **Teselación:** **Uber H3 resolución 8** (`latLngToH3`, área promedio ~0,737 km², arista ~461 m).
- **Vecindad:** cálculo inmediato del anillo k=1 (`gridDisk` → 6 celdas equidistantes sin sesgo diagonal) para comparar sectores cercanos en lote.
- **Caché:** TTL por celda de **30 minutos** (`DEFAULT_CACHE_TTL_MS = 30 * 60 * 1000`) con refresco forzado opcional (`forceRefresh`).

### Decaimiento Temporal de Noticias (`freshness.ts`)

Para evitar que incidentes pasados distorsionen el semáforo actual, cada titular recibido desde Google News RSS (`when:30d`) recibe un peso determinista en `[0, 1]`:

| Antigüedad del titular | Evento efímero *(piquete, corte de calle/ruta, tormenta, granizo, anegamiento, niebla, alerta meteorológica)* | Evento de contexto general *(seguridad, incidentes mayores)* |
|---|---|---|
| **0 a 3 días (≤ 72 h)** | `1.0` (activo) | `1.0` (activo) |
| **4 a 14 días** | **`0` (descartado)** | `0.5` (contexto reciente) |
| **15 a 30 días** | **`0` (descartado)** | `0.25` (contexto histórico reciente) |
| **Más de 30 días** | **`0` (descartado)** | **`0` (descartado)** |
| **Sin fecha válida** | **`0` (descartado)** | `0.35` |

### Escala de Semáforo y Scoring (`scoring.ts`)

| Puntaje (`riskScore`) | Nivel (`riskLevel`) | Etiqueta UI | Subtítulo honesto |
|---|---|---|---|
| `0 – 34` | `LOW` | **Da para ir** | Sin alertas públicas recientes |
| `35 – 64` | `MODERATE` | **Ir con cuidado** | Alertas o antecedentes recientes en la zona |
| `65 – 100` | `HIGH` | **Mejor evitar** | Incidentes graves o alerta climática activa |

### Guard de Cuerpos de Agua con Soporte Rural

`NominatimAdapter` clasifica cualquier resultado cuyo `category`, `class`, `type` o `addresstype` pertenezca a `WATER_BODY_TYPES` (`waterway`, `river`, `stream`, `canal`, `water`, `lake`, `reservoir`, `pond`, `bay`, `sea`, `ocean`, `strait`, `estuary`, `wetland`, `reef`, `coastline`) o carezca de país/referencia terrestre (`city`, `town`, `village`, `municipality`, `state`, `state_district`, `county`, `road`) como `isLand: false`. Esto bloquea ríos y océanos con HTTP `422` mientras mantiene analizables rutas nacionales y zonas rurales.

---

## 8. Arquitectura AWS y Patrones de Diseño

### Flujo de Datos y Capas

1. **Capa de Presentación (`src/app/*`, `src/features/world-map/*`, `how-it-works`, `install-app`, `legal`, `theme`):** Next.js 16 App Router, Leaflet 2D interactivo, vista global inicial `cobe`, paneles responsive y gestión unificada de tema.
2. **Capa de Frontera HTTP (`src/app/api/*`):** 4 Route Handlers validados con `Zod` (`POST /api/analyze`, `POST /api/analyze/neighbors`, `POST /api/reports`, `GET /api/locations/search`).
3. **Capa de Dominio y Casos de Uso (`src/features/risk-analysis/*`):** `AnalyzeZoneUseCase`, `CompareNeighborsUseCase`, `SubmitReportUseCase`, puertos (`RiskReader`, `RiskWriter`, `HexagonRepository`, `AiAnalyzer`) y adaptadores externos desacoplados.
4. **Capa de Infraestructura AWS (`src/features/aws-client/*`):** `DynamoHexagonRepository` (`GetCommand`, `BatchGetCommand`, `PutCommand`), `BedrockZoneAnalyzer` (`ConverseCommand` sobre `us.amazon.nova-lite-v1:0`), `HeuristicZoneAnalyzer` y `env.ts`.

Los detalles completos del DAG y la justificación de cada decisión se encuentran en [`.kiro/specs/architecture.md`](../.kiro/specs/architecture.md) y [`docs/adr.md`](adr.md).

### Extensión Móvil Android (`DaParaIr.apk` en `mobile/`)

Para cubrir el flujo nativo de Android al tocar una burbuja de ubicación en WhatsApp (*intent* `ACTION_VIEW` con esquema `geo:` en el selector **«Abrir con»**, inaccesible para el estándar PWA `share_target`), el repositorio incorpora el subdirectorio aislado `mobile/`:

- **Stack móvil:** **Expo SDK 58** + **`react-native-webview`** + **`expo-linking`** (paquete `com.daparair.app`), sin duplicar dependencias de Leaflet, Uber H3 ni AWS SDK.
- **Integración con producción:** intercepta `geo:` en `mobile/src/app/+native-intent.ts`, valida rangos geográficos (`lat ∈ [-90, 90]`, `lng ∈ [-180, 180]`) y carga `https://daparair.amplify.app/?lat=...&lng=...` o `/?q=...` dentro de un `WebView` con lista blanca estricta de origen.
- **Distribución y transparencia:** publicado como **`DaParaIr.apk`** en GitHub Releases ([`v1.0.0-android`](https://github.com/JoseFR2001/daparair/releases/tag/v1.0.0-android)) y enlazado directamente desde `/instalar`. Al distribuirse fuera de Google Play Store, el usuario puede aceptar el aviso preventivo de Play Protect (*«Instalar de todas formas»*) y auditar el código fuente completo en `mobile/`. Ver `ADR-007` en [`docs/adr.md`](adr.md) y [`.kiro/specs/mobile-specs.md`](../.kiro/specs/mobile-specs.md).

---

## 9. Seguridad y Privacidad

| Control | Mecanismo implementado | Ubicación |
|---|---|---|
| **Anonimización PII en doble capa (Ley 25.326)** | Regex determinista que redacta patentes (Mercosur y formato anterior), DNI/CUIT/CUIL, correos, teléfonos y alturas catastrales antes de enviar a Bedrock y después de recibir su salida. | `src/features/risk-analysis/pii.ts`, `src/features/aws-client/bedrockAnalyzer.ts` |
| **Protección anti-SSRF** | La expansión de enlaces acortados solo permite `https://` sin credenciales ni puertos explícitos hacia los hosts exactos `maps.app.goo.gl` y `goo.gl/maps/*`, con timeout de 6 segundos. | `src/features/risk-analysis/locationParser.ts` |
| **Prevención de *cache poisoning* (Server-Authoritative)** | El servidor ignora metadatos geográficos no confiables enviados por el cliente y resuelve país, ciudad, barrio y condición terrestre siempre desde el backend. | `src/features/risk-analysis/analyzeZoneUseCase.ts`, `src/app/api/analyze/route.ts` |
| **Configuración AWS sin fallbacks inseguros** | `AwsEnvSchema` valida `AWS_REGION`, `DYNAMODB_TABLE_NAME`, `BEDROCK_MODEL_ID` y el opcional `DYNAMODB_ENDPOINT`; nunca existen claves embebidas ni valores por defecto de cuentas AWS. | `src/features/aws-client/env.ts` |
| **Prevención de XSS en marcadores de mapa** | Escape estricto de texto (`escapeHtml`) antes de componer contenido dinámico de tooltips o popups. | `src/features/world-map/mapHelpers.ts` |

---

## 10. Estrategia de Calidad, Pruebas y Benchmarks

- **Pruebas automatizadas (`Vitest` + Testing Library):** `109+` pruebas cubriendo parsers de ubicación y enlaces acortados, decaimiento temporal `72h/30d`, sanitización PII, validación estricta de entorno, casos de uso con repositorios/adaptadores dobles, componentes de búsqueda accesible, tema Light/Dark y páginas legales/informativas.
- **Compuerta de calidad (`pnpm check` + `pnpm build`):** verificación obligatoria de `tsc --noEmit`, ESLint y suite completa de pruebas antes de cada despliegue.
- **Resultados verificados en vivo:**
  - Cache HIT medido en `371 ms` desde entorno local contra AWS remoto (`us-east-2`) y `< 100 ms` dentro de la región AWS.
  - Rechazo HTTP `422` verificado en Río de la Plata y mar abierto; análisis habilitado sobre corredores terrestres como Ruta Nacional 11.
  - Auditorías dedicadas de Browser QA (Desktop y Mobile, Light y Dark), arquitectura SOLID y seguridad con veredicto **PASS**.

---

## 11. Licencias y Atribuciones

El sistema utiliza componentes de código abierto y fuentes de datos abiertas respetando sus licencias y requisitos de atribución:

| Componente / Fuente | Licencia / Atribución | Alcance en el proyecto |
|---|---|---|
| **Expo SDK (`mobile/LICENSE`)** | MIT License | Wrapper móvil Android (`DaParaIr.apk`) en `mobile/` |
| **Next.js / React** | MIT License | Framework web App Router, Route Handlers e interfaz React 19 |
| **Leaflet** | BSD-2-Clause License | Motor cartográfico 2D interactivo y capa hexagonal H3 |
| **Uber H3 (`h3-js`)** | Apache-2.0 License | Indexación espacial hexagonal resolución 8 y anillo vecino |
| **OpenStreetMap & Nominatim** | ODbL (Open Database License) | Geocodificación, autocompletado y filtro de cuerpos de agua |
| **Esri / ArcGIS Dark Gray Basemap** | Esri Attribution (keyless) | Mapa base oscuro en modo Dark |
| **Open-Meteo** | CC BY 4.0 (datos meteorológicos abiertos) | Datos meteorológicos en vivo y alertas climáticas |

---

## 12. Roadmap Futuro

1. **Integración con feeds oficiales locales (SMN / Defensa Civil / tránsito municipal):** agregar nuevos `DataSourceAdapter` sin modificar los casos de uso existentes (principio Open/Closed).
2. **Expiración nativa por TTL en Amazon DynamoDB:** habilitar atributo `ttl` en la tabla `HexagonRiskIndex` para depuración automática de celdas inactivas.
3. **Alertas por corredor de viaje:** evaluar en lote una secuencia de celdas H3 a lo largo de una ruta origen–destino para conductores y repartidores.
4. **Telemetría estructurada en Amazon CloudWatch:** métricas de ratio Cache HIT/MISS, latencia p95 y tasa de fallback heurístico.
