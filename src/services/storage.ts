import type {
  ExternalCameraConfig,
  FxPreset,
  GeneratorId,
  MediaBlobRecord,
  PostFxId,
  Show,
  SongDocument,
  StudioState,
  WorkspaceMode,
} from '../types/visuals';
import type {
  SavedCustomWorkspace,
  UserPreferences,
  WorkspaceLayout,
} from '../types/layout';
import type {
  AudioReactivityPreset,
  GlobalAudioReactivityConfig,
} from '../types/audioReactivity';
import {
  DEFAULT_GLOBAL_AUDIO_CONFIG,
  createDefaultLayerAudioReactivity,
} from '../data/audioReactivityPresets';
import {
  DEFAULT_USER_PREFERENCES,
  WORKSPACE_PRESETS,
  cloneWorkspaceLayout,
  mergeWithPresetDefaults,
} from '../data/workspaces';
import { createDefaultShow, createDefaultSong, createDefaultStudioState } from '../data/defaultShow';
import { GENERATOR_MAP, createDefaultFlagConfig } from '../data/catalogs';
import { normalizeApariencia } from '../utils/apariencia';
import { createDevMockSongs, IS_DEV_MOCK_ENABLED } from '../mocks/devMockData';

export const STORAGE_KEYS = {
  SHOW: 'camavisual_show_v2',
  STUDIO: 'camavisual_studio_v1',
  MODE: 'camavisual_mode_v1',
  ACTIVE_SONG: 'camavisual_active_song_v1',
  SONGS_FALLBACK: 'camavisual_songs_fallback_v1',
  FAVORITE_LAYERS: 'camavisual_favorite_layers_v1',
  FAVORITE_FX: 'camavisual_favorite_fx_v1',
  FX_PRESETS: 'camavisual_fx_presets_v1',
  EXTERNAL_CAMERAS: 'camavisual_external_cameras_v1',
  WORKSPACE_LAYOUT: 'wow_studio_workspace_layout_v1',
  CUSTOM_WORKSPACES: 'wow_studio_custom_workspaces_v1',
  USER_PREFS: 'wow_studio_user_prefs_v1',
  LAST_SELECTION: 'wow_studio_last_selection_v1',
  AUDIO_REACTIVITY_GLOBAL: 'wow_studio_audio_reactivity_global_v1',
  AUDIO_REACTIVITY_PRESETS: 'wow_studio_audio_reactivity_presets_v1',
} as const;

const DB_NAME = 'camavisual_library_v1';
const DB_VERSION = 1;
const STORE_SONGS = 'songs';
const STORE_MEDIA = 'mediaBlobs';

export function migrateShow(raw: Show): Show {
  return {
    ...raw,
    scenes: raw.scenes.map((scene) => ({
      ...scene,
      layers: scene.layers.map((layer) => {
        const meta = GENERATOR_MAP[layer.generator];
        return {
          ...layer,
          locked: layer.locked ?? false,
          apariencia: normalizeApariencia(
            layer.apariencia,
            layer.generator,
            meta?.category ?? 'Geometría y Líneas',
            meta?.label ?? layer.name,
          ),
          audioReactivity:
            layer.audioReactivity && typeof layer.audioReactivity === 'object'
              ? {
                  enabled: Boolean(layer.audioReactivity.enabled),
                  reactions: Array.isArray(layer.audioReactivity.reactions)
                    ? layer.audioReactivity.reactions.slice(0, 4)
                    : [],
                }
              : createDefaultLayerAudioReactivity(),
          transform: {
            x: layer.transform?.x ?? 0,
            y: layer.transform?.y ?? 0,
            layerScale: layer.transform?.layerScale ?? 1,
            contentScale: layer.transform?.contentScale ?? 1,
            rotation: layer.transform?.rotation ?? 0,
            width: layer.transform?.width ?? 1,
            height: layer.transform?.height ?? 1,
            skewX: layer.transform?.skewX ?? 0,
            skewY: layer.transform?.skewY ?? 0,
            lockAspect: layer.transform?.lockAspect ?? false,
            showMeshGrid: layer.transform?.showMeshGrid ?? false,
            ...(layer.transform?.quad ? { quad: layer.transform.quad } : {}),
          },
          fx: Array.isArray(layer.fx)
            ? layer.fx.map((fxItem) => ({
                ...fxItem,
                speed: typeof fxItem.speed === 'number' ? fxItem.speed : 1,
                blendMode: fxItem.blendMode ?? 'normal',
                ...(fxItem.type === 'flagWave'
                  ? {
                      flagConfig: {
                        ...createDefaultFlagConfig(),
                        ...(fxItem.flagConfig ?? {}),
                      },
                    }
                  : {}),
              }))
            : [],
          videoUrl: layer.videoUrl?.startsWith('blob:') ? undefined : layer.videoUrl,
          mediaUrl: layer.mediaUrl?.startsWith('blob:') ? undefined : layer.mediaUrl,
          previewUrl: layer.previewUrl?.startsWith('blob:')
            ? (layer.thumbnailUrl && !layer.thumbnailUrl.startsWith('blob:') ? layer.thumbnailUrl : undefined)
            : layer.previewUrl,
          thumbnailUrl: layer.thumbnailUrl?.startsWith('blob:') ? undefined : layer.thumbnailUrl,
          mediaFit: layer.mediaFit ?? 'contain',
        };
      }),
    })),
  };
}

