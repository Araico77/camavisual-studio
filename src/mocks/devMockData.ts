import type { SongDocument, StudioClip } from '../types/visuals';
import { createDefaultShow, createDefaultStudioState, createId } from '../data/defaultShow';
import { SONG_MASTER_PALETTES } from '../data/catalogs';

export const IS_DEV_MOCK_ENABLED =
  import.meta.env.DEV && import.meta.env.VITE_ENABLE_MOCK_DATA === 'true';

export const MOCK_LRC_SAMPLE = `[00:02.00] Luces en calma sobre el escenario
[00:08.50] Sube el pulso del espectro radial
[00:16.00] Geometría viva en cada compás
[00:24.20] Explosión cromática en el estribillo
[00:34.00] Horizonte de neón en movimiento`;

export function createDevMockSongs(): SongDocument[] {
  const showA = createDefaultShow();
  showA.name = 'Sesión Prueba A (Mock)';
  const studioA = createDefaultStudioState();
  const mockClips: StudioClip[] = [
    {
      id: createId('clip'),
      trackId: 'trk-scene-1',
      type: 'scene',
      name: showA.scenes[0]!.name,
      startSec: 0,
      durationSec: 24,
      offsetSec: 0,
      sceneId: showA.scenes[0]!.id,
      transitionIn: 'crossfade',
      transitionDurationSec: 1.5,
      color: '#3b66a0',
    },
    {
      id: createId('clip'),
      trackId: 'trk-scene-1',
      type: 'scene',
      name: showA.scenes[1]!.name,
      startSec: 24,
      durationSec: 28,
      offsetSec: 0,
      sceneId: showA.scenes[1]!.id,
      transitionIn: 'iris',
      transitionDurationSec: 1.8,
      color: '#7c3aed',
    },
  ];
  studioA.clips = mockClips;
  studioA.sections = [
    { id: createId('sec'), label: 'Intro', startSec: 0, color: '#38bdf8' },
    { id: createId('sec'), label: 'Drop', startSec: 24, color: '#f87171' },
  ];

  const showB = createDefaultShow();
  showB.name = 'Sesión Prueba B (Mock)';
  showB.lfoBpm = 118;
  showB.palette = [...SONG_MASTER_PALETTES[1]!.colors];

  return [
    {
      id: 'mock-song-1',
      title: 'Sesión Prueba A (Mock)',
      artist: 'Entorno Desarrollo',
      bpm: 124,
      aspectRatio: '16:9',
      status: 'Lista para Directo',
      palette: [...SONG_MASTER_PALETTES[0]!.colors],
      notes: 'Datos mock exclusivos de desarrollo (VITE_ENABLE_MOCK_DATA=true).',
      show: showA,
      studio: studioA,
      mediaRefs: [],
      updatedAt: Date.now() - 3600_000,
    },
    {
      id: 'mock-song-2',
      title: 'Sesión Prueba B (Mock)',
      artist: 'Entorno Desarrollo',
      bpm: 118,
      aspectRatio: '16:9',
      status: 'Borrador',
      palette: [...SONG_MASTER_PALETTES[1]!.colors],
      notes: 'Segunda canción de prueba para validar navegación de setlist.',
      show: showB,
      studio: createDefaultStudioState(),
      mediaRefs: [],
      updatedAt: Date.now(),
    },
  ];
}
