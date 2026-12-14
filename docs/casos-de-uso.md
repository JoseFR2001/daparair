# Especificación de Casos de Uso — ¿Da para ir?

Este documento detalla **cada interacción entre los usuarios y el sistema ¿Da para ir?**, incluyendo actores, precondiciones, flujo principal paso a paso, flujos alternativos/errores y postcondiciones verificadas en la implementación V2.

---

## Diagrama de Casos de Uso (UML)

![Diagrama de Casos de Uso — ¿Da para ir?](use-case-diagram.svg)

---

## Catálogo de Actores

| Actor | Tipo | Descripción |
|---|---|---|
| **Usuario / Trabajador de Última Milla** | Primario | Repartidor (PedidosYa/Rappi), conductor (Uber/DiDi), vendedor de Marketplace o cualquier persona que evalúa una zona o ruta antes de trasladarse. |
| **Colaborador Comunitario** | Primario | Cualquier usuario que reporta un incidente urbano, climático o vial en vivo desde el panel del mapa (sin necesidad de cuenta ni registro). |
| **Servicios AWS y Fuentes Externas** | Secundario | Amazon DynamoDB (`HexagonRiskIndex`), Amazon Bedrock (`us.amazon.nova-lite-v1:0`), Open-Meteo, OpenStreetMap Nominatim, Google News RSS y apps de navegación externas (Google Maps, Uber, Waze). |

---

## Matriz de Trazabilidad

| ID | Caso de Uso | Ruta / Endpoint | Requerimientos |
|---|---|---|---|
| **CU-01** | Buscar y validar ubicación terrestre | `/`, `GET /api/locations/search` | RF1, RNF3, RNF6 |
| **CU-02** | Consultar radar situacional H3, clima y resumen IA | `/`, `POST /api/analyze` | RF2, RF3, RF8, RNF1, RNF2 |
| **CU-03** | Comparar los 6 hexágonos vecinos | `/`, `POST /api/analyze/neighbors` | RF4, RNF1 |
| **CU-04** | Iniciar recorrido desde «Cómo ir» | `/` (`SituationalPanel`) | RF5, RNF6 |
| **CU-05** | Instalar PWA y compartir ubicación desde WhatsApp | `/instalar`, `/?text=...` (`manifest.json`) | RF7, RNF5, RNF6 |
| **CU-06** | Enviar reporte ciudadano anónimo en vivo | `/`, `POST /api/reports` | RF6, RNF2, RNF3 |
| **CU-07** | Comprender funcionamiento y arquitectura AWS | `/como-funciona` | RF8, RNF6 |
| **CU-08** | Consultar alcance orientativo, términos y privacidad | `/terminos`, selector global de tema | RF8, RNF2, RNF6 |
| **CU-09** | Abrir ubicación compartida desde WhatsApp (`DaParaIr.apk`) | `geo:` → `/?lat=...&lng=...` / `/?q=...` (`mobile/`, `/instalar`) | RF-M01–RF-M06, RNF-M01 |

---

## Especificación Detallada por Interacción

### CU-01 — Buscar y validar ubicación terrestre

- **Actor principal:** Usuario / Trabajador de Última Milla.
- **Actor secundario:** OpenStreetMap Nominatim (vía `GET /api/locations/search`).
- **Objetivo:** Seleccionar una ubicación real y sin ambigüedad (ciudad, barrio, ruta o enlace compartido) antes de consultar el radar.
- **Precondiciones:** El usuario se encuentra en la vista principal `/` (globo 3D interactivo o buscador sobre el mapa).

**Flujo principal:**
1. El usuario escribe al menos 3 caracteres de un lugar (por ejemplo, `"Formosa"`) en el campo de búsqueda accesible (`<search>` + `role="combobox"`).
2. Tras un *debounce* de 300 ms, el cliente consulta `GET /api/locations/search?q=Formosa`.
3. El servidor valida la consulta con Zod, consulta Nominatim (`addressdetails=1`), descarta cuerpos de agua (`WATER_BODY_TYPES`) y devuelve hasta 5 sugerencias desambiguadas con ciudad y país (por ejemplo, `Formosa, Argentina` vs. `Formosa, Goiás, Brasil`).
4. El usuario selecciona una opción con clic o teclado (`ArrowDown` / `ArrowUp` / `Enter` seguro ante IME) y el sistema dispara **CU-02** con las coordenadas exactas `(lat, lng)`.

