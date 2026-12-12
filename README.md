# ¿DaParaIr? — Radar Situacional Urbano y Climático (H3 + WhatsApp + AWS)

> **Hackathon AWS + Código Facilito (11–14 de diciembre de 2026)**  
> **Vertical:** Impacto Social (con enfoque en Inteligencia de Datos Geoespaciales)

---

## 1. Resumen Ejecutivo y Problemática

### El Problema
Cada día, conductores de aplicaciones (Uber, Didi, Moto), repartidores y vecinos que realizan compras presenciales o transitan de noche deben decidir en pocos segundos si ingresar a una cuadra o barrio desconocido. La información sobre hechos delictivos recientes, cortes de calle o contingencias climáticas severas (anegamientos, caída de tendido eléctrico tras tormentas) está dispersa en noticias locales, reportes informales y avisos meteorológicos difíciles de consultar mientras se circula.

### La Solución
**¿DaParaIr?** es un motor de inteligencia geoespacial serverless que divide la ciudad en celdas hexagonales **H3** y pre-procesa mediante IA generativa tres fuentes de datos: reportes periodísticos locales de los últimos 90 días, alertas meteorológicas oficiales del Servicio Meteorológico Nacional (SMN) y alertas rápidas de la comunidad.

El usuario accede por dos vías sin fricción:
1. **Bot de WhatsApp:** Envía su pin de ubicación con un toque y recibe en menos de un segundo el semáforo de precaución del hexágono, un resumen preventivo de 3 líneas y un enlace al mapa.
2. **Dashboard Web Interactivo (AWS Amplify):** Mapa hexagonal en tiempo real con filtros por categoría (`security`, `weather`, `infrastructure`) y formulario para cargar nuevos reportes ciudadanos en vivo.

---

## 2. Stack Tecnológico

- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS, Leaflet, `h3-js`
- **Hosting & CI/CD:** AWS Amplify Hosting (SSR + CDN)
- **API & Webhooks:** Amazon API Gateway (REST) + WhatsApp Cloud API (Meta)
- **Compute Serverless:** AWS Lambda (Node.js / TypeScript)
- **IA Generativa:** Amazon Bedrock (Claude 3 Haiku / Amazon Nova Lite)
- **Base de Datos:** Amazon DynamoDB (`HexagonRiskIndex`)
- **Almacenamiento:** Amazon S3 (datasets Georef v2.1, boletines SMN y lotes crudos)
- **Orquestación:** Amazon EventBridge (ingesta periódica)

---

## 3. Arquitectura en AWS

```mermaid
flowchart LR
    subgraph Fuentes["Fuentes Externas"]
        RSS["Noticias locales (RSS/lotes)"]
        SMN["Avisos SMN (AWS Open Data)"]
        GEO["Normalización Georef v2.1"]
    end

    subgraph Ingesta["Pipeline de Ingesta (Asíncrono)"]
        S3[("Amazon S3\nDatasets crudos")]
        EB["Amazon EventBridge"]
        L_ING["AWS Lambda\n(lambda-ingest-report)"]
        BED["Amazon Bedrock\n(Claude Haiku / Nova Lite)\n• Extrae zona\n• Anonimiza (Ley 25.326)\n• Calcula score y resumen"]
    end

    subgraph Datos["Capa de Datos (< 100 ms)"]
        DDB[("Amazon DynamoDB\nHexagonRiskIndex\nPK: h3Index")]
    end

    subgraph Consulta["Canales de Consulta"]
        WA["Usuario WhatsApp\n(Pin GPS)"]
        APIGW["Amazon API Gateway"]
        L_QRY["AWS Lambda\n(lambda-query-hex)\nlat, lng -> h3Index"]
        AMP["AWS Amplify\n(Next.js + Leaflet + H3)"]
    end

    RSS & SMN & GEO --> S3
    S3 --> L_ING
    EB --> L_ING
    L_ING --> BED
    BED --> DDB

    WA -->|Webhook POST| APIGW
    AMP -->|REST API| APIGW
    APIGW --> L_QRY
    L_QRY --> DDB
    AMP -->|Reporte en vivo| APIGW
```

### Rol de cada servicio AWS
- **AWS Amplify:** Alojamiento con CDN, renderizado SSR (Next.js) y despliegue continuo del dashboard web interactivo.
- **Amazon API Gateway:** Expone los endpoints REST para el frontend web y el webhook `POST` de WhatsApp Cloud API.
- **AWS Lambda:**
  - `lambda-query-hex`: Convierte coordenadas `(lat, lng)` de cualquier parte del mundo a índice hexagonal `h3Index` (resolución 8), consulta DynamoDB y, si la celda aún no existe, la crea bajo demanda y dispara su enriquecimiento inicial.
  - `lambda-ingest-report`: Recibe noticias en lote o reportes ciudadanos, invoca a Bedrock para clasificar/anonimizar y recalcula el puntaje del hexágono en DynamoDB.
