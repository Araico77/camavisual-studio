import type {
  AspectRatio,
  BlendMode,
  GeneratorCategory,
  GeneratorId,
  GeneratorMeta,
  ModulationSource,
  PostFxId,
  PostFxMeta,
  StudioSectionType,
  TransitionType,
} from '../types/visuals';

import { SHADER_PACK_ITEMS } from './shaderPacks';
import { createDefaultAparienciaForGenerator } from '../utils/apariencia';

export const GENERATOR_CATEGORIES: GeneratorCategory[] = [
  'Geometría y Líneas',
  'Fractales',
  'Audio y Ondas',
  'Atmósfera y Orgánico',
  'Cámaras, Media y Custom',
  'ikasNOVA',
  'starwars',
  'Muse',
  '60s & 70s',
  'Meteorología',
  'Focos',
];

const P = (
  speed = 1,
  scale = 1,
  density = 1,
  intensity = 1,
  distortion = 0.35,
  colorShift = 0,
) => ({ speed, scale, density, intensity, distortion, colorShift });

const BASE_GENERATORS: GeneratorMeta[] = [
  // 1. Geometría y Líneas (12)
  { id: 'parallelLines', label: 'Líneas Paralelas Difusas', category: 'Geometría y Líneas', gpu: 'GPU Bajo', description: 'Bandas paralelas suaves con modulación armónica.', defaultParams: P(0.9, 1.2, 1.1, 1.0, 0.25) },
  { id: 'moireLines', label: 'Interferencia Moiré', category: 'Geometría y Líneas', gpu: 'GPU Bajo', description: 'Patrones ópticos de interferencia rotatoria.', defaultParams: P(0.7, 1.4, 1.3, 1.0, 0.4) },
  { id: 'geoTessellation', label: 'Teselación Geométrica', category: 'Geometría y Líneas', gpu: 'GPU Bajo', description: 'Malla hexagonal/triangular en teselación viva.', defaultParams: P(0.8, 1.1, 1.0, 1.1, 0.2) },
  { id: 'bauhausArcs', label: 'Mosaico Bauhaus (Semicírculos)', category: 'Geometría y Líneas', gpu: 'GPU Bajo', description: 'Composición modular de arcos geométricos editoriales.', defaultParams: P(0.6, 1.0, 1.0, 1.0, 0.15) },
  { id: 'bricks3d', label: 'Bloques / Retícula 3D', category: 'Geometría y Líneas', gpu: 'GPU Bajo', description: 'Volúmenes arquitectónicos rítmicos en profundidad.', defaultParams: P(0.8, 1.2, 1.0, 1.0, 0.3) },
  { id: 'radialBeams', label: 'Haces Radiales Difusos', category: 'Geometría y Líneas', gpu: 'GPU Bajo', description: 'Rayos volumétricos centrífugos reactivos al tempo.', defaultParams: P(1.0, 1.0, 1.2, 1.2, 0.3) },
  { id: 'polygon', label: 'Polígono Avanzado', category: 'Geometría y Líneas', gpu: 'GPU Bajo', description: 'Polígono editable (3–64 lados), relleno, borde, movimiento y semilla aleatoria.', defaultParams: P(0.9, 1.0, 1.0, 1.0, 0.25) },
  { id: 'object3d', label: 'Objeto 3D (Sólido / Wireframe)', category: 'Geometría y Líneas', gpu: 'GPU Bajo', description: 'Geometría 3D interactiva con 6 modos: sólido, aristas duras, wireframe y rayos X.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'glowGrid', label: 'Animated Glow Grid', category: 'Geometría y Líneas', gpu: 'GPU Bajo', description: 'Cuadrícula luminosa en fuga con pulso de energía.', defaultParams: P(1.1, 1.1, 1.0, 1.1, 0.2) },
  { id: 'laserGrid', label: 'Laser Synth Grid', category: 'Geometría y Líneas', gpu: 'GPU Bajo', description: 'Horizonte synthwave y haces láser en perspectiva.', defaultParams: P(1.2, 1.0, 1.1, 1.2, 0.3) },
  { id: 'cyberRings', label: 'Pulse Sonar Rings', category: 'Geometría y Líneas', gpu: 'GPU Bajo', description: 'Anillos concéntricos de sonar expandiéndose al beat.', defaultParams: P(1.0, 1.1, 1.1, 1.15, 0.25) },
  { id: 'mandala', label: 'Sacred Mandala', category: 'Geometría y Líneas', gpu: 'GPU Bajo', description: 'Simetría radial compleja de geometría sagrada.', defaultParams: P(0.7, 1.0, 1.2, 1.1, 0.35) },
  { id: 'lissajous', label: 'Lissajous Ribbon', category: 'Geometría y Líneas', gpu: 'GPU Medio', description: 'Cintas paramétricas de curvas de Lissajous.', defaultParams: P(1.0, 1.0, 1.1, 1.2, 0.45) },

  // 2. Fractales (2)
  { id: 'fractalKifs', label: 'Fractal Geométrico KIFS', category: 'Fractales', gpu: 'GPU Medio', description: 'Plegado espacial kaleidoscópico iterativo.', defaultParams: P(0.65, 1.1, 1.2, 1.15, 0.5) },
  { id: 'fractalJulia', label: 'Fractal Julia Orgánico', category: 'Fractales', gpu: 'GPU Alto', description: 'Conjunto de Julia animado con órbita continua.', defaultParams: P(0.55, 1.0, 1.3, 1.15, 0.55) },

  // 3. Audio y Ondas (6)
  { id: 'spectrum', label: 'Audio Spectrum', category: 'Audio y Ondas', gpu: 'GPU Bajo', description: 'Espectro radial de frecuencias FFT reactivo en directo.', defaultParams: P(1.0, 1.0, 1.2, 1.25, 0.3) },
  { id: 'waveform', label: 'Waveform Scope', category: 'Audio y Ondas', gpu: 'GPU Bajo', description: 'Osciloscopio de cinta de onda de audio en tiempo real.', defaultParams: P(1.1, 1.0, 1.0, 1.2, 0.4) },
  { id: 'ripples', label: 'Ondas de Impacto', category: 'Audio y Ondas', gpu: 'GPU Bajo', description: 'Ondas concéntricas disparadas por transitorios y graves.', defaultParams: P(1.0, 1.1, 1.1, 1.15, 0.4) },
  { id: 'lightning', label: 'Electric Arcs', category: 'Audio y Ondas', gpu: 'GPU Medio', description: 'Descargas eléctricas fractales de alta tensión.', defaultParams: P(1.4, 1.0, 1.0, 1.3, 0.65) },
  { id: 'neonSnake', label: 'Neon Flow Snake', category: 'Audio y Ondas', gpu: 'GPU Medio', description: 'Trazos fluidos de neón siguiendo trayectorias armónicas.', defaultParams: P(1.2, 1.0, 1.1, 1.25, 0.45) },
  { id: 'tunnel', label: 'Vortex Neon Tunnel', category: 'Audio y Ondas', gpu: 'GPU Bajo', description: 'Túnel hiperespacial de anillos neón con velocidad modulable.', defaultParams: P(1.3, 1.0, 1.2, 1.2, 0.35) },

  // 4. Atmósfera y Orgánico (21)
  { id: 'floresta', label: 'Floresta (Hojas Tropicales)', category: 'Atmósfera y Orgánico', gpu: 'GPU Medio', description: 'Siluetas y frondas orgánicas mecidas por viento.', defaultParams: P(0.6, 1.0, 1.1, 1.0, 0.35) },
  { id: 'floresta2', label: 'Floresta 2 (Tapiz Botánico)', category: 'Atmósfera y Orgánico', gpu: 'GPU Medio', description: 'Tapiz botánico multicapa en movimiento lento.', defaultParams: P(0.55, 1.1, 1.2, 1.0, 0.4) },
  { id: 'koiFish', label: 'Peces de Colores (Malla Wide Open)', category: 'Atmósfera y Orgánico', gpu: 'GPU Medio', description: 'Estelas de peces koi nadando sobre malla líquida.', defaultParams: P(0.8, 1.0, 1.1, 1.05, 0.35) },
  { id: 'waterBubbles', label: 'Burbujas en Agua', category: 'Atmósfera y Orgánico', gpu: 'GPU Medio', description: 'Burbujas ascendentes con refracción especular.', defaultParams: P(0.9, 1.0, 1.2, 1.1, 0.3) },
  { id: 'botanicalVine', label: 'Enredadera Botánica (Hojas y Flores)', category: 'Atmósfera y Orgánico', gpu: 'GPU Medio', description: 'Tallos serpenteantes con brotes florales luminosos.', defaultParams: P(0.65, 1.0, 1.1, 1.05, 0.4) },
  { id: 'ferrofluid', label: 'Ferrofluido Magnético', category: 'Atmósfera y Orgánico', gpu: 'GPU Medio', description: 'Superficie metálica líquida reactiva a campos magnéticos.', defaultParams: P(0.9, 1.1, 1.2, 1.15, 0.6) },
  { id: 'reaction', label: 'Reacción-Difusión (Turing)', category: 'Atmósfera y Orgánico', gpu: 'GPU Medio', description: 'Patrones celulares orgánicos tipo Turing.', defaultParams: P(0.75, 1.2, 1.3, 1.05, 0.5) },
  { id: 'curlFlow', label: 'Flujo Laminar (Curl Flow)', category: 'Atmósfera y Orgánico', gpu: 'GPU Medio', description: 'Corrientes fluidas vectoriales de ruido curl.', defaultParams: P(0.85, 1.1, 1.1, 1.1, 0.55) },
  { id: 'dunesMesh', label: 'Dunas 3D (Malla de Luz)', category: 'Atmósfera y Orgánico', gpu: 'GPU Medio', description: 'Olas topográficas de luz en perspectiva 3D.', defaultParams: P(0.8, 1.0, 1.2, 1.1, 0.4) },
  { id: 'beads3d', label: 'Esferas y Tinta 3D', category: 'Atmósfera y Orgánico', gpu: 'GPU Medio', description: 'Cuentas tridimensionales orbitando con brillo líquido.', defaultParams: P(0.9, 1.0, 1.1, 1.15, 0.45) },
  { id: 'droplet', label: 'Tinta en Agua / Gota', category: 'Atmósfera y Orgánico', gpu: 'GPU Alto', description: 'Difusión de tinta orgánica en suspensión acuosa.', defaultParams: P(0.65, 1.0, 1.2, 1.1, 0.6) },
  { id: 'fog', label: 'Niebla Volumétrica', category: 'Atmósfera y Orgánico', gpu: 'GPU Alto', description: 'Nubes de humo fBM en capas de profundidad.', defaultParams: P(0.5, 1.0, 1.2, 1.0, 0.45) },
  { id: 'caustics', label: 'Cáusticas de Agua', category: 'Atmósfera y Orgánico', gpu: 'GPU Medio', description: 'Red luminosa submarina de refracción solar.', defaultParams: P(0.8, 1.2, 1.1, 1.15, 0.4) },
  { id: 'bokeh', label: 'Partículas Bokeh', category: 'Atmósfera y Orgánico', gpu: 'GPU Medio', description: 'Discos desenfocados cinematográficos flotantes.', defaultParams: P(0.6, 1.0, 1.2, 1.1, 0.25) },
  { id: 'aurora', label: 'Aurora Ribbons', category: 'Atmósfera y Orgánico', gpu: 'GPU Medio', description: 'Cortinas boreales ondulantes de espectro cromático.', defaultParams: P(0.75, 1.0, 1.0, 1.15, 0.45) },
  { id: 'plasma', label: 'Liquid Plasma', category: 'Atmósfera y Orgánico', gpu: 'GPU Bajo', description: 'Plasma sinusoidal fluido multicolor clásico.', defaultParams: P(0.9, 1.0, 1.0, 1.0, 0.4) },
  { id: 'metaballs', label: 'Liquid Metaballs', category: 'Atmósfera y Orgánico', gpu: 'GPU Medio', description: 'Esferas líquidas que se fusionan dinámicamente.', defaultParams: P(0.95, 1.0, 1.1, 1.15, 0.45) },
  { id: 'celestial', label: 'Cuerpos Celestes (Sol / Planetas)', category: 'Atmósfera y Orgánico', gpu: 'GPU Medio', description: 'Orbes astronómicos con corona atmosférica y eclipses.', defaultParams: P(0.5, 1.0, 1.0, 1.2, 0.35) },
  { id: 'starfield', label: 'Hyperspace Stars', category: 'Atmósfera y Orgánico', gpu: 'GPU Medio', description: 'Campo estelar tridimensional en velocidad warp.', defaultParams: P(1.2, 1.0, 1.3, 1.15, 0.2) },
  { id: 'terrain', label: 'Terreno Topográfico 3D', category: 'Atmósfera y Orgánico', gpu: 'GPU Medio', description: 'Curvas de nivel y relieve en vuelo rasante.', defaultParams: P(0.8, 1.1, 1.2, 1.1, 0.45) },
  { id: 'background', label: 'Color / Gradient Background', category: 'Atmósfera y Orgánico', gpu: 'GPU Bajo', description: 'Fondo de color sólido o degradado modulable.', defaultParams: P(0.4, 1.0, 1.0, 1.0, 0.1) },

  // 5. Cámaras, Media y Custom (8)
  { id: 'audienceCam', label: 'Cámara del Público (Móvil)', category: 'Cámaras, Media y Custom', gpu: 'GPU Bajo', description: 'Stream en vivo WebRTC enviado desde móviles del público.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'webcam', label: 'Live Webcam', category: 'Cámaras, Media y Custom', gpu: 'GPU Bajo', description: 'Entrada en directo de la cámara local del equipo.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'screenCapture', label: 'Captura de Pantalla / Ventana', category: 'Cámaras, Media y Custom', gpu: 'GPU Bajo', description: 'Captura en directo de otra pantalla o aplicación.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'adjustment', label: 'Capa de Ajuste (FX Global)', category: 'Cámaras, Media y Custom', gpu: 'GPU Bajo', description: 'Aplica su pila de Post-FX sobre las capas inferiores.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'image', label: 'Imagen / Logo (Alpha)', category: 'Cámaras, Media y Custom', gpu: 'GPU Bajo', description: 'Imagen PNG/WebP/SVG con canal alfa y transformaciones.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'video', label: 'Vídeo (MP4 / WebM)', category: 'Cámaras, Media y Custom', gpu: 'GPU Bajo', description: 'Reproducción en bucle de clip de vídeo local.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'text', label: 'Texto / Título', category: 'Cámaras, Media y Custom', gpu: 'GPU Bajo', description: 'Tipografía rasterizada con Google Fonts o WOFF2.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'custom', label: 'Custom GLSL Shader', category: 'Cámaras, Media y Custom', gpu: 'GPU Medio', description: 'Editor de fragment shader GLSL en tiempo real.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.3) },

  // 6. ikasNOVA (10)
  { id: 'ikasPentagonos', label: 'Pentágonos Concéntricos', category: 'ikasNOVA', gpu: 'GPU Bajo', description: 'Geometría pentagonal concéntrica con canal alfa limpio.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'ikasDiagonales', label: 'Líneas Diagonales', category: 'ikasNOVA', gpu: 'GPU Bajo', description: 'Trama de líneas diagonales con viñeteado suave y transparencia.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'ikasOndasEmision', label: 'Ondas de Emisión', category: 'ikasNOVA', gpu: 'GPU Bajo', description: 'Arcos concéntricos de transmisión en expansión ascendente.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'ikasCintaOnda', label: 'Cinta de Onda', category: 'ikasNOVA', gpu: 'GPU Bajo', description: 'Tres trazos sinusoidales de señal con modulación armónica.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'ikasEcualizador', label: 'Ecualizador', category: 'ikasNOVA', gpu: 'GPU Bajo', description: 'Barras espectrales de 48 bandas con picos iluminados.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'ikasTecladoSintetizador', label: 'Teclado de Sintetizador', category: 'ikasNOVA', gpu: 'GPU Bajo', description: 'Retícula gráfica de teclado sintetizador analógico.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'ikasDialSintonizador', label: 'Dial de Sintonizador', category: 'ikasNOVA', gpu: 'GPU Bajo', description: 'Escala radial de frecuencias con anillo central y aguja.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'ikasRejillaMicrofono', label: 'Rejilla de Micrófono', category: 'ikasNOVA', gpu: 'GPU Bajo', description: 'Cápsula ovalada con malla perforada de puntos.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'ikasSurcosVinilo', label: 'Surcos de Vinilo', category: 'ikasNOVA', gpu: 'GPU Bajo', description: 'Microsurcos concéntricos de disco de vinilo con borde limpio.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'ikasRejillaFrecuencia', label: 'Rejilla de Frecuencia', category: 'ikasNOVA', gpu: 'GPU Bajo', description: 'Osciloscopio cuadriculado con cuatro curvas de frecuencia.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },

  // 7. starwars (16)
  { id: 'swHiperespacio', label: 'Hiperespacio', category: 'starwars', gpu: 'GPU Bajo', description: 'Estelas radiales de salto al hiperespacio con alfa transparente.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swCampoEstrellas', label: 'Campo de Estrellas', category: 'starwars', gpu: 'GPU Bajo', description: 'Estrellas espaciales centelleantes sobre fondo transparente.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swDisparosLaser', label: 'Disparos Láser', category: 'starwars', gpu: 'GPU Bajo', description: 'Ráfagas láser en movimiento con cabeza incandescente y estela.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swImpactoBlaster', label: 'Impacto Blaster', category: 'starwars', gpu: 'GPU Bajo', description: 'Destello radial ámbar-blanco con onda expansiva de impacto.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swRejillaLaser', label: 'Rejilla Láser', category: 'starwars', gpu: 'GPU Bajo', description: 'Horizonte táctico en perspectiva con retícula láser roja.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swPanelesPared', label: 'Paneles de Pared', category: 'starwars', gpu: 'GPU Bajo', description: 'Mamparos metálicos modulares de nave espacial con detalles lumínicos.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swPasilloEstelar', label: 'Pasillo Estelar', category: 'starwars', gpu: 'GPU Bajo', description: 'Costillas arquitectónicas en túnel de corredor estelar.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swFranjasPeligro', label: 'Franjas de Peligro', category: 'starwars', gpu: 'GPU Bajo', description: 'Marco industrial de alerta con franjas diagonales ámbar y rojas.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swModulosTecnicos', label: 'Módulos Técnicos', category: 'starwars', gpu: 'GPU Bajo', description: 'Paneles de ingeniería con rejillas de ventilación y barras de estado.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swEscudoEnergia', label: 'Escudo de Energía', category: 'starwars', gpu: 'GPU Bajo', description: 'Cúpula deflectora con arcos de energía y parpadeo eléctrico.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swBatallaEspacial', label: 'Batalla Espacial', category: 'starwars', gpu: 'GPU Bajo', description: 'Trazadores láser cruzados en combate espacial dinámico.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swReactorCentral', label: 'Reactor Central', category: 'starwars', gpu: 'GPU Bajo', description: 'Núcleo energético incandescente con anillos de contención pulsantes.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swHologramaTactico', label: 'Holograma Táctico', category: 'starwars', gpu: 'GPU Bajo', description: 'Proyección holográfica cuadriculada con scanlines y parpadeo.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swTunelHiperespacio', label: 'Túnel de Hiperespacio', category: 'starwars', gpu: 'GPU Bajo', description: 'Vórtice radial de anillos y radios luminosos a velocidad luz.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swEstructuraHexagonal', label: 'Estructura Hexagonal', category: 'starwars', gpu: 'GPU Bajo', description: 'Blindaje en panal hexagonal metálico con celdas activas.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swTerminalDatos', label: 'Terminal de Datos', category: 'starwars', gpu: 'GPU Bajo', description: 'Matriz de bloques de telemetría con barrido CRT.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  // starwars dinámicas (20)
  { id: 'swSaltoHiperespacio', label: 'Salto a Hiperespacio', category: 'starwars', gpu: 'GPU Bajo', description: 'Aceleración radial a velocidad luz con núcleo brillante pulsante.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swEstrellasWarp', label: 'Estrellas Warp', category: 'starwars', gpu: 'GPU Bajo', description: 'Estrellas en carriles radiales disparadas hacia el espectador.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swLaserCruzado', label: 'Láser Cruzado', category: 'starwars', gpu: 'GPU Bajo', description: 'Diez haces láser cruzados en movimiento continuo.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swTurbolaser', label: 'Turboláser', category: 'starwars', gpu: 'GPU Bajo', description: 'Descargas verticales de batería turboláser en ráfaga.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swImpactoEnergia', label: 'Impacto de Energía', category: 'starwars', gpu: 'GPU Bajo', description: 'Onda expansiva con núcleo ámbar-blanco y destellos radiales móviles.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swExplosionAnillo', label: 'Explosión con Anillo', category: 'starwars', gpu: 'GPU Bajo', description: 'Doble onda expansiva concéntrica con fragmentos radiales.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swMotoresImpulso', label: 'Motores de Impulso', category: 'starwars', gpu: 'GPU Bajo', description: 'Siete propulsores de plasma con parpadeo térmico ascendente.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swEscudoOndulante', label: 'Escudo Ondulante', category: 'starwars', gpu: 'GPU Bajo', description: 'Cúpula de escudo energético con ondas concéntricas vivas.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swReactorPulso', label: 'Reactor con Pulso', category: 'starwars', gpu: 'GPU Bajo', description: 'Núcleo de reactor animado con anillos y pulso radial periódico.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swRayoTractor', label: 'Rayo Tractor', category: 'starwars', gpu: 'GPU Bajo', description: 'Cono tractor azul-blanco con bandas ascendentes de atracción.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swDynBatallaEspacial', label: 'Batalla Espacial (Dinámica)', category: 'starwars', gpu: 'GPU Bajo', description: 'Combate espacial con trazadores láser cruzados y destellos de impacto.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swAsteroides', label: 'Asteroides a la Deriva', category: 'starwars', gpu: 'GPU Bajo', description: 'Campo de rocas irregulares en desplazamiento horizontal continuo.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swRadarSweep', label: 'Radar con Barrido', category: 'starwars', gpu: 'GPU Bajo', description: 'Escáner táctico giratorio con anillos, cruceta y señal de blanco.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swHologramaGlitch', label: 'Holograma con Glitch', category: 'starwars', gpu: 'GPU Bajo', description: 'Retícula holográfica con scanlines, parpadeo y desgarros digitales.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swPanelesLuz', label: 'Paneles con Barrido de Luz', category: 'starwars', gpu: 'GPU Bajo', description: 'Mamparos metálicos recorridos por un reflejo luminoso en barrido.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swHangarLuces', label: 'Luces de Hangar', category: 'starwars', gpu: 'GPU Bajo', description: 'Balizas secuenciales de pista de aterrizaje sobre raíl luminoso.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swReticulaObjetivo', label: 'Retícula de Objetivo', category: 'starwars', gpu: 'GPU Bajo', description: 'Mira de fijación de disparo con marcas giratorias y pulso de bloqueo.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swAlarmaEstroboscopica', label: 'Alarma Estroboscópica', category: 'starwars', gpu: 'GPU Bajo', description: 'Destello de emergencia rojo-ámbar sobre franjas diagonales.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swCanonIonico', label: 'Cañón Iónico', category: 'starwars', gpu: 'GPU Bajo', description: 'Descarga iónica azul-blanca con arcos eléctricos y doble anillo.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },
  { id: 'swTunelWarp', label: 'Túnel Warp', category: 'starwars', gpu: 'GPU Bajo', description: 'Túnel hiperespacial de alta velocidad con anillos y radios giratorios.', defaultParams: P(1.0, 1.0, 1.0, 1.0, 0.0) },

  // Standalone WebGL Packs: Muse (35), 60s & 70s (35), ikasNOVA 35 (35), Meteorología (40), Focos (42)
  ...SHADER_PACK_ITEMS.map((item) => ({
    id: item.id as GeneratorId,
    label: item.label,
    category: item.category,
    gpu: item.gpu,
    description: item.description,
    defaultParams: P(item.defaultSpeed, 1.0, 1.0, item.defaultIntensity, 0.0),
  })),
];

export const GENERATORS: GeneratorMeta[] = BASE_GENERATORS.map((g) => ({
  ...g,
  apariencia: createDefaultAparienciaForGenerator(g.id, g.category, g.label),
}));

export const GENERATOR_MAP: Record<GeneratorId, GeneratorMeta> = Object.fromEntries(
  GENERATORS.map((g) => [g.id, g]),
) as Record<GeneratorId, GeneratorMeta>;

export const POST_FX_LIST: PostFxMeta[] = [
  { id: 'shapeMask', label: 'Shape Mask (Círculo / Óvalo)', paramALabel: 'Radio', paramBLabel: 'Suavidad' },
  { id: 'kaleidoscope', label: 'Kaleidoscope', paramALabel: 'Segmentos', paramBLabel: 'Rotación' },
  { id: 'glitch', label: 'VHS Glitch', paramALabel: 'Desfase RGB', paramBLabel: 'Frecuencia' },
  { id: 'hueShift', label: 'Hue / Sat / Bright', paramALabel: 'Matiz', paramBLabel: 'Saturación' },
  { id: 'pixelate', label: 'Pixelate / Posterize', paramALabel: 'Tamaño Píxel', paramBLabel: 'Niveles' },
  { id: 'mirror', label: 'Mirror Tile', paramALabel: 'Eje X/Y', paramBLabel: 'Repetición' },
  { id: 'vignetteGlow', label: 'Bloom & Vignette', paramALabel: 'Viñeta', paramBLabel: 'Resplandor' },
  { id: 'flagWave', label: 'Ondear Bandera', paramALabel: 'Amplitud', paramBLabel: 'Frecuencia' },
  { id: 'trails', label: 'Estelas / Feedback', paramALabel: 'Persistencia', paramBLabel: 'Zoom Eco' },
  { id: 'filmLook', label: 'Look Fílmico 35mm', paramALabel: 'Grano', paramBLabel: 'Contraste' },
  { id: 'bloom', label: 'Bloom Cinematográfico', paramALabel: 'Umbral', paramBLabel: 'Radio' },
  { id: 'colorGrade', label: 'Color Grade (Gradiente)', paramALabel: 'Temperatura', paramBLabel: 'Tinte' },
  { id: 'radialBlur', label: 'Blur Radial Cinemático', paramALabel: 'Fuerza', paramBLabel: 'Centro' },
  { id: 'chromaKey', label: 'Chroma Key (Fondo)', paramALabel: 'Tolerancia', paramBLabel: 'Borde' },
  { id: 'strobe', label: 'Strobe / Flash', paramALabel: 'Velocidad', paramBLabel: 'Pulso' },
  { id: 'fisheye', label: 'Ojo de Pez (Fisheye)', paramALabel: 'Curvatura', paramBLabel: 'Zoom' },
  { id: 'twist', label: 'Remolino / Twist', paramALabel: 'Ángulo', paramBLabel: 'Radio' },
  { id: 'thermal', label: 'Cámara Térmica', paramALabel: 'Ganancia', paramBLabel: 'Desfase' },
  { id: 'sobelGlow', label: 'Bordes Neón (Sobel)', paramALabel: 'Grosor', paramBLabel: 'Brillo' },
  { id: 'halftone', label: 'Semitono (Halftone)', paramALabel: 'Puntos', paramBLabel: 'Ángulo' },
  { id: 'vhs', label: 'VHS Analógico', paramALabel: 'Scanlines', paramBLabel: 'Ruido' },
  { id: 'invertThreshold', label: 'Invertir / Umbral', paramALabel: 'Umbral', paramBLabel: 'Inversión' },
];

export const POST_FX_MAP: Record<PostFxId, PostFxMeta> = Object.fromEntries(
  POST_FX_LIST.map((f) => [f.id, f]),
) as Record<PostFxId, PostFxMeta>;

export const BLEND_MODES: { id: BlendMode; label: string; index: number }[] = [
  { id: 'normal', label: 'normal', index: 0 },
  { id: 'add', label: 'add', index: 1 },
  { id: 'screen', label: 'screen', index: 2 },
  { id: 'multiply', label: 'multiply', index: 3 },
  { id: 'difference', label: 'difference', index: 4 },
  { id: 'overlay', label: 'overlay', index: 5 },
  { id: 'softLight', label: 'softLight', index: 6 },
  { id: 'hardLight', label: 'hardLight', index: 7 },
  { id: 'lighten', label: 'lighten', index: 8 },
  { id: 'darken', label: 'darken', index: 9 },
  { id: 'exclusion', label: 'exclusion', index: 10 },
  { id: 'colorDodge', label: 'colorDodge', index: 11 },
];

export const SCENE_TRANSITIONS: { id: TransitionType; studioLabel: string; liveLabel: string }[] = [
  { id: 'crossfade', studioLabel: 'Fundido Cruzado', liveLabel: 'Crossfade' },
  { id: 'fadeBlack', studioLabel: 'Fundido a Negro', liveLabel: 'Fade Black' },
  { id: 'cut', studioLabel: 'Corte Directo (Cut)', liveLabel: 'Cut (Corte)' },
  { id: 'wipeLeft', studioLabel: 'Barrido Izq → Der', liveLabel: 'Wipe Left' },
  { id: 'wipeRight', studioLabel: 'Barrido Der → Izq', liveLabel: 'Wipe Right' },
  { id: 'wipeUp', studioLabel: 'Barrido Abajo → Arriba', liveLabel: 'Wipe Up' },
  { id: 'zoom', studioLabel: 'Zoom Cruzado', liveLabel: 'Zoom' },
  { id: 'iris', studioLabel: 'Iris Circular', liveLabel: 'Iris' },
  { id: 'glitch', studioLabel: 'Glitch Digital', liveLabel: 'Glitch Digital' },
  { id: 'pixelDissolve', studioLabel: 'Disolver Píxeles', liveLabel: 'Pixel Dissolve' },
  { id: 'lumaWipe', studioLabel: 'Barrido Luminancia', liveLabel: 'Luma Wipe' },
  { id: 'radialWipe', studioLabel: 'Barrido Radial (Reloj)', liveLabel: 'Radial Wipe' },
];

export const MODULATION_SOURCES: { id: ModulationSource; label: string }[] = [
  { id: 'none', label: 'Static' },
  { id: 'volume', label: 'Audio: Volume' },
  { id: 'bass', label: 'Audio: Bass' },
  { id: 'mid', label: 'Audio: Mid' },
  { id: 'treble', label: 'Audio: Treble' },
  { id: 'beat', label: 'Audio: Beat' },
  { id: 'lfoSine', label: 'LFO: Sine' },
  { id: 'lfoSaw', label: 'LFO: Saw' },
  { id: 'lfoPulse', label: 'LFO: Pulse' },
  { id: 'midiCC', label: 'MIDI CC' },
  { id: 'handX', label: 'Mano: X (Izq/Der)' },
  { id: 'handY', label: 'Mano: Y (Subir/Bajar)' },
  { id: 'handPinch', label: 'Mano: Pinza' },
];

export const LAYER_PALETTE_PRESETS: { name: string; colors: string[] }[] = [
  { name: 'Neón (4 colores)', colors: ['#00f5ff', '#7c3aed', '#ff0080', '#06b6d4'] },
  { name: 'Fuego (4 colores)', colors: ['#fde047', '#f97316', '#dc2626', '#450a0a'] },
  { name: 'Océano (4 colores)', colors: ['#67e8f9', '#0284c7', '#1d4ed8', '#082f49'] },
  { name: 'Selva (5 colores)', colors: ['#bef264', '#22c55e', '#10b981', '#0f766e', '#052e16'] },
  { name: 'Sunset (4 colores)', colors: ['#fde68a', '#fb7185', '#c026d3', '#3b0764'] },
  { name: 'Cyberpunk (5 colores)', colors: ['#22d3ee', '#e879f9', '#f43f5e', '#facc15', '#0f172a'] },
  { name: 'Pastel (4 colores)', colors: ['#bae6fd', '#ddd6fe', '#fbcfe8', '#fef08a'] },
  { name: 'Monocromo (4 colores)', colors: ['#ffffff', '#cbd5e1', '#64748b', '#0f172a'] },
];

export const SONG_MASTER_PALETTES: {
  name: string;
  colors: [string, string, string, string];
}[] = [
  { name: 'Cobalto Submarino', colors: ['#38b6ff', '#0818a8', '#e2e8f0', '#0b1220'] },
  { name: 'Ámbar Solar', colors: ['#fbbf24', '#9a3412', '#fef3c7', '#18120e'] },
  { name: 'Pizarra Nocturna', colors: ['#94a3b8', '#1e293b', '#f8fafc', '#090b10'] },
  { name: 'Carmesí Analógico', colors: ['#f87171', '#7f1d1d', '#fee2e2', '#140c0e'] },
];

export const TEXT_FONTS: { label: string; value: string }[] = [
  { label: 'Roboto Condensed', value: '"Roboto Condensed", Arial, sans-serif' },
  { label: 'Bebas Neue', value: '"Bebas Neue", Impact, sans-serif' },
  { label: 'Anton', value: '"Anton", Impact, sans-serif' },
  { label: 'Orbitron', value: '"Orbitron", sans-serif' },
  { label: 'Montserrat', value: '"Montserrat", sans-serif' },
  { label: 'Oswald', value: '"Oswald", sans-serif' },
  { label: 'Space Grotesk', value: '"Space Grotesk", sans-serif' },
  { label: 'Impact', value: 'Impact, "Arial Black", sans-serif' },
  { label: 'Arial Black', value: '"Arial Black", Arial, sans-serif' },
];

export const ASPECT_RATIOS: { id: AspectRatio; label: string; width: number; height: number }[] = [
  { id: '16:9', label: '16:9', width: 16, height: 9 },
  { id: '4:3', label: '4:3', width: 4, height: 3 },
  { id: '9:16', label: '9:16', width: 9, height: 16 },
  { id: '3:4', label: '3:4', width: 3, height: 4 },
  { id: '1:1', label: '1:1', width: 1, height: 1 },
];

export const STUDIO_SECTIONS: { label: StudioSectionType; color: string }[] = [
  { label: 'Intro', color: '#38bdf8' },
  { label: 'Verso', color: '#818cf8' },
  { label: 'Estribillo', color: '#34d399' },
  { label: 'Puente', color: '#fbbf24' },
  { label: 'Drop', color: '#f87171' },
  { label: 'Outro', color: '#a78bfa' },
];

export const DEFAULT_CUSTOM_GLSL = `// Live GLSL Rings — Uniformes disponibles:
// u_time, u_resolution, u_audio (volume, bass, mid, treble), u_beat, u_speed, u_scale, u_density, u_intensity, u_distortion, u_colorA, u_colorB, u_colorC
vec4 renderCustom(vec2 uv, float t) {
  vec2 p = (uv - 0.5) * 2.0;
  p.x *= u_resolution.x / max(u_resolution.y, 1.0);
  float d = length(p);
  float ring = abs(sin(d * (10.0 * u_density) - t * (3.0 * u_speed) - u_audio.y * 4.0));
  float glow = 0.08 / max(ring, 0.04) * u_intensity;
  vec3 col = mix(u_colorA, u_colorB, 0.5 + 0.5 * sin(d * 6.0 - t));
  col = mix(col, u_colorC, clamp(u_beat, 0.0, 1.0));
  return vec4(col * glow * smoothstep(1.6, 0.1, d), clamp(glow, 0.0, 1.0));
}`;
