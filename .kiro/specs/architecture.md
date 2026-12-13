# Architecture, Design Patterns & SOLID — ¿Da para ir? (V2)

Arquitectura vertical modular (*Feature-Sliced Architecture*) con grafo de dependencias acíclico estricto (DAG), validación de contratos en frontera con **Zod** e integración desacoplada con **AWS Amplify Gen 3**, **Amazon DynamoDB** y **Amazon Bedrock**.

---

## 1. Estructura de Carpetas Real (`src/`)

```text
src/
├── app/
│   ├── api/
│   │   ├── analyze/
│   │   │   ├── route.ts              # POST: análisis situacional H3 (cache HIT/MISS)
│   │   │   └── neighbors/route.ts    # POST: comparación en lote de 6 vecinos H3
│   │   ├── locations/
│   │   │   └── search/route.ts       # GET: autocompletado accesible (Nominatim + filtro agua)
│   │   └── reports/
│   │       └── route.ts              # POST: reporte comunitario anónimo en vivo
│   ├── como-funciona/page.tsx        # Explicabilidad técnica, H3 y arquitectura AWS
│   ├── instalar/page.tsx             # Guía PWA + WhatsApp Share Target (Android / iOS)
│   ├── terminos/page.tsx             # Aviso orientativo, 30d/72h y Ley 25.326
│   ├── DaParaIrApp.tsx               # Contenedor cliente principal
│   ├── layout.tsx                    # RootLayout + ThemeProvider + metadatos PWA
│   └── page.tsx                      # Ruta principal `/`
└── features/
    ├── risk-analysis/                # Dominio puro + casos de uso + puertos + adaptadores
    │   ├── adapters/
    │   │   ├── googleNewsRssAdapter.ts  # Google News RSS (when:30d, locale dinámico)
    │   │   ├── nominatimAdapter.ts      # Geocodificación inversa + WATER_BODY_TYPES
    │   │   ├── openMeteoAdapter.ts      # Clima en tiempo real + alertas WMO/calor
    │   │   └── types.ts                 # DataSourceAdapter<T>, LocationMetadata
    │   ├── analyzeZoneUseCase.ts     # Orquestador HIT/MISS + NonLandLocationError
    │   ├── compareNeighborsUseCase.ts # BatchGet de 6 vecinos + análisis bajo demanda
    │   ├── submitReportUseCase.ts    # Validación, anonimización y recálculo por reporte
    │   ├── freshness.ts              # Decaimiento temporal 72h / 14d / 30d
    │   ├── h3Utils.ts                # latLngToH3 (res 8), boundary, center, neighbors
    │   ├── locationParser.ts         # Coordenadas, URLs Maps y anti-SSRF en links cortos
    │   ├── locationSearch.ts         # Sugerencias accesibles filtradas de agua
    │   ├── pii.ts                    # Sanitización determinista Ley 25.326
    │   ├── ports.ts                  # RiskReader, RiskWriter, HexagonRepository, AiAnalyzer
    │   ├── scoring.ts                # scoreToRiskLevel (LOW / MODERATE / HIGH)
    │   └── types.ts                  # Esquemas Zod de dominio y API
    ├── aws-client/                   # Implementaciones concretas de infraestructura AWS
    │   ├── env.ts                    # AwsEnvSchema estricto (Zod, cero fallbacks inseguros)
    │   ├── dynamoRepository.ts       # DynamoHexagonRepository (Get/BatchGet/Put) + InMemory
    │   └── bedrockAnalyzer.ts        # BedrockZoneAnalyzer (Converse) + HeuristicZoneAnalyzer
    ├── world-map/                    # Experiencia de mapa Leaflet + globo inicial cobe
    │   ├── WorldMapExperience.tsx    # Coordinador principal de estado e interacción
    │   ├── HexMapClient.tsx          # Render Leaflet 2D + polígonos H3 y vecinos
    │   ├── GlobeCanvas.tsx           # Vista global inicial ligera (cobe)
    │   ├── LocationModal.tsx         # Búsqueda con combobox accesible
    │   ├── SituationalPanel.tsx      # Semáforo, clima, fuentes, badge AWS/Bedrock, navegación
    │   ├── ReportFormPanel.tsx       # Formulario de reporte anónimo
    │   └── mapHelpers.ts             # Formateadores puros, links externos, Share Target
    ├── how-it-works/                 # Página explicativa y diagramas interactivos
    ├── install-app/                  # Flujo visual de instalación PWA
    ├── legal/                        # Página legal y privacidad Ley 25.326
    └── theme/                        # ThemeProvider + useAppTheme (Light / Dark)
```