export function sanitizeShowForPersistence(show: Show): Show {
  return migrateShow(show);
}

export function loadShowFromLocal(): Show {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SHOW);
    if (!raw) return createDefaultShow();
    const parsed = JSON.parse(raw) as Partial<Show>;
    if (parsed && Array.isArray(parsed.scenes) && parsed.scenes.length > 0) {
      return migrateShow({
        ...createDefaultShow(),
        ...parsed,
        version: 2,
        scenes: parsed.scenes,
      });
    }
  } catch {
    // Fallback to default show
  }
  return createDefaultShow();
}

export function loadExternalCameras(): ExternalCameraConfig[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.EXTERNAL_CAMERAS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((c): c is Partial<ExternalCameraConfig> => Boolean(c && typeof c === 'object'))
      .map((c, idx) => ({
        id: typeof c.id === 'string' ? c.id : `ext-cam-${idx + 1}`,
        name: typeof c.name === 'string' && c.name.trim() ? c.name : `Cámara Exterior ${idx + 1}`,
        deviceId: typeof c.deviceId === 'string' ? c.deviceId : '',
        deviceLabel: typeof c.deviceLabel === 'string' ? c.deviceLabel : undefined,
        status: 'idle' as const,
        activeInPublic: Boolean(c.activeInPublic),
        createdAt: typeof c.createdAt === 'number' ? c.createdAt : Date.now(),
      }));
  } catch {
    return [];
  }
}

export function saveExternalCameras(cameras: ExternalCameraConfig[]): void {
  try {
    // Persist ONLY metadata (id, name, deviceId, deviceLabel, activeInPublic) — NEVER streams
    const sanitized = cameras.map((c) => ({
      id: c.id,
      name: c.name,
      deviceId: c.deviceId,
      deviceLabel: c.deviceLabel,
      activeInPublic: Boolean(c.activeInPublic),
      createdAt: c.createdAt,
    }));
    localStorage.setItem(STORAGE_KEYS.EXTERNAL_CAMERAS, JSON.stringify(sanitized));
  } catch {
    // Ignore quota errors
  }
}

export function saveShowToLocal(show: Show): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SHOW, JSON.stringify(sanitizeShowForPersistence(show)));
  } catch {
    // Ignore quota errors safely
  }
}

export function loadStudioFromLocal(): StudioState {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.STUDIO);
    if (!raw) return createDefaultStudioState();
    const parsed = JSON.parse(raw) as Partial<StudioState>;
    if (parsed && Array.isArray(parsed.tracks) && Array.isArray(parsed.clips)) {
      return {
        ...createDefaultStudioState(),
        ...parsed,
        clips: parsed.clips.map((c) => ({
          ...c,
          mediaUrl: c.mediaUrl?.startsWith('blob:') ? undefined : c.mediaUrl,
        })),
      };
    }
  } catch {
    // Fallback
  }
  return createDefaultStudioState();
}

export function saveStudioToLocal(studio: StudioState): void {
  try {
    const cleaned: StudioState = {
      ...studio,
      clips: studio.clips.map((c) => ({
        ...c,
        mediaUrl: c.mediaUrl?.startsWith('blob:') ? undefined : c.mediaUrl,
      })),
    };
    localStorage.setItem(STORAGE_KEYS.STUDIO, JSON.stringify(cleaned));
  } catch {
    // Ignore quota errors
  }
}

export function loadWorkspaceMode(): WorkspaceMode {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.MODE);
    return raw === 'studio' ? 'studio' : 'live';
  } catch {
    return 'live';
  }
}

export function saveWorkspaceMode(mode: WorkspaceMode): void {
  try {
    localStorage.setItem(STORAGE_KEYS.MODE, mode);
  } catch {
    // Ignore
  }
}

export function loadFavoriteLayers(): GeneratorId[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.FAVORITE_LAYERS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as GeneratorId[]) : [];
  } catch {
    return [];
  }
}

