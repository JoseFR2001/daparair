# Architecture, Design Patterns & SOLID — ¿DaParaIr?

## 1. Estructura de Carpetas (*Agent-Friendly / Screaming Architecture*)

Cada funcionalidad vive aislada con su lógica, tipos, componentes y tests (`*.test.ts`). Ningún agente debe cruzar límites de otra feature sin usar contratos públicos.

```text
src/
├── app/
│   ├── api/
│   │   ├── analyze/route.ts      # POST: analiza coordenada o link de Google Maps
│   │   └── reports/route.ts      # POST: reporte ciudadano en vivo
│   ├── layout.tsx
│   └── page.tsx                  # Integra world-map + bot-simulator
└── features/
    ├── aws-client/               # env.ts (estricto, sin fallbacks inseguros), DynamoDB, Bedrock
    ├── risk-analysis/            # Open-Meteo, Nominatim, Google News RSS, H3 + Scoring
    ├── world-map/                # Mapa mundial Leaflet + modal ubicación + zoom + fuentes flotantes
    └── bot-simulator/            # Simulador tipo WhatsApp conectado a /api/analyze
```

## 2. Patrones de Diseño (TypeScript)

- **Repository Pattern (`HexagonRepository`):** Desacopla la lectura y escritura de `HexagonRiskIndex` para alternar entre DynamoDB Local (Docker), DynamoDB AWS (`us-east-2`) o repositorios en memoria para tests.
- **Adapter / Strategy Pattern (`DataSourceAdapter`):** Cada fuente externa (Open-Meteo, Google News RSS, Nominatim) implementa una interfaz común `fetchZoneSignals(lat, lng)` para agregar o reemplazar fuentes sin modificar el orquestador.
- **Factory / DTO Validation:** Parsers puros para links de Google Maps, coordenadas y respuestas JSON de Amazon Bedrock.

## 3. Principios SOLID Aplicados

- **S — Single Responsibility:** Un archivo por responsabilidad (`parseGoogleMapsUrl.ts`, `h3Cell.ts`, `bedrockAnalyzer.ts`).
- **O — Open/Closed:** Sumar una nueva fuente de datos implica crear un nuevo Adapter, sin tocar el motor de scoring.
- **L & I — Liskov & Interface Segregation:** Interfaces pequeñas y específicas (`RiskReader`, `RiskWriter`, `ZoneAnalyzer`).
- **D — Dependency Inversion:** Los casos de uso dependen de abstracciones (`HexagonRepository`, `AiAnalyzer`), nunca de instancias concretas del AWS SDK.
