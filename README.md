<div align="center">

<img src="docs/brand-header.svg" alt="¿Da para ir?" width="300" />

<h3>Radar situacional urbano y climático para decidir en segundos antes de salir.</h3>

<p>
  <a href="https://nextjs.org/"><img src="https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 16" /></a>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white" alt="React 19" /></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5" /></a>
  <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" /></a>
  <a href="https://aws.amazon.com/amplify/"><img src="https://img.shields.io/badge/AWS_Amplify-Gen_3-FF9900?style=flat-square&logo=awsamplify&logoColor=white" alt="AWS Amplify Gen 3" /></a>
  <a href="https://aws.amazon.com/dynamodb/"><img src="https://img.shields.io/badge/Amazon_DynamoDB-H3_Index-4053D6?style=flat-square&logo=amazondynamodb&logoColor=white" alt="Amazon DynamoDB" /></a>
  <a href="https://aws.amazon.com/bedrock/"><img src="https://img.shields.io/badge/Amazon_Bedrock-Nova_Lite-232F3E?style=flat-square&logo=amazonaws&logoColor=white" alt="Amazon Bedrock Nova Lite" /></a>
  <br />
  <a href="https://h3geo.org/"><img src="https://img.shields.io/badge/Uber_H3-Resolución_8-1D4ED8?style=flat-square" alt="Uber H3" /></a>
  <a href="https://leafletjs.com/"><img src="https://img.shields.io/badge/Leaflet-1.9-199900?style=flat-square&logo=leaflet&logoColor=white" alt="Leaflet" /></a>
  <a href="https://zod.dev/"><img src="https://img.shields.io/badge/Zod-4-3E67B1?style=flat-square&logo=zod&logoColor=white" alt="Zod" /></a>
  <a href="https://vitest.dev/"><img src="https://img.shields.io/badge/Vitest-5-6E9F18?style=flat-square&logo=vitest&logoColor=white" alt="Vitest" /></a>
  <a href="https://web.dev/explore/progressive-web-apps"><img src="https://img.shields.io/badge/PWA-Share_Target-0D9488?style=flat-square" alt="PWA Share Target" /></a>
</p>

<p>
  <a href="https://daparair.amplify.app"><strong>Demo en Producción</strong></a> ·
  <a href="https://github.com/JoseFR2001/daparair/releases/download/v1.0.0-android/DaParaIr.apk"><strong>Descargar APK Android (DaParaIr.apk)</strong></a> ·
  <a href="docs/documento-base.md">Documento Base</a> ·
  <a href="docs/adr.md">ADRs</a> ·
  <a href=".kiro/specs/scope-and-requirements.md">Especificaciones</a> ·
  <strong>Código Facilito + AWS Hackathon (Reto 5: Productividad laboral)</strong>
</p>

</div>

---

## Resumen Ejecutivo

**¿Da para ir?** sintetiza clima en tiempo real, noticias locales recientes (con decaimiento temporal estricto de 30 días / 72 horas) y reportes comunitarios anónimos en un semáforo situacional claro (**`Da para ir`** · **`Ir con cuidado`** · **`Mejor evitar`**) sobre celdas hexagonales **Uber H3** de ~0,7 km².

Su innovación arquitectónica central es el **Write-Time AI Enrichment**: **Amazon Bedrock** (`us.amazon.nova-lite-v1:0`) se ejecuta únicamente cuando una celda H3 vence su TTL (30 minutos) o recibe un reporte comunitario (con refresco de clima Open-Meteo cada 10 minutos sin re-invocar IA, y reportes persistidos en historial pero activos solo durante 30 minutos); las lecturas posteriores se sirven directamente desde **Amazon DynamoDB** (`GetItem` y `BatchGetItem`) en **< 100 ms dentro de la región AWS**, con costo marginal cercano a cero y cumplimiento estricto de privacidad bajo la **Ley 25.326**.