export function saveFavoriteLayers(favs: GeneratorId[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.FAVORITE_LAYERS, JSON.stringify(favs));
  } catch {
    // Ignore
  }
}

export function loadFavoriteFx(): PostFxId[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.FAVORITE_FX);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PostFxId[]) : [];
  } catch {
    return [];
  }
}

export function saveFavoriteFx(favs: PostFxId[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.FAVORITE_FX, JSON.stringify(favs));
  } catch {
    // Ignore
  }
}

export function loadFxPresets(): FxPreset[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.FX_PRESETS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as FxPreset[]) : [];
  } catch {
    return [];
  }
}

export function saveFxPresets(presets: FxPreset[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.FX_PRESETS, JSON.stringify(presets));
  } catch {
    // Ignore
  }
}

export function loadActiveSongId(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEYS.ACTIVE_SONG);
  } catch {
    return null;
  }
}

export function saveActiveSongId(id: string): void {
  try {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_SONG, id);
  } catch {
    // Ignore
  }
}

export function requestPersistentStorage(): void {
  try {
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      void navigator.storage.persist().catch(() => {});
    }
  } catch {
    // Ignore unsupported environments
  }
}

function openLibraryDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_SONGS)) {
        db.createObjectStore(STORE_SONGS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_MEDIA)) {
        const mediaStore = db.createObjectStore(STORE_MEDIA, { keyPath: 'id' });
        mediaStore.createIndex('bySongId', 'songId', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB open error'));
  });
}

function readSongsFallback(): SongDocument[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SONGS_FALLBACK);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SongDocument[]) : [];
  } catch {
    return [];
  }
}

function writeSongsFallback(songs: SongDocument[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SONGS_FALLBACK, JSON.stringify(songs));
  } catch {
    // Ignore quota errors
  }
}

export async function loadAllSongs(): Promise<SongDocument[]> {
  try {
    const db = await openLibraryDb();
    const songs = await new Promise<SongDocument[]>((resolve, reject) => {
      const tx = db.transaction(STORE_SONGS, 'readonly');
      const store = tx.objectStore(STORE_SONGS);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as SongDocument[]) ?? []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (songs.length > 0) {
      return songs.sort((a, b) => b.updatedAt - a.updatedAt);
    }
  } catch {
    const fb = readSongsFallback();
    if (fb.length > 0) return fb;
  }

  if (IS_DEV_MOCK_ENABLED) {
    const mocks = createDevMockSongs();
    for (const s of mocks) {
      await saveSong(s);
    }
    return mocks;
  }

  const initial = createDefaultSong(loadShowFromLocal(), loadStudioFromLocal());
  await saveSong(initial);
  return [initial];
}

export async function saveSong(song: SongDocument): Promise<void> {
  const sanitized: SongDocument = {
    ...song,
    show: sanitizeShowForPersistence(song.show),
    updatedAt: Date.now(),
  };

  try {
    const db = await openLibraryDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SONGS, 'readwrite');
      tx.objectStore(STORE_SONGS).put(sanitized);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Fallback to localStorage array
  }

  const fb = readSongsFallback();
  const idx = fb.findIndex((s) => s.id === sanitized.id);
  if (idx >= 0) fb[idx] = sanitized;
  else fb.unshift(sanitized);
  writeSongsFallback(fb);
}

export async function deleteSong(songId: string): Promise<void> {
  try {
    const db = await openLibraryDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_SONGS, STORE_MEDIA], 'readwrite');
      tx.objectStore(STORE_SONGS).delete(songId);
      const idx = tx.objectStore(STORE_MEDIA).index('bySongId');
      const cursorReq = idx.openCursor(IDBKeyRange.only(songId));
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (cursor) {
          cursor.delete();
          cursor.continue();
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore
  }

  const fb = readSongsFallback().filter((s) => s.id !== songId);
  writeSongsFallback(fb);
}

