import type {
  DockPanelId,
  DockPanelState,
  DockZone,
  UserPreferences,
  WorkspaceLayout,
  WorkspacePresetId,
} from '../types/layout';

export interface PanelRegistryEntry {
  id: DockPanelId;
  title: string;
  shortTitle: string;
  defaultZone: DockZone;
  description: string;
  shortcut?: string;
  category: 'recursos' | 'visor' | 'edicion' | 'directo';
}

export const PANEL_REGISTRY: Record<DockPanelId, PanelRegistryEntry> = {
  medios: {
    id: 'medios',
    title: 'Medios y Biblioteca',
    shortTitle: 'Medios',
    defaultZone: 'left',
    description: 'Archivos subidos, vídeos, imágenes, audio y catálogo rápido',
    shortcut: 'Alt+1',
    category: 'recursos',
  },
  capas: {
    id: 'capas',
    title: 'Pila de Capas',
    shortTitle: 'Capas',
    defaultZone: 'bottom',
    description: 'Orden Z, visibilidad, bloqueo, mezcla, agrupación y previsualizaciones',
    shortcut: 'Alt+2',
    category: 'edicion',
  },
  escenas: {
    id: 'escenas',
    title: 'Escenas y Playlist',
    shortTitle: 'Escenas',
    defaultZone: 'left',
    description: 'Secuencia de escenas, transiciones, crossfade global y Auto Play',
    shortcut: 'Alt+3',
    category: 'directo',
  },
  efectos: {
    id: 'efectos',
    title: 'Biblioteca de Efectos',
    shortTitle: 'Efectos',
    defaultZone: 'left',
    description: '18 categorías de efectos WebGL, Bandera 3D, favoritos y presets',
    shortcut: 'Alt+4',
    category: 'edicion',
  },
  inspector: {
    id: 'inspector',
    title: 'Inspector de Capa',
    shortTitle: 'Inspector',
    defaultZone: 'right',
    description: 'Transformación, Apariencia, Efectos, Animación, 3D, Mezcla y Avanzado',
    shortcut: 'Alt+5',
    category: 'edicion',
  },
  timeline: {
    id: 'timeline',
    title: 'Timeline y Reproducción',
    shortTitle: 'Timeline',
    defaultZone: 'bottom',
    description: 'Pistas multipista, letras LRC, marcadores, velocidad y bucle',
    shortcut: 'Alt+6',
    category: 'edicion',
  },
  stage: {
    id: 'stage',
    title: 'Monitor Stage (Directo)',
    shortTitle: 'Stage',
    defaultZone: 'center',
    description: 'Salida visual de escenario sincronizada y pantalla completa',
    shortcut: 'Alt+7',
    category: 'visor',
  },
  output: {
    id: 'output',
    title: 'Output / Previsualización',
    shortTitle: 'Output',
    defaultZone: 'center',
    description: 'Salida dedicada de previsualización o emisión en monitor externo',
    shortcut: 'Alt+8',
    category: 'visor',
  },
  cameras: {
    id: 'cameras',
    title: 'Cámaras y Público QR',
    shortTitle: 'Cámaras',
    defaultZone: 'left',
    description: 'Webcam, pantalla compartida, gestos y hasta 4 cámaras móviles',
    shortcut: 'Alt+9',
    category: 'directo',
  },
  audio: {
    id: 'audio',
    title: 'Audio y Mezclador',
    shortTitle: 'Audio',
    defaultZone: 'bottom',
    description: 'Demo Beat, Micrófono, BPM, TAP, VU meter, reactividad y Master',
    category: 'directo',
  },
  historial: {
    id: 'historial',
    title: 'Historial de Cambios',
    shortTitle: 'Historial',
    defaultZone: 'bottom',
    description: 'Registro cronológico de cambios con deshacer y rehacer',
    category: 'edicion',
  },
  propiedades3d: {
    id: 'propiedades3d',
    title: 'Propiedades 3D',
    shortTitle: '3D',
    defaultZone: 'right',
    description: 'Modos sólido, wireframe, aristas duras, rayos X, subdivisiones y vértices',
    category: 'edicion',
  },
};

