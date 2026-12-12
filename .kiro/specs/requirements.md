# Requirements — ¿DaParaIr?

## 1. Consulta por WhatsApp (Bot) — Cobertura Global
- **Entrada:** Webhook `POST /webhook/whatsapp` con payload de ubicación `(latitude, longitude)` de cualquier parte del mundo desde WhatsApp Cloud API.
- **Proceso:** La Lambda `lambda-query-hex` calcula `latLngToCell(lat, lng, 8)` y consulta el `h3Index` en DynamoDB (`HexagonRiskIndex`). Si el hexágono **no existe todavía**, lo crea bajo demanda en DynamoDB (estado inicial `LOW` y disparo asíncrono de búsqueda/enriquecimiento de la zona) para dejarlo indexado.
- **Salida:** Envía respuesta vía WhatsApp Cloud API en menos de 1 segundo con:
  - Semáforo (`🟢 Precaución Baja` / `🟡 Precaución Moderada` / `🔴 Alerta Alta`).
  - Resumen preventivo (`aiSummary`, máximo 3 líneas).
  - Enlace directo al mapa web centrado en esas coordenadas (`https://<app>.amplifyapp.com/?lat=...&lng=...`).

## 2. Exploración en Mapa Web (AWS Amplify)
- **Entrada:** Carga inicial del dashboard en Next.js.
- **Proceso:** Consulta `GET /api/hexagons?city=Formosa` y renderiza los polígonos H3 sobre Leaflet usando `cellToBoundary(h3Index)`.
- **Salida:** Mapa interactivo coloreado según `riskLevel` (`LOW`, `MODERATE`, `HIGH`) con filtros por categoría (`security`, `weather`, `infrastructure`). Al hacer clic en un hexágono, se abre un panel lateral con el resumen de IA, desglose por categoría y línea de tiempo de eventos recientes.

## 3. Ingesta y Reporte Ciudadano en Vivo
- **Entrada:** Formulario web (o mensaje de texto al bot) donde se selecciona un punto en el mapa y se describe un incidente.
- **Proceso:** `POST /api/reports` envía el texto a Amazon Bedrock con prompt estructurado JSON que valida relevancia, anonimiza datos personales (Ley 25.326), asigna severidad (1–10) y actualiza `riskScore`, `riskLevel` y `aiSummary` en DynamoDB.
- **Salida:** El hexágono actualiza su color y detalle en el mapa web en tiempo real.