export async function saveMediaBlob(record: MediaBlobRecord): Promise<void> {
  const db = await openLibraryDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_MEDIA, 'readwrite');
    tx.objectStore(STORE_MEDIA).put({
      id: record.id,
      songId: record.songId,
      kind: record.kind,
      name: record.name,
      durationSec: record.durationSec,
      peaks: record.peaks,
      blob: record.blob,
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function loadMediaBlobsForSong(songId: string): Promise<MediaBlobRecord[]> {
  try {
    const db = await openLibraryDb();
    const records = await new Promise<MediaBlobRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_MEDIA, 'readonly');
      const idx = tx.objectStore(STORE_MEDIA).index('bySongId');
      const req = idx.getAll(IDBKeyRange.only(songId));
      req.onsuccess = () => resolve((req.result as MediaBlobRecord[]) ?? []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return records.map((rec) => ({
      ...rec,
      url: URL.createObjectURL(rec.blob),
    }));
  } catch {
    return [];
  }
}

export async function deleteMediaBlob(mediaId: string): Promise<void> {
  try {
    const db = await openLibraryDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_MEDIA, 'readwrite');
      tx.objectStore(STORE_MEDIA).delete(mediaId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore
  }
}

export function loadWorkspaceLayout(): WorkspaceLayout {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.WORKSPACE_LAYOUT);
    if (!raw) {
      // Migrate smoothly from legacy mode preference
      const legacyMode = loadWorkspaceMode();
      return cloneWorkspaceLayout(
        legacyMode === 'studio' ? WORKSPACE_PRESETS.edicion : WORKSPACE_PRESETS.directo,
      );
    }
    const parsed = JSON.parse(raw) as Partial<WorkspaceLayout>;
    return mergeWithPresetDefaults(parsed, 'edicion');
  } catch {
    return cloneWorkspaceLayout(WORKSPACE_PRESETS.edicion);
  }
}

export function saveWorkspaceLayout(layout: WorkspaceLayout): void {
  try {
    localStorage.setItem(STORAGE_KEYS.WORKSPACE_LAYOUT, JSON.stringify(layout));
  } catch {
    // Ignore quota errors
  }
}

export function loadCustomWorkspaces(): SavedCustomWorkspace[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CUSTOM_WORKSPACES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedCustomWorkspace[]) : [];
  } catch {
    return [];
  }
}

export function saveCustomWorkspaces(list: SavedCustomWorkspace[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.CUSTOM_WORKSPACES, JSON.stringify(list));
  } catch {
    // Ignore
  }
}

export function loadUserPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USER_PREFS);
    if (!raw) return { ...DEFAULT_USER_PREFERENCES };
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      ...DEFAULT_USER_PREFERENCES,
      ...parsed,
      recentGenerators: Array.isArray(parsed.recentGenerators) ? parsed.recentGenerators : [],
      recentFx: Array.isArray(parsed.recentFx) ? parsed.recentFx : [],
      favoritePanels: Array.isArray(parsed.favoritePanels)
        ? parsed.favoritePanels
        : DEFAULT_USER_PREFERENCES.favoritePanels,
    };
  } catch {
    return { ...DEFAULT_USER_PREFERENCES };
  }
}

export function saveUserPreferences(prefs: UserPreferences): void {
  try {
    localStorage.setItem(STORAGE_KEYS.USER_PREFS, JSON.stringify(prefs));
  } catch {
    // Ignore
  }
}

export interface PersistedSelection {
  editingSceneId?: string;
  selectedLayerId?: string | null;
}

export function loadLastSelection(): PersistedSelection {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.LAST_SELECTION);
    if (!raw) return {};
    return JSON.parse(raw) as PersistedSelection;
  } catch {
    return {};
  }
}

export function saveLastSelection(sel: PersistedSelection): void {
  try {
    localStorage.setItem(STORAGE_KEYS.LAST_SELECTION, JSON.stringify(sel));
  } catch {
    // Ignore
  }
}

export function loadGlobalAudioConfig(): GlobalAudioReactivityConfig {
  try {
    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const raw = localStorage.getItem(STORAGE_KEYS.AUDIO_REACTIVITY_GLOBAL);
    if (!raw) {
      return { ...DEFAULT_GLOBAL_AUDIO_CONFIG, reducedMotion: prefersReduced };
    }
    const parsed = JSON.parse(raw) as Partial<GlobalAudioReactivityConfig>;
    return {
      ...DEFAULT_GLOBAL_AUDIO_CONFIG,
      ...parsed,
      fftSize: parsed.fftSize === 4096 ? 4096 : 2048,
    };
  } catch {
    return { ...DEFAULT_GLOBAL_AUDIO_CONFIG };
  }
}

export function saveGlobalAudioConfig(cfg: GlobalAudioReactivityConfig): void {
  try {
    localStorage.setItem(STORAGE_KEYS.AUDIO_REACTIVITY_GLOBAL, JSON.stringify(cfg));
  } catch {
    // Ignore
  }
}

export function loadCustomAudioPresets(): AudioReactivityPreset[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.AUDIO_REACTIVITY_PRESETS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AudioReactivityPreset[]) : [];
  } catch {
    return [];
  }
}

export function saveCustomAudioPresets(presets: AudioReactivityPreset[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.AUDIO_REACTIVITY_PRESETS, JSON.stringify(presets));
  } catch {
    // Ignore
  }
}
