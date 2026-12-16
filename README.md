# Wow! Studio

![Wow! Studio](public/icons/og-image.png)

Consola web de visuales en tiempo real con compositor **WebGL2/WebGL1 multi-pasada**, modo **LIVE** y **ESTUDIO** multipista, reactividad **Web Audio**, **Web MIDI**, **Control por Gestos (MediaPipe)**, **Cámaras del Público (PeerJS WebRTC)**, salida sincronizada **Stage Output (`/?stage=1`)** y biblioteca persistente en **IndexedDB + localStorage**, con tipografía **Roboto Condensed** e **Icono Hexágono R**.

- **URL pública (GitHub Pages):** https://araico77.github.io/camavisual-studio/
- **Repositorio público:** https://github.com/Araico77/camavisual-studio
- **Autoría:** App creada por **Josi Ayensa** · Modificada y editada por **Rubén Araico**

---

## Tecnologías utilizadas

- **Frontend:** React 19, TypeScript (modo estricto), Vite 6, Tailwind CSS v4, Lucide Icons
- **Tipografía:** Roboto Condensed (`300–800` + itálica, variante tabular para telemetría)
- **Motor Gráfico y Multimedia:** WebGL2/WebGL1 FBO multi-pass (**283** generadores en 11 categorías, sistema global de apariencia con degradados y borde rectangular SDF, 22 Post-FX, 12 blend modes, 12 transiciones, editor GLSL custom, malla libre de homografía 4 puntos, polígonos 3–64 lados, 6 modos 3D), Web Audio API, Web MIDI API, MediaRecorder `.mp4`, BroadcastChannel
- **Integraciones Runtime (carga diferida):** `@mediapipe/tasks-vision` (gestos), `peerjs` (WebRTC Cámara del Público), `qrcode`
- **Persistencia local:** `localStorage` + `IndexedDB` (`camavisual_library_v1`)
- **Escritorio opcional:** Electron + `electron-builder` (portable `.exe` Windows x64)
- **CI/CD:** GitHub Actions + GitHub Pages

## Requisitos

- Node.js 20+ y `npm`
- Navegador moderno con soporte WebGL y Web Audio (Web MIDI, cámara, micrófono y MediaRecorder son opcionales según módulo)

## Instalación local

```bash
git clone https://github.com/Araico77/camavisual-studio.git
cd camavisual-studio
npm ci
```

## Comandos de desarrollo y build

```bash
npm run dev        # Servidor de desarrollo local
npm run typecheck  # Verificación TypeScript estricto
npm run build      # Compilación de producción en dist/ (con 404.html SPA)
npm run preview    # Previsualización local del build de producción
npm run build:exe  # Empaquetado opcional de escritorio Windows portable (.exe)
```

## Estructura del proyecto

```text
camavisual-studio/
├── .github/workflows/deploy.yml  # Workflow oficial de GitHub Pages
├── electron/main.cjs             # Proceso principal Electron (portable .exe)
├── public/
│   ├── demoShow2.json            # Preset de 60 escenas LFO
│   ├── favicon.ico / favicon.svg # Icono Hexágono R
│   ├── manifest.webmanifest      # Manifest PWA (#FF2A1A / #070707)
│   └── icons/                    # Variantes SVG/PNG 16–1024, maskable, mono y OG
├── scripts/                      # Generadores reproducibles de preset e iconos
├── src/
│   ├── components/               # Cabecera, Sidebar Live, LayerStack, Drawer, Studio y Modales
│   ├── data/                     # Catálogos (49 generadores, 22 FX, 12 blend, 12 transiciones)
│   ├── engine/                   # Shaders GLSL y compositor WebGL multi-pass
│   ├── hooks/                    # Accesibilidad de modales (focus trap + Escape)
│   ├── mocks/                    # Datos mock aislados para desarrollo
│   ├── pages/                    # MainWorkspace, StageOutputPage (/?stage=1), AudienceCamPage (/?cam=)
│   ├── services/                 # Storage IndexedDB/LS, Audio, MIDI, Gestos, WebRTC, StageSync, Export
│   ├── styles/                   # Tokens CSS DARK SIGNAL / RED TRANSMISSION
│   ├── types/                    # Contratos TypeScript estrictos
│   └── utils/                    # Formateo, validación JSON, parser .LRC y helper BASE_URL
├── .env.example                  # Plantilla de variables opcionales (sin secretos)
├── firebase.json                 # Configuración opcional para Firebase Hosting
└── vite.config.ts                # Base condicional, code-splitting y copia 404.html
```

## Variables de entorno

La aplicación es **100% client-side** y no requiere secretos ni credenciales. Todas las variables son opcionales (ver `.env.example`):

| Variable | Valor por defecto | Descripción |
|---|---|---|
| `VITE_BASE_PATH` | `/` | Ruta base pública (`/` en local, `/camavisual-studio/` en GitHub Pages) |
| `VITE_SITE_URL` | *(vacío)* | URL canónica pública usada en `og:url`, `og:image` y `twitter:image` |
| `VITE_ENABLE_MOCK_DATA` | `false` | Activa canciones/clips de ejemplo solo en modo `dev` |
| `VITE_MEDIAPIPE_WASM_URL` | CDN oficial `@mediapipe/tasks-vision@0.10.18` | Ruta alternativa de WASM de MediaPipe |
| `VITE_MEDIAPIPE_GESTURE_MODEL_URL` | Modelo oficial Google Cloud Storage | Ruta alternativa del modelo de gestos |
| `VITE_PEER_PREFIX` | `camavisual-` | Prefijo de sala PeerJS para `Cámara del Público` |

