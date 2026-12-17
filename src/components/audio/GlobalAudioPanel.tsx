import { useRef } from 'react';
import {
  Activity,
  AlertTriangle,
  Cable,
  Film,
  Mic,
  MonitorSpeaker,
  Music,
  Pause,
  Play,
  Power,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type { AudioMetrics } from '../../types/visuals';
import type {
  AudioCurveType,
  AudioInputDeviceInfo,
  GlobalAudioReactivityConfig,
} from '../../types/audioReactivity';
import { AUDIO_CURVE_OPTIONS } from '../../data/audioReactivityPresets';
import { AudioVisualizerCanvas } from './AudioVisualizerCanvas';

interface GlobalAudioPanelProps {
  audioRef: React.MutableRefObject<AudioMetrics>;
  audioSource: AudioMetrics['source'];
  audioBlocked: boolean;
  audioError: string | null;
  audioDevices: AudioInputDeviceInfo[];
  globalConfig: GlobalAudioReactivityConfig;
  onUpdateGlobalConfig: (patch: Partial<GlobalAudioReactivityConfig>) => void;
  onRefreshDevices: () => void;
  onResumeAudio: () => void;
  onResetAnalysis: () => void;
  onTriggerManualEnvelope: () => void;
  onToggleDemoBeat: () => void;
  onToggleMic: (deviceId?: string, asLineIn?: boolean) => void;
  onToggleSystemAudio: () => void;
  onConnectVideoAudio: () => void;
  onUploadAudio: (file: File) => void;
  bpm: number;
  onBpmChange: (bpm: number) => void;
  onTapTempo: () => void;
  audioReactivity: number;
  onAudioReactivityChange: (v: number) => void;
  audioSmooth: number;
  onAudioSmoothChange: (v: number) => void;
  masterOpacity: number;
  onMasterOpacityChange: (v: number) => void;
  blackout: boolean;
  onToggleBlackout: () => void;
  globalTransitionSec: number;
  onGlobalTransitionSecChange: (sec: number) => void;
  activeReactiveLayerCount: number;
}

export function GlobalAudioPanel({
  audioRef,
  audioSource,
  audioBlocked,
  audioError,
  audioDevices,
  globalConfig,
  onUpdateGlobalConfig,
  onRefreshDevices,
  onResumeAudio,
  onResetAnalysis,
  onTriggerManualEnvelope,
  onToggleDemoBeat,
  onToggleMic,
  onToggleSystemAudio,
  onConnectVideoAudio,
  onUploadAudio,
  bpm,
  onBpmChange,
  onTapTempo,
  audioSmooth,
  onAudioSmoothChange,
  masterOpacity,
  onMasterOpacityChange,
  blackout,
  onToggleBlackout,
  globalTransitionSec,
  onGlobalTransitionSecChange,
  activeReactiveLayerCount,
}: GlobalAudioPanelProps) {
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const metrics = audioRef.current;

  const statusText = audioBlocked
    ? 'Bloqueado por navegador'
    : globalConfig.paused
      ? 'Análisis pausado'
      : audioSource === 'none'
        ? 'Sin entrada de audio'
        : `Analizando (${audioSource.toUpperCase()}) · FFT ${globalConfig.fftSize}`;

  return (
    <div className="cv-scroll flex-1 overflow-y-auto p-2.5 space-y-2.5">
      {/* Master Audio Reactivity Switch + Status + Clipping */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-[#FF2A1A]/50 bg-[#151517] px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            role="switch"
            aria-checked={globalConfig.masterEnabled}
            onClick={() =>
              onUpdateGlobalConfig({ masterEnabled: !globalConfig.masterEnabled })
            }
            className={`inline-flex items-center gap-1.5 rounded-[3px] border px-2.5 py-1 text-xs font-extrabold uppercase tracking-[0.08em] transition-colors ${
              globalConfig.masterEnabled
                ? 'border-[#50C878] bg-[#50C878]/20 text-white'
                : 'border-[#FF4D4D]/60 bg-[#5E0B10]/70 text-[#F4F1EC]'
            }`}
          >
            <Power className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Audio Reactivity: {globalConfig.masterEnabled ? 'ON' : 'OFF'}</span>
          </button>

          <span className="inline-flex items-center gap-1 rounded-[2px] border border-white/12 bg-[#070707] px-2 py-0.5 text-[10px] font-bold uppercase text-[#A9A5A0]">
            <Activity className="h-3 w-3 text-[#FF2A1A]" />
            {statusText}
          </span>

          <span className="rounded-[2px] border border-white/12 bg-[#0D0D0F] px-2 py-0.5 text-[10px] font-bold ds-tabular text-[#F4F1EC]">
            Capas reactivas: {activeReactiveLayerCount}
          </span>

          {metrics.clipping && (
            <span className="inline-flex items-center gap-1 rounded-[2px] border border-[#FF4D4D] bg-[#A80D12] px-2 py-0.5 text-[10px] font-extrabold uppercase text-white">
              <AlertTriangle className="h-3 w-3" /> CLIPPING
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {audioBlocked && (
            <button
              type="button"
              onClick={onResumeAudio}
              className="ds-btn-primary rounded-[3px] px-2.5 py-1 text-[10px] font-extrabold uppercase"
            >
              Activar audio del navegador
            </button>
          )}
          <button
            type="button"
            aria-pressed={globalConfig.paused}
            onClick={() => onUpdateGlobalConfig({ paused: !globalConfig.paused })}
            title="Pausar o reanudar análisis de audio"
            className={`inline-flex items-center gap-1 rounded-[3px] border px-2 py-1 text-[10px] font-bold uppercase ${
              globalConfig.paused
                ? 'border-[#FFB020] bg-[#FFB020]/15 text-[#FFB020]'
                : 'border-white/12 bg-[#0D0D0F] text-[#F4F1EC] hover:border-[#FF2A1A]'
            }`}
          >
            {globalConfig.paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
            {globalConfig.paused ? 'Reanudar' : 'Pausar'}
          </button>
          <button
            type="button"
            onClick={onResetAnalysis}
            title="Reiniciar medidores y estimador BPM"
            className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2 py-1 text-[10px] font-bold uppercase"
          >
            <RotateCcw className="h-3 w-3" /> Reiniciar
          </button>
          <button
            type="button"
            onClick={onTriggerManualEnvelope}
            title="Disparar Envelope Manual hacia las capas configuradas"
            className="ds-btn-secondary inline-flex items-center gap-1 rounded-[3px] px-2 py-1 text-[10px] font-bold uppercase text-[#FFB020]"
          >
            <Sparkles className="h-3 w-3" /> Disparo Env
          </button>
        </div>
      </div>

      {audioError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-[3px] border border-[#FF4D4D]/60 bg-[#5E0B10]/50 px-3 py-1.5 text-xs text-[#F4F1EC]"
        >
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#FF4D4D]" />
          <span>{audioError}</span>
        </div>
      )}

      {/* 3-Column Pro Audio Console */}
      <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-12">
        {/* Column 1: Audio Inputs + Device Picker + Visualizer (5 cols) */}
        <div className="rounded-[4px] border border-white/12 bg-[#151517] p-2.5 space-y-2 lg:col-span-5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#FF2A1A]">
              ENTRADAS Y VISUALIZADOR (7 BANDAS)
            </span>
            <select
              aria-label="Tamaño FFT"
              value={globalConfig.fftSize}
              onChange={(ev) =>
                onUpdateGlobalConfig({ fftSize: Number(ev.target.value) as 2048 | 4096 })
              }
              className="rounded-[2px] border border-white/12 bg-[#070707] px-1.5 py-0.5 text-[10px] ds-tabular text-[#F4F1EC]"
            >
              <option value={2048}>FFT 2048</option>
              <option value={4096}>FFT 4096</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              aria-pressed={audioSource === 'demo'}
              onClick={onToggleDemoBeat}
              className={`inline-flex items-center gap-1 rounded-[3px] border px-2 py-1 text-[11px] font-bold ${
                audioSource === 'demo'
                  ? 'border-[#50C878] bg-[#50C878]/20 text-white'
                  : 'border-white/12 bg-[#0D0D0F] text-[#F4F1EC] hover:border-[#FF2A1A]'
              }`}
            >
              <Play className="h-3 w-3 text-[#FF2A1A]" /> Demo Beat
            </button>
            <button
              type="button"
              aria-pressed={audioSource === 'mic'}
              onClick={() => onToggleMic(globalConfig.deviceId || undefined, false)}
              className={`inline-flex items-center gap-1 rounded-[3px] border px-2 py-1 text-[11px] font-bold ${
                audioSource === 'mic'
                  ? 'border-[#50C878] bg-[#50C878]/20 text-white'
                  : 'border-white/12 bg-[#0D0D0F] text-[#F4F1EC] hover:border-[#FF2A1A]'
              }`}
            >
              <Mic className="h-3 w-3" /> Micrófono
            </button>
            <button
              type="button"
              aria-pressed={audioSource === 'line'}
              onClick={() => onToggleMic(globalConfig.deviceId || undefined, true)}
              title="Entrada de línea sin cancelación de eco"
              className={`inline-flex items-center gap-1 rounded-[3px] border px-2 py-1 text-[11px] font-bold ${
                audioSource === 'line'
                  ? 'border-[#50C878] bg-[#50C878]/20 text-white'
                  : 'border-white/12 bg-[#0D0D0F] text-[#F4F1EC] hover:border-[#FF2A1A]'
              }`}
            >
              <Cable className="h-3 w-3" /> Línea
            </button>
            <button
              type="button"
              aria-pressed={audioSource === 'system'}
              onClick={onToggleSystemAudio}
              title="Capturar audio de pestaña o sistema compartido"
              className={`inline-flex items-center gap-1 rounded-[3px] border px-2 py-1 text-[11px] font-bold ${
                audioSource === 'system'
                  ? 'border-[#50C878] bg-[#50C878]/20 text-white'
                  : 'border-white/12 bg-[#0D0D0F] text-[#F4F1EC] hover:border-[#FF2A1A]'
              }`}
            >
              <MonitorSpeaker className="h-3 w-3" /> Sistema / Pestaña
            </button>
            <button
              type="button"
              onClick={() => audioInputRef.current?.click()}
              className={`inline-flex items-center gap-1 rounded-[3px] border px-2 py-1 text-[11px] font-bold ${
                audioSource === 'file'
                  ? 'border-[#50C878] bg-[#50C878]/20 text-white'
                  : 'border-white/12 bg-[#0D0D0F] text-[#F4F1EC] hover:border-[#FF2A1A]'
              }`}
            >
              <Music className="h-3 w-3" /> Archivo
            </button>
            <button
              type="button"
              aria-pressed={audioSource === 'video'}
              onClick={onConnectVideoAudio}
              title="Analizar el audio del vídeo activo en escena"
              className={`inline-flex items-center gap-1 rounded-[3px] border px-2 py-1 text-[11px] font-bold ${
                audioSource === 'video'
                  ? 'border-[#50C878] bg-[#50C878]/20 text-white'
                  : 'border-white/12 bg-[#0D0D0F] text-[#F4F1EC] hover:border-[#FF2A1A]'
              }`}
            >
              <Film className="h-3 w-3" /> Audio Vídeo
            </button>
            <input
              ref={audioInputRef}
              type="file"
              accept="audio/*,.mp3,.wav,.ogg"
              className="hidden"
              onChange={(ev) => {
                const f = ev.target.files?.[0];
                if (f) onUploadAudio(f);
                ev.target.value = '';
              }}
            />
          </div>

          {/* Device selector */}
          <div className="flex items-center gap-1.5">
            <select
              aria-label="Dispositivo de entrada de audio"
              value={globalConfig.deviceId}
              onFocus={onRefreshDevices}
              onChange={(ev) => {
                const nextId = ev.target.value;
                onUpdateGlobalConfig({ deviceId: nextId });
                if (audioSource === 'mic' || audioSource === 'line') {
                  onToggleMic(nextId || undefined, audioSource === 'line');
                }
              }}
              className="flex-1 rounded-[3px] border border-white/12 bg-[#070707] px-2 py-1 text-[11px] text-[#F4F1EC]"
            >
              <option value="">Dispositivo de audio predeterminado</option>
              {audioDevices.map((d) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={onRefreshDevices}
              className="ds-btn-secondary rounded-[3px] px-2 py-1 text-[10px] font-bold uppercase"
            >
              Detectar
            </button>
          </div>

          <AudioVisualizerCanvas
            audioRef={audioRef}
            bpm={bpm}
            paused={globalConfig.paused}
            height={86}
          />
        </div>

        {/* Column 2: Signal Conditioning + BPM + Macro (4 cols) */}
        <div className="rounded-[4px] border border-white/12 bg-[#151517] p-2.5 space-y-2 lg:col-span-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#A9A5A0]">
              DINÁMICA GLOBAL Y TEMPO
            </span>
            <label className="inline-flex items-center gap-1 text-[10px] font-bold text-[#A9A5A0]">
              <input
                type="checkbox"
                checked={globalConfig.normalize}
                onChange={(ev) => onUpdateGlobalConfig({ normalize: ev.target.checked })}
                className="accent-[#FF2A1A]"
              />
              Normalizar
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase text-[#A9A5A0]">BPM</span>
            <input
              type="number"
              aria-label="BPM manual"
              min={40}
              max={240}
              value={bpm}
              onChange={(ev) =>
                onBpmChange(Math.max(40, Math.min(240, Number(ev.target.value) || 124)))
              }
              className="w-14 rounded-[3px] border border-white/12 bg-[#070707] px-1.5 py-0.5 text-center ds-tabular text-xs text-[#F4F1EC]"
            />
            <button
              type="button"
              onClick={onTapTempo}
              className="ds-btn-secondary rounded-[3px] px-2 py-0.5 text-[10px] font-bold uppercase"
            >
              TAP
            </button>
            <label className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#A9A5A0]">
              <input
                type="checkbox"
                checked={globalConfig.autoBpm}
                onChange={(ev) => onUpdateGlobalConfig({ autoBpm: ev.target.checked })}
                className="accent-[#FF2A1A]"
              />
              Auto BPM ({metrics.detectedBpm ?? bpm})
            </label>
          </div>

          <div className="grid grid-cols-2 gap-x-2.5 gap-y-1.5 text-[10px]">
            <label className="space-y-0.5">
              <div className="flex justify-between">
                <span className="text-[#A9A5A0]">Sensibilidad</span>
                <span className="ds-tabular text-[#F4F1EC]">{globalConfig.globalSensitivity.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min={0.2}
                max={3}
                step={0.05}
                value={globalConfig.globalSensitivity}
                onChange={(ev) =>
                  onUpdateGlobalConfig({ globalSensitivity: Number(ev.target.value) })
                }
                className="cv-slider w-full"
              />
            </label>

            <label className="space-y-0.5">
              <div className="flex justify-between">
                <span className="text-[#A9A5A0]">Intensidad global</span>
                <span className="ds-tabular text-[#F4F1EC]">{Math.round(globalConfig.globalIntensity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={globalConfig.globalIntensity}
                onChange={(ev) =>
                  onUpdateGlobalConfig({ globalIntensity: Number(ev.target.value) })
                }
                className="cv-slider w-full"
              />
            </label>

            <label className="space-y-0.5">
              <div className="flex justify-between">
                <span className="text-[#A9A5A0]">Ganancia / Umbral</span>
                <span className="ds-tabular text-[#F4F1EC]">{globalConfig.gain.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min={0.2}
                max={3}
                step={0.05}
                value={globalConfig.gain}
                onChange={(ev) => onUpdateGlobalConfig({ gain: Number(ev.target.value) })}
                className="cv-slider w-full"
              />
            </label>

            <label className="space-y-0.5">
              <div className="flex justify-between">
                <span className="text-[#A9A5A0]">Ruido de fondo</span>
                <span className="ds-tabular text-[#F4F1EC]">{Math.round(globalConfig.noiseFloor * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={0.25}
                step={0.01}
                value={globalConfig.noiseFloor}
                onChange={(ev) => onUpdateGlobalConfig({ noiseFloor: Number(ev.target.value) })}
                className="cv-slider w-full"
              />
            </label>

            <label className="space-y-0.5">
              <div className="flex justify-between">
                <span className="text-[#A9A5A0]">Attack / Release</span>
                <span className="ds-tabular text-[#F4F1EC]">{Math.round(globalConfig.attack * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.05}
                max={1}
                step={0.01}
                value={globalConfig.attack}
                onChange={(ev) => onUpdateGlobalConfig({ attack: Number(ev.target.value) })}
                className="cv-slider w-full"
              />
            </label>

            <label className="space-y-0.5">
              <div className="flex justify-between">
                <span className="text-[#A9A5A0]">Suavizado FFT</span>
                <span className="ds-tabular text-[#F4F1EC]">{Math.round(audioSmooth * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={0.95}
                step={0.01}
                value={audioSmooth}
                onChange={(ev) => onAudioSmoothChange(Number(ev.target.value))}
                className="cv-slider w-full"
              />
            </label>

            <label className="space-y-0.5">
              <span className="text-[#A9A5A0]">Curva global</span>
              <select
                value={globalConfig.curve}
                onChange={(ev) =>
                  onUpdateGlobalConfig({ curve: ev.target.value as AudioCurveType })
                }
                className="w-full rounded-[2px] border border-white/12 bg-[#070707] px-1.5 py-0.5 text-[10px] text-[#F4F1EC]"
              >
                {AUDIO_CURVE_OPTIONS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-0.5">
              <div className="flex justify-between">
                <span className="text-[#FFB020]">Macro Usuario</span>
                <span className="ds-tabular text-[#F4F1EC]">{Math.round(globalConfig.macroValue * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={globalConfig.macroValue}
                onChange={(ev) => onUpdateGlobalConfig({ macroValue: Number(ev.target.value) })}
                className="cv-slider w-full"
              />
            </label>
          </div>
        </div>

        {/* Column 3: Master Mixer + Accessibility Safety Limits (3 cols) */}
        <div className="rounded-[4px] border border-white/12 bg-[#151517] p-2.5 space-y-2 lg:col-span-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#A9A5A0]">
              <Volume2 className="h-3 w-3 text-[#FF2A1A]" /> MASTER Y SEGURIDAD
            </span>
            <button
              type="button"
              aria-pressed={blackout}
              onClick={onToggleBlackout}
              className={`rounded-[3px] border px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                blackout
                  ? 'border-[#FF2A1A] bg-[#A80D12] text-white'
                  : 'border-white/15 bg-[#0D0D0F] text-[#F4F1EC] hover:border-[#FF2A1A]'
              }`}
            >
              BLACKOUT
            </button>
          </div>

          <div className="space-y-1.5 text-[10px]">
            <label className="block space-y-0.5">
              <div className="flex justify-between">
                <span className="text-[#A9A5A0]">Opacidad Master</span>
                <span className="ds-tabular text-[#F4F1EC]">{Math.round(masterOpacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={masterOpacity}
                onChange={(ev) => onMasterOpacityChange(Number(ev.target.value))}
                className="cv-slider w-full"
              />
            </label>

            <label className="block space-y-0.5">
              <div className="flex justify-between">
                <span className="text-[#A9A5A0]">Crossfade Global</span>
                <span className="ds-tabular text-[#F4F1EC]">{globalTransitionSec.toFixed(1)}s</span>
              </div>
              <input
                type="range"
                min={0}
                max={6}
                step={0.1}
                value={globalTransitionSec}
                onChange={(ev) => onGlobalTransitionSecChange(Number(ev.target.value))}
                className="cv-slider w-full"
              />
            </label>

            {/* Phase 12: Accessibility & Photosensitivity Safety */}
            <div className="border-t border-white/10 pt-1.5 space-y-1">
              <div className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.1em] text-[#50C878]">
                <ShieldAlert className="h-3 w-3" /> Accesibilidad visual
              </div>
              <label className="block space-y-0.5">
                <div className="flex justify-between">
                  <span className="text-[#A9A5A0]">Límite de flash</span>
                  <span className="ds-tabular text-[#F4F1EC]">{Math.round(globalConfig.flashLimit * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.15}
                  max={1}
                  step={0.05}
                  value={globalConfig.flashLimit}
                  onChange={(ev) => onUpdateGlobalConfig({ flashLimit: Number(ev.target.value) })}
                  className="cv-slider w-full"
                />
              </label>
              <label className="block space-y-0.5">
                <div className="flex justify-between">
                  <span className="text-[#A9A5A0]">Tope intensidad máx.</span>
                  <span className="ds-tabular text-[#F4F1EC]">{Math.round(globalConfig.maxIntensityCap * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={1}
                  step={0.05}
                  value={globalConfig.maxIntensityCap}
                  onChange={(ev) =>
                    onUpdateGlobalConfig({ maxIntensityCap: Number(ev.target.value) })
                  }
                  className="cv-slider w-full"
                />
              </label>
              <label className="flex items-center justify-between gap-1 pt-0.5 cursor-pointer">
                <span className="text-[#A9A5A0]">Movimiento reducido</span>
                <input
                  type="checkbox"
                  checked={globalConfig.reducedMotion}
                  onChange={(ev) =>
                    onUpdateGlobalConfig({ reducedMotion: ev.target.checked })
                  }
                  className="accent-[#50C878]"
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