export const ALL_PANEL_IDS: DockPanelId[] = Object.keys(PANEL_REGISTRY) as DockPanelId[];

function buildDefaultPanels(
  overrides: Partial<Record<DockPanelId, Partial<DockPanelState>>> = {},
): Record<DockPanelId, DockPanelState> {
  const result = {} as Record<DockPanelId, DockPanelState>;
  ALL_PANEL_IDS.forEach((id, idx) => {
    const reg = PANEL_REGISTRY[id];
    const base: DockPanelState = {
      id,
      title: reg.title,
      zone: reg.defaultZone,
      visible: true,
      pinned: false,
      maximized: false,
      order: idx,
      floatingRect: {
        x: 90 + (idx % 4) * 36,
        y: 84 + (idx % 3) * 32,
        width: id === 'inspector' || id === 'efectos' ? 380 : id === 'stage' || id === 'output' ? 680 : 420,
        height: id === 'timeline' ? 320 : 480,
      },
    };
    result[id] = { ...base, ...(overrides[id] ?? {}) };
  });
  return result;
}

export const WORKSPACE_PRESETS: Record<WorkspacePresetId, WorkspaceLayout> = {
  edicion: {
    id: 'edicion',
    name: 'Edición',
    description: 'Entorno completo de edición con Preview + Stage, Inspector y Timeline/Capas.',
    leftWidth: 272,
    rightWidth: 348,
    bottomHeight: 245,
    viewerMode: 'dual',
    activeLeftTab: 'escenas',
    activeRightTab: 'transformar',
    activeBottomTab: 'capas',
    panels: buildDefaultPanels({
      propiedades3d: { visible: false },
    }),
  },
  stage: {
    id: 'stage',
    name: 'Stage',
    description: 'Máxima visibilidad del visor Stage con controles mínimos de directo.',
    leftWidth: 248,
    rightWidth: 0,
    bottomHeight: 165,
    viewerMode: 'stage',
    activeLeftTab: 'escenas',
    activeRightTab: 'mezcla',
    activeBottomTab: 'audio',
    panels: buildDefaultPanels({
      inspector: { visible: false },
      propiedades3d: { visible: false },
      timeline: { visible: false },
      historial: { visible: false },
    }),
  },
  directo: {
    id: 'directo',
    name: 'Directo',
    description: 'Consola de directo con Preview + Stage, Escenas, Cámaras y Audio/Master.',
    leftWidth: 276,
    rightWidth: 312,
    bottomHeight: 225,
    viewerMode: 'dual',
    activeLeftTab: 'escenas',
    activeRightTab: 'mezcla',
    activeBottomTab: 'capas',
    panels: buildDefaultPanels({
      propiedades3d: { visible: false },
      timeline: { visible: false },
    }),
  },
  capas: {
    id: 'capas',
    name: 'Capas',
    description: 'Enfocado en composición multicapa, orden Z, mezcla y transformación libre.',
    leftWidth: 280,
    rightWidth: 360,
    bottomHeight: 290,
    viewerMode: 'dual',
    activeLeftTab: 'capas',
    activeRightTab: 'transformar',
    activeBottomTab: 'capas',
    panels: buildDefaultPanels({
      propiedades3d: { visible: false },
    }),
  },
  efectos: {
    id: 'efectos',
    name: 'Efectos',
    description: 'Biblioteca de 18 categorías de efectos, Bandera 3D y cola de efectos en directo.',
    leftWidth: 316,
    rightWidth: 372,
    bottomHeight: 215,
    viewerMode: 'dual',
    activeLeftTab: 'efectos',
    activeRightTab: 'efectos',
    activeBottomTab: 'colaFx',
    panels: buildDefaultPanels({
      propiedades3d: { visible: false },
    }),
  },
  color: {
    id: 'color',
    name: 'Color',
    description: 'Gradación visual, degradados globales, bordes SDF y paletas maestras.',
    leftWidth: 256,
    rightWidth: 372,
    bottomHeight: 195,
    viewerMode: 'dual',
    activeLeftTab: 'medios',
    activeRightTab: 'apariencia',
    activeBottomTab: 'capas',
    panels: buildDefaultPanels({
      propiedades3d: { visible: false },
    }),
  },
  audio: {
    id: 'audio',
    name: 'Audio',
    description: 'Mezclador de audio reactivo, BPM, modulaciones y timeline de sincronización.',
    leftWidth: 260,
    rightWidth: 332,
    bottomHeight: 275,
    viewerMode: 'dual',
    activeLeftTab: 'escenas',
    activeRightTab: 'animacion',
    activeBottomTab: 'audio',
    panels: buildDefaultPanels({
      propiedades3d: { visible: false },
    }),
  },
  '3d': {
    id: '3d',
    name: '3D',
    description: 'Modos sólido, wireframe, aristas duras, rayos X, subdivisiones y polígonos.',
    leftWidth: 272,
    rightWidth: 380,
    bottomHeight: 210,
    viewerMode: 'dual',
    activeLeftTab: '3d',
    activeRightTab: '3d',
    activeBottomTab: 'capas',
    panels: buildDefaultPanels({
      propiedades3d: { visible: true, zone: 'right' },
    }),
  },
  compacto: {
    id: 'compacto',
    name: 'Compacto',
    description: 'Diseño limpio para portátiles y pantallas reducidas con paneles plegables.',
    leftWidth: 236,
    rightWidth: 300,
    bottomHeight: 185,
    viewerMode: 'dual',
    activeLeftTab: 'escenas',
    activeRightTab: 'transformar',
    activeBottomTab: 'capas',
    panels: buildDefaultPanels({
      propiedades3d: { visible: false },
      historial: { visible: false },
    }),
  },
  personalizado: {
    id: 'personalizado',
    name: 'Personalizado',
    description: 'Espacio personalizable con distribución libre, paneles acoplables y multimonitor.',
    isCustom: true,
    leftWidth: 272,
    rightWidth: 348,
    bottomHeight: 240,
    viewerMode: 'dual',
    activeLeftTab: 'escenas',
    activeRightTab: 'transformar',
    activeBottomTab: 'capas',
    panels: buildDefaultPanels(),
  },
};