**Flujos alternativos y de error:**
- **FA-01 (Enlace de Google Maps o coordenadas):** Si el usuario pega un enlace (`maps.app.goo.gl`, `goo.gl/maps`, `google.com/maps/@lat,lng`) o coordenadas directas, se omite el autocompletado y al pulsar **Analizar** el servidor resuelve las coordenadas respetando la *allowlist* anti-SSRF.
- **FA-02 (Doble clic en globo o mapa):** El usuario hace doble clic sobre tierra firme en el globo 3D o en el mapa Leaflet para analizar directamente ese punto.
- **FA-03 (Atajos rápidos):** El usuario pulsa un chip de ejemplo (`Formosa, Argentina`, `Palermo, Buenos Aires`, `CDMX Centro`).
- **FE-01 (Ubicación inexistente):** Si Nominatim no devuelve coincidencias, el servidor responde **HTTP 400** y el buscador anuncia el error en una región `aria-live="polite"` sin reabrir el desplegable sobre el mensaje.
- **FE-02 (Cuerpo de agua):** Si las coordenadas caen en océano, río o lago, **CU-02** rechaza la consulta con **HTTP 422**.

- **Postcondición:** Se obtienen coordenadas terrestres válidas y se inicia **CU-02**.

---

### CU-02 — Consultar radar situacional H3, clima y resumen IA

- **Actor principal:** Usuario / Trabajador de Última Milla.
- **Actores secundarios:** Amazon DynamoDB, Amazon Bedrock (Nova Lite), Open-Meteo, Nominatim, Google News RSS.
- **Objetivo:** Obtener en segundos el semáforo situacional (`Da para ir`, `Ir con cuidado`, `Mejor evitar`), el resumen preventivo y las fuentes verificables del hexágono H3 consultado.
- **Precondiciones:** Coordenadas `(lat, lng)` o entrada resuelta por **CU-01**.

**Flujo principal:**
1. El cliente envía `POST /api/analyze` validado con `AnalyzeRequestSchema`.
2. El servidor convierte `(lat, lng)` a su celda **Uber H3 resolución 8** (~0,7 km²) y consulta Amazon DynamoDB por clave primaria `h3Index`.
3. **Camino rápido (Cache HIT — TTL 30 min):** Si existe un registro vigente, recupera los 6 vecinos en un solo `BatchGetCommand` y devuelve la respuesta inmediata (`cacheHit: true`).
4. **Camino de ingesta (Cache MISS):** Si la celda es nueva o expiró:
   - Consulta en paralelo clima en tiempo real (**Open-Meteo**, incluyendo alertas de calor extremo `>= 38 °C` y niebla helada) y geocodificación inversa (**Nominatim**).
   - Valida en servidor que `isLand === true` (rechaza océanos, ríos y lagos; permite rutas y caminos en tierra firme).
   - Consulta **Google News RSS** con país/idioma dinámico y ventana `when:30d`, aplicando decaimiento temporal (`72 h` máximo para eventos efímeros; `30 días` con pesos `1.0 / 0.5 / 0.25` para contexto de zona).
   - Sanitiza titulares con `pii.ts` (Ley 25.326) y envía clima + titulares con antigüedad relativa + reportes previos a **Amazon Bedrock (`us.amazon.nova-lite-v1:0`)**.
   - Persiste el registro validado con Zod en DynamoDB y lee los 6 vecinos vía `BatchGetCommand`.
5. El mapa Leaflet enfoca el hexágono H3 coloreado, muestra tarjetas de fuentes con antigüedad relativa (`hace 4 horas`, `ayer`) y el panel inferior despliega el veredicto, el subtítulo honesto (`Sin alertas públicas recientes` en verde), el resumen y el micro-indicador en vivo (`Índice H3 · XX ms` o `Bedrock IA · X.X s`).

