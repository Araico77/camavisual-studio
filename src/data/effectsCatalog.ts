import type { FlagFxConfig, FxCategory, PostFxId, PostFxMeta } from '../types/visuals';

export const FX_CATEGORIES: FxCategory[] = [
  'Básicos',
  'Luz',
  'Cámara',
  'Color',
  'Retro',
  'Glitch',
  'Distorsión',
  'Partículas',
  'Naturaleza',
  'Texturas',
  'Transiciones',
  'Desenfoque',
  'Movimiento',
  'Superposiciones',
  'Tiempo',
  'Estilizados',
  'Reactivos al audio',
];

export function createDefaultFlagConfig(): FlagFxConfig {
  return {
    windStrength: 1.0,
    windDirection: 0,
    speed: 1.25,
    turbulence: 0.35,
    stiffness: 0.35,
    amplitude: 0.55,
    frequency: 1.6,
    damping: 0.2,
    folds: 3,
  };
}

/**
 * Biblioteca completa de efectos Post-FX organizada en 17 categorías + Favoritos (18 en total).
 * Mantiene compatibilidad 100 % con los 22 IDs heredados (índices core 0..21).
 */
export const EFFECTS_CATALOG: PostFxMeta[] = [
  // =========================================================================
  // 1. BÁSICOS (core 22..27)
  // =========================================================================
  { id: 'fx_brillo', label: 'Ajuste de brillo', category: 'Básicos', kind: 'basic', shaderGroup: 'core', shaderIndex: 22, paramALabel: 'Brillo', paramBLabel: 'Compensación', defaultAmount: 0.7 },
  { id: 'fx_contraste', label: 'Contraste', category: 'Básicos', kind: 'basic', shaderGroup: 'core', shaderIndex: 23, paramALabel: 'Contraste', paramBLabel: 'Punto medio', defaultAmount: 0.75 },
  { id: 'fx_saturacion', label: 'Saturación', category: 'Básicos', kind: 'basic', shaderGroup: 'core', shaderIndex: 24, paramALabel: 'Saturación', paramBLabel: 'Vibrancia', defaultAmount: 0.75 },
  { id: 'fx_exposicion', label: 'Exposición', category: 'Básicos', kind: 'basic', shaderGroup: 'core', shaderIndex: 25, paramALabel: 'EV', paramBLabel: 'Gamma', defaultAmount: 0.7 },
  { id: 'fx_opacidad', label: 'Opacidad', category: 'Básicos', kind: 'basic', shaderGroup: 'core', shaderIndex: 26, paramALabel: 'Nivel alfa', paramBLabel: 'Suavizado', defaultAmount: 0.8 },
  { id: 'fx_mezcla_capas', label: 'Mezcla de capas', category: 'Básicos', kind: 'basic', shaderGroup: 'core', shaderIndex: 27, paramALabel: 'Fusión', paramBLabel: 'Realce', defaultAmount: 0.65, defaultBlendMode: 'screen' },

  // =========================================================================
  // 2. LUZ (bloom=10 + core 28..33)
  // =========================================================================
  { id: 'fx_light_leak', label: 'Light leak', category: 'Luz', kind: 'light', shaderGroup: 'core', shaderIndex: 28, paramALabel: 'Calidez', paramBLabel: 'Posición', defaultAmount: 0.65, defaultBlendMode: 'screen' },
  { id: 'fx_lens_flare', label: 'Lens flare', category: 'Luz', kind: 'light', shaderGroup: 'core', shaderIndex: 29, paramALabel: 'Posición X', paramBLabel: 'Anamórfico', defaultAmount: 0.7, defaultBlendMode: 'add' },
  { id: 'fx_halation', label: 'Halation', category: 'Luz', kind: 'light', shaderGroup: 'core', shaderIndex: 30, paramALabel: 'Umbral rojo', paramBLabel: 'Radio', defaultAmount: 0.7 },
  { id: 'bloom', label: 'Bloom', category: 'Luz', kind: 'light', shaderGroup: 'core', shaderIndex: 10, paramALabel: 'Umbral', paramBLabel: 'Radio', defaultAmount: 0.7 },
  { id: 'fx_destello', label: 'Destello', category: 'Luz', kind: 'light', shaderGroup: 'core', shaderIndex: 31, paramALabel: 'Puntas', paramBLabel: 'Umbral', defaultAmount: 0.65, defaultBlendMode: 'add' },
  { id: 'fx_rayos_luz', label: 'Rayos de luz', category: 'Luz', kind: 'light', shaderGroup: 'core', shaderIndex: 32, paramALabel: 'Ángulo', paramBLabel: 'Densidad', defaultAmount: 0.65, defaultBlendMode: 'screen' },
  { id: 'fx_parpadeo_suave', label: 'Parpadeo suave', category: 'Luz', kind: 'light', shaderGroup: 'core', shaderIndex: 33, paramALabel: 'Ritmo', paramBLabel: 'Profundidad', defaultAmount: 0.6 },

  // =========================================================================
  // 3. CÁMARA (vignetteGlow=6 + core 34..38)
  // =========================================================================
  { id: 'fx_shake', label: 'Shake', category: 'Cámara', kind: 'camera', shaderGroup: 'core', shaderIndex: 34, paramALabel: 'Amplitud', paramBLabel: 'Frecuencia', defaultAmount: 0.65 },
  { id: 'fx_zoom_lento', label: 'Zoom lento', category: 'Cámara', kind: 'camera', shaderGroup: 'core', shaderIndex: 35, paramALabel: 'Profundidad', paramBLabel: 'Centro Y', defaultAmount: 0.7 },
  { id: 'fx_dolly', label: 'Dolly', category: 'Cámara', kind: 'camera', shaderGroup: 'core', shaderIndex: 36, paramALabel: 'Recorrido', paramBLabel: 'Perspectiva', defaultAmount: 0.7 },
  { id: 'vignetteGlow', label: 'Viñeta', category: 'Cámara', kind: 'camera', shaderGroup: 'core', shaderIndex: 6, paramALabel: 'Viñeta', paramBLabel: 'Glow', defaultAmount: 0.65 },
  { id: 'fx_encuadre', label: 'Encuadre', category: 'Cámara', kind: 'camera', shaderGroup: 'core', shaderIndex: 37, paramALabel: 'Bandas cine', paramBLabel: 'Borde rojo', defaultAmount: 0.85 },
  { id: 'fx_handheld', label: 'Movimiento handheld', category: 'Cámara', kind: 'camera', shaderGroup: 'core', shaderIndex: 38, paramALabel: 'Pulso mano', paramBLabel: 'Inclinación', defaultAmount: 0.65 },

  // =========================================================================
  // 4. COLOR (core 39..45 + legacy hueShift=3, colorGrade=11, chromaKey=13, thermal=17, invertThreshold=21)
  // =========================================================================
  { id: 'fx_duotono', label: 'Duotono', category: 'Color', kind: 'color', shaderGroup: 'core', shaderIndex: 39, paramALabel: 'Matiz sombras', paramBLabel: 'Matiz luces', defaultAmount: 0.8 },
  { id: 'fx_triada', label: 'Tríada', category: 'Color', kind: 'color', shaderGroup: 'core', shaderIndex: 40, paramALabel: 'Rotación RGB', paramBLabel: 'Separación', defaultAmount: 0.75 },
  { id: 'fx_lut_simulada', label: 'LUT simulada', category: 'Color', kind: 'color', shaderGroup: 'core', shaderIndex: 41, paramALabel: 'Perfil cine', paramBLabel: 'Contraste S', defaultAmount: 0.75 },
  { id: 'fx_temperatura', label: 'Temperatura', category: 'Color', kind: 'color', shaderGroup: 'core', shaderIndex: 42, paramALabel: 'Frío / Cálido', paramBLabel: 'Matiz', defaultAmount: 0.75 },
  { id: 'fx_tinte', label: 'Tinte', category: 'Color', kind: 'color', shaderGroup: 'core', shaderIndex: 43, paramALabel: 'Matiz', paramBLabel: 'Saturación', defaultAmount: 0.7 },
  { id: 'fx_blanco_negro', label: 'Blanco y negro', category: 'Color', kind: 'color', shaderGroup: 'core', shaderIndex: 44, paramALabel: 'Contraste', paramBLabel: 'Filtro rojo', defaultAmount: 0.9 },
  { id: 'fx_posterizacion', label: 'Posterización', category: 'Color', kind: 'color', shaderGroup: 'core', shaderIndex: 45, paramALabel: 'Niveles', paramBLabel: 'Suavizado', defaultAmount: 0.85 },
  { id: 'hueShift', label: 'Hue Shift', category: 'Color', kind: 'color', shaderGroup: 'core', shaderIndex: 3, paramALabel: 'Rotación Hue', paramBLabel: 'Saturación', defaultAmount: 0.7 },
  { id: 'colorGrade', label: 'Color Grade', category: 'Color', kind: 'color', shaderGroup: 'core', shaderIndex: 11, paramALabel: 'Temperatura', paramBLabel: 'Tinte', defaultAmount: 0.7 },
  { id: 'chromaKey', label: 'Chroma Key', category: 'Color', kind: 'color', shaderGroup: 'core', shaderIndex: 13, paramALabel: 'Umbral', paramBLabel: 'Suavizado', defaultAmount: 0.85 },
  { id: 'thermal', label: 'Térmico', category: 'Color', kind: 'color', shaderGroup: 'core', shaderIndex: 17, paramALabel: 'Ganancia', paramBLabel: 'Desfase', defaultAmount: 0.85 },
  { id: 'invertThreshold', label: 'Invertir / Umbral', category: 'Color', kind: 'color', shaderGroup: 'core', shaderIndex: 21, paramALabel: 'Umbral', paramBLabel: 'Inversión', defaultAmount: 0.8 },

  // =========================================================================
  // 5. RETRO (vhs=20, filmLook=9 + core 46..50)
  // =========================================================================
  { id: 'vhs', label: 'VHS', category: 'Retro', kind: 'retro', shaderGroup: 'core', shaderIndex: 20, paramALabel: 'Tracking', paramBLabel: 'Ruido cinta', defaultAmount: 0.75 },
  { id: 'fx_super8', label: 'Super 8', category: 'Retro', kind: 'retro', shaderGroup: 'core', shaderIndex: 46, paramALabel: 'Marco / Viñeta', paramBLabel: 'Parpadeo', defaultAmount: 0.8 },
  { id: 'filmLook', label: 'Grano de película', category: 'Retro', kind: 'retro', shaderGroup: 'core', shaderIndex: 9, paramALabel: 'Grano', paramBLabel: 'Contraste', defaultAmount: 0.65 },
  { id: 'fx_scanlines', label: 'Scanlines', category: 'Retro', kind: 'retro', shaderGroup: 'core', shaderIndex: 47, paramALabel: 'Densidad', paramBLabel: 'Contraste CRT', defaultAmount: 0.7 },
  { id: 'fx_aberracion_cromatica', label: 'Aberración cromática', category: 'Retro', kind: 'retro', shaderGroup: 'core', shaderIndex: 48, paramALabel: 'Separación', paramBLabel: 'Radial', defaultAmount: 0.75 },
  { id: 'fx_saltos_fotograma', label: 'Saltos de fotograma', category: 'Retro', kind: 'retro', shaderGroup: 'core', shaderIndex: 49, paramALabel: 'Salto vertical', paramBLabel: 'Frecuencia', defaultAmount: 0.65 },
  { id: 'fx_papel_viejo', label: 'Papel viejo', category: 'Retro', kind: 'retro', shaderGroup: 'core', shaderIndex: 50, paramALabel: 'Sepia', paramBLabel: 'Desgaste', defaultAmount: 0.7 },

  // =========================================================================
  // 6. GLITCH (glitch=2 + core 51..56)
  // =========================================================================
  { id: 'fx_rgb_split', label: 'RGB split', category: 'Glitch', kind: 'glitch', shaderGroup: 'core', shaderIndex: 51, paramALabel: 'Desfase', paramBLabel: 'Ángulo', defaultAmount: 0.75 },
  { id: 'fx_bloqueo_digital', label: 'Bloqueo digital', category: 'Glitch', kind: 'glitch', shaderGroup: 'core', shaderIndex: 52, paramALabel: 'Tamaño bloque', paramBLabel: 'Frecuencia', defaultAmount: 0.75 },
  { id: 'fx_corrupcion_datos', label: 'Corrupción de datos', category: 'Glitch', kind: 'glitch', shaderGroup: 'core', shaderIndex: 53, paramALabel: 'Corrupción', paramBLabel: 'Bandas', defaultAmount: 0.75 },
  { id: 'fx_desplazamiento_h', label: 'Desplazamiento horizontal', category: 'Glitch', kind: 'glitch', shaderGroup: 'core', shaderIndex: 54, paramALabel: 'Desgarro', paramBLabel: 'Cortes', defaultAmount: 0.7 },
  { id: 'fx_pixel_sorting', label: 'Pixel sorting', category: 'Glitch', kind: 'glitch', shaderGroup: 'core', shaderIndex: 55, paramALabel: 'Umbral luma', paramBLabel: 'Longitud', defaultAmount: 0.75 },
  { id: 'fx_ruido_digital', label: 'Ruido digital', category: 'Glitch', kind: 'glitch', shaderGroup: 'core', shaderIndex: 56, paramALabel: 'Bloques ruido', paramBLabel: 'Coloración', defaultAmount: 0.65 },
  { id: 'glitch', label: 'Glitch clásico', category: 'Glitch', kind: 'glitch', shaderGroup: 'core', shaderIndex: 2, paramALabel: 'RGB Split', paramBLabel: 'Slices', defaultAmount: 0.7 },

  // =========================================================================
  // 7. DISTORSIÓN (flagWave=flag! + core 57..59 + legacy mirror=5, kaleidoscope=1, twist=16, pixelate=4, fisheye=15, shapeMask=0)
  // =========================================================================
  { id: 'flagWave', label: 'Bandera al viento (3D)', category: 'Distorsión', kind: 'distort', shaderGroup: 'flag', shaderIndex: 7, paramALabel: 'Fuerza viento', paramBLabel: 'Pliegues', defaultAmount: 1.0, description: 'Simulación real de tela ondeando con mástil fijo, pliegues 3D y luz frontal/contraluz.' },
  { id: 'fx_ondas', label: 'Ondas', category: 'Distorsión', kind: 'distort', shaderGroup: 'core', shaderIndex: 57, paramALabel: 'Amplitud', paramBLabel: 'Frecuencia', defaultAmount: 0.75 },
  { id: 'mirror', label: 'Espejo', category: 'Distorsión', kind: 'distort', shaderGroup: 'core', shaderIndex: 5, paramALabel: 'Eje', paramBLabel: 'Desfase', defaultAmount: 1.0 },
  { id: 'kaleidoscope', label: 'Kaleidoscopio', category: 'Distorsión', kind: 'distort', shaderGroup: 'core', shaderIndex: 1, paramALabel: 'Segmentos', paramBLabel: 'Rotación', defaultAmount: 0.9 },
  { id: 'twist', label: 'Twirl', category: 'Distorsión', kind: 'distort', shaderGroup: 'core', shaderIndex: 16, paramALabel: 'Giro', paramBLabel: 'Radio', defaultAmount: 0.85 },
  { id: 'fx_bulge', label: 'Bulge', category: 'Distorsión', kind: 'distort', shaderGroup: 'core', shaderIndex: 58, paramALabel: 'Abombamiento', paramBLabel: 'Radio', defaultAmount: 0.85 },
  { id: 'pixelate', label: 'Pixelate', category: 'Distorsión', kind: 'distort', shaderGroup: 'core', shaderIndex: 4, paramALabel: 'Tamaño píxel', paramBLabel: 'Posterizar', defaultAmount: 0.85 },
  { id: 'fx_displacement', label: 'Displacement', category: 'Distorsión', kind: 'distort', shaderGroup: 'core', shaderIndex: 59, paramALabel: 'Fuerza mapa', paramBLabel: 'Escala ruido', defaultAmount: 0.75 },
  { id: 'fisheye', label: 'Ojo de Pez', category: 'Distorsión', kind: 'distort', shaderGroup: 'core', shaderIndex: 15, paramALabel: 'Curvatura', paramBLabel: 'Zoom', defaultAmount: 0.85 },
  { id: 'shapeMask', label: 'Máscara de Forma', category: 'Distorsión', kind: 'distort', shaderGroup: 'core', shaderIndex: 0, paramALabel: 'Radio', paramBLabel: 'Suavizado', defaultAmount: 1.0 },

  // =========================================================================
  // 8. PARTÍCULAS (ext 0..6)
  // =========================================================================
  { id: 'fx_part_polvo', label: 'Polvo', category: 'Partículas', kind: 'particles', shaderGroup: 'ext', shaderIndex: 0, paramALabel: 'Densidad', paramBLabel: 'Tamaño', defaultAmount: 0.7, defaultBlendMode: 'screen' },
  { id: 'fx_part_chispas', label: 'Chispas', category: 'Partículas', kind: 'particles', shaderGroup: 'ext', shaderIndex: 1, paramALabel: 'Cantidad', paramBLabel: 'Brillo', defaultAmount: 0.75, defaultBlendMode: 'add' },
  { id: 'fx_part_confeti', label: 'Confeti', category: 'Partículas', kind: 'particles', shaderGroup: 'ext', shaderIndex: 2, paramALabel: 'Densidad', paramBLabel: 'Colorido', defaultAmount: 0.75 },
  { id: 'fx_part_bokeh', label: 'Bokeh', category: 'Partículas', kind: 'particles', shaderGroup: 'ext', shaderIndex: 3, paramALabel: 'Diámetro', paramBLabel: 'Densidad', defaultAmount: 0.65, defaultBlendMode: 'screen' },
  { id: 'fx_part_brasas', label: 'Brasas', category: 'Partículas', kind: 'particles', shaderGroup: 'ext', shaderIndex: 4, paramALabel: 'Ascenso', paramBLabel: 'Calor', defaultAmount: 0.75, defaultBlendMode: 'add' },
  { id: 'fx_part_nieve', label: 'Nieve', category: 'Partículas', kind: 'particles', shaderGroup: 'ext', shaderIndex: 5, paramALabel: 'Copos', paramBLabel: 'Viento', defaultAmount: 0.75, defaultBlendMode: 'screen' },
  { id: 'fx_part_lluvia', label: 'Lluvia', category: 'Partículas', kind: 'particles', shaderGroup: 'ext', shaderIndex: 6, paramALabel: 'Intensidad', paramBLabel: 'Inclinación', defaultAmount: 0.75, defaultBlendMode: 'screen' },

  // =========================================================================
  // 9. NATURALEZA (ext 7..13)
  // =========================================================================
  { id: 'fx_nat_humo', label: 'Humo', category: 'Naturaleza', kind: 'nature', shaderGroup: 'ext', shaderIndex: 7, paramALabel: 'Volumen', paramBLabel: 'Turbulencia', defaultAmount: 0.6, defaultBlendMode: 'screen' },
  { id: 'fx_nat_niebla', label: 'Niebla', category: 'Naturaleza', kind: 'nature', shaderGroup: 'ext', shaderIndex: 8, paramALabel: 'Espesor', paramBLabel: 'Altura', defaultAmount: 0.55 },
  { id: 'fx_nat_nubes', label: 'Nubes', category: 'Naturaleza', kind: 'nature', shaderGroup: 'ext', shaderIndex: 9, paramALabel: 'Cobertura', paramBLabel: 'Detalle', defaultAmount: 0.6, defaultBlendMode: 'screen' },
  { id: 'fx_nat_fuego', label: 'Fuego', category: 'Naturaleza', kind: 'nature', shaderGroup: 'ext', shaderIndex: 10, paramALabel: 'Altura llama', paramBLabel: 'Turbulencia', defaultAmount: 0.75, defaultBlendMode: 'add' },
  { id: 'fx_nat_agua', label: 'Agua', category: 'Naturaleza', kind: 'nature', shaderGroup: 'ext', shaderIndex: 11, paramALabel: 'Refracción', paramBLabel: 'Cáusticas', defaultAmount: 0.7 },
  { id: 'fx_nat_hojas', label: 'Hojas', category: 'Naturaleza', kind: 'nature', shaderGroup: 'ext', shaderIndex: 12, paramALabel: 'Cantidad', paramBLabel: 'Brisa', defaultAmount: 0.7 },
  { id: 'fx_nat_arena', label: 'Arena', category: 'Naturaleza', kind: 'nature', shaderGroup: 'ext', shaderIndex: 13, paramALabel: 'Tormenta', paramBLabel: 'Grano', defaultAmount: 0.65 },

  // =========================================================================
  // 10. TEXTURAS (ext 14..19)
  // =========================================================================
  { id: 'fx_tex_papel', label: 'Papel', category: 'Texturas', kind: 'texture', shaderGroup: 'ext', shaderIndex: 14, paramALabel: 'Fibra', paramBLabel: 'Relieve', defaultAmount: 0.6 },
  { id: 'fx_tex_yeso', label: 'Yeso', category: 'Texturas', kind: 'texture', shaderGroup: 'ext', shaderIndex: 15, paramALabel: 'Rugosidad', paramBLabel: 'Grietas', defaultAmount: 0.6 },
  { id: 'fx_tex_metal', label: 'Metal', category: 'Texturas', kind: 'texture', shaderGroup: 'ext', shaderIndex: 16, paramALabel: 'Cepillado', paramBLabel: 'Reflejo', defaultAmount: 0.65 },
  { id: 'fx_tex_cristal', label: 'Cristal', category: 'Texturas', kind: 'texture', shaderGroup: 'ext', shaderIndex: 17, paramALabel: 'Facetas', paramBLabel: 'Refracción', defaultAmount: 0.7 },
  { id: 'fx_tex_tela', label: 'Tela', category: 'Texturas', kind: 'texture', shaderGroup: 'ext', shaderIndex: 18, paramALabel: 'Trama', paramBLabel: 'Relieve', defaultAmount: 0.6 },
  { id: 'fx_tex_ruido_organico', label: 'Ruido orgánico', category: 'Texturas', kind: 'texture', shaderGroup: 'ext', shaderIndex: 19, paramALabel: 'Escala', paramBLabel: 'Contraste', defaultAmount: 0.6 },

  // =========================================================================
  // 11. TRANSICIONES (ext 20..26)
  // =========================================================================
  { id: 'fx_tr_fundido', label: 'Fundido', category: 'Transiciones', kind: 'transition', shaderGroup: 'ext', shaderIndex: 20, paramALabel: 'Fase', paramBLabel: 'Curva', defaultAmount: 0.75 },
  { id: 'fx_tr_barrido', label: 'Barrido', category: 'Transiciones', kind: 'transition', shaderGroup: 'ext', shaderIndex: 21, paramALabel: 'Progreso', paramBLabel: 'Suavizado', defaultAmount: 0.85 },
  { id: 'fx_tr_zoom', label: 'Zoom', category: 'Transiciones', kind: 'transition', shaderGroup: 'ext', shaderIndex: 22, paramALabel: 'Impulso', paramBLabel: 'Desenfoque', defaultAmount: 0.8 },
  { id: 'fx_tr_glitch', label: 'Glitch', category: 'Transiciones', kind: 'transition', shaderGroup: 'ext', shaderIndex: 23, paramALabel: 'Intensidad', paramBLabel: 'Cortes', defaultAmount: 0.8 },
  { id: 'fx_tr_light_leak', label: 'Light leak', category: 'Transiciones', kind: 'transition', shaderGroup: 'ext', shaderIndex: 24, paramALabel: 'Destello', paramBLabel: 'Tono', defaultAmount: 0.8, defaultBlendMode: 'screen' },
  { id: 'fx_tr_cortinilla', label: 'Cortinilla', category: 'Transiciones', kind: 'transition', shaderGroup: 'ext', shaderIndex: 25, paramALabel: 'Bandas', paramBLabel: 'Ángulo', defaultAmount: 0.85 },
  { id: 'fx_tr_flash', label: 'Flash', category: 'Transiciones', kind: 'transition', shaderGroup: 'ext', shaderIndex: 26, paramALabel: 'Pico blanco', paramBLabel: 'Pulso', defaultAmount: 0.75 },

  // =========================================================================
  // 12. DESENFOQUE (radialBlur=12 + ext 27..30)
  // =========================================================================
  { id: 'fx_blur_gaussian', label: 'Gaussian blur', category: 'Desenfoque', kind: 'blur', shaderGroup: 'ext', shaderIndex: 27, paramALabel: 'Radio', paramBLabel: 'Suavidad', defaultAmount: 0.75 },
  { id: 'fx_blur_motion', label: 'Motion blur', category: 'Desenfoque', kind: 'blur', shaderGroup: 'ext', shaderIndex: 28, paramALabel: 'Distancia', paramBLabel: 'Ángulo', defaultAmount: 0.75 },
  { id: 'radialBlur', label: 'Radial blur', category: 'Desenfoque', kind: 'blur', shaderGroup: 'core', shaderIndex: 12, paramALabel: 'Fuerza', paramBLabel: 'Muestras', defaultAmount: 0.75 },
  { id: 'fx_blur_tilt_shift', label: 'Tilt shift', category: 'Desenfoque', kind: 'blur', shaderGroup: 'ext', shaderIndex: 29, paramALabel: 'Banda foco', paramBLabel: 'Posición Y', defaultAmount: 0.85 },
  { id: 'fx_blur_bokeh', label: 'Bokeh blur', category: 'Desenfoque', kind: 'blur', shaderGroup: 'ext', shaderIndex: 30, paramALabel: 'Radio', paramBLabel: 'Realce luces', defaultAmount: 0.75 },

  // =========================================================================
  // 13. MOVIMIENTO (ext 31..36)
  // =========================================================================
  { id: 'fx_mov_zoom_pulse', label: 'Zoom pulse', category: 'Movimiento', kind: 'motion', shaderGroup: 'ext', shaderIndex: 31, paramALabel: 'Amplitud', paramBLabel: 'Suavizado', defaultAmount: 0.75 },
  { id: 'fx_mov_rotacion', label: 'Rotación', category: 'Movimiento', kind: 'motion', shaderGroup: 'ext', shaderIndex: 32, paramALabel: 'Ángulo máx', paramBLabel: 'Continuo', defaultAmount: 0.8 },
  { id: 'fx_mov_oscilacion', label: 'Oscilación', category: 'Movimiento', kind: 'motion', shaderGroup: 'ext', shaderIndex: 33, paramALabel: 'Amplitud X', paramBLabel: 'Amplitud Y', defaultAmount: 0.75 },
  { id: 'fx_mov_deriva', label: 'Deriva', category: 'Movimiento', kind: 'motion', shaderGroup: 'ext', shaderIndex: 34, paramALabel: 'Velocidad X', paramBLabel: 'Velocidad Y', defaultAmount: 0.75 },
  { id: 'fx_mov_orbita', label: 'Órbita', category: 'Movimiento', kind: 'motion', shaderGroup: 'ext', shaderIndex: 35, paramALabel: 'Radio órbita', paramBLabel: 'Elipse', defaultAmount: 0.75 },
  { id: 'fx_mov_rebote', label: 'Rebote', category: 'Movimiento', kind: 'motion', shaderGroup: 'ext', shaderIndex: 36, paramALabel: 'Altura salto', paramBLabel: 'Elasticidad', defaultAmount: 0.75 },

  // =========================================================================
  // 14. SUPERPOSICIONES (ext 37..43)
  // =========================================================================
  { id: 'fx_ov_film_grain', label: 'Film grain', category: 'Superposiciones', kind: 'overlay', shaderGroup: 'ext', shaderIndex: 37, paramALabel: 'Tamaño grano', paramBLabel: 'Intensidad', defaultAmount: 0.6 },
  { id: 'fx_ov_dust', label: 'Dust', category: 'Superposiciones', kind: 'overlay', shaderGroup: 'ext', shaderIndex: 38, paramALabel: 'Motas', paramBLabel: 'Brillo', defaultAmount: 0.65, defaultBlendMode: 'screen' },
  { id: 'fx_ov_scratches', label: 'Scratches', category: 'Superposiciones', kind: 'overlay', shaderGroup: 'ext', shaderIndex: 39, paramALabel: 'Rayaduras', paramBLabel: 'Parpadeo', defaultAmount: 0.65, defaultBlendMode: 'screen' },
  { id: 'fx_ov_light_leaks', label: 'Light leaks', category: 'Superposiciones', kind: 'overlay', shaderGroup: 'ext', shaderIndex: 40, paramALabel: 'Cromatismo', paramBLabel: 'Cobertura', defaultAmount: 0.65, defaultBlendMode: 'screen' },
  { id: 'fx_ov_vignette', label: 'Vignette', category: 'Superposiciones', kind: 'overlay', shaderGroup: 'ext', shaderIndex: 41, paramALabel: 'Oscuridad', paramBLabel: 'Suavidad', defaultAmount: 0.7 },
  { id: 'fx_ov_bokeh', label: 'Bokeh', category: 'Superposiciones', kind: 'overlay', shaderGroup: 'ext', shaderIndex: 42, paramALabel: 'Cantidad', paramBLabel: 'Cálido / Frío', defaultAmount: 0.65, defaultBlendMode: 'screen' },
  { id: 'fx_ov_lens_dirt', label: 'Lens dirt', category: 'Superposiciones', kind: 'overlay', shaderGroup: 'ext', shaderIndex: 43, paramALabel: 'Manchas', paramBLabel: 'Reacción luz', defaultAmount: 0.65, defaultBlendMode: 'screen' },

  // =========================================================================
  // 15. TIEMPO (ext 44..49 + legacy trails=8, strobe=14)
  // =========================================================================
  { id: 'fx_time_slow_motion', label: 'Slow motion', category: 'Tiempo', kind: 'time', shaderGroup: 'ext', shaderIndex: 44, paramALabel: 'Estela temporal', paramBLabel: 'Suavizado', defaultAmount: 0.75 },
  { id: 'fx_time_speed_ramp', label: 'Speed ramp', category: 'Tiempo', kind: 'time', shaderGroup: 'ext', shaderIndex: 45, paramALabel: 'Aceleración', paramBLabel: 'Estirado', defaultAmount: 0.75 },
  { id: 'fx_time_freeze_frame', label: 'Freeze frame', category: 'Tiempo', kind: 'time', shaderGroup: 'ext', shaderIndex: 46, paramALabel: 'Retención', paramBLabel: 'Congelar', defaultAmount: 0.9 },
  { id: 'fx_time_reverse', label: 'Reverse', category: 'Tiempo', kind: 'time', shaderGroup: 'ext', shaderIndex: 47, paramALabel: 'Eco inverso', paramBLabel: 'Barrido', defaultAmount: 0.75 },
  { id: 'fx_time_loop', label: 'Loop', category: 'Tiempo', kind: 'time', shaderGroup: 'ext', shaderIndex: 48, paramALabel: 'Ciclo eco', paramBLabel: 'Repeticiones', defaultAmount: 0.75 },
  { id: 'fx_time_stutter', label: 'Stutter', category: 'Tiempo', kind: 'time', shaderGroup: 'ext', shaderIndex: 49, paramALabel: 'Paso frame', paramBLabel: 'Corte', defaultAmount: 0.8 },
  { id: 'trails', label: 'Estelas / Feedback', category: 'Tiempo', kind: 'time', shaderGroup: 'core', shaderIndex: 8, paramALabel: 'Decaimiento', paramBLabel: 'Zoom', defaultAmount: 0.75 },
  { id: 'strobe', label: 'Estrobo', category: 'Tiempo', kind: 'time', shaderGroup: 'core', shaderIndex: 14, paramALabel: 'Velocidad', paramBLabel: 'Brillo', defaultAmount: 0.6 },

  // =========================================================================
  // 16. ESTILIZADOS (halftone=19, sobelGlow=18 + ext 50..55)
  // =========================================================================
  { id: 'fx_sty_cartoon', label: 'Cartoon', category: 'Estilizados', kind: 'stylize', shaderGroup: 'ext', shaderIndex: 50, paramALabel: 'Tinta borde', paramBLabel: 'Bandas color', defaultAmount: 0.85 },
  { id: 'fx_sty_sketch', label: 'Sketch', category: 'Estilizados', kind: 'stylize', shaderGroup: 'ext', shaderIndex: 51, paramALabel: 'Trazo lápiz', paramBLabel: 'Papel', defaultAmount: 0.85 },
  { id: 'halftone', label: 'Halftone', category: 'Estilizados', kind: 'stylize', shaderGroup: 'core', shaderIndex: 19, paramALabel: 'Escala trama', paramBLabel: 'Contraste', defaultAmount: 0.85 },
  { id: 'fx_sty_ascii', label: 'ASCII', category: 'Estilizados', kind: 'stylize', shaderGroup: 'ext', shaderIndex: 52, paramALabel: 'Celdas', paramBLabel: 'Contraste', defaultAmount: 0.85 },
  { id: 'fx_sty_neon', label: 'Neon', category: 'Estilizados', kind: 'stylize', shaderGroup: 'ext', shaderIndex: 53, paramALabel: 'Brillo neón', paramBLabel: 'Umbral borde', defaultAmount: 0.85 },
  { id: 'fx_sty_watercolor', label: 'Watercolor', category: 'Estilizados', kind: 'stylize', shaderGroup: 'ext', shaderIndex: 54, paramALabel: 'Difusión', paramBLabel: 'Pigmento', defaultAmount: 0.8 },
  { id: 'fx_sty_pixel_art', label: 'Pixel art', category: 'Estilizados', kind: 'stylize', shaderGroup: 'ext', shaderIndex: 55, paramALabel: 'Resolución', paramBLabel: 'Paleta', defaultAmount: 0.9 },
  { id: 'sobelGlow', label: 'Bordes Sobel Glow', category: 'Estilizados', kind: 'stylize', shaderGroup: 'core', shaderIndex: 18, paramALabel: 'Sensibilidad', paramBLabel: 'Brillo', defaultAmount: 0.8 },

  // =========================================================================
  // 17. REACTIVOS AL AUDIO (ext 56..60)
  // =========================================================================
  { id: 'fx_aud_pulse_graves', label: 'Pulse por graves', category: 'Reactivos al audio', kind: 'audio', shaderGroup: 'ext', shaderIndex: 56, paramALabel: 'Empuje graves', paramBLabel: 'Halo rojo', defaultAmount: 0.8 },
  { id: 'fx_aud_onda_frecuencia', label: 'Onda por frecuencia', category: 'Reactivos al audio', kind: 'audio', shaderGroup: 'ext', shaderIndex: 57, paramALabel: 'Amplitud onda', paramBLabel: 'Frecuencia', defaultAmount: 0.8 },
  { id: 'fx_aud_destello_beat', label: 'Destello por beat', category: 'Reactivos al audio', kind: 'audio', shaderGroup: 'ext', shaderIndex: 58, paramALabel: 'Intensidad beat', paramBLabel: 'Tono flash', defaultAmount: 0.8 },
  { id: 'fx_aud_escala_amplitud', label: 'Escala por amplitud', category: 'Reactivos al audio', kind: 'audio', shaderGroup: 'ext', shaderIndex: 59, paramALabel: 'Zoom volumen', paramBLabel: 'Suavizado', defaultAmount: 0.8 },
  { id: 'fx_aud_color_energia', label: 'Color por energía', category: 'Reactivos al audio', kind: 'audio', shaderGroup: 'ext', shaderIndex: 60, paramALabel: 'Desfase matiz', paramBLabel: 'Saturación', defaultAmount: 0.8 },
];

export const EFFECTS_MAP: Record<PostFxId, PostFxMeta> = Object.fromEntries(
  EFFECTS_CATALOG.map((fx) => [fx.id, fx]),
) as Record<PostFxId, PostFxMeta>;
