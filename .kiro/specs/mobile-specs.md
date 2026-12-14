# Especificación Móvil Android (`DaParaIr.apk` Wrapper) — ¿Da para ir?

Especificación arquitectónica, funcional (`RF-M01–RF-M06`) y no funcional (`RNF-M01–RNF-M04`) de la extensión móvil Android **`DaParaIr.apk`** alojada en `mobile/` (distribuida vía GitHub Release [`v1.0.0-android`](https://github.com/JoseFR2001/daparair/releases/tag/v1.0.0-android) y enlace directo en `/instalar`), diseñada como puente nativo entre ubicaciones de WhatsApp (`geo:`) y la aplicación web en producción ([`https://daparair.amplify.app`](https://daparair.amplify.app)).

---

## 1. Contexto y Decisión Arquitectónica

### Problema que resuelve
Al tocar una burbuja de ubicación compartida en **WhatsApp** sobre Android, el sistema operativo dispara un *intent* nativo `ACTION_VIEW` con el esquema `geo:` («Abrir con...»). Una PWA instalada mediante navegador (`share_target`) captura acciones de «Compartir», pero no puede registrarse en el selector nativo de «Abrir con» para el esquema `geo:`.

### Decisión: Wrapper Android Ligero en `mobile/`
Se implementa un contenedor Android liviano en el subdirectorio aislado `mobile/` utilizando **Expo SDK 58**, **`react-native-webview`** y **`expo-linking`** (con Expo Router).

**¿Por qué un wrapper WebView en lugar de reimplementar en React Native?**
- **Fuente única de verdad en producción:** toda la lógica de dominio, renderizado cartográfico (**Leaflet** y globo 3D **Cobe**), indexación hexagonal (**Uber H3**), decaimiento temporal (`30d / 72h`), sanitización PII (Ley 25.326) e integraciones **AWS** (**Amazon DynamoDB** y **Amazon Bedrock**) permanecen exclusivamente en la aplicación Next.js desplegada en **AWS Amplify Gen 3**.
- **Cero duplicación de dependencias y mantenimiento:** evita mantener dos implementaciones divergentes de mapas, validación geoespacial y contratos de API.
- **Actualizaciones instantáneas:** cualquier mejora visual, legal o del motor de análisis publicada en `https://daparair.amplify.app` queda disponible de inmediato dentro del APK sin requerir una nueva compilación ni reinstalación.

---

## 2. Contrato de Integración con Next.js en Producción

El wrapper traduce cualquier URI `geo:` recibida desde Android en una URL HTTPS compatible con el contrato ya existente en producción (`extractShareTargetRequest` en [`src/features/world-map/mapHelpers.ts`](../../src/features/world-map/mapHelpers.ts)):

| Entrada Android (`geo:`) | Traducción hacia producción (`https://daparair.amplify.app`) | Comportamiento en Next.js |
|---|---|---|
| `geo:0,0?q=-26.18,-58.17(Etiqueta)` | `/?lat=-26.18&lng=-58.17` | `extractShareTargetRequest` detecta coordenadas válidas y dispara el análisis H3 automáticamente. |
| `geo:-26.18,-58.17?z=16` | `/?lat=-26.18&lng=-58.17` | Dispara el análisis situacional directo sobre la celda H3 correspondiente. |
| `geo:0,0?q=Av.+25+de+Mayo+Formosa` | `/?q=Av.%2025%20de%20Mayo%20Formosa` | `extractShareTargetRequest` resuelve la consulta textual mediante geocodificación y ejecuta el análisis. |
| Apertura directa del ícono de la app | `/` | Carga el radar principal en su estado inicial habitual. |

```mermaid
flowchart LR
    WA["WhatsApp (Android)<br/>Tocar ubicación"] -->|"ACTION_VIEW geo:"| OS["Android OS<br/>Selector «Abrir con»"]
    OS -->|"com.daparair.app"| Router["Expo Router<br/>+native-intent.ts + Parser geo:"]
    Router -->|"/?lat=...&lng=... o /?q=..."| WV["WebView Allowlist<br/>https://daparair.amplify.app"]
    WV -->|"extractShareTargetRequest"| Next["Next.js 16 (Amplify Gen 3)<br/>Análisis H3 + DynamoDB + Bedrock"]
    WV -->|"Maps / Waze / Uber / tel: / mailto:"| Ext["Linking.openURL<br/>Apps nativas externas"]
```

---

## 3. Requerimientos Funcionales (`RF-M01–RF-M06`)

### RF-M01 — Registro de Intent Filter `geo:` en Android
- **Entrada:** configuración nativa del manifiesto Android en `mobile/app.json`.
- **Proceso:** registrar el identificador de paquete `com.daparair.app` junto con un `intentFilter` para `action: "VIEW"` con `data: [{ scheme: "geo" }]` y categorías `BROWSABLE` y `DEFAULT`.
- **Salida:** **¿Da para ir?** aparece como opción seleccionable en el diálogo nativo «Abrir con» de Android al tocar una ubicación en WhatsApp u otras apps de mensajería.

### RF-M02 — Parseo Seguro de URIs `geo:` con Límites de Coordenadas
- **Entrada:** URIs `geo:` en sus formatos habituales de Android y WhatsApp:
  - `geo:0,0?q=-26.18,-58.17(Label)`
  - `geo:-26.18,-58.17?z=16`
  - `geo:0,0?q=texto`
- **Proceso:** extraer coordenadas `(lat, lng)` o texto de búsqueda, validando estrictamente rangos geográficos (`lat ∈ [-90, 90]`, `lng ∈ [-180, 180]`, descartando valores `NaN`, infinitos o coordenadas nulas `0,0` cuando el parámetro `q` contiene la ubicación real).
- **Salida:** URL normalizada hacia `https://daparair.amplify.app/?lat=...&lng=...` o `https://daparair.amplify.app/?q=...`, con retorno seguro a `/` si el formato es inválido.

### RF-M03 — Soporte Cold-Start, Warm-Start y Redirección de Expo Router
- **Entrada:** apertura de la aplicación desde estado cerrado (*cold-start*) o en segundo plano (*warm-start*) mediante un *intent* `geo:`.
- **Proceso:**
  - Capturar el enlace inicial en *cold-start* con `Linking.getInitialURL()`.
  - Escuchar nuevos enlaces en ejecución con `Linking.addEventListener('url', ...)`.
  - Implementar `mobile/src/app/+native-intent.ts` para interceptar rutas `geo:` antes del enrutador de Expo Router y redirigirlas a `/` con el estado correspondiente.
- **Salida:** el usuario nunca visualiza una pantalla de «Unmatched Route» y el WebView navega de inmediato a la ubicación recibida en ambos ciclos de vida.

### RF-M04 — Derivación Externa de Navegación («Cómo ir»)
- **Entrada:** pulsación de enlaces externos dentro del WebView: botones de **Google Maps**, **Waze**, **Uber** y esquemas `tel:` o `mailto:`.
- **Proceso:** interceptar solicitudes fuera del origen permitido en `onShouldStartLoadWithRequest` y derivar los esquemas y destinos externos autorizados mediante `Linking.openURL`.
- **Salida:** las aplicaciones nativas de movilidad, telefonía o correo se abren fuera del contenedor sin quedar atrapadas dentro del WebView.

### RF-M05 — Botón Atrás de Hardware y Pantalla Sin Conexión
- **Entrada:** pulsación del botón físico/gestual *Back* de Android o fallo de red/carga en el WebView.
- **Proceso:**
  - Suscribir `BackHandler` para consultar `canGoBack` en el WebView y ejecutar `goBack()` mientras exista historial interno antes de permitir el cierre de la aplicación.
  - Detectar errores de carga o ausencia de conectividad y renderizar una vista nativa de respaldo (*offline fallback*) con mensaje claro y botón de reintento (**Reintentar**).
- **Salida:** navegación predecible acorde a las convenciones de Android y recuperación sin pantalla en blanco ante cortes de señal.

### RF-M06 — Adaptación Visual en APK Preservando el Marco Legal
- **Entrada:** renderizado de `https://daparair.amplify.app` dentro del WebView del APK instalado.
- **Proceso:** inyectar CSS mínimo para ocultar los accesos redundantes a `a[href="/instalar"]` dentro del entorno APK, sin ocultar ni alterar enlaces hacia `/terminos`.
- **Salida:** interfaz limpia sin invitar a reinstalar la PWA dentro del propio APK, manteniendo siempre visible y accesible el aviso orientativo, el recordatorio del **911** y la política de privacidad bajo **Ley 25.326** (`/terminos`).

---

## 4. Requerimientos No Funcionales (`RNF-M01–RNF-M04`)

| ID | Categoría | Requisito | Verificación esperada |
|---|---|---|---|
| **RNF-M01** | Seguridad | Lista blanca estricta de origen en el `WebView` (`https://daparair.amplify.app`); bloqueo explícito de esquemas peligrosos (`javascript:`, `file:`, `data:`, `intent:`) en toda solicitud de navegación. | Validación en `onShouldStartLoadWithRequest` y pruebas unitarias del filtro de URLs/esquemas. |
| **RNF-M02** | Huella y Mantenibilidad | Cero duplicación de dependencias de Leaflet, Uber H3 (`h3-js`) o AWS SDK (`@aws-sdk/*`) dentro de `mobile/package.json`. | Inspección de `mobile/package.json`. |
| **RNF-M03** | Aislamiento de Workspace | Aislamiento completo respecto de `tsconfig.json`, `eslint.config.mjs` y `amplify.jsonc` en la raíz del proyecto Next.js. | `pnpm check` y `pnpm build` en la raíz se ejecutan sin interferencia de `mobile/`. |
| **RNF-M04** | Empaquetado y Distribución Reproducible | Perfil de compilación reproducible de **`DaParaIr.apk`** en `mobile/eas.json` con `buildType: "apk"` (perfil `preview`), distribuido en GitHub Releases ([`v1.0.0-android`](https://github.com/JoseFR2001/daparair/releases/download/v1.0.0-android/DaParaIr.apk)) y enlazado desde `/instalar`, con código fuente completo auditable en `mobile/` (licencia MIT en `mobile/LICENSE`). | Validación de `mobile/eas.json`, comando `cd mobile && npx eas-cli build -p android --profile preview` y descarga directa verificada de `DaParaIr.apk` (confirmando «Instalar de todas formas» ante aviso de Play Protect). |