**Flujos alternativos y de error:**
- **FA-01 (Fallback heurístico):** Si Amazon Bedrock no responde o falla el parseo JSON, `HeuristicZoneAnalyzer` calcula un veredicto ponderado por frescura sin interrumpir el servicio.
- **FE-01 (Agua / sin cobertura terrestre):** Si `!locationMeta.isLand`, el servidor responde **HTTP 422** sin escribir en DynamoDB ni invocar Bedrock.

- **Postcondición:** La celda H3 queda indexada y visible en el mapa con su semáforo, clima, fuentes y acciones listas.

---

### CU-03 — Comparar los 6 hexágonos vecinos

- **Actor principal:** Usuario / Trabajador de Última Milla.
- **Actores secundarios:** Amazon DynamoDB (`BatchGetCommand`), Amazon Bedrock (solo para celdas vecinas sin caché vigente).
- **Objetivo:** Visualizar los 6 hexágonos equidistantes que rodean el destino para identificar zonas alternativas más tranquilas.
- **Precondiciones:** Existe un análisis activo en el mapa (**CU-02**).

**Flujo principal:**
1. El usuario pulsa **Comparar** en el panel situacional.
2. El cliente solicita `POST /api/analyze/neighbors` con el `h3Index` central.
3. `CompareNeighborsUseCase` calcula los 6 vecinos equidistantes (`gridDisk`), consulta DynamoDB en un único `BatchGetCommand` y analiza únicamente los vecinos sin registro vigente (con concurrencia acotada).
4. El mapa dibuja el anillo de 6 hexágonos alrededor del destino central con sus colores y puntajes.
5. El usuario puede tocar cualquier hexágono vecino para convertirlo en el destino activo (**CU-02**).

**Flujos alternativos:**
- **FA-01 (Vecino sobre agua):** Si una celda vecina cae en río u océano, se marca internamente como `skipped` (sin inflar `cachedCount` ni `analyzedCount`) y se muestra sin alertas falsas.
- **FA-02 (Ocultar vecinos):** Pulsar nuevamente el botón alterna la visibilidad del anillo vecino sin repetir llamadas al servidor.

- **Postcondición:** El usuario dispone de contexto comparativo del entorno inmediato para decidir ruta o punto de encuentro.

---

### CU-04 — Iniciar recorrido desde «Cómo ir»

- **Actor principal:** Usuario / Trabajador de Última Milla.
- **Actores secundarios:** Google Maps, Uber, Waze o portapapeles del sistema.
- **Objetivo:** Pasar de la evaluación situacional a la navegación o solicitud de viaje en un toque.
- **Precondiciones:** Existe una zona analizada en el mapa (**CU-02**).

**Flujo principal:**
1. El usuario pulsa el botón primario **Cómo ir** en el panel situacional (o hace doble clic sobre el hexágono central en el mapa).
2. Se despliega un modal centrado (portaleado a `document.body`) con las opciones: **Google Maps**, **Uber**, **Waze** y **Copiar coordenadas**.
3. El usuario elige la aplicación deseada; se abre el *deep link* oficial con latitud, longitud y etiqueta de zona codificada (`rel="noopener noreferrer"`), o se copian las coordenadas con confirmación visual.

- **Postcondición:** El usuario continúa su trayecto en la app de movilidad o navegación elegida.

---

### CU-05 — Instalar PWA y compartir ubicación desde WhatsApp

- **Actor principal:** Usuario / Trabajador de Última Milla.
- **Objetivo:** Instalar la aplicación en el celular (PWA de 0 MB o descarga directa de **`DaParaIr.apk`** en Android) y enviar ubicaciones recibidas en WhatsApp directo al radar en 1 toque.
- **Precondiciones:** Navegador móvil compatible (Chrome en Android o Safari en iPhone).

