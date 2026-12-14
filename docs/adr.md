# Architecture Decision Records (ADRs) — ¿Da para ir?

Registro conciso de las siete decisiones arquitectónicas clave que definen la arquitectura V2 de **¿Da para ir?** en producción. Cada registro sigue el formato **Contexto → Decisión → Alternativas descartadas → Consecuencias**.

| ID | Decisión | Estado |
|---|---|---|
| [ADR-001](#adr-001-grilla-hexagonal-uber-h3-resolución-8) | Grilla hexagonal Uber H3 (resolución 8) como índice espacial | Aceptada |
| [ADR-002](#adr-002-write-time-ai-enrichment-con-bedrock-y-dynamodb) | Write-Time AI Enrichment (Bedrock en escritura + caché DynamoDB) | Aceptada |
| [ADR-003](#adr-003-pwa-con-web-share-target-desde-whatsapp) | PWA con Web Share Target desde WhatsApp | Aceptada |
| [ADR-004](#adr-004-decaimiento-temporal-diferenciado-72-h--30-días) | Decaimiento temporal diferenciado (`72 h` efímeros / `30 días` contexto) | Aceptada |
| [ADR-005](#adr-005-validación-server-authoritative-con-bloqueo-de-agua-y-soporte-rural) | Validación server-authoritative con rechazo de cuerpos de agua y soporte rural | Aceptada |
| [ADR-006](#adr-006-anonimización-pii-en-doble-capa-ley-25326) | Anonimización PII en doble capa (`pii.ts` + Amazon Bedrock) | Aceptada |
| [ADR-007](#adr-007-contenedor-android-apk-daparairapk-con-expo-webview-vs-reescritura-nativa) | Contenedor Android APK (`DaParaIr.apk`) con Expo WebView vs. Reescritura Nativa | Aceptada |

---

## ADR-001: Grilla hexagonal Uber H3 (resolución 8)

- **Estado:** Aceptada
- **Archivos clave:** `src/features/risk-analysis/h3Utils.ts`, `src/features/aws-client/dynamoRepository.ts`

### Contexto
El sistema necesita agrupar señales urbanas, climáticas y reportes ciudadanos en una unidad geográfica uniforme que funcione como clave primaria en DynamoDB y permita comparar sectores adyacentes sin consultas espaciales complejas ni motores PostGIS.

### Decisión
Adoptar **Uber H3 en resolución 8** (~0,737 km² por celda, ~461 m de arista) usando el identificador `h3Index` como clave de partición (`HASH`) en `HexagonRiskIndex` y `gridDisk` para obtener los 6 vecinos equidistantes en un único `BatchGetCommand`.

### Alternativas descartadas
- **Grillas cuadradas / Geohash:** las celdas diagonales tienen una distancia 1,41× mayor que las ortogonales y sufren saltos abruptos de prefijo entre fronteras vecinas.
- **Polígonos administrativos de barrios:** carecen de cobertura global consistente y sus áreas varían drásticamente entre ciudades y zonas rurales.

### Consecuencias
- **Positivas:** cobertura global homogénea, búsqueda `O(1)` por clave en DynamoDB y comparación justa de 6 vecinos equidistantes.
- **Compromisos:** el borde de una celda H3 no coincide exactamente con el límite catastral de un barrio, por lo que la UI comunica la zona aproximada junto con el hexágono visible en el mapa.

---

## ADR-002: Write-Time AI Enrichment con Bedrock y DynamoDB

- **Estado:** Aceptada
- **Archivos clave:** `src/features/risk-analysis/analyzeZoneUseCase.ts`, `src/features/aws-client/bedrockAnalyzer.ts`, `src/features/aws-client/dynamoRepository.ts`

### Contexto
Los trabajadores de última milla necesitan una respuesta casi instantánea antes de aceptar un viaje. Ejecutar un chatbot o invocar un modelo LLM en cada solicitud introduce latencias de varios segundos y costos lineales por consulta.

### Decisión
Aplicar **Write-Time AI Enrichment**: invocar **Amazon Bedrock** (`us.amazon.nova-lite-v1:0` vía `ConverseCommand`) únicamente ante un Cache MISS (celda inexistente o TTL de 30 minutos vencido) o al recibir un reporte comunitario; la telemetría climática de **Open-Meteo** se refresca cada 10 minutos sobre la celda cacheada sin re-invocar Bedrock. Todas las consultas subsecuentes leen el registro pre-indexado en **Amazon DynamoDB** (`GetCommand` / `BatchGetCommand`), con degradación segura a `HeuristicZoneAnalyzer` si Bedrock falla. Los reportes ciudadanos persisten en DynamoDB para trazabilidad pero solo impactan el cálculo activo durante 30 minutos.

### Alternativas descartadas
- **Chatbot LLM en vivo por solicitud:** latencia alta (3–8 s constantes), mayor costo por token repetido para zonas concurridas y respuestas poco reproducibles.
- **Scoring puramente basado en reglas sin IA:** pierde capacidad de sintetizar múltiples titulares heterogéneos y de evaluar semánticamente reportes en texto libre.

### Consecuencias
- **Positivas:** lecturas `< 100 ms` dentro de AWS en Cache HIT, reducción drástica del gasto en tokens en zonas populares y observabilidad directa en la UI (`Índice H3` vs. `Bedrock IA`).
- **Compromisos:** la primera consulta a una celda fría paga la latencia de ingesta + síntesis antes de quedar pre-indexada para los demás usuarios.

---

## ADR-003: PWA con Web Share Target desde WhatsApp

- **Estado:** Aceptada
- **Archivos clave:** `public/manifest.json`, `src/features/world-map/mapHelpers.ts`, `src/features/install-app/InstallAppPage.tsx`

### Contexto
En Latinoamérica, conductores, repartidores y compradores reciben ubicaciones principalmente por WhatsApp. Se requería integrar ese flujo real sin obligar a descargar una aplicación pesada ni depender de infraestructura paga de mensajería para validar el producto.

### Decisión
Publicar la aplicación como **Progressive Web App (PWA)** con `share_target` en `public/manifest.json` apuntando a `GET /` (`url`, `text`, `title`) y procesado por `extractShareTargetRequest`. En Android Chrome, la app aparece de forma nativa en el menú **Compartir** de WhatsApp (`0 MB`, sin APK); en iOS Safari se instala en la pantalla de inicio a pantalla completa.

### Alternativas descartadas
- **WhatsApp Business Cloud API:** implica verificación empresarial, costos por conversación y ventanas de sesión que agregan fricción operativa y dependen de aprobación externa.
- **Aplicación móvil nativa (APK / App Store):** duplica el mantenimiento del frontend y añade barreras de descarga e instalación para usuarios en calle.

### Consecuencias
- **Positivas:** integración real en producción desde WhatsApp sin costos de mensajería, actualización instantánea desde AWS Amplify y cero fricción de almacenamiento.
- **Compromisos:** iOS Safari aún no expone `share_target` nativo en la hoja de compartir, por lo que en iPhone el flujo complementario usa copiado rápido de enlace + acceso directo instalado.

---

## ADR-004: Decaimiento temporal diferenciado (72 h / 30 días)

- **Estado:** Aceptada
- **Archivos clave:** `src/features/risk-analysis/freshness.ts`, `src/features/risk-analysis/adapters/googleNewsRssAdapter.ts`

### Contexto
Las consultas a Google News RSS sin ventana temporal devolvían noticias de meses o años anteriores (por ejemplo, tormentas o cortes ya resueltos), provocando falsos positivos en zonas actualmente tranquilas.

### Decisión
Imponer un techo estricto de **30 días** (`when:30d`) en las consultas RSS con localización dinámica por país (`hl/gl/ceid`), combinado con una función pura de frescura (`computeFreshnessWeight`) que descarta automáticamente (`peso = 0`) eventos efímeros con más de **72 horas** (piquetes, cortes de ruta/calle, granizo, tormentas, anegamientos, niebla) y asigna pesos decrecientes (`0–3 d: 1.0`, `4–14 d: 0.5`, `15–30 d: 0.25`) que también se envían explícitamente al prompt de Bedrock.

### Alternativas descartadas
- **RSS sin filtro temporal:** generaba alertas obsoletas y deterioraba la confianza del usuario.
- **Ventana fija única de 24–72 horas para todas las categorías:** ocultaba incidentes de seguridad relevantes ocurridos en las últimas dos semanas.

### Consecuencias
- **Positivas:** equilibrio medible entre alerta inmediata (clima/cortes vigentes) y contexto situacional reciente, completamente testeado con reloj determinista en `freshness.test.ts`.
- **Compromisos:** depende de la presencia de `pubDate` en el feed RSS; los artículos efímeros sin fecha verificable se descartan por seguridad (`peso = 0`).

---

## ADR-005: Validación server-authoritative con bloqueo de agua y soporte rural

- **Estado:** Aceptada
- **Archivos clave:** `src/features/risk-analysis/adapters/nominatimAdapter.ts`, `src/features/risk-analysis/analyzeZoneUseCase.ts`, `src/app/api/analyze/route.ts`

### Contexto
Permitir que el cliente enviara metadatos de ubicación pre-resueltos (`resolvedMeta`) abría un vector de *cache poisoning* sobre DynamoDB, y permitir coordenadas sobre ríos u océanos producía falsos registros sobre agua con noticias de ciudades lejanas. A la vez, un filtro demasiado estricto que exigiera `city` urbana bloqueaba rutas nacionales y parajes rurales válidos.

### Decisión
Eliminar toda confianza en metadatos enviados por el cliente: el servidor resuelve siempre la geocodificación inversa desde `NominatimAdapter`. Si el punto corresponde a un tipo de agua (`WATER_BODY_TYPES`) o carece de país y referencia terrestre (`city`, `town`, `village`, `municipality`, `state`, `state_district`, `county`, `road`), se lanza `NonLandLocationError` y la API responde **HTTP `422`**. En comparación de vecinos (`CompareNeighborsUseCase`), las celdas sobre agua se omiten sin interrumpir el análisis del resto del anillo.

### Alternativas descartadas
- **Aceptar `resolvedMeta` del cliente para ahorrar una llamada:** permitía inyectar nombres falsos de ciudad/barrio en la caché compartida de DynamoDB.
- **Validar únicamente si existe `city`:** rechazaba injustamente rutas nacionales (como Ruta Nacional 11) y localidades rurales donde solo existen `road`, `county` o `state`.

### Consecuencias
- **Positivas:** previene *cache poisoning*, bloquea océanos/ríos/lagos con retroalimentación clara (`422`) y preserva cobertura total sobre carreteras y áreas rurales.
- **Compromisos:** requiere una consulta inversa a Nominatim únicamente en Cache MISS (nunca en Cache HIT).

---

## ADR-006: Anonimización PII en doble capa (Ley 25.326)

- **Estado:** Aceptada
- **Archivos clave:** `src/features/risk-analysis/pii.ts`, `src/features/aws-client/bedrockAnalyzer.ts`

### Contexto
Tanto los titulares públicos como los reportes ciudadanos en texto libre pueden contener patentes vehiculares, números de DNI/CUIT/CUIL, teléfonos, correos electrónicos, nombres propios o alturas catastrales exactas. Confiar exclusivamente en las instrucciones de un modelo generativo es insuficiente para garantizar cumplimiento legal.

### Decisión
Implementar sanitización PII en **doble capa**:
1. **Capa determinista (`sanitizePiiText` en `pii.ts`):** aplicada **antes** de enviar textos a Amazon Bedrock y **después** de recibir su respuesta JSON, redactando patentes (`[vehículo]`), DNI/CUIT/CUIL (`[documento]`), correos (`[contacto]`), teléfonos (`[teléfono]`) y numeraciones exactas de domicilios (`en la zona` / `(zona)`).
2. **Capa semántica (`LAW_25326_SYSTEM_PROMPT` en `bedrockAnalyzer.ts`):** instruye al modelo a eliminar nombres propios, apodos y perfiles personales y generalizar ubicaciones al barrio o intersección aproximada.

### Alternativas descartadas
- **Solo instrucciones en el prompt del LLM:** vulnerable a alucinaciones o fugas ocasionales de formatos estructurados y sin cobertura cuando opera el fallback heurístico.
- **Solo expresiones regulares sin LLM:** incapaz de detectar de forma fiable nombres propios arbitrarios en texto libre sin falsos positivos excesivos.

### Consecuencias
- **Positivas:** defensa en profundidad alineada con la Ley 25.326, verificada incluso cuando Bedrock no está disponible (`HeuristicZoneAnalyzer` también ejecuta `sanitizePiiText`).
- **Compromisos:** las expresiones regulares deben mantenerse actualizadas ante nuevos formatos locales de identificación y verificarse mediante pruebas unitarias de regresión.

---

## ADR-007: Contenedor Android APK (`DaParaIr.apk`) con Expo WebView vs. Reescritura Nativa

- **Estado:** Aceptada
- **Archivos clave:** `mobile/app.json`, `mobile/eas.json`, `mobile/src/app/+native-intent.ts`, `mobile/src/app/index.tsx`, `src/features/install-app/InstallAppPage.tsx`

### Contexto
Aunque la PWA con `share_target` (`ADR-003`) permite recibir ubicaciones mediante **Compartir → ¿Da para ir?**, en Android la interacción más directa al recibir una burbuja de ubicación en WhatsApp consiste en tocarla para abrir el selector nativo **«Abrir con»**, el cual dispara un *intent* `ACTION_VIEW` con el esquema `geo:`. Las aplicaciones web instaladas (PWA) no pueden registrarse en Android como manejadoras del esquema `geo:`, dejando fuera ese flujo de un solo toque para repartidores y conductores.

### Decisión
Construir un **contenedor Android APK liviano (`DaParaIr.apk`, paquete `com.daparair.app`)** en el subdirectorio aislado `mobile/` usando **Expo SDK 58**, **`react-native-webview`** y **`expo-linking`**:
1. Declarar el `intentFilter` nativo `ACTION_VIEW` (`scheme: "geo"`, categorías `BROWSABLE` y `DEFAULT`) en `mobile/app.json` e interceptar las rutas `geo:` en `mobile/src/app/+native-intent.ts`.
2. Validar límites geográficos (`lat ∈ [-90, 90]`, `lng ∈ [-180, 180]`) y traducir las URIs hacia `https://daparair.amplify.app/?lat=...&lng=...` o `/?q=...` dentro de un `WebView` con lista blanca estricta de origen y derivación externa vía `Linking.openURL` para Google Maps, Waze, Uber, `tel:` y `mailto:`.
3. Distribuir el artefacto **`DaParaIr.apk`** mediante **GitHub Releases** (`v1.0.0-android`) con descarga directa desde `/instalar` y `README.md`, manteniendo el código fuente completo auditable en `mobile/`.

### Alternativas descartadas
- **Reescritura nativa completa en React Native o Kotlin:** exigiría duplicar el renderizado cartográfico (Leaflet/Cobe), la teselación hexagonal (Uber H3), la validación de contratos y el mantenimiento paralelo de dos clientes, aumentando la superficie de errores y el esfuerzo de mantenimiento.
- **Depender exclusivamente de PWA `share_target`:** impide capturar el *intent* `geo:` del menú «Abrir con» al tocar directamente una ubicación en WhatsApp sobre Android.

### Consecuencias
- **Positivas:** cero duplicación de **Leaflet**, **Uber H3** ni **AWS SDK**; actualizaciones instantáneas de la UI y del motor situacional desde AWS Amplify sin recompilar el APK; aislamiento total del workspace raíz (`pnpm check` y `pnpm build` no se ven afectados); soporte real de un toque desde WhatsApp en Android.
- **Compromisos:** al distribuirse por descarga directa fuera de Google Play Store, Google Play Protect puede mostrar un aviso preventivo que requiere confirmar **«Instalar de todas formas»**; el contenedor depende de conectividad a `https://daparair.amplify.app` (mitigado con pantalla nativa *offline* y botón **Reintentar**).