- **Amazon Bedrock:** Analiza texto no estructurado, filtra incidentes relevantes, anonimiza datos personales (cumpliendo la **Ley 25.326** de Protección de Datos Personales) y redacta recomendaciones preventivas neutras.
- **Amazon DynamoDB:** Tabla principal (`HexagonRiskIndex`) indexada por `h3Index` como Partition Key, permitiendo lecturas en milisegundos sin llamadas redundantes al LLM.
- **Amazon S3:** Almacenamiento de respaldo para polígonos administrativos de Georef v2.1, boletines del SMN y lotes de noticias procesadas.
- **Amazon EventBridge:** Dispara periódicamente la actualización de alertas meteorológicas y lotes de prensa.

---

## 4. Diagrama de Casos de Uso

```mermaid
flowchart LR
    Usuario(["👤 Conductor / Vecino"])
    Ciudadano(["👤 Ciudadano / Demo"])
    Sistema(["⚙️ EventBridge / Fuentes"])

    subgraph DaParaIr["Sistema ¿DaParaIr?"]
        UC1["UC1: Enviar Pin GPS por WhatsApp"]
        UC2["UC2: Recibir Semáforo y Resumen IA (< 1s)"]
        UC3["UC3: Explorar Mapa Hexagonal H3 en Web"]
        UC4["UC4: Filtrar por Seguridad / Clima / Infraestructura"]
        UC5["UC5: Enviar Reporte Ciudadano en Vivo"]
        UC6["UC6: Ingesta Batch, Anonimización (Ley 25.326) y Scoring"]
    end

    Usuario --> UC1
    UC1 --> UC2
    Usuario --> UC3
    UC3 --> UC4
    Ciudadano --> UC5
    UC5 --> UC6
    Sistema --> UC6
```

---

## 5. Innovación y Optimización de Recursos

1. **Pre-indexación Geoespacial vs. Scraping en Vivo:** En lugar de buscar direcciones en diarios en tiempo real (lento, propenso a bloqueos y costoso en tokens), el sistema desacopla la ingesta de la consulta. Amazon Bedrock se ejecuta **únicamente cuando ingresa un reporte nuevo o un lote de noticias**; las consultas de los usuarios leen un resultado ya calculado en DynamoDB en **menos de 100 ms**.
2. **Resolución H3 Adaptativa:** Usar hexágonos H3 (resolución 8: ~0.7 km²) evita la imprecisión de buscar por altura exacta de calle (dato que las crónicas policiales casi nunca publican) y agrupa incidentes cercanos en una unidad visual clara.
3. **Diseño Preventivo sin Estigmatización:** El sistema no etiqueta barrios como "zonas prohibidas"; entrega un **Índice de Precaución Situacional** con sugerencias prácticas (ej. *"transitar por avenida iluminada"*, *"posible calzada anegada tras lluvias recientes"*).

---

## 6. Modelo de Datos (Amazon DynamoDB)

**Tabla:** `HexagonRiskIndex`  
**Partition Key (PK):** `h3Index` (String — ej. `"88a8100c2bfffff"`)

```json
{
  "h3Index": "88a8100c2bfffff",
  "city": "Formosa",
  "neighborhood": "Zona Centro / Av. 25 de Mayo",
  "riskLevel": "MODERATE",
  "riskScore": 55,
  "aiSummary": "Se registraron reportes recientes de anegamientos tras lluvias intensas y arrebatos aislados en horario nocturno. Se sugiere circular por avenidas principales iluminadas.",
  "categories": {
    "security": 1,
    "weather": 2,
    "infrastructure": 0
  },
  "recentEvents": [
    {
      "date": "2026-12-11",
      "type": "weather",
      "description": "Calzada anegada y ramas caídas por ráfagas fuertes.",
      "source": "SMN / Reporte local"
    }
  ],
  "updatedAt": "2026-12-11T21:00:00Z"
}
```

---

## 7. Prompt Base para Amazon Bedrock (Ingesta y Anonimización)

```text
Eres un analista de seguridad urbana y gestión de riesgos climáticos.
Analiza el siguiente texto (noticia local, aviso meteorológico o reporte ciudadano) y devuelve ÚNICAMENTE un objeto JSON válido con esta estructura:

{
  "isRelevant": boolean,
  "category": "security" | "weather" | "infrastructure" | "irrelevant",
  "severity": number,
  "extractedLocation": string,
  "anonymizedSummary": string,
  "preventiveAdvice": string
}

Reglas estrictas:
1. Si la noticia trata sobre deportes, política, espectáculos o inauguraciones sin riesgo físico/climático, marca "isRelevant": false.
2. Nunca incluyas datos personales identificables: nombres propios, patentes, DNI ni domicilios exactos (Ley 25.326).
3. Mantén un tono objetivo, informativo y preventivo.

Texto a analizar:
{{RAW_TEXT}}
```

---

## 8. Checklist de Entregables Obligatorios

- [x] Repositorio público en GitHub con `README.md` y carpeta `.kiro/specs/`.
- [x] Diagramas de arquitectura AWS y casos de uso incluidos en el `README.md`.
- [ ] Aplicación web desplegada y funcional en AWS Amplify Hosting con datos precargados de Formosa y flujo de reporte en vivo operativo.
- [ ] Integración funcional del webhook de WhatsApp (probado con número de test de Meta Cloud API).
- [ ] Video demo de máximo 2:45 minutos (mostrando el producto en acción desde el segundo 15, sin leer código y destacando la arquitectura AWS).
