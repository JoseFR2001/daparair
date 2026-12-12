# Design — ¿DaParaIr?

## Arquitectura de Alto Nivel
- **Frontend:** Next.js (App Router) + TypeScript + Tailwind CSS + Leaflet + `h3-js`, desplegado en AWS Amplify Hosting.
- **Backend Serverless:** Amazon API Gateway + AWS Lambda (`lambda-query-hex`, `lambda-ingest-report`) en Node.js/TypeScript.
- **Base de Datos:** Amazon DynamoDB (`HexagonRiskIndex`, PK: `h3Index`).
- **IA Generativa:** Amazon Bedrock (Claude 3 Haiku / Amazon Nova Lite) invocado **exclusivamente en ingesta**, nunca en lectura.
- **Almacenamiento & Eventos:** Amazon S3 (datasets Georef v2.1, boletines SMN) + Amazon EventBridge.

## Decisiones Clave
1. **Cero scraping en vivo:** Pre-indexación geoespacial en H3 resolución 8 (~0.7 km²).
2. **Latencia < 100 ms en lectura:** Consultas directas a DynamoDB por `h3Index`.
3. **Privacidad (Ley 25.326):** Anonimización obligatoria en Bedrock antes de persistir en DynamoDB.
4. **No estigmatización:** Uso de "Índice de Precaución Situacional" con consejos preventivos neutros.
