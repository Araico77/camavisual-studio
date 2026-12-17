import type {
  ColorMode,
  GeneratorCategory,
  GeneratorId,
  LayerApariencia,
  LayerGeometryKind,
} from '../types/visuals';

export const COLOR_MODE_INDEX: Record<ColorMode, number> = {
  original: 0,
  solido: 1,
  degradadoLineal: 2,
  degradadoRadial: 3,
  tinte: 4,
};

export const COLOR_MODE_OPTIONS: { id: ColorMode; label: string }[] = [
  { id: 'original', label: 'Original' },
  { id: 'solido', label: 'Sólido' },
  { id: 'degradadoLineal', label: 'Degradado lineal' },
  { id: 'degradadoRadial', label: 'Degradado radial' },
  { id: 'tinte', label: 'Tinte' },
];

/**
 * Parses 3-digit HEX, 6-digit HEX, or normalized [r,g,b] array into normalized [0..1] RGB.
 */
export function parseColorToRgbNorm(
  color: string | [number, number, number] | undefined,
  fallback: [number, number, number] = [1, 1, 1],
): [number, number, number] {
  if (Array.isArray(color) && color.length >= 3) {
    return [
      Math.max(0, Math.min(1, Number(color[0]) || 0)),
      Math.max(0, Math.min(1, Number(color[1]) || 0)),
      Math.max(0, Math.min(1, Number(color[2]) || 0)),
    ];
  }
  if (typeof color !== 'string') return fallback;
  const clean = color.trim().replace(/^#/, '');
  if (clean.length === 3) {
    const r = Number.parseInt(clean[0]! + clean[0]!, 16);
    const g = Number.parseInt(clean[1]! + clean[1]!, 16);
    const b = Number.parseInt(clean[2]! + clean[2]!, 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return [r / 255, g / 255, b / 255];
    }
  } else if (clean.length === 6) {
    const num = Number.parseInt(clean, 16);
    if (!Number.isNaN(num)) {
      return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
    }
  }
  return fallback;
}

const RECTANGULAR_IDS = new Set<string>([
  // Media, screens, frames & text
  'image',
  'video',
  'webcam',
  'screenCapture',
  'audienceCam',
  'text',
  'background',
  'custom',
  'adjustment',
  // Geometría y Líneas
  'geoTessellation',
  'glowGrid',
  'laserGrid',
  // ikasNOVA (panels, boards, screens, logos, classroom displays)
  'ikasEcualizador',
  'ikasTecladoSintetizador',
  'ikasRejillaFrecuencia',
  'ikas35_01_logo_ikasnova',
  'ikas35_02_logo_competencia_digital',
  'ikas35_03_logo_contenidos_digitales',
  'ikas35_04_logo_pensamiento_computacional',
  'ikas35_05_logo_aulas_ikasnova',
  'ikas35_10_reproductor',
  'ikas35_11_pizarra_digital',
  'ikas35_13_libro',
  'ikas35_18_microbit',
  'ikas35_25_codigo_binario',
  'ikas35_26_diagrama_flujo',
  'ikas35_27_aula_40',
  'ikas35_28_mesa_colaborativa',
  'ikas35_29_pantalla_tactil',
  'ikas35_30_dispositivos',
  'ikas35_33_escuela_40',
  'ikas35_35_fondo_institucional',
  // starwars (panels, walls, HUDs, terminals, hazard frames)
  'swPanelesPared',
  'swFranjasPeligro',
  'swModulosTecnicos',
  'swHologramaTactico',
  'swTerminalDatos',
  'swPanelesLuz',
  'swHologramaGlitch',
  'swAlarmaEstroboscopica',
  // Muse (architectural / screens / HUDs / curtains)
  'muse_04',
  'muse_11',
  'muse_13',
  'muse_14',
  'muse_22',
  'muse_28',
  'muse_32',
  // 60s & 70s (posters, curtains, TV bars, cassettes, wallpaper, amps, neon sign)
  'retro_06_rayas_cartel',
  'retro_11_suelo_damero_perspectiva',
  'retro_12_alfombra_shag',
  'retro_13_cortina_terciopelo',
  'retro_17_cinta_casete',
  'retro_19_rejilla_amplificador',
  'retro_22_barras_tv_retro',
  'retro_23_grano_super8',
  'retro_25_letrero_neon_groovy',
  'retro_31_papel_pintado_setentero',
  'retro_34_union_jack_abstracta',
  'retro_35_tipografia_groovy',
  // Focos (strictly LED walls, grids, modular screens & light curtains — NOT beams/lasers/spots!)
  'foco_21',
  'foco_22',
  'foco_23',
  'foco_24',
  'foco_26',
  'foco_28',
  'foco_39',
  'foco_40',
  // Ciencia Ficción (HUDs, data panels, terminals, circuits, vertical portals, monoliths)
  'scifi_05',
  'scifi_22',
  'scifi_32',
  'scifi_33',
  'scifi_34',
  'scifi_35',
  'scifi_36',
  'scifi_37',
  'scifi_38',
]);

const SQUARE_IDS = new Set<string>([
  'bricks3d',
  'bauhausArcs',
  'muse_24',
  'retro_04_damero_op_art',
  'retro_24_polaroids_flotantes',
  'foco_25',
  'foco_27',
  'scifi_08',
  'scifi_20',
]);

export function inferGeometryForGenerator(
  id: GeneratorId,
  category: GeneratorCategory,
  label = '',
): LayerGeometryKind {
  if (SQUARE_IDS.has(id)) return 'cuadrada';
  if (RECTANGULAR_IDS.has(id)) return 'rectangular';

  const low = `${id} ${label}`.toLowerCase();
  if (
    low.includes('beam') ||
    low.includes('laser') ||
    low.includes('láser') ||
    low.includes('linea') ||
    low.includes('línea') ||
    low.includes('wave') ||
    low.includes('onda') ||
    low.includes('lightning') ||
    low.includes('rayo') ||
    low.includes('trazo') ||
    low.includes('hiperespacio')
  ) {
    return 'lineal';
  }
  if (
    low.includes('ring') ||
    low.includes('anillo') ||
    low.includes('dial') ||
    low.includes('vinilo') ||
    low.includes('mandala') ||
    low.includes('spot') ||
    low.includes('radar') ||
    low.includes('escudo') ||
    low.includes('reactor') ||
    low.includes('tunel') ||
    low.includes('túnel') ||
    low.includes('sol') ||
    low.includes('luna') ||
    low.includes('esfera') ||
    low.includes('bola') ||
    low.includes('diana') ||
    low.includes('reticula') ||
    low.includes('retícula') ||
    low.includes('blinder') ||
    low.includes('polygon')
  ) {
    return 'circular';
  }
  if (
    low.includes('star') ||
    low.includes('estrella') ||
    low.includes('particul') ||
    low.includes('bokeh') ||
    low.includes('lluvia') ||
    low.includes('nieve') ||
    low.includes('chispa') ||
    low.includes('confeti') ||
    low.includes('punto') ||
    low.includes('rocio') ||
    low.includes('burbuja') ||
    low.includes('dron')
  ) {
    return 'puntual';
  }
  if (category === 'Meteorología') return 'organica';
  return 'organica';
}

export function isBorderSupportedForGeometry(geometria: LayerGeometryKind): boolean {
  return geometria === 'rectangular' || geometria === 'cuadrada';
}

export function inferDefaultColorsForGenerator(
  id: GeneratorId,
  category: GeneratorCategory,
): { colorA: string; colorB: string } {
  if (id.startsWith('ikas35_')) {
    return { colorA: '#3EB7AE', colorB: '#7E4D99' };
  }
  if (category === 'ikasNOVA' || category === 'Muse') {
    return { colorA: '#FF2A1A', colorB: '#A80D12' };
  }
  if (category === 'Ciencia Ficción') {
    return { colorA: '#38BDF8', colorB: '#8B5CF6' };
  }
  if (category === 'starwars') {
    if (id === 'swRayoTractor' || id === 'swCanonIonico') {
      return { colorA: '#1A73FF', colorB: '#F4F1EC' };
    }
    if (id === 'swImpactoBlaster' || id === 'swReactorCentral' || id === 'swReactorPulso') {
      return { colorA: '#FF7A1A', colorB: '#F4F1EC' };
    }
    return { colorA: '#FF1A0B', colorB: '#8C0609' };
  }
  if (category === '60s & 70s') {
    return { colorA: '#E6007E', colorB: '#F26B21' };
  }
  if (category === 'Meteorología') {
    return { colorA: '#7FA8D6', colorB: '#E0F0FF' };
  }
  if (category === 'Focos') {
    return { colorA: '#8FDCFF', colorB: '#FF315C' };
  }
  return { colorA: '#FF2A1A', colorB: '#00F5FF' };
}

export function createDefaultAparienciaForGenerator(
  id: GeneratorId,
  category: GeneratorCategory,
  label = '',
): LayerApariencia {
  const geometria = inferGeometryForGenerator(id, category, label);
  const soportado = isBorderSupportedForGeometry(geometria);
  const { colorA, colorB } = inferDefaultColorsForGenerator(id, category);

  return {
    modoColor: 'original',
    colorA,
    colorB,
    anguloDegradado: 0,
    mezclaDegradado: 0,
    intensidadColor: 1,
    geometria,
    borde: {
      soportado,
      activo: false,
      grosor: 0,
      color: colorA,
      brillo: 0,
      radio: 0,
      suavizado: 1,
      opacidad: 1,
    },
  };
}

export function normalizeApariencia(
  existing: Partial<LayerApariencia> | undefined,
  id: GeneratorId,
  category: GeneratorCategory,
  label = '',
): LayerApariencia {
  const def = createDefaultAparienciaForGenerator(id, category, label);
  if (!existing) return def;
  const geometria = existing.geometria ?? def.geometria;
  const soportado = isBorderSupportedForGeometry(geometria);
  return {
    modoColor: existing.modoColor ?? def.modoColor,
    colorA: existing.colorA ?? def.colorA,
    colorB: existing.colorB ?? def.colorB,
    anguloDegradado:
      typeof existing.anguloDegradado === 'number' ? existing.anguloDegradado : def.anguloDegradado,
    mezclaDegradado:
      typeof existing.mezclaDegradado === 'number' ? existing.mezclaDegradado : def.mezclaDegradado,
    intensidadColor:
      typeof existing.intensidadColor === 'number' ? existing.intensidadColor : def.intensidadColor,
    geometria,
    borde: {
      soportado,
      activo: soportado ? Boolean(existing.borde?.activo) : false,
      grosor: typeof existing.borde?.grosor === 'number' ? existing.borde.grosor : def.borde.grosor,
      color: existing.borde?.color ?? def.borde.color,
      brillo: typeof existing.borde?.brillo === 'number' ? existing.borde.brillo : def.borde.brillo,
      radio: typeof existing.borde?.radio === 'number' ? existing.borde.radio : def.borde.radio,
      suavizado:
        typeof existing.borde?.suavizado === 'number'
          ? existing.borde.suavizado
          : def.borde.suavizado,
      opacidad:
        typeof existing.borde?.opacidad === 'number'
          ? existing.borde.opacidad
          : def.borde.opacidad,
    },
  };
}
