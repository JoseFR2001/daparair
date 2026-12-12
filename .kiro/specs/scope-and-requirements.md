# Límites, Alcances y Requerimientos — ¿DaParaIr?

## 1. Alcances del Sistema (Qué SÍ hace)
- **Cobertura global bajo demanda:** Analiza cualquier coordenada `(lat, lng)` o enlace de Google Maps en cualquier parte del mundo usando celdas hexagonales **H3** (resolución 8, ~0.7 km²).
- **Fuentes combinadas:** Cruza clima en tiempo real (**Open-Meteo**), geocodificación inversa (**Nominatim**), titulares locales (**Google News RSS**) y reportes ciudadanos en vivo.
- **Análisis con IA (Amazon Bedrock):** Resume, clasifica (`security`, `weather`, `infrastructure`), asigna un **Índice de Precaución Situacional** (`LOW`, `MODERATE`, `HIGH`) y anonimiza datos personales (**Ley 25.326**).
- **Caché de baja latencia:** Persiste el resultado por `h3Index` en **Amazon DynamoDB** para responder futuras consultas en `< 100 ms`.
- **Dos canales:** Dashboard Web interactivo (mapa mundial + zoom + fuentes flotantes + reporte en vivo) y **Simulador de Bot** embebido conectado al mismo backend.

## 2. Límites del Sistema (Qué NO hace)
- **No es un sistema de emergencias ni reemplaza al 911:** Entrega orientación preventiva, no despacho policial ni médico.
- **No hace scraping agresivo en vivo de diarios:** Usa Google News RSS para evitar bloqueos y latencia alta.
- **No estigmatiza barrios:** Nunca etiqueta zonas como "prohibidas"; muestra consejos preventivos neutros y las fuentes reales encontradas.
- **Sin WhatsApp Cloud API de pago en el MVP:** El flujo conversacional se demuestra con el simulador embebido conectado al backend AWS.
- **Sin datos personales:** No almacena nombres propios, patentes, DNI ni domicilios exactos.

---

## 3. Requerimientos Funcionales (RF)
- **RF1 — Ingreso de ubicación:** El usuario puede pegar un enlace de Google Maps, ingresar coordenadas `(lat, lng)` o hacer clic en el mapa mundial.
- **RF2 — Zoom y análisis visual:** El mapa hace zoom suave a la zona, muestra el indicador central (`LOW` / `MODERATE` / `HIGH`), los enlaces flotantes a las fuentes encontradas y el resumen de IA debajo.
- **RF3 — Consulta rápida en DynamoDB:** Si el `h3Index` ya está indexado y vigente, responde desde DynamoDB sin volver a llamar a Bedrock.
- **RF4 — Reporte ciudadano en vivo:** El usuario puede enviar un reporte en una ubicación; Bedrock lo valida, anonimiza y recalcula el puntaje del hexágono.
- **RF5 — Simulador de Bot:** El usuario puede enviar una ubicación en el chat simulado y recibir el semáforo + resumen preventivo + link al mapa.

## 4. Requerimientos No Funcionales (RNF)
- **RNF1 — Latencia:** Lectura de hexágonos cacheados en `< 100 ms`.
- **RNF2 — Privacidad (Ley 25.326):** Anonimización obligatoria antes de persistir eventos.
- **RNF3 — Seguridad:** Cero API keys o secrets en el cliente; `env.ts` estricto sin fallbacks inseguros (`|| "dato"`).
- **RNF4 — Calidad y Arquitectura:** Código modular en `src/features/*`, principios SOLID, TypeScript estricto y tests en **Vitest** agrupados con `describe`.
- **RNF5 — Despliegue:** Compatible con **AWS Amplify Hosting (Basic)** y **DynamoDB Local** en Docker para desarrollo.

---

## 5. Diagrama de Uso (Interacción de Usuarios)

```mermaid
flowchart LR
    Usuario(["👤 Conductor / Vecino"])
    Ciudadano(["👤 Ciudadano / Demo"])

    subgraph DaParaIr["Plataforma ¿DaParaIr?"]
        UC1["1. Ingresar link de Google Maps o Pin"]
        UC2["2. Ver Zoom + Semáforo H3 + Fuentes"]
        UC3["3. Leer Resumen Preventivo IA"]
        UC4["4. Consultar por Simulador de Bot"]
        UC5["5. Cargar Reporte Ciudadano en Vivo"]
    end

    Usuario --> UC1
    UC1 --> UC2
    UC2 --> UC3
    Usuario --> UC4
    Ciudadano --> UC5
```
