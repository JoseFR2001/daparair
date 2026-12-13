# Alcances, Límites y Requerimientos — ¿Da para ir? (V2)

**Competencia:** Hackathon Código Facilito + AWS — **Reto 5: Productividad laboral**  
**Producción:** [https://daparair.amplify.app](https://daparair.amplify.app) (`AWS Amplify Gen 3 · us-east-2`)

---

## 1. Alcances del Sistema (Qué SÍ hace)

- **Cobertura global terrestre bajo demanda:** analiza cualquier coordenada `(lat, lng)`, lugar elegido desde el autocompletado accesible, enlace completo o acortado de Google Maps (`maps.app.goo.gl`, `goo.gl/maps`) o punto marcado en el mapa mediante celdas hexagonales **Uber H3 (resolución 8, ~0,7 km²)**.
- **Integración real desde WhatsApp vía PWA Share Target (`/instalar`):** aplicación web instalable (`0 MB`, sin APK ni tiendas) con `share_target` en `public/manifest.json` para compartir ubicaciones directamente desde WhatsApp en Android y operar a pantalla completa en iOS.
- **Cruce de señales con modelo temporal estricto (30 días / 72 horas):** combina clima en vivo (**Open-Meteo**), geocodificación inversa (**Nominatim**), titulares locales (**Google News RSS** con `when:30d`, localización dinámica por país y caducidad de **72 h** para eventos efímeros) y reportes comunitarios anónimos.
- **Write-Time AI Enrichment (Amazon Bedrock + Amazon DynamoDB):** **Amazon Bedrock** (`us.amazon.nova-lite-v1:0`) sintetiza y anonimiza solo ante Cache MISS (TTL 30 min) o nuevo reporte; las lecturas posteriores se sirven desde **DynamoDB** (`GetItem` y `BatchGetItem`) en `< 100 ms` dentro de la región AWS.
- **Validación terrestre inteligente:** bloquea cuerpos de agua (océanos, ríos y lagos) devolviendo HTTP `422`, mientras preserva rutas nacionales, autopistas y áreas rurales en tierra firme.
- **Comparación en lote de 6 hexágonos vecinos:** consulta el anillo adyacente con `BatchGetCommand` para ayudar a detectar sectores alternativos cercanos.
- **Transparencia y marco legal (`/como-funciona`, `/terminos`):** expone el origen en vivo (`Índice H3` vs. `Bedrock IA`), el carácter orientativo del semáforo, el recordatorio del **911** y el cumplimiento de la **Ley 25.326**.

---

## 2. Límites del Sistema (Qué NO hace)

- **No es un servicio de emergencias ni reemplaza al 911:** brinda información orientativa preventiva, nunca despacho policial, médico o de defensa civil.
- **No promete riesgo cero ni estigmatiza barrios:** utiliza lenguaje honesto (`Sin alertas públicas recientes`) y muestra fuentes verificables en lugar de etiquetar zonas como "prohibidas".
- **No realiza scraping invasivo de portales de noticias:** consume RSS público con ventana de 30 días y timeouts estrictos.
- **No requiere cuentas ni rastreo GPS persistente:** no almacena datos personales, historial de usuarios ni perfiles identificables.
- **No analiza cuerpos de agua abiertos:** descarta coordenadas sobre mar, ríos o lagos para evitar registros espurios en caché.

---

## 3. Resumen de Requerimientos Funcionales (`RF1–RF8`)

| ID | Requerimiento | Detalle clave |
|---|---|---|
| **RF1** | Ingreso y autocompletado accesible | Búsqueda asistida (`GET /api/locations/search`), coordenadas, enlaces de Google Maps y clic en mapa. |
| **RF2** | Análisis situacional y caché H3 | `POST /api/analyze` con lectura rápida en DynamoDB (TTL 30 min) y síntesis con Bedrock en Cache MISS. |
| **RF3** | Bloqueo de agua con soporte rural | Validación *server-authoritative* con rechazo HTTP `422` sobre cuerpos de agua y soporte para rutas/zonas rurales. |
| **RF4** | Decaimiento temporal `30d / 72h` | Descarte de efímeros > 72 h, techo de 30 días y pesos `1.0 / 0.5 / 0.25`. |
| **RF5** | Comparación de 6 vecinos en lote | `POST /api/analyze/neighbors` con `BatchGetCommand` y omisión segura de vecinos sobre agua. |
| **RF6** | Reporte comunitario anónimo | `POST /api/reports` con validación de relevancia, anonimización doble capa y recálculo en DynamoDB. |
| **RF7** | PWA Share Target desde WhatsApp | Recepción de ubicaciones compartidas en `GET /` (`url`, `text`, `title`) y guía en `/instalar`. |
| **RF8** | Explicabilidad, legal y observabilidad | Rutas `/como-funciona` y `/terminos`, indicador `Índice H3` / `Bedrock IA` y accesos a Maps/Waze/Uber. |

---

## 4. Resumen de Requerimientos No Funcionales (`RNF1–RNF7`)

- **RNF1 — Latencia:** lecturas pre-indexadas `< 100 ms` dentro de AWS (`us-east-2`).
- **RNF2 — Eficiencia FinOps:** Bedrock solo en escrituras (Cache MISS y reportes); DynamoDB `PAY_PER_REQUEST`.
- **RNF3 — Privacidad (Ley 25.326):** sanitización determinista previa y posterior (`pii.ts`) + prompt obligatorio en Bedrock.
- **RNF4 — Seguridad:** cero secrets en cliente, `env.ts` estricto con Zod sin fallbacks, anti-SSRF en enlaces acortados y validación *server-authoritative*.
- **RNF5 — Resiliencia:** degradación controlada a `HeuristicZoneAnalyzer` y `InMemoryHexagonRepository` ante fallas o entorno local sin AWS.
- **RNF6 — Accesibilidad y UX:** Light/Dark unificado, contraste WCAG AA y `combobox` accesible por teclado.
- **RNF7 — Calidad de código:** Feature-Sliced Architecture con DAG acíclico, SOLID, TypeScript estricto y `109+` pruebas en Vitest.

---

## 5. Diagrama de Interacción de Usuarios (V2)

> Ver especificación completa paso a paso (`CU-01` a `CU-08`) y diagrama UML en [`docs/casos-de-uso.md`](../../docs/casos-de-uso.md) y [`docs/use-case-diagram.svg`](../../docs/use-case-diagram.svg).

```mermaid
flowchart LR
    Trabajador(["Trabajador de última milla<br/>(Repartidor / Conductor)"])
    Ciudadano(["Ciudadano / Visitante"])

    subgraph DaParaIr["Plataforma ¿Da para ir? (Web + PWA)"]
        UC1["1. Compartir desde WhatsApp<br/>(PWA Share Target)"]
        UC2["2. Buscar lugar con autocompletado,<br/>link de Maps o clic en mapa"]
        UC3["3. Ver semáforo H3, clima,<br/>fuentes 30d/72h e indicador AWS"]
        UC4["4. Comparar 6 hexágonos vecinos<br/>(BatchGetItem)"]
        UC5["5. Enviar reporte ciudadano anónimo<br/>(Ley 25.326)"]
        UC6["6. Consultar transparencia y guía<br/>(/como-funciona, /instalar, /terminos)"]
    end

    Trabajador --> UC1
    Trabajador --> UC2
    Ciudadano --> UC2
    UC1 --> UC3
    UC2 --> UC3
    UC3 --> UC4
    Ciudadano --> UC5
    Trabajador --> UC6
    Ciudadano --> UC6
```
