import { useMemo, useRef, useState } from 'react';
import {
  Copy,
  Download,
  Palette,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { AspectRatio, SongDocument, SongStatus } from '../../types/visuals';
import { ASPECT_RATIOS, SONG_MASTER_PALETTES } from '../../data/catalogs';
import { useModalA11y } from '../../hooks/useModalA11y';

interface SetlistModalProps {
  isOpen: boolean;
  songs: SongDocument[];
  activeSongId: string;
  onSelectSong: (songId: string) => void;
  onCreateSong: () => void;
  onDuplicateSong: (songId: string) => void;
  onDeleteSong: (songId: string) => void;
  onBackupSong: (song: SongDocument) => void;
  onImportSong: (file: File) => void;
  onUpdateSong: (songId: string, patch: Partial<SongDocument>) => void;
  onApplyPaletteToActiveScene: (palette: [string, string, string, string]) => void;
  onClose: () => void;
}

const TONE_LABELS = ['Luz A', 'Base B', 'Acento', 'Fondo'] as const;

export function SetlistModal({
  isOpen,
  songs,
  activeSongId,
  onSelectSong,
  onCreateSong,
  onDuplicateSong,
  onDeleteSong,
  onBackupSong,
  onImportSong,
  onUpdateSong,
  onApplyPaletteToActiveScene,
  onClose,
}: SetlistModalProps) {
  const [query, setQuery] = useState('');
  const importRef = useRef<HTMLInputElement | null>(null);
  const modalRef = useModalA11y(isOpen, onClose);

  const filteredSongs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return songs;
    return songs.filter(
      (s) => s.title.toLowerCase().includes(q) || s.artist.toLowerCase().includes(q),
    );
  }, [songs, query]);

  const activeSong = songs.find((s) => s.id === activeSongId) ?? songs[0];

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#070707]/85 p-3 sm:p-6 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cv-setlist-title"
        tabIndex={-1}
        onClick={(ev) => ev.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-[6px] border border-[#A80D12] bg-[#0D0D0F] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/12 bg-[#070707] px-4 py-3">
          <div>
            <span className="block text-[9px] font-semibold uppercase tracking-[0.18em] text-[#FF2A1A]">
              ARCHIVO · SETLIST
            </span>
            <h2 id="cv-setlist-title" className="text-base font-extrabold uppercase tracking-[-0.01em] text-[#F4F1EC]">
              Gestor de Canciones & Setlist
            </h2>
            <p className="text-[11px] text-[#A9A5A0]">
              Biblioteca persistente en IndexedDB · Backups .camavisual.json · Atajos Alt + ← / →
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar Gestor de Canciones"
            className="ds-btn-secondary rounded-[3px] p-1.5"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 grid-cols-1 overflow-y-auto md:grid-cols-12 min-h-0">
          {/* Left: Song list */}
          <div className="flex flex-col border-b border-white/12 bg-[#0A0A0C] p-3 md:col-span-5 md:border-r md:border-b-0">
            <div className="flex flex-wrap items-center gap-1.5 pb-2.5">
              <div className="relative flex-1 min-w-[140px]">
                <Search
                  className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#A9A5A0]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(ev) => setQuery(ev.target.value)}
                  placeholder="Buscar canción o artista..."
                  aria-label="Buscar canción o artista"
                  className="w-full rounded-[3px] border border-white/12 bg-[#151517] py-1.5 pr-2 pl-8 text-xs text-[#F4F1EC] placeholder:text-[#A9A5A0]/70"
                />
              </div>
              <button
                type="button"
                onClick={onCreateSong}
                className="ds-btn-primary inline-flex items-center gap-1 rounded-[3px] px-2.5 py-1.5 text-xs font-bold uppercase tracking-[0.06em]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Nueva Canción</span>
              </button>
              <button
                type="button"
                onClick={() => importRef.current?.click()}
                className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2.5 py-1.5 text-xs font-bold uppercase tracking-[0.06em]"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Importar</span>
              </button>
              <input
                ref={importRef}
                type="file"
                accept=".json,.camavisual.json,application/json"
                className="hidden"
                onChange={(ev) => {
                  const f = ev.target.files?.[0];
                  if (f) onImportSong(f);
                  ev.target.value = '';
                }}
              />
            </div>

            <div className="cv-scroll flex-1 space-y-1.5 overflow-y-auto pr-1">
              {filteredSongs.map((song, idx) => {
                const isSelected = song.id === activeSongId;
                return (
                  <div
                    key={song.id}
                    onClick={() => onSelectSong(song.id)}
                    className={`rounded-[4px] border p-2.5 cursor-pointer transition-colors ${
                      isSelected
                        ? 'border-[#A80D12] border-l-2 border-l-[#FF2A1A] bg-[#1C1C1F]'
                        : idx % 2 === 0
                          ? 'border-white/10 bg-[#151517] hover:border-white/25'
                          : 'border-white/10 bg-[#111113] hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-[#F4F1EC]">{song.title}</div>
                        <div className="truncate text-[11px] ds-tabular text-[#A9A5A0]">
                          {song.artist || 'Sin artista'} · {song.bpm} BPM · {song.aspectRatio}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-[2px] border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] ${
                          song.status === 'Lista para Directo'
                            ? 'border-[#50C878]/60 bg-[#50C878]/15 text-[#50C878]'
                            : 'border-white/12 bg-[#070707] text-[#A9A5A0]'
                        }`}
                      >
                        {song.status}
                      </span>
                    </div>

                    <div
                      className="mt-2 flex items-center justify-between gap-2"
                      onClick={(ev) => ev.stopPropagation()}
                    >
                      <div className="flex gap-1">
                        {song.palette.map((hex, i) => (
                          <span
                            key={i}
                            className="h-3 w-3 rounded-[2px] border border-white/20"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onDuplicateSong(song.id)}
                          className="ds-btn-secondary inline-flex items-center gap-1 rounded-[2px] px-2 py-0.5 text-[10px] font-bold uppercase"
                        >
                          <Copy className="h-2.5 w-2.5" aria-hidden="true" />
                          <span>Duplicar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onBackupSong(song)}
                          className="ds-btn-secondary inline-flex items-center gap-1 rounded-[2px] px-2 py-0.5 text-[10px] font-bold uppercase"
                        >
                          <Download className="h-2.5 w-2.5" aria-hidden="true" />
                          <span>Backup</span>
                        </button>
                        {songs.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeleteSong(song.id)}
                            aria-label={`Eliminar canción ${song.title}`}
                            className="ds-btn-secondary rounded-[2px] p-1 hover:border-[#FF4D4D] hover:text-[#FF4D4D]"
                          >
                            <Trash2 className="h-2.5 w-2.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Metadata & Master Palette */}
          <div className="cv-scroll space-y-4 overflow-y-auto p-4 md:col-span-7">
            {activeSong && (
              <>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block space-y-1">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A9A5A0]">
                      Título
                    </span>
                    <input
                      type="text"
                      value={activeSong.title}
                      onChange={(ev) => onUpdateSong(activeSong.id, { title: ev.target.value })}
                      className="w-full rounded-[3px] border border-white/12 bg-[#151517] px-2.5 py-1.5 text-xs text-[#F4F1EC]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A9A5A0]">
                      Artista / Proyecto
                    </span>
                    <input
                      type="text"
                      value={activeSong.artist}
                      placeholder="Sin artista"
                      onChange={(ev) => onUpdateSong(activeSong.id, { artist: ev.target.value })}
                      className="w-full rounded-[3px] border border-white/12 bg-[#151517] px-2.5 py-1.5 text-xs text-[#F4F1EC] placeholder:text-[#A9A5A0]/60"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <label className="block space-y-1">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A9A5A0]">
                      BPM
                    </span>
                    <input
                      type="number"
                      min={40}
                      max={240}
                      value={activeSong.bpm}
                      onChange={(ev) =>
                        onUpdateSong(activeSong.id, {
                          bpm: Math.max(40, Math.min(240, Number(ev.target.value) || 124)),
                        })
                      }
                      className="w-full rounded-[3px] border border-white/12 bg-[#151517] px-2.5 py-1.5 ds-tabular text-xs text-[#F4F1EC]"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A9A5A0]">
                      Formato / Aspect Ratio
                    </span>
                    <select
                      value={activeSong.aspectRatio}
                      onChange={(ev) =>
                        onUpdateSong(activeSong.id, { aspectRatio: ev.target.value as AspectRatio })
                      }
                      className="w-full rounded-[3px] border border-white/12 bg-[#151517] px-2 py-1.5 text-xs text-[#F4F1EC]"
                    >
                      {ASPECT_RATIOS.map((ar) => (
                        <option key={ar.id} value={ar.id}>
                          {ar.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A9A5A0]">
                      Estado
                    </span>
                    <select
                      value={activeSong.status}
                      onChange={(ev) =>
                        onUpdateSong(activeSong.id, { status: ev.target.value as SongStatus })
                      }
                      className="w-full rounded-[3px] border border-white/12 bg-[#151517] px-2 py-1.5 text-xs text-[#F4F1EC]"
                    >
                      <option value="Borrador">Borrador</option>
                      <option value="Lista para Directo">Lista para Directo</option>
                    </select>
                  </label>
                </div>

                {/* Paleta Maestra */}
                <div className="rounded-[4px] border border-white/12 bg-[#151517] p-3 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.08em] text-[#F4F1EC]">
                      <Palette className="h-3.5 w-3.5 text-[#FF2A1A]" aria-hidden="true" />
                      Paleta Maestra de la Canción (4 tonos)
                    </h3>
                    <button
                      type="button"
                      onClick={() => onApplyPaletteToActiveScene(activeSong.palette)}
                      className="ds-btn-primary rounded-[3px] px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.06em]"
                    >
                      Aplicar a escena activa
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {TONE_LABELS.map((toneLabel, idx) => (
                      <label
                        key={toneLabel}
                        className="flex items-center justify-between rounded-[3px] border border-white/12 bg-[#070707] px-2 py-1.5 text-[11px] text-[#A9A5A0]"
                      >
                        <span>{toneLabel}</span>
                        <input
                          type="color"
                          value={activeSong.palette[idx] ?? '#FF2A1A'}
                          onChange={(ev) => {
                            const next = [...activeSong.palette] as [string, string, string, string];
                            next[idx] = ev.target.value;
                            onUpdateSong(activeSong.id, { palette: next });
                          }}
                          className="h-5 w-7 cursor-pointer rounded-[2px] border-0 bg-transparent"
                        />
                      </label>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    {SONG_MASTER_PALETTES.map((preset) => (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() => onUpdateSong(activeSong.id, { palette: [...preset.colors] })}
                        className="flex items-center justify-between gap-2 rounded-[3px] border border-white/12 bg-[#0D0D0F] px-2.5 py-1.5 text-[11px] text-[#A9A5A0] hover:border-[#FF2A1A]/70 hover:text-[#F4F1EC]"
                      >
                        <span className="truncate">{preset.name}</span>
                        <span className="flex gap-0.5">
                          {preset.colors.map((c) => (
                            <span key={c} className="h-3 w-3 rounded-[2px]" style={{ backgroundColor: c }} />
                          ))}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Notes */}
                <label className="block space-y-1">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A9A5A0]">
                    Notas de directo / Estructura
                  </span>
                  <textarea
                    rows={3}
                    value={activeSong.notes}
                    onChange={(ev) => onUpdateSong(activeSong.id, { notes: ev.target.value })}
                    placeholder="Cues clave, transiciones, entradas de luz..."
                    className="w-full rounded-[3px] border border-white/12 bg-[#151517] p-2.5 text-xs text-[#F4F1EC] placeholder:text-[#A9A5A0]/60"
                  />
                </label>

                {/* Counters */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-[4px] border border-white/12 bg-[#070707] p-2.5 text-center">
                    <div className="ds-tabular text-base font-extrabold text-[#F4F1EC]">
                      {activeSong.show.scenes.length}
                    </div>
                    <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A9A5A0]">
                      Escenas
                    </div>
                  </div>
                  <div className="rounded-[4px] border border-white/12 bg-[#070707] p-2.5 text-center">
                    <div className="ds-tabular text-base font-extrabold text-[#F4F1EC]">
                      {activeSong.studio.clips.length}
                    </div>
                    <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A9A5A0]">
                      Clips Estudio
                    </div>
                  </div>
                  <div className="rounded-[4px] border border-white/12 bg-[#070707] p-2.5 text-center">
                    <div className="ds-tabular text-base font-extrabold text-[#F4F1EC]">
                      {activeSong.mediaRefs.length}
                    </div>
                    <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A9A5A0]">
                      Medios guardados
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