export const WORKSPACE_ORDER: WorkspacePresetId[] = [
  'edicion',
  'stage',
  'directo',
  'capas',
  'efectos',
  'color',
  'audio',
  '3d',
  'compacto',
  'personalizado',
];

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  expertMode: false,
  compactMode: false,
  showSafeAreas: false,
  showGrid: false,
  showGuides: false,
  showRuler: false,
  snapEnabled: true,
  viewerZoom: 0,
  onboardingDismissed: false,
  recentGenerators: [],
  recentFx: [],
  favoritePanels: ['escenas', 'capas', 'efectos', 'inspector'],
};

export function cloneWorkspaceLayout(layout: WorkspaceLayout): WorkspaceLayout {
  return structuredClone(layout);
}

export function validateWorkspaceLayout(data: unknown): data is WorkspaceLayout {
  if (!data || typeof data !== 'object') return false;
  const candidate = data as Record<string, unknown>;
  if (typeof candidate.id !== 'string' || typeof candidate.name !== 'string') return false;
  if (!candidate.panels || typeof candidate.panels !== 'object') return false;
  return true;
}

export function mergeWithPresetDefaults(
  raw: Partial<WorkspaceLayout> | null | undefined,
  fallbackId: WorkspacePresetId = 'edicion',
): WorkspaceLayout {
  const baseId: WorkspacePresetId =
    raw?.id && raw.id in WORKSPACE_PRESETS ? raw.id : fallbackId;
  const base = cloneWorkspaceLayout(WORKSPACE_PRESETS[baseId]);
  if (!raw) return base;

  const panels = { ...base.panels };
  if (raw.panels && typeof raw.panels === 'object') {
    for (const id of ALL_PANEL_IDS) {
      const saved = raw.panels[id];
      if (saved && typeof saved === 'object') {
        panels[id] = {
          ...base.panels[id],
          ...saved,
          id,
          floatingRect: {
            ...base.panels[id].floatingRect,
            ...(saved.floatingRect ?? {}),
          },
        };
      }
    }
  }

  return {
    ...base,
    ...raw,
    id: baseId,
    panels,
  };
}