**Flujo principal:**
1. El usuario accede a `/instalar` desde el acceso superior del mapa o del pie de página.
2. Revisa las métricas clave (`0 MB`, `1 toque`, `15 seg`, `100%`) y elige entre la instalación PWA (Android Chrome / iPhone Safari o botón **Instalar ahora** vía `beforeinstallprompt`) o la descarga directa de **`DaParaIr.apk`** (GitHub Release `v1.0.0-android`) para el flujo nativo `geo:` en Android (**CU-09**).
3. Una vez instalada la PWA en Android, al recibir una ubicación en WhatsApp, el usuario toca **Compartir → ¿Da para ir?**.
4. El `share_target` de `public/manifest.json` abre `/?text=...&url=...`; `extractShareTargetRequest` extrae el enlace de Maps y ejecuta **CU-02** automáticamente.

- **Postcondición:** El usuario accede al veredicto del destino compartido sin copiar ni pegar direcciones manualmente.

---

### CU-06 — Enviar reporte ciudadano anónimo en vivo

- **Actor principal:** Colaborador Comunitario.
- **Actores secundarios:** Nominatim, Open-Meteo, Amazon Bedrock (Nova Lite), Amazon DynamoDB.
- **Objetivo:** Informar un incidente reciente en la zona analizada para actualizar el índice comunitario protegiendo la privacidad.
- **Precondiciones:** Existe una zona terrestre analizada en el mapa (**CU-02**).

**Flujo principal:**
1. El colaborador pulsa **Reportar incidente** en el pie del panel situacional, selecciona categoría (`Seguridad`, `Clima` o `Infraestructura`) y redacta una descripción breve.
2. El cliente envía `POST /api/reports`.
3. `SubmitReportUseCase` verifica que la coordenada sea tierra firme (`isLand === true`), pre-sanitiza el texto con `pii.ts` (redacta patentes con o sin guiones, DNI/CUIT, teléfonos, correos y alturas catastrales), y envía el texto a **Amazon Bedrock** para validar relevancia, severidad y anonimización bajo **Ley 25.326**.
4. Si el reporte es relevante, aplica post-sanitización, recalcula el puntaje y nivel de riesgo del hexágono H3, persiste el registro actualizado en Amazon DynamoDB y refresca el panel en vivo.

**Flujos alternativos y de error:**
- **FA-01 (Reporte irrelevante / spam):** Bedrock marca `isRelevant: false`; el reporte se descarta sin alterar DynamoDB y se informa al usuario.
- **FE-01 (Coordenada sobre agua):** Si `!locationMeta.isLand`, el servidor devuelve **HTTP 422** y rechaza el guardado.

- **Postcondición:** El hexágono H3 refleja el nuevo evento anonimizado para todos los usuarios siguientes.

---

### CU-07 — Comprender funcionamiento y arquitectura AWS

- **Actor principal:** Usuario / Evaluador Técnico.
- **Objetivo:** Entender cómo se calcula el semáforo, por qué se usan hexágonos H3 y cómo opera la arquitectura pre-indexada en AWS.
- **Precondiciones:** Acceso a `/como-funciona`.

**Flujo principal:**
1. El usuario navega a `/como-funciona` desde el botón de ayuda (`?`) en `/` o desde el footer.
2. Recorre los 3 pasos de uso, la vista interactiva de hexágonos vecinos, la comparativa geométrica (grilla cuadrada vs. H3 equidistante) y el diagrama de arquitectura AWS.
3. Puede abrir el mapa directamente desde los llamados a la acción.

- **Postcondición:** El usuario o evaluador comprende el modelo geoespacial y la arquitectura cloud.

---

### CU-08 — Consultar términos, aviso orientativo y privacidad

- **Actor principal:** Usuario / Evaluador Técnico.
- **Objetivo:** Verificar los límites de responsabilidad del sistema, la frescura de las fuentes (30 días / 72 horas) y las garantías de privacidad bajo la Ley 25.326.
- **Precondiciones:** Acceso a `/terminos` desde `/` (buscador o panel), `/como-funciona` o `/instalar`.