> ### Descarga directa Android (`DaParaIr.apk`)
>
> - **Descarga directa:** [**`DaParaIr.apk` (v1.0.0-android)**](https://github.com/JoseFR2001/daparair/releases/download/v1.0.0-android/DaParaIr.apk) · [**Ver página del Release en GitHub**](https://github.com/JoseFR2001/daparair/releases/tag/v1.0.0-android)
> - **Integración nativa con WhatsApp:** registra el *intent* `geo:` para abrir ubicaciones de WhatsApp directamente desde **«Abrir con → ¿Da para ir?»** (también disponible desde [`/instalar`](https://daparair.amplify.app/instalar)).
> - **Aviso de Play Protect:** al distribuirse fuera de Google Play Store, Android puede mostrar una advertencia preventiva de Google Play Protect; selecciona **«Instalar de todas formas»** para completar la instalación.
> - **Código fuente 100 % auditable:** el código completo del contenedor APK reside en el subdirectorio aislado [`mobile/`](mobile/).

---

## La Problemática

Trabajadores de última milla —repartidores de **PedidosYa / Rappi**, conductores de **Uber / DiDi**, técnicos a domicilio y vendedores que coordinan entregas de **Marketplace**— así como cualquier persona que visita una zona desconocida, deben decidir en segundos si conviene aceptar un viaje, ajustar su ruta o tomar precauciones adicionales.

El ecosistema actual presenta **cuatro fallas estructurales** que reducen la productividad laboral y aumentan la incertidumbre operativa:

| # | Problema identificado | Impacto operativo | Cómo lo resuelve ¿Da para ir? |
|---|---|---|---|
| **1** | **Fragmentación de fuentes** | Revisar clima, alertas viales, portales de noticias y grupos locales en 4 o 5 aplicaciones distintas consume minutos valiosos antes de aceptar un servicio. | Centraliza señales climáticas, geográficas, periodísticas y comunitarias en un único panel con enlace directo a Google Maps, Waze y Uber. |
| **2** | **Falsos positivos por noticias antiguas** | Los buscadores tradicionales mezclan tormentas, cortes de ruta o incidentes de hace meses con la situación actual, generando falsas alarmas. | Aplica ventana estricta de **30 días**, caducidad automática de **72 horas** para eventos efímeros y decaimiento determinista (`1.0 / 0.5 / 0.25`). |
| **3** | **Chatbots de IA lentos y costosos** | Invocar un LLM conversacional en cada consulta introduce latencias de varios segundos, respuestas inconsistentes y costos crecientes por usuario. | Pre-indexa el análisis por celda H3 en **DynamoDB** (**Write-Time AI Enrichment**) y entrega lecturas inmediatas sin volver a invocar Bedrock. |
| **4** | **Exposición de datos personales (PII)** | Compartir direcciones exactas o reportes con nombres, DNI o patentes vulnera la privacidad de vecinos y trabajadores. | Sin registro ni rastreo GPS persistente, más anonimización automática en doble capa (**regex determinista + Amazon Bedrock**, Ley 25.326). |

---

## Objetivo General y Objetivos Específicos

### Objetivo General

Construir un radar situacional urbano y climático de baja latencia sobre AWS que permita a trabajadores de última milla y ciudadanos evaluar condiciones recientes de cualquier zona terrestre del mundo en segundos, sin comprometer la privacidad ni incurrir en costos lineales de inferencia por consulta.

### Objetivos Específicos

1. **Reducir el tiempo de verificación previa a un traslado** consolidando clima en vivo, noticias locales filtradas y reportes comunitarios en una vista única accesible desde web o compartiendo ubicaciones directamente desde WhatsApp.
2. **Garantizar lecturas de baja latencia (< 100 ms in-region)** mediante pre-indexación geoespacial **Uber H3 (resolución 8)** en **Amazon DynamoDB** (`GetItem` y `BatchGetItem` para celdas vecinas).
3. **Eliminar falsos positivos por desactualización** aplicando un modelo de decaimiento temporal diferenciado (**72 horas** para eventos efímeros y **30 días** para contexto reciente) validado con pruebas unitarias.
4. **Asegurar integridad geográfica y resistencia a abuso** mediante validación *server-authoritative* con bloqueo de cuerpos de agua (HTTP `422`), soporte para rutas y áreas rurales en tierra firme, y protección anti-SSRF en enlaces acortados de Google Maps.
5. **Proteger los datos personales por diseño (Ley 25.326)** combinando sanitización determinista previa y posterior (`pii.ts`) con instrucciones obligatorias de anonimización en **Amazon Bedrock**.
6. **Mantener una arquitectura auditable y mantenible** basada en Feature-Sliced Architecture, principios SOLID, validación estricta de contratos con **Zod** y cobertura automatizada en **Vitest**.

---

## Funcionalidades y Rutas del Sistema

| Ruta | Propósito | Capacidades clave |
|---|---|---|
| **`/`** | Radar interactivo principal | Búsqueda accesible con autocompletado (*Google Modern Web Guidance*: `combobox`, navegación por teclado y debounce), enlaces de Google Maps o coordenadas directas, mapa interactivo Leaflet + vista global `cobe`, semáforo honesto (`Da para ir`, `Ir con cuidado`, `Mejor evitar`), indicador en vivo de origen (**`Índice H3`** desde DynamoDB vs. **`Bedrock IA`** en síntesis fresca), comparador en lote de los 6 hexágonos vecinos y reportes comunitarios anónimos. |
| **`/como-funciona`** | Explicabilidad técnica y operativa | Recorrido visual del flujo de decisión, comparativa geométrica de hexágonos H3 frente a grillas cuadradas y diagrama interactivo de la arquitectura AWS. |
| **`/instalar`** | Integración PWA y descarga APK | Guía de instalación ligera PWA (**0 MB**, sin tiendas) con **Web Share Target** (`public/manifest.json`) y enlace de descarga directa del contenedor Android [**`DaParaIr.apk`**](https://github.com/JoseFR2001/daparair/releases/download/v1.0.0-android/DaParaIr.apk) para el selector nativo **«Abrir con»** (`geo:`) desde WhatsApp. En iOS se instala a pantalla completa desde Safari. |
| **`/terminos`** | Transparencia legal y privacidad | Naturaleza orientativa del semáforo, recordatorio del **911** ante emergencias, explicación de ventanas temporales (`30d / 72h`) y cumplimiento de la **Ley 25.326**. |

### Capacidades técnicas destacadas

- **Autocompletado accesible y seguro:** `GET /api/locations/search` filtra cuerpos de agua, valida entradas con `Zod` y responde con cabeceras de caché (`Cache-Control: public, max-age=300`).
- **Validación terrestre inteligente:** rechaza océanos, ríos y lagos (HTTP `422`) evitando falsos positivos sobre agua, mientras preserva rutas nacionales, autopistas y zonas rurales sobre tierra firme.
- **Comparador de sectores vecinos:** `POST /api/analyze/neighbors` consulta los 6 hexágonos adyacentes en un único `BatchGetItem` y analiza bajo demanda únicamente los vecinos terrestres faltantes.
- **Indicador de observabilidad en vivo:** el panel situacional expone el origen real de cada consulta (`Índice H3` con latencia en ms al leer de DynamoDB, o `Bedrock IA` con duración en segundos cuando sintetiza en vivo).

### Diagrama de Casos de Uso (Interacción de Usuarios)

<div align="center">
  <img src="docs/use-case-diagram.svg" alt="Diagrama de Casos de Uso UML — ¿Da para ir?" width="960" />
</div>

> El detalle paso a paso de cada interacción (`CU-01` a `CU-09`, actores, precondiciones, flujos alternativos y manejo de errores HTTP `400`/`422`) está documentado en [**`docs/casos-de-uso.md`**](docs/casos-de-uso.md).

---

## Arquitectura AWS e Integraciones

```mermaid
flowchart LR
    Client["Cliente Web / PWA<br/>(WhatsApp Share Target · Leaflet)"]

    subgraph Amplify["AWS Amplify Gen 3 (us-east-2) — Next.js 16"]
        API["Route Handlers + Zod<br/>/api/analyze · /neighbors · /reports · /locations/search"]
        UseCases["Casos de Uso<br/>AnalyzeZone · CompareNeighbors · SubmitReport"]
    end

    subgraph FastPath["Camino Rápido de Lectura (< 100 ms in-region)"]
        DDB[("Amazon DynamoDB<br/>HexagonRiskIndex<br/>GetItem + BatchGetItem")]
    end

    subgraph WritePath["Write-Time AI Enrichment (Cache MISS o Reporte)"]
        Meteo["Open-Meteo API<br/>Clima en tiempo real"]
        Nom["OSM Nominatim<br/>Geocodificación + filtro agua"]
        News["Google News RSS<br/>when:30d + Time-Decay 72h/30d"]
        PII["Sanitizador PII<br/>pii.ts (Ley 25.326)"]
        Bedrock["Amazon Bedrock<br/>us.amazon.nova-lite-v1:0<br/>Converse API + JSON estricto"]
    end

    Client -->|"HTTPS / Share Target"| API
    API --> UseCases
    UseCases -->|"1. Consulta H3 (TTL 30 min)"| DDB
    DDB -.->|"Cache HIT"| UseCases

    UseCases -->|"2. Cache MISS / Reporte"| Meteo
    UseCases -->|"2. Validación terrestre"| Nom
    UseCases -->|"2. Titulares filtrados"| News
    Meteo & Nom & News --> PII
    PII -->|"Contexto anonimizado + pesos"| Bedrock
    Bedrock -->|"Post-sanitización PII + Zod"| DDB
```

### Integraciones AWS y Fuentes Externas

| Servicio / Fuente | Tipo | Responsabilidad en el sistema |
|---|---|---|
| **AWS Amplify Gen 3** (`us-east-2`) | AWS | Hosting SSR/Edge de Next.js 16 mediante `@aws-amplifygen3/adapter-nextjs` ([`amplify.jsonc`](amplify.jsonc)) en `https://daparair.amplify.app`. |
| **Amazon DynamoDB** (`HexagonRiskIndex`) | AWS | Índice geoespacial por clave primaria `h3Index` (resolución 8), modo `PAY_PER_REQUEST`, lecturas puntuales (`GetCommand`) y en lote (`BatchGetCommand`). |
| **Amazon Bedrock** (`us.amazon.nova-lite-v1:0`) | AWS | Síntesis estructurada vía `ConverseCommand` (temperatura `0.2`), clasificación de reportes y anonimización bajo Ley 25.326. |
| **AWS IAM (Least Privilege)** | AWS | Credenciales gestionadas por rol de ejecución/perfil sin secretos hardcodeados ni claves expuestas en el cliente. |
| **Open-Meteo** | Externa | Temperatura, precipitación, velocidad del viento, códigos WMO y alertas automáticas de calor extremo (`>= 38 °C`), lluvia intensa o tormentas. |
| **OpenStreetMap Nominatim** | Externa | Geocodificación directa e inversa, sugerencias de autocompletado y clasificación de cuerpos de agua (`WATER_BODY_TYPES`). |
| **Google News RSS** | Externa | Titulares locales con operador `when:30d`, localización dinámica por país (`hl/gl/ceid`) y descarte de efímeros mayores a 72 horas. |
| **Uber H3 (`h3-js`)** | Librería | Indexación hexagonal uniforme en resolución 8 (~0,7 km²) y cálculo de vecindad (`gridDisk`). |

---

## Patrones de Diseño, Arquitectura y Principios SOLID

El proyecto organiza el código como un **DAG acíclico estricto** por funcionalidades verticales (`src/features/*`), donde los casos de uso de dominio nunca importan implementaciones concretas del SDK de AWS.

| Patrón / Principio | Implementación concreta en el repositorio |
|---|---|
| **Feature-Sliced Vertical Architecture & DAG acíclico** | Módulos aislados en `src/features/` (`risk-analysis`, `aws-client`, `world-map`, `how-it-works`, `install-app`, `legal`, `theme`). `aws-client` implementa puertos definidos en `risk-analysis`; nunca al revés. |
| **Dependency Inversion & Interface Segregation (DIP / ISP)** | Contratos granulares en [`src/features/risk-analysis/ports.ts`](src/features/risk-analysis/ports.ts): `RiskReader`, `RiskWriter`, `HexagonRepository` y `AiAnalyzer`. |
| **Repository Pattern** | [`DynamoHexagonRepository`](src/features/aws-client/dynamoRepository.ts) (DynamoDB AWS / Local con `GetCommand`, `BatchGetCommand` y `PutCommand`) e `InMemoryHexagonRepository` para pruebas aisladas. |
| **Adapter Pattern (OCP)** | [`OpenMeteoAdapter`](src/features/risk-analysis/adapters/openMeteoAdapter.ts), [`NominatimAdapter`](src/features/risk-analysis/adapters/nominatimAdapter.ts) y [`GoogleNewsRssAdapter`](src/features/risk-analysis/adapters/googleNewsRssAdapter.ts) desacoplan cada proveedor externo detrás de contratos tipados. |
| **Application Services / Use Cases (SRP)** | [`AnalyzeZoneUseCase`](src/features/risk-analysis/analyzeZoneUseCase.ts), [`CompareNeighborsUseCase`](src/features/risk-analysis/compareNeighborsUseCase.ts) y [`SubmitReportUseCase`](src/features/risk-analysis/submitReportUseCase.ts) encapsulan cada flujo de negocio. |
| **Factory + Lazy Singleton** | `createHexagonRepository()` en [`dynamoRepository.ts`](src/features/aws-client/dynamoRepository.ts) y `createAiAnalyzer()` en [`bedrockAnalyzer.ts`](src/features/aws-client/bedrockAnalyzer.ts) reutilizan clientes AWS validados por entorno. |
| **Schema-First Boundary Validation** | Validación estricta con `Zod` en los 4 endpoints HTTP (`src/app/api/*`), en los adaptadores externos y en [`src/features/aws-client/env.ts`](src/features/aws-client/env.ts) (cero fallbacks hardcodeados). |
| **Time-Decay Scoring & Fail-Safe Fallback** | [`freshness.ts`](src/features/risk-analysis/freshness.ts) aplica pesos deterministas (`1.0 / 0.5 / 0.25 / 0`) y `HeuristicZoneAnalyzer` en [`bedrockAnalyzer.ts`](src/features/aws-client/bedrockAnalyzer.ts) garantiza degradación controlada ante fallas de red o inferencia. |
| **Privacy by Design (Ley 25.326)** | [`pii.ts`](src/features/risk-analysis/pii.ts) ejecuta sanitización determinista de patentes, DNI/CUIT/CUIL, teléfonos, correos y alturas catastrales antes y después de invocar Bedrock. |

---

## Benchmarks y Calidad Verificada

| Dimensión | Evidencia medida | Estado |
|---|---|---|
| **Suite de pruebas automatizadas** | `109+` pruebas unitarias y de componentes en Vitest (dominio, frescura temporal, PII, parsers, rutas UI, tema y mapa). | PASS |
| **Análisis estático y compilación** | `0` errores de TypeScript (`tsc --noEmit`), `0` errores de ESLint y build de producción Next.js 16 limpio. | PASS |
| **Latencia de lectura (Cache HIT)** | `371 ms` medidos desde entorno local contra AWS remoto (`us-east-2`) y **`< 100 ms` in-region** en AWS Amplify → DynamoDB (frente a varios segundos en Cache MISS con síntesis de Bedrock). | PASS |
| **Integridad geográfica (Agua vs. Tierra)** | HTTP `422` verificado sobre Río de la Plata y mar abierto; análisis habilitado sobre tierra firme y corredores viales como **Ruta Nacional 11**. | PASS |
| **Auditorías multi-agente** | Revisiones dedicadas de Browser QA (Desktop `1280×800` y Mobile `390×844`, Light/Dark), Arquitectura SOLID y Seguridad (anti-SSRF, anti-poisoning, Ley 25.326). | PASS |

---

## Índice de Documentación Técnica

| Documento | Contenido | Audiencia principal |
|---|---|---|
| [**`docs/documento-base.md`**](docs/documento-base.md) | Documento Base del proyecto: problemática extendida, usuarios, objetivos, alcances, RF1–RF8, RNF1–RNF7, modelo H3/temporal, seguridad y roadmap. | Jurado técnico, evaluación integral |
| [**`docs/casos-de-uso.md`**](docs/casos-de-uso.md) | Diagrama UML actualizado ([`docs/use-case-diagram.svg`](docs/use-case-diagram.svg)) y especificación paso a paso de cada interacción (`CU-01` a `CU-09`). | Producto, QA, jurado |
| [**`docs/adr.md`**](docs/adr.md) | 7 Architecture Decision Records (`ADR-001` a `ADR-007`) con contexto, alternativas descartadas y consecuencias. | Arquitectos, revisores de diseño |
| [**`.kiro/specs/scope-and-requirements.md`**](.kiro/specs/scope-and-requirements.md) | Alcances, límites, resumen de requerimientos y diagrama de flujo de uso actualizado a V2. | Producto, evaluación de alcance |
| [**`.kiro/specs/requirements.md`**](.kiro/specs/requirements.md) | Especificación detallada de requerimientos funcionales (`RF1–RF8`) y no funcionales (`RNF1–RNF7`). | QA, ingeniería |
| [**`.kiro/specs/architecture.md`**](.kiro/specs/architecture.md) | Estructura de carpetas, grafo de dependencias (DAG), contratos de API, patrones de diseño y SOLID. | Ingeniería backend / full-stack |
| [**`.kiro/specs/design.md`**](.kiro/specs/design.md) | Sistema de diseño Light/Dark, semáforo honesto, accesibilidad, rutas UI e indicador de observabilidad AWS/Bedrock. | Diseño, frontend |
| [**`.kiro/specs/tasks.md`**](.kiro/specs/tasks.md) | Bitácora de hitos completados (V1 y V2) con trazabilidad técnica. | Seguimiento del proyecto |
| [**`.kiro/specs/mobile-specs.md`**](.kiro/specs/mobile-specs.md) | Especificación del wrapper APK Android en `mobile/` (`RF-M01–RF-M06`, `RNF-M01–RNF-M04`) para intents `geo:` de WhatsApp. | Ingeniería móvil, QA |

---

## Desarrollo Local y Variables de Entorno

### Requisitos previos

- **Node.js 20+** y **pnpm** (`packageManager: pnpm@12.16.1`).
- **Docker** (opcional, para ejecutar DynamoDB Local sin consumir recursos en AWS).

### Configuración rápida

1. **Instalar dependencias:**
   ```bash
   pnpm install
   ```
2. **Crear el archivo `.env` a partir de [`.env.example`](.env.example):**
   ```bash
   cp .env.example .env
   ```
   Variables validadas estrictamente por [`src/features/aws-client/env.ts`](src/features/aws-client/env.ts) (sin valores por defecto hardcodeados):
   ```env
   AWS_PROFILE=
   AWS_REGION=
   DYNAMODB_TABLE_NAME=
   BEDROCK_MODEL_ID=
   # Opcional para usar DynamoDB Local (Docker):
   DYNAMODB_ENDPOINT=
   ```
3. **Levantar DynamoDB Local (opcional, mediante [`docker-compose.yml`](docker-compose.yml)):**
   ```bash
   docker compose up -d
   ```
   > Si no se definen variables AWS completas en `.env`, el sistema degrada automáticamente en modo local seguro hacia `InMemoryHexagonRepository` y `HeuristicZoneAnalyzer`.
4. **Ejecutar el entorno y las verificaciones:**
   ```bash
   pnpm dev          # Servidor de desarrollo en http://localhost:3000
   pnpm check        # Verificación completa: tsc --noEmit + ESLint + Vitest
   pnpm build        # Compilación de producción (Next.js 16)
   pnpm start        # Servidor de producción local
   ```

### Extensión Móvil Android (`mobile/` — `DaParaIr.apk`)

El subdirectorio aislado [`mobile/`](mobile/) contiene el código fuente completo y auditable del **wrapper APK Android (`DaParaIr.apk`, paquete `com.daparair.app`)**, basado en **Expo SDK 58 + `react-native-webview` + `expo-linking`**. Está diseñado exclusivamente para registrar el *intent* nativo `ACTION_VIEW` (`scheme: "geo"`) que permite seleccionar **¿Da para ir?** en el menú **«Abrir con»** al tocar una ubicación en WhatsApp, redirigiendo de forma segura a `https://daparair.amplify.app` sin duplicar dependencias de Leaflet, H3 ni AWS SDK.

- **Descarga directa:** [`DaParaIr.apk` (`v1.0.0-android`)](https://github.com/JoseFR2001/daparair/releases/download/v1.0.0-android/DaParaIr.apk) ([página de GitHub Releases](https://github.com/JoseFR2001/daparair/releases/tag/v1.0.0-android)).
- **Instalación en Android:** si Google Play Protect muestra un aviso preventivo por instalación directa, selecciona **«Instalar de todas formas»**.

Para recompilar el APK instalable mediante EAS Build (`mobile/eas.json`, perfil `preview`):

```bash
cd mobile && npx eas-cli build -p android --profile preview
```

> Ver especificación completa en [**`.kiro/specs/mobile-specs.md`**](.kiro/specs/mobile-specs.md), decisión arquitectónica en **`ADR-007`** ([`docs/adr.md`](docs/adr.md#adr-007-contenedor-android-apk-daparairapk-con-expo-webview-vs-reescritura-nativa)) y flujo de usuario `CU-09` en [**`docs/casos-de-uso.md`**](docs/casos-de-uso.md).

---

## Licencias y Atribuciones

| Componente / Fuente | Licencia / Atribución | Uso en el proyecto |
|---|---|---|
| **Expo SDK (`mobile/LICENSE`)** | MIT License | Contenedor móvil Android (`DaParaIr.apk`) en `mobile/` |
| **Next.js / React** | MIT License | Aplicación web App Router, Route Handlers e interfaz React 19 |
| **Leaflet** | BSD-2-Clause License | Mapa interactivo 2D y renderizado de hexágonos H3 |
| **Uber H3 (`h3-js`)** | Apache-2.0 License | Indexación geoespacial hexagonal resolución 8 y vecindad `gridDisk` |
| **OpenStreetMap & Nominatim** | ODbL (Open Database License) | Geocodificación directa/inversa, autocompletado y detección de agua |
| **Esri / ArcGIS Dark Gray Basemap** | Esri Attribution (keyless) | Capa base cartográfica oscura en modo Dark |
| **Open-Meteo** | CC BY 4.0 (datos meteorológicos abiertos) | Clima en tiempo real, códigos WMO y alertas térmicas/tormentas |

---

## Autor y Aviso Orientativo

- **Autor:** **José Francisco Rafael Mendoza** — [@JoseFR2001](https://github.com/JoseFR2001)
- **Competencia:** Hackathon Código Facilito + AWS — **Reto 5: Productividad laboral**

> **Aviso orientativo y privacidad:** *¿Da para ir?* sintetiza señales públicas recientes y reportes anónimos como herramienta de apoyo preventivo para planificar traslados. No garantiza riesgo cero, no reemplaza el criterio personal ni sustituye a los servicios oficiales de emergencia (**911**). La plataforma no requiere registro, no rastrea ubicación en segundo plano y anonimiza automáticamente datos personales conforme a la **Ley 25.326**.
