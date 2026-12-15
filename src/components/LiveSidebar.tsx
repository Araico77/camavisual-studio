import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Film,
  Palette,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Scene, TransitionType } from '../types/visuals';
import { SCENE_TRANSITIONS } from '../data/catalogs';

interface LiveSidebarProps {
  scenes: Scene[];
  editingSceneId: string;
  liveSceneId: string;
  globalTransitionSec: number;
  onGlobalTransitionSecChange: (sec: number) => void;
  autoPlay: boolean;
  onToggleAutoPlay: () => void;
  demo2Loading: boolean;
  onLoadDemo2: () => void;
  onAddScene: () => void;
  onSelectEditScene: (sceneId: string) => void;
  onLaunchSceneToLive: (sceneId: string) => void;
  onToggleSceneAudio: (sceneId: string) => void;
  onExportScene: (sceneId: string) => void;
  onMoveScene: (sceneId: string, dir: -1 | 1) => void;
  onDuplicateScene: (sceneId: string) => void;
  onDeleteScene: (sceneId: string) => void;
  onUpdateScene: (sceneId: string, patch: Partial<Scene>) => void;
  onDropLayerOnScene: (layerId: string, targetSceneId: string) => void;
}

export function LiveSidebar({
  scenes,
  editingSceneId,
  liveSceneId,
  globalTransitionSec,
  onGlobalTransitionSecChange,
  autoPlay,
  onToggleAutoPlay,
  demo2Loading,
  onLoadDemo2,
  onAddScene,
  onSelectEditScene,
  onLaunchSceneToLive,
  onToggleSceneAudio,
  onExportScene,
  onMoveScene,
  onDuplicateScene,
  onDeleteScene,
  onUpdateScene,
  onDropLayerOnScene,
}: LiveSidebarProps) {
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [dragOverSceneId, setDragOverSceneId] = useState<string | null>(null);

  const editingScene = scenes.find((s) => s.id === editingSceneId) ?? scenes[0];

  const startRename = (scene: Scene) => {
    setRenamingId(scene.id);
    setRenameDraft(scene.name);
  };

  const commitRename = () => {
    if (renamingId && renameDraft.trim()) {
      onUpdateScene(renamingId, { name: renameDraft.trim() });
    }
    setRenamingId(null);
  };

  return (
    <aside
      aria-label="Playlist de escenas y ajustes de escena"
      className="flex h-full flex-col overflow-hidden border-r border-white/12 bg-[#0D0D0F]"
    >
      {/* Playlist Header */}
      <div className="shrink-0 border-b border-white/12 p-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="block text-[9px] font-semibold uppercase tracking-[0.18em] text-[#FF2A1A]">
              SECUENCIA · SEÑAL
            </span>
            <h2 className="text-xs font-extrabold uppercase tracking-[0.1em] text-[#F4F1EC]">
              PLAYLIST ({scenes.length})
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={demo2Loading}
              onClick={onLoadDemo2}
              className="rounded-[3px] border border-[#A80D12] bg-[#5E0B10]/70 px-2 py-1 text-[11px] font-bold uppercase tracking-[0.06em] text-[#F4F1EC] hover:border-[#FF2A1A] hover:bg-[#A80D12] disabled:opacity-40 transition-colors"
            >
              {demo2Loading ? 'Cargando...' : 'Demo2 (60)'}
            </button>
            <button
              type="button"
              onClick={onAddScene}
              className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2 py-1 text-[11px] font-bold uppercase tracking-[0.06em]"
            >
              <Plus className="h-3 w-3 text-[#FF2A1A]" aria-hidden="true" />
              <span>Scene</span>
            </button>
          </div>
        </div>

        {/* Crossfade Global + Auto: Play */}
        <div className="mt-3 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <label
              htmlFor="cv-global-xfade"
              className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#A9A5A0]"
            >
              Crossfade Global
            </label>
            <div className="flex items-center gap-2">
              <span className="ds-tabular text-[#F4F1EC]">{globalTransitionSec.toFixed(1)}s</span>
              <button
                type="button"
                aria-pressed={autoPlay}
                onClick={onToggleAutoPlay}
                className={`rounded-[3px] border px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.06em] transition-colors ${
                  autoPlay
                    ? 'border-[#50C878] bg-[#50C878]/20 text-[#F4F1EC]'
                    : 'border-white/15 bg-[#151517] text-[#A9A5A0] hover:border-[#50C878]/60 hover:text-[#F4F1EC]'
                }`}
              >
                Auto: {autoPlay ? 'ON' : 'Play'}
              </button>
            </div>
          </div>
          <input
            id="cv-global-xfade"
            type="range"
            min={0}
            max={6}
            step={0.1}
            value={globalTransitionSec}
            onChange={(ev) => onGlobalTransitionSecChange(Number(ev.target.value))}
            className="cv-slider w-full"
          />
        </div>
      </div>

      {/* Scrollable Scene List with subtle alternating rows */}
      <div className="cv-scroll flex-1 space-y-1.5 overflow-y-auto p-2.5 min-h-[160px]">
        {scenes.map((scene, idx) => {
          const isEdit = scene.id === editingSceneId;
          const isLive = scene.id === liveSceneId;
          const isDropTarget = dragOverSceneId === scene.id;

          return (
            <div
              key={scene.id}
              onClick={() => onSelectEditScene(scene.id)}
              onDragOver={(ev) => {
                if (ev.dataTransfer.types.includes('application/x-camavisual-layer')) {
                  ev.preventDefault();
                  setDragOverSceneId(scene.id);
                }
              }}
              onDragLeave={() => setDragOverSceneId(null)}
              onDrop={(ev) => {
                const layerId = ev.dataTransfer.getData('application/x-camavisual-layer');
                setDragOverSceneId(null);
                if (layerId) {
                  ev.preventDefault();
                  onDropLayerOnScene(layerId, scene.id);
                }
              }}
              className={`group rounded-[4px] border p-2.5 transition-colors cursor-pointer ${
                isDropTarget
                  ? 'border-[#FF2A1A] bg-[#5E0B10]/50'
                  : isEdit
                    ? 'border-[#A80D12] border-l-2 border-l-[#FF2A1A] bg-[#1C1C1F]'
                    : idx % 2 === 0
                      ? 'border-white/10 bg-[#151517] hover:border-white/25 hover:bg-[#1C1C1F]'
                      : 'border-white/10 bg-[#111113] hover:border-white/25 hover:bg-[#1C1C1F]'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] border border-white/12 bg-[#070707] ds-tabular text-[10px] text-[#A9A5A0]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  {renamingId === scene.id ? (
                    <input
                      type="text"
                      value={renameDraft}
                      autoFocus
                      onClick={(ev) => ev.stopPropagation()}
                      onChange={(ev) => setRenameDraft(ev.target.value)}
                      onBlur={commitRename}
                      onKeyDown={(ev) => {
                        if (ev.key === 'Enter') commitRename();
                        if (ev.key === 'Escape') setRenamingId(null);
                      }}
                      className="w-full rounded-[3px] border border-[#FF2A1A] bg-[#070707] px-1.5 py-0.5 text-xs text-[#F4F1EC]"
                    />
                  ) : (
                    <span
                      onDoubleClick={(ev) => {
                        ev.stopPropagation();
                        startRename(scene);
                      }}
                      title={`${scene.name} (doble clic para renombrar)`}
                      className="truncate text-xs font-bold tracking-[-0.01em] text-[#F4F1EC]"
                    >
                      {scene.name}
                    </span>
                  )}
                </div>

                {/* Scene Actions */}
                <div
                  className="flex shrink-0 items-center gap-0.5"
                  onClick={(ev) => ev.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => onLaunchSceneToLive(scene.id)}
                    aria-label={`Lanzar ${scene.name} a Directo`}
                    title="Lanzar a Directo"
                    className="rounded-[2px] p-1 text-[#FF2A1A] hover:bg-[#5E0B10] hover:text-white transition-colors"
                  >
                    <Play className="h-3 w-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleSceneAudio(scene.id)}
                    aria-label={`Alternar audio en ${scene.name}`}
                    title={scene.audioEnabled ? 'Audio activo' : 'Audio silenciado'}
                    className={`rounded-[2px] p-1 transition-colors ${
                      scene.audioEnabled
                        ? 'text-[#F4F1EC] hover:bg-white/10'
                        : 'text-[#A9A5A0]/50 hover:bg-white/10'
                    }`}
                  >
                    {scene.audioEnabled ? (
                      <Volume2 className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <VolumeX className="h-3 w-3" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onExportScene(scene.id)}
                    aria-label={`Exportar 1080p ${scene.name}`}
                    title="Exportar 1080p"
                    className="rounded-[2px] p-1 text-[#A9A5A0] hover:bg-white/10 hover:text-[#F4F1EC] transition-colors"
                  >
                    <Film className="h-3 w-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => onMoveScene(scene.id, -1)}
                    aria-label="Subir escena"
                    title="Subir"
                    className="rounded-[2px] p-1 text-[#A9A5A0] hover:bg-white/10 hover:text-[#F4F1EC] disabled:opacity-25 transition-colors"
                  >
                    <ArrowUp className="h-3 w-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === scenes.length - 1}
                    onClick={() => onMoveScene(scene.id, 1)}
                    aria-label="Bajar escena"
                    title="Bajar"
                    className="rounded-[2px] p-1 text-[#A9A5A0] hover:bg-white/10 hover:text-[#F4F1EC] disabled:opacity-25 transition-colors"
                  >
                    <ArrowDown className="h-3 w-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicateScene(scene.id)}
                    aria-label={`Duplicar ${scene.name}`}
                    title="Duplicar"
                    className="rounded-[2px] p-1 text-[#A9A5A0] hover:bg-white/10 hover:text-[#F4F1EC] transition-colors"
                  >
                    <Copy className="h-3 w-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={scenes.length <= 1}
                    onClick={() => onDeleteScene(scene.id)}
                    aria-label={`Eliminar ${scene.name}`}
                    title="Eliminar"
                    className="rounded-[2px] p-1 text-[#A9A5A0] hover:bg-[#5E0B10] hover:text-[#FF4D4D] disabled:opacity-25 transition-colors"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-[#A9A5A0]">
                <span className="ds-tabular">{scene.layers.length} layer(s)</span>
                {isEdit && (
                  <span className="rounded-[2px] border border-white/20 bg-[#070707] px-1.5 py-0.2 text-[10px] font-bold uppercase tracking-[0.1em] text-[#F4F1EC]">
                    EDIT
                  </span>
                )}
                {isLive && (
                  <span className="inline-flex items-center gap-1 rounded-[2px] bg-[#A80D12] border border-[#FF2A1A] px-1.5 py-0.2 text-[10px] font-bold uppercase tracking-[0.1em] text-white">
                    <span className="ds-signal-dot h-1 w-1 rounded-full bg-white" />
                    LIVE
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Docked Controls */}
      {editingScene && (
        <div className="cv-scroll max-h-[48%] shrink-0 space-y-4 overflow-y-auto border-t border-white/12 bg-[#0A0A0C] p-3">
          {/* Fondo de Escena */}
          <section aria-labelledby="cv-bg-heading" className="space-y-2">
            <h3
              id="cv-bg-heading"
              className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#F4F1EC]"
            >
              <Palette className="h-3.5 w-3.5 text-[#FF2A1A]" aria-hidden="true" />
              Fondo de Escena
            </h3>
            <div className="grid grid-cols-3 gap-1">
              {(['solid', 'linear', 'radial'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={editingScene.background.mode === m}
                  onClick={() =>
                    onUpdateScene(editingScene.id, {
                      background: { ...editingScene.background, mode: m },
                    })
                  }
                  className={`rounded-[3px] border py-1 text-[11px] font-bold uppercase tracking-[0.06em] transition-colors ${
                    editingScene.background.mode === m
                      ? 'border-[#FF2A1A] bg-[#A80D12] text-white'
                      : 'border-white/12 bg-[#151517] text-[#A9A5A0] hover:bg-[#1C1C1F] hover:text-[#F4F1EC]'
                  }`}
                >
                  {m === 'solid' ? 'Solid' : m === 'linear' ? 'Linear' : 'Radial'}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center justify-between rounded-[3px] border border-white/12 bg-[#151517] px-2 py-1 text-[11px] text-[#A9A5A0]">
                <span>Color 1</span>
                <input
                  type="color"
                  value={editingScene.background.color1}
                  onChange={(ev) =>
                    onUpdateScene(editingScene.id, {
                      background: { ...editingScene.background, color1: ev.target.value },
                    })
                  }
                  className="h-4 w-7 cursor-pointer rounded-[2px] border-0 bg-transparent"
                />
              </label>
              <label className="flex items-center justify-between rounded-[3px] border border-white/12 bg-[#151517] px-2 py-1 text-[11px] text-[#A9A5A0]">
                <span>Color 2</span>
                <input
                  type="color"
                  value={editingScene.background.color2}
                  onChange={(ev) =>
                    onUpdateScene(editingScene.id, {
                      background: { ...editingScene.background, color2: ev.target.value },
                    })
                  }
                  className="h-4 w-7 cursor-pointer rounded-[2px] border-0 bg-transparent"
                />
              </label>
            </div>
          </section>

          {/* Impacto Global */}
          <section aria-labelledby="cv-impact-heading" className="space-y-2 border-t border-white/12 pt-3">
            <h3
              id="cv-impact-heading"
              className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#F4F1EC]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#FF2A1A]" aria-hidden="true" />
              Impacto Global
            </h3>
            {(
              [
                ['bloom', 'Bloom (Resplandor)'],
                ['flash', 'Flash (Destello Beat)'],
                ['punch', 'Punch (Golpe Zoom)'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="block space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#A9A5A0]">{label}</span>
                  <span className="ds-tabular text-[#F4F1EC]">
                    {Math.round(editingScene.impact[key] * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={editingScene.impact[key]}
                  onChange={(ev) =>
                    onUpdateScene(editingScene.id, {
                      impact: { ...editingScene.impact, [key]: Number(ev.target.value) },
                    })
                  }
                  className="cv-slider w-full"
                />
              </label>
            ))}
          </section>

          {/* Active Cue Settings */}
          <section aria-labelledby="cv-cue-heading" className="space-y-2 border-t border-white/12 pt-3">
            <h3
              id="cv-cue-heading"
              className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#F4F1EC]"
            >
              Active Cue Settings
            </h3>

            <label className="block space-y-1">
              <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#A9A5A0]">
                Nombre de escena
              </span>
              <input
                type="text"
                value={editingScene.name}
                onChange={(ev) => onUpdateScene(editingScene.id, { name: ev.target.value })}
                className="w-full rounded-[3px] border border-white/12 bg-[#151517] px-2 py-1 text-xs text-[#F4F1EC]"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={editingScene.audioEnabled}
                onClick={() => onToggleSceneAudio(editingScene.id)}
                className={`rounded-[3px] border px-2 py-1 text-[11px] font-bold uppercase tracking-[0.06em] transition-colors ${
                  editingScene.audioEnabled
                    ? 'border-[#50C878] bg-[#50C878]/15 text-[#F4F1EC]'
                    : 'border-white/12 bg-[#151517] text-[#A9A5A0]'
                }`}
              >
                Audio: {editingScene.audioEnabled ? 'ON' : 'OFF'}
              </button>

              <label className="flex items-center justify-between gap-1 rounded-[3px] border border-white/12 bg-[#151517] px-2 py-1 text-[11px] text-[#A9A5A0]">
                <span>Auto (s)</span>
                <input
                  type="number"
                  min={0}
                  max={300}
                  step={1}
                  value={editingScene.autoAdvanceSec}
                  onChange={(ev) =>
                    onUpdateScene(editingScene.id, {
                      autoAdvanceSec: Math.max(0, Number(ev.target.value) || 0),
                    })
                  }
                  className="w-11 bg-transparent text-right ds-tabular text-[#F4F1EC]"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1">
                <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#A9A5A0]">
                  Transición (s)
                </span>
                <input
                  type="number"
                  min={0}
                  max={10}
                  step={0.1}
                  value={editingScene.transitionSec}
                  onChange={(ev) =>
                    onUpdateScene(editingScene.id, {
                      transitionSec: Math.max(0, Number(ev.target.value) || 0),
                    })
                  }
                  className="w-full rounded-[3px] border border-white/12 bg-[#151517] px-2 py-1 ds-tabular text-xs text-[#F4F1EC]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#A9A5A0]">
                  Estilo
                </span>
                <select
                  value={editingScene.transitionType}
                  onChange={(ev) =>
                    onUpdateScene(editingScene.id, {
                      transitionType: ev.target.value as TransitionType,
                    })
                  }
                  className="w-full rounded-[3px] border border-white/12 bg-[#151517] px-1.5 py-1 text-xs text-[#F4F1EC]"
                >
                  {SCENE_TRANSITIONS.map((tr) => (
                    <option key={tr.id} value={tr.id}>
                      {tr.liveLabel}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>
        </div>
      )}
    </aside>
  );
}