**Flujo principal:**
1. El usuario abre `/terminos`.
2. Lee la naturaleza orientativa del semáforo (no garantiza riesgo cero ni reemplaza al **911**), las reglas de vigencia de noticias y clima, y el detalle de anonimización automática sin cuentas ni rastreo GPS.
3. Opcionalmente alterna el modo Claro/Oscuro (sincronizado globalmente mediante `ThemeProvider` en `localStorage`) y regresa al mapa.

- **Postcondición:** Expectativas de uso, alcance legal y política de privacidad comunicados con transparencia.

---

### CU-09 — Abrir ubicación compartida desde WhatsApp (`DaParaIr.apk`)

- **Actor principal:** Usuario / Trabajador de Última Milla.
- **Actores secundarios:** Android OS (*intent* `ACTION_VIEW` con esquema `geo:`), WhatsApp, contenedor móvil Expo (**`DaParaIr.apk`**, paquete `com.daparair.app`), `https://daparair.amplify.app` (`extractShareTargetRequest`) y aplicaciones externas de movilidad (Google Maps, Waze, Uber).
- **Objetivo:** Abrir una ubicación recibida en WhatsApp directamente desde el menú nativo «Abrir con» de Android y obtener el análisis situacional H3 sin copiar ni pegar coordenadas manualmente.
- **Precondiciones:** El usuario descargó e instaló **`DaParaIr.apk`** desde `/instalar` o el GitHub Release [`v1.0.0-android`](https://github.com/JoseFR2001/daparair/releases/tag/v1.0.0-android) (aceptando **«Instalar de todas formas»** en Google Play Protect si aparece) y cuenta con conexión a internet.

**Flujo principal:**
1. El usuario recibe una burbuja de ubicación en WhatsApp y la toca para abrirla.
2. Android despliega el selector nativo **«Abrir con»** gracias al `intentFilter` `ACTION_VIEW` (`scheme: "geo"`, categorías `BROWSABLE` y `DEFAULT`) registrado en `mobile/app.json`.
3. El usuario elige **¿Da para ir?**; el contenedor captura la URI `geo:` tanto en inicio en frío (`Linking.getInitialURL`) como en segundo plano (`Linking.addEventListener('url', ...)`) y la intercepta en `mobile/src/app/+native-intent.ts` para evitar pantallas de ruta no encontrada.
4. El parser valida estrictamente los límites geográficos (`lat ∈ [-90, 90]`, `lng ∈ [-180, 180]`) y traduce formatos como `geo:0,0?q=-26.18,-58.17(Etiqueta)`, `geo:-26.18,-58.17?z=16` o `geo:0,0?q=texto` hacia `https://daparair.amplify.app/?lat=...&lng=...` o `/?q=...`.
5. El `WebView` (con lista blanca estricta de origen y CSS mínimo que oculta `/instalar` manteniendo visible `/terminos`) carga la URL; `extractShareTargetRequest` dispara automáticamente **CU-02** y presenta el semáforo situacional H3.
6. Si el usuario pulsa **Cómo ir** (Google Maps, Waze, Uber) o un enlace `tel:` / `mailto:`, el contenedor deriva la navegación mediante `Linking.openURL` hacia la aplicación externa correspondiente.

**Flujos alternativos y de error:**
- **FA-01 (Botón Atrás de Android):** Al pulsar el botón físico o gestual *Back*, `BackHandler` retrocede en el historial interno del `WebView` antes de salir de la aplicación.
- **FA-02 (URI `geo:` solo con texto):** Si la URI carece de coordenadas válidas y contiene texto en `q=`, se redirige a `/?q=<texto>` para su resolución mediante geocodificación.
- **FE-01 (Sin conexión o fallo de carga):** Si el dispositivo no tiene conectividad, se muestra una pantalla nativa *offline* con botón **Reintentar** para recargar la última URL solicitada.
- **FE-02 (Esquema u origen no permitido):** Si se intenta cargar un esquema peligroso (`javascript:`, `file:`, `data:`, `intent:`) o un origen fuera de la lista blanca, el `WebView` bloquea la navegación.

- **Postcondición:** El usuario visualiza el veredicto situacional de la ubicación recibida por WhatsApp y puede iniciar su recorrido externo o consultar `/terminos` con total transparencia.