## Sistema global de apariencia (`apariencia`), `layers.json` y `webgl-layer.js`

Todas las **283 capas WebGL** del catálogo (en las 11 categorías: *Geometría y Líneas*, *Fractales*, *Audio y Ondas*, *Atmósfera y Orgánico*, *Cámaras, Media y Custom*, *ikasNOVA*, *starwars*, *Muse*, *60s & 70s*, *Meteorología* y *Focos*) admiten personalización de color en tiempo de ejecución sin recompilar shaders y conservando la transparencia alfa y el aspecto original por defecto (`modoColor: "original"`, `borde.activo: false`).

### Propiedades del bloque `apariencia` (`public/layers.json`)

| Propiedad | Tipo / Rango | Por defecto | Descripción |
|---|---|---|---|
| `modoColor` | `"original" \| "solido" \| "degradadoLineal" \| "degradadoRadial" \| "tinte"` | `"original"` | Modo global de color aplicado mediante `aplicarColorCapa(colorOriginal, uv)` |
| `colorA` | HEX (`#RGB` / `#RRGGBB`) | Color dominante | Color principal de la capa |
| `colorB` | HEX (`#RGB` / `#RRGGBB`) | Color secundario | Segundo color para degradados lineal, radial o tinte de luminancia |
| `anguloDegradado` | `0–360°` | `0` | Dirección del degradado lineal u orientación del foco radial |
| `mezclaDegradado` | `0–1` (`0–100 %`) | `0` | Factor de transición del degradado o curva de tinte |
| `intensidadColor` | `0–2` (`0–200 %`) | `1` | Intensidad cromática sin alterar el canal alfa |
| `geometria` | `"rectangular" \| "cuadrada" \| "circular" \| "lineal" \| "puntual" \| "organica"` | Según capa | Geometría declarada de la capa |
| `borde.soportado` | `boolean` | `true` solo si rectangular/cuadrada | Habilita controles y renderizado del borde SDF (`sdBox`) |
| `borde.activo` | `boolean` | `false` | Activa/desactiva el marco rectangular |
| `borde.grosor` | `0–40 px` | `0` | Grosor del núcleo del borde en píxeles |
| `borde.color` | HEX | `colorA` | Color del marco y halo |
| `borde.brillo` | `0–1` (`0–100 %`) | `0` | Intensidad del halo exterior gaussiano aditivo |
| `borde.radio` | `0–60 px` | `0` | Radio de esquinas redondeadas en píxeles |
| `borde.suavizado` | `0–10 px` | `1` | Antialiasing interior y exterior |
| `borde.opacidad` | `0–1` (`0–100 %`) | `1` | Opacidad total del borde y halo |

### Uniforms GLSL ES 1.00 globales

Todos los shaders del catálogo reciben, además de `uTime` y `uResolution`:
`uColorA`, `uColorB`, `uModoColor`, `uAnguloDegradado`, `uMezclaDegradado`, `uIntensidadColor`, `uBordeActivo`, `uBordeColor`, `uBordeGrosor`, `uBordeBrillo`, `uBordeRadio`, `uBordeSuavizado`, `uBordeOpacidad` y `uBordeRect`.

### API pública de `public/webgl-layer.js` y demo compartida (`public/demo.html`)

Tanto `WowWebGLLayer` (capa individual) como `WowSharedWebGLRenderer.createLayerHandle()` (un único contexto WebGL1 compartido) exponen la misma API:

```js
layer
  .setColorA('#ff2a1a')
  .setColorB('#00f5ff')
  .setModoColor('degradadoLineal')
  .setDegradado({ tipo: 'degradadoLineal', angulo: 45, mezcla: 0.65 })
  .setIntensidadColor(1.2)
  .setBorde({ activo: true, grosor: 6, color: '#ff2a1a', brillo: 0.7, radio: 14, suavizado: 1.5, opacidad: 0.95 });

const estado = layer.getApariencia();
layer.resetApariencia();
```

- Demo interactiva standalone: https://araico77.github.io/camavisual-studio/demo.html
- Catálogo JSON completo (`283` capas): https://araico77.github.io/camavisual-studio/layers.json

## Despliegue automático en GitHub Pages

El repositorio incluye `.github/workflows/deploy.yml` (**Deploy to GitHub Pages**):

1. Cada `push` a la rama `main` (o ejecución manual vía `workflow_dispatch`) compila el proyecto con `VITE_BASE_PATH=/camavisual-studio/`, copia `dist/index.html` a `dist/404.html` para soporte de recargas profundas SPA y despliega automáticamente mediante `actions/deploy-pages@v4`.
2. Las rutas disponibles en producción son:
   - `/` — Consola principal (`LIVE` y `ESTUDIO`)
   - `/?stage=1` — Salida a escenario sincronizada por `BroadcastChannel`
   - `/?cam=<CODIGO>` — Interfaz móvil de Cámara del Público (WebRTC)

## Licencia

Uso privado/educativo salvo licencia específica añadida por el propietario del repositorio (`Araico77`). Iconografía UI basada en `lucide-react` (licencia ISC) y tipografía **Roboto Condensed** (Apache 2.0 / Google Fonts).