---

## 2. Grafo de Dependencias (DAG Acíclico Estricto)

```mermaid
flowchart TD
    App["src/app/*<br/>(Pages + API Route Handlers)"]
    WorldMap["features/world-map"]
    Pages["features/how-it-works · install-app · legal"]
    Theme["features/theme"]
    AwsClient["features/aws-client<br/>(DynamoDB + Bedrock + env.ts)"]
    Domain["features/risk-analysis<br/>(Use Cases + Ports + Adapters + PII + Freshness)"]

    App --> WorldMap
    App --> Pages
    App --> Theme
    App --> AwsClient
    App --> Domain
    WorldMap --> Domain
    WorldMap --> Theme
    Pages --> Theme
    AwsClient --> Domain
```

> **Invariante arquitectónico:** `features/risk-analysis` nunca importa módulos de `features/aws-client` ni de componentes React. Toda infraestructura entra por inyección de dependencias a través de `ports.ts`.

---

## 3. Contratos HTTP (`src/app/api/*`)

| Endpoint | Método | Validación Zod | Casos de uso / Servicio | Códigos HTTP |
|---|---|---|---|---|
| `/api/analyze` | `POST` | `AnalyzeRequestSchema` | `AnalyzeZoneUseCase` | `200`, `400`, `422` (agua), `500` |
| `/api/analyze/neighbors` | `POST` | `CompareNeighborsRequestSchema` | `CompareNeighborsUseCase` | `200`, `400`, `500` |
| `/api/reports` | `POST` | `ReportRequestSchema` | `SubmitReportUseCase` | `201` (aceptado), `200` (irrelevante), `400`, `422` (agua), `500` |
| `/api/locations/search` | `GET` | `LocationSearchQuerySchema` | `searchLocationSuggestions` | `200` (`max-age=300`), `400` |

---

## 4. Patrones de Diseño Aplicados

| Patrón | Implementación | Propósito |
|---|---|---|
| **Repository** | `DynamoHexagonRepository` (`GetCommand`, `BatchGetCommand`, `PutCommand`) e `InMemoryHexagonRepository` | Aísla la persistencia en `HexagonRiskIndex` y habilita DynamoDB AWS, DynamoDB Local (Docker) y tests sin red. |
| **Adapter** | `OpenMeteoAdapter`, `NominatimAdapter`, `GoogleNewsRssAdapter` | Normaliza APIs heterogéneas detrás de `DataSourceAdapter<T>` y `NewsSourceAdapter` con timeouts acotados. |
| **Use Case / Application Service** | `AnalyzeZoneUseCase`, `CompareNeighborsUseCase`, `SubmitReportUseCase` | Centraliza la lógica de negocio sin acoplarla a Next.js ni al protocolo HTTP. |
| **Factory + Lazy Singleton** | `createHexagonRepository()`, `createAiAnalyzer()` | Reutiliza clientes SDK validados por entorno y habilita degradación segura en local. |
| **Strategy / Fail-Safe Fallback** | `BedrockZoneAnalyzer` → `HeuristicZoneAnalyzer` | Garantiza continuidad operativa con el mismo contrato `AiAnalyzer` si Bedrock falla o no está configurado. |
| **Schema-First Validation** | `Zod` en `types.ts`, `env.ts` y adaptadores | Rechaza entradas malformadas y datos corruptos en los límites del sistema. |

---

## 5. Principios SOLID Verificados

- **S — Single Responsibility:** módulos enfocados y testeables por separado (`freshness.ts`, `pii.ts`, `locationParser.ts`, `locationSearch.ts`, `h3Utils.ts`, `scoring.ts`).
- **O — Open/Closed:** incorporar una nueva fuente (p. ej. boletines SMN o tránsito municipal) solo requiere agregar un nuevo adaptador sin modificar el scoring ni la persistencia.
- **L — Liskov Substitution:** `DynamoHexagonRepository` e `InMemoryHexagonRepository` son intercambiables bajo `HexagonRepository`, al igual que `BedrockZoneAnalyzer` y `HeuristicZoneAnalyzer` bajo `AiAnalyzer`.
- **I — Interface Segregation:** `ports.ts` separa `RiskReader` (usado por `loadNeighborHexes` y `CompareNeighborsUseCase`), `RiskWriter` y `AiAnalyzer`.
- **D — Dependency Inversion:** los casos de uso reciben `repository` y `analyzer` por constructor, sin depender nunca de instancias concretas del AWS SDK v3.
