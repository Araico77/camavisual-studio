import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  Eye,
  File as FileIcon,
  FileCode,
  Film,
  Image as ImageIcon,
  Loader2,
  Monitor,
  Palette,
  Play,
  Plus,
  RefreshCw,
  Search,
  Sliders,
  Smartphone,
  Star,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import type {
  AudioMetrics,
  GeneratorCategory,
  GeneratorId,
  GpuTier,
  HandMetrics,
  LayerApariencia,
  Scene,
} from '../../types/visuals';
import { GENERATOR_CATEGORIES, GENERATOR_MAP, GENERATORS } from '../../data/catalogs';
import { createId, createLayer } from '../../data/defaultShow';
import { useModalA11y } from '../../hooks/useModalA11y';
import { assetUrl } from '../../utils/assetUrl';
import { createDefaultAparienciaForGenerator } from '../../utils/apariencia';
import { WebGLCanvas } from '../WebGLCanvas';
import { AparienciaPanel } from '../inspector/AparienciaPanel';
import {
  generateCategoryRepresentativePreviews,
  generatePreviewsForIds,
  getCachedGeneratorPreviews,
} from '../../utils/generatorPreviews';
import {
  createPreviewForFile,
  formatFileSize,
  revokeUploadedAssetUrls,
  type UploadedLayerAsset,
} from '../../utils/filePreview';

interface AddLayerModalProps {
  isOpen: boolean;
  favorites: GeneratorId[];
  uploadedAssets: UploadedLayerAsset[];
  onToggleFavorite: (id: GeneratorId) => void;
  onSelectGenerator: (id: GeneratorId, apariencia?: LayerApariencia) => void;
  onAddUploadedAsset: (asset: UploadedLayerAsset) => void;
  onUpdateUploadedAsset: (id: string, patch: Partial<UploadedLayerAsset>) => void;
  onReplaceUploadedAsset: (id: string, nextAsset: UploadedLayerAsset) => void;
  onDeleteUploadedAsset: (id: string) => void;
  onUseUploadedAssetInScene: (asset: UploadedLayerAsset, apariencia?: LayerApariencia) => void;
  onClose: () => void;
}

type CategoryFilter = 'all' | 'favorites' | GeneratorCategory;

const GPU_STYLE: Record<GpuTier, string> = {
  'GPU Bajo': 'border-[#50C878]/50 bg-[#070707]/85 text-[#50C878]',
  'GPU Medio': 'border-[#FFB020]/50 bg-[#070707]/85 text-[#FFB020]',
  'GPU Alto': 'border-[#FF2A1A]/70 bg-[#5E0B10]/85 text-[#F4F1EC]',
};

function MediaGeneratorFallback({ id }: { id: GeneratorId }) {
  const iconClass = 'h-7 w-7 text-[#FF2A1A]';
  let Icon = ImageIcon;
  let badge = 'MEDIA';
  if (id === 'video') {
    Icon = Film;
    badge = 'MP4 / WEBM';
  } else if (id === 'webcam') {
    Icon = Camera;
    badge = 'WEBCAM';
  } else if (id === 'screenCapture') {
    Icon = Monitor;
    badge = 'PANTALLA';
  } else if (id === 'audienceCam') {
    Icon = Smartphone;
    badge = 'WEBRTC';
  } else if (id === 'adjustment') {
    Icon = Sliders;
    badge = 'FX GLOBAL';
  } else if (id === 'image') {
    Icon = ImageIcon;
    badge = 'PNG / ALPHA';
  }
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-[radial-gradient(circle_at_50%_40%,rgba(168,13,18,0.28),#070707_78%)]">
      <Icon className={iconClass} aria-hidden="true" />
      <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-[#A9A5A0]">
        {badge}
      </span>
    </div>
  );
}

function SafePreviewImage({
  src,
  alt,
  className = 'h-full w-full object-cover',
  fallback,
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  fallback: React.ReactNode;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return <>{fallback}</>;
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function AddLayerModal({
  isOpen,
  favorites,
  uploadedAssets,
  onToggleFavorite,
  onSelectGenerator,
  onAddUploadedAsset,
  onUpdateUploadedAsset,
  onReplaceUploadedAsset,
  onDeleteUploadedAsset,
  onUseUploadedAssetInScene,
  onClose,
}: AddLayerModalProps) {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('all');
  const [genPreviews, setGenPreviews] = useState<Record<string, string>>(() =>
    getCachedGeneratorPreviews(),
  );

  // Live Apariencia Configurator inside "Añadir Capa Visual" (all categories)
  const [configuringGenId, setConfiguringGenId] = useState<GeneratorId | null>(null);
  const [configuringAsset, setConfiguringAsset] = useState<UploadedLayerAsset | null>(null);
  const [draftApariencia, setDraftApariencia] = useState<LayerApariencia | undefined>(undefined);
  const configuratorRef = useRef<HTMLElement | null>(null);
  const previewAudioRef = useRef<AudioMetrics>({
    volume: 0.65,
    bass: 0.72,
    mid: 0.55,
    treble: 0.45,
    beat: 0.6,
    bins: new Uint8Array(128).fill(96),
    waveform: new Uint8Array(128).fill(140),
    source: 'demo',
  });
  const previewHandRef = useRef<HandMetrics>({
    detected: false,
    gesture: 'None',
    x: 0.5,
    y: 0.5,
    pinch: 0,
  });
  const previewMidiRef = useRef<Record<number, number>>({});

  const previewScene = useMemo<Scene | null>(() => {
    if (!configuringGenId) return null;
    const meta = GENERATOR_MAP[configuringGenId];
    const layer = createLayer(configuringGenId, {
      apariencia:
        draftApariencia ??
        createDefaultAparienciaForGenerator(
          configuringGenId,
          meta?.category ?? 'Geometría y Líneas',
          meta?.label ?? configuringGenId,
        ),
    });
    return {
      id: `modal-preview-${configuringGenId}`,
      name: meta?.label ?? configuringGenId,
      audioEnabled: true,
      autoAdvanceSec: 0,
      transitionSec: 0,
      transitionType: 'cut',
      background: { mode: 'radial', color1: '#15080A', color2: '#070707' },
      impact: { bloom: 0, flash: 0, punch: 0 },
      layers: [layer],
    };
  }, [configuringGenId, draftApariencia]);

  // Staged file before confirming upload
  const [stagedAsset, setStagedAsset] = useState<UploadedLayerAsset | null>(null);
  const [stagingLoading, setStagingLoading] = useState(false);
  const [playingVideoIds, setPlayingVideoIds] = useState<Record<string, boolean>>({});
  const [lightboxAsset, setLightboxAsset] = useState<UploadedLayerAsset | null>(null);

  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const replacingIdRef = useRef<string | null>(null);
  const stagedRef = useRef<UploadedLayerAsset | null>(null);
  stagedRef.current = stagedAsset;

  const handleCloseModal = () => {
    if (lightboxAsset) {
      setLightboxAsset(null);
      return;
    }
    if (stagedRef.current) {
      revokeUploadedAssetUrls(stagedRef.current);
      setStagedAsset(null);
    }
    setPlayingVideoIds({});
    setConfiguringGenId(null);
    setConfiguringAsset(null);
    setDraftApariencia(undefined);
    onClose();
  };

  useEffect(() => {
    if (configuringGenId || configuringAsset) {
      window.requestAnimationFrame(() => {
        configuratorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }, [configuringGenId, configuringAsset]);

  const modalRef = useModalA11y(isOpen, handleCloseModal);

  // Generate 1 representative WebGL thumbnail per category instantaneously on open
  useEffect(() => {
    if (!isOpen) return;
    const raf = window.requestAnimationFrame(() => {
      setGenPreviews(generateCategoryRepresentativePreviews());
    });
    return () => window.cancelAnimationFrame(raf);
  }, [isOpen]);

  // Ensure staged object URL is always revoked on unmount
  useEffect(() => {
    return () => {
      if (stagedRef.current) {
        revokeUploadedAssetUrls(stagedRef.current);
        stagedRef.current = null;
      }
    };
  }, []);

  const targetUploadCategory: GeneratorCategory =
    selectedCategory === 'all' || selectedCategory === 'favorites'
      ? 'Cámaras, Media y Custom'
      : selectedCategory;

  // Build visual category metadata (thumbnail of newest uploaded asset or first generator preview + live count + empty state)
  const categoryCards = useMemo(() => {
    const pickPreviewForCat = (cat: CategoryFilter): { src: string | null; label: string; count: number } => {
      if (cat === 'all') {
        const newestUpload = uploadedAssets[0];
        const firstGen = GENERATORS[0];
        const src =
          (newestUpload &&
            (newestUpload.previewUrl || newestUpload.thumbnailUrl || newestUpload.posterUrl || (newestUpload.kind === 'image' ? newestUpload.objectUrl : null))) ||
          (firstGen ? genPreviews[firstGen.id] ?? null : null);
        return {
          src,
          label: 'Todas',
          count: GENERATORS.length + uploadedAssets.length,
        };
      }
      if (cat === 'favorites') {
        const firstFavId = favorites[0];
        const src = firstFavId ? genPreviews[firstFavId] ?? null : null;
        return {
          src,
          label: 'Favoritos',
          count: favorites.length,
        };
      }
      const catUploads = uploadedAssets.filter((a) => a.category === cat);
      const catGens = GENERATORS.filter((g) => g.category === cat);
      const newestUpload = catUploads[0];
      let src: string | null = null;
      if (newestUpload && newestUpload.status === 'ready') {
        src =
          newestUpload.previewUrl ||
          newestUpload.thumbnailUrl ||
          newestUpload.posterUrl ||
          (newestUpload.kind === 'image' ? newestUpload.objectUrl : null);
      }
      if (!src) {
        for (const g of catGens) {
          if (genPreviews[g.id]) {
            src = genPreviews[g.id]!;
            break;
          }
        }
      }
      return {
        src,
        label: cat,
        count: catGens.length + catUploads.length,
      };
    };

    const keys: CategoryFilter[] = ['all', 'favorites', ...GENERATOR_CATEGORIES];
    return keys.map((id) => ({ id, ...pickPreviewForCat(id) }));
  }, [uploadedAssets, favorites, genPreviews]);

  // Filtered uploaded assets for active category + query
  const filteredUploads = useMemo(() => {
    if (selectedCategory === 'favorites') return [];
    const q = query.trim().toLowerCase();
    return uploadedAssets.filter((asset) => {
      if (selectedCategory !== 'all' && asset.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        asset.name.toLowerCase().includes(q) ||
        asset.fileName.toLowerCase().includes(q) ||
        asset.fileType.toLowerCase().includes(q) ||
        asset.category.toLowerCase().includes(q)
      );
    });
  }, [uploadedAssets, selectedCategory, query]);

  // Filtered generators for active category + query
  const filteredGenerators = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GENERATORS.filter((g) => {
      if (selectedCategory === 'favorites' && !favorites.includes(g.id)) return false;
      if (
        selectedCategory !== 'all' &&
        selectedCategory !== 'favorites' &&
        g.category !== selectedCategory
      ) {
        return false;
      }
      if (!q) return true;
      return (
        g.label.toLowerCase().includes(q) ||
        g.id.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q)
      );
    });
  }, [query, selectedCategory, favorites]);

  // Progressively render WebGL thumbnails for visible generators in small smooth batches
  useEffect(() => {
    if (!isOpen) return;
    const missing = filteredGenerators
      .map((g) => g.id)
      .filter((id) => !genPreviews[id]);
    if (missing.length === 0) return;

    let cancelled = false;
    let cursor = 0;
    const BATCH_SIZE = 10;

    const runChunk = () => {
      if (cancelled || cursor >= missing.length) return;
      const slice = missing.slice(cursor, cursor + BATCH_SIZE);
      cursor += BATCH_SIZE;
      const updated = generatePreviewsForIds(slice);
      if (!cancelled) {
        setGenPreviews(updated);
        if (cursor < missing.length) {
          window.requestAnimationFrame(runChunk);
        }
      }
    };

    const raf = window.requestAnimationFrame(runChunk);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
    };
  }, [isOpen, filteredGenerators]);

  const handleSelectFileToStage = async (file: File) => {
    if (stagedRef.current) {
      revokeUploadedAssetUrls(stagedRef.current);
      setStagedAsset(null);
    }
    setStagingLoading(true);
    try {
      const preview = await createPreviewForFile(file, targetUploadCategory, createId('upload'));
      setStagedAsset(preview);
    } finally {
      setStagingLoading(false);
    }
  };

  const handleConfirmStagedUpload = () => {
    if (!stagedAsset) return;
    const confirmed: UploadedLayerAsset = {
      ...stagedAsset,
      name: stagedAsset.name.trim() || stagedAsset.fileName,
    };
    onAddUploadedAsset(confirmed);
    setStagedAsset(null);
    // Keep the chosen category visible so user sees the uploaded layer + updated thumbnail immediately
    if (selectedCategory !== 'all' && selectedCategory !== confirmed.category) {
      setSelectedCategory(confirmed.category);
    }
  };

  const handleCancelStaged = () => {
    if (stagedAsset) {
      revokeUploadedAssetUrls(stagedAsset);
      setStagedAsset(null);
    }
  };

  const handleReplaceFile = async (file: File) => {
    const targetId = replacingIdRef.current;
    replacingIdRef.current = null;
    if (!targetId) return;
    const existing = uploadedAssets.find((a) => a.id === targetId);
    if (!existing) return;

    onUpdateUploadedAsset(targetId, { status: 'loading', errorMessage: undefined });
    const replacement = await createPreviewForFile(file, existing.category, existing.id);
    onReplaceUploadedAsset(targetId, replacement);
    if (lightboxAsset?.id === targetId) {
      setLightboxAsset(replacement);
    }
  };

  if (!isOpen) return null;

  const renderAssetPreviewBox = (
    asset: UploadedLayerAsset,
    heightClass = 'h-24',
    allowInlinePlay = true,
  ) => {
    const isPlayingInline = Boolean(playingVideoIds[asset.id]);

    const fallbackPlaceholder = (
      <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-[#070707] p-2 text-center">
        {asset.status === 'loading' ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin text-[#FF2A1A]" aria-hidden="true" />
            <span className="text-[10px] uppercase tracking-[0.12em] text-[#A9A5A0]">
              Generando vista...
            </span>
          </>
        ) : asset.status === 'error' || asset.status === 'unsupported' ? (
          <>
            <AlertTriangle className="h-5 w-5 text-[#FF4D4D]" aria-hidden="true" />
            <span className="text-[10px] text-[#FF4D4D]">
              {asset.status === 'unsupported' ? 'Formato no compatible' : 'Vista no disponible'}
            </span>
          </>
        ) : asset.kind === 'video' ? (
          <>
            <Video className="h-6 w-6 text-[#FF2A1A]" aria-hidden="true" />
            <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#A9A5A0]">
              Vídeo · Clic para reproducir
            </span>
          </>
        ) : (
          <>
            {asset.fileType === 'JSON' ? (
              <FileCode className="h-6 w-6 text-[#FF2A1A]" aria-hidden="true" />
            ) : (
              <FileIcon className="h-6 w-6 text-[#FF2A1A]" aria-hidden="true" />
            )}
            <span className="max-w-full truncate px-2 text-[10px] font-semibold text-[#A9A5A0]">
              {asset.fileName}
            </span>
          </>
        )}
      </div>
    );

    return (
      <div className={`relative ${heightClass} w-full overflow-hidden border-b border-white/10 bg-[#070707]`}>
        {(asset.kind === 'image' || asset.kind === 'svg' || asset.kind === 'gif') && asset.status === 'ready' ? (
          <SafePreviewImage
            src={asset.previewUrl || asset.thumbnailUrl || asset.objectUrl}
            alt={`Previsualización de ${asset.name}`}
            className={asset.kind === 'svg' ? 'h-full w-full object-contain p-1' : 'h-full w-full object-cover'}
            fallback={fallbackPlaceholder}
          />
        ) : asset.kind === 'video' && asset.status === 'ready' ? (
          isPlayingInline ? (
            <video
              src={asset.objectUrl}
              controls
              autoPlay
              muted
              playsInline
              className="h-full w-full bg-black object-cover"
            />
          ) : (
            <div className="relative h-full w-full">
              <SafePreviewImage
                src={asset.posterUrl}
                alt={`Fotograma de vídeo ${asset.name}`}
                fallback={fallbackPlaceholder}
              />
              {allowInlinePlay && (
                <button
                  type="button"
                  onClick={(ev) => {
                    ev.stopPropagation();
                    setPlayingVideoIds((prev) => ({ ...prev, [asset.id]: true }));
                  }}
                  aria-label={`Reproducir vista previa de ${asset.name}`}
                  className="absolute inset-0 flex items-center justify-center bg-black/35 opacity-90 hover:bg-black/50 transition-colors"
                >
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#FF2A1A] bg-[#070707]/85 text-[#F4F1EC]">
                    <Play className="h-3.5 w-3.5 translate-x-0.5 text-[#FF2A1A]" aria-hidden="true" />
                  </span>
                </button>
              )}
            </div>
          )
        ) : (
          fallbackPlaceholder
        )}

        {/* File type + Status badges */}
        <div className="pointer-events-none absolute top-1.5 left-1.5 flex items-center gap-1">
          <span className="rounded-[2px] border border-white/20 bg-[#070707]/85 px-1.5 py-0.5 ds-tabular text-[9px] font-bold uppercase text-[#F4F1EC]">
            {asset.fileType}
          </span>
          <span
            className={`rounded-[2px] border px-1.5 py-0.5 text-[9px] font-bold uppercase ${
              asset.status === 'ready'
                ? 'border-[#50C878]/60 bg-[#070707]/85 text-[#50C878]'
                : asset.status === 'loading'
                  ? 'border-[#FFB020]/60 bg-[#070707]/85 text-[#FFB020]'
                  : 'border-[#FF4D4D]/70 bg-[#5E0B10]/90 text-[#F4F1EC]'
            }`}
          >
            {asset.status === 'ready'
              ? 'Listo'
              : asset.status === 'loading'
                ? 'Cargando'
                : asset.status === 'unsupported'
                  ? 'No compatible'
                  : 'Error'}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#070707]/85 p-3 sm:p-5 backdrop-blur-xs"
      onClick={handleCloseModal}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cv-add-layer-title"
        tabIndex={-1}
        onClick={(ev) => ev.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-[6px] border border-[#A80D12] bg-[#0D0D0F] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/12 bg-[#070707] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <img
              src={assetUrl('icons/icon-master.svg')}
              alt=""
              className="h-7 w-7 rounded-[3px] border border-[#FF2A1A]/50"
              aria-hidden="true"
            />
            <div>
              <span className="block text-[9px] font-semibold uppercase tracking-[0.18em] text-[#FF2A1A]">
                CATÁLOGO VISUAL · GENERADORES Y ARCHIVOS DE CAPA
              </span>
              <h2
                id="cv-add-layer-title"
                className="text-base font-extrabold uppercase tracking-[-0.01em] text-[#F4F1EC]"
              >
                Añadir Capa Visual
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => uploadInputRef.current?.click()}
              className="ds-btn-primary inline-flex items-center gap-1.5 rounded-[3px] px-3 py-1.5 text-xs font-bold uppercase tracking-[0.06em]"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Subir archivo</span>
            </button>
            <input
              ref={uploadInputRef}
              type="file"
              accept="image/*,video/*,.json,.layer.json,.woff2,.svg,.png,.jpg,.jpeg,.webp,.mp4,.webm"
              className="hidden"
              onChange={(ev) => {
                const f = ev.target.files?.[0];
                if (f) void handleSelectFileToStage(f);
                ev.target.value = '';
              }}
            />
            <input
              ref={replaceInputRef}
              type="file"
              accept="image/*,video/*,.json,.layer.json,.woff2,.svg,.png,.jpg,.jpeg,.webp,.mp4,.webm"
              className="hidden"
              onChange={(ev) => {
                const f = ev.target.files?.[0];
                if (f) void handleReplaceFile(f);
                ev.target.value = '';
              }}
            />

            <button
              type="button"
              onClick={handleCloseModal}
              aria-label="Cerrar catálogo de capas"
              className="ds-btn-secondary rounded-[3px] p-1.5"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Search + Visual Category Cards Grid */}
        <div className="space-y-3 border-b border-white/12 bg-[#0D0D0F] px-4 py-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#A9A5A0]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(ev) => setQuery(ev.target.value)}
              placeholder="Buscar capa, shader o archivo subido..."
              aria-label="Buscar capa o shader"
              className="w-full rounded-[3px] border border-white/12 bg-[#151517] py-2 pr-3 pl-9 text-xs text-[#F4F1EC] placeholder:text-[#A9A5A0]/70"
            />
          </div>

          {/* Visual Category Strip with real thumbnails + count + empty state */}
          <div
            role="tablist"
            aria-label="Categorías de capas con previsualización"
            className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7"
          >
            {categoryCards.map((cat) => {
              const isActive = selectedCategory === cat.id;
              const isEmpty = cat.count === 0;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`group flex flex-col overflow-hidden rounded-[4px] border text-left transition-colors ${
                    isActive
                      ? 'border-[#FF2A1A] bg-[#1C1C1F] shadow-[0_0_0_1px_rgba(255,42,26,0.45)]'
                      : 'border-white/12 bg-[#151517] hover:border-[#FF2A1A]/60 hover:bg-[#1C1C1F]'
                  }`}
                >
                  <div className="relative h-12 w-full overflow-hidden border-b border-white/10 bg-[#070707]">
                    {isEmpty ? (
                      <div className="flex h-full w-full items-center justify-center gap-1.5 border-dashed bg-[#070707] px-2">
                        <img
                          src={assetUrl('icons/icon-master.svg')}
                          alt=""
                          className="h-5 w-5 opacity-45"
                          aria-hidden="true"
                        />
                        <span className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#A9A5A0]">
                          Vacía
                        </span>
                      </div>
                    ) : (
                      <SafePreviewImage
                        src={cat.src}
                        alt={`Vista previa de ${cat.label}`}
                        fallback={
                          <div className="flex h-full w-full items-center justify-center bg-[#070707]">
                            <img
                              src={assetUrl('icons/icon-master.svg')}
                              alt=""
                              className="h-5 w-5 opacity-70"
                              aria-hidden="true"
                            />
                          </div>
                        }
                      />
                    )}
                    <span className="absolute right-1 bottom-1 rounded-[2px] border border-white/15 bg-[#070707]/90 px-1 ds-tabular text-[9px] font-bold text-[#F4F1EC]">
                      {cat.count}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 px-2 py-1.5">
                    {cat.id === 'favorites' && (
                      <Star className="h-2.5 w-2.5 shrink-0 text-[#FFB020]" aria-hidden="true" />
                    )}
                    <span className="truncate text-[10px] font-bold uppercase tracking-[0.06em] text-[#F4F1EC]">
                      {cat.label}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="cv-scroll flex-1 space-y-4 overflow-y-auto p-4">
          {/* Interactive Appearance Configurator Panel for ANY layer in ANY category */}
          {configuringGenId && previewScene && (
            <section
              ref={configuratorRef}
              aria-label="Configurador de apariencia de capa"
              className="rounded-[4px] border border-[#FF2A1A] bg-[#0D0D0F] p-3 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                <div>
                  <span className="block text-[9px] font-bold uppercase tracking-[0.16em] text-[#FF2A1A]">
                    CONFIGURAR ANTES DE INSERTAR · {configuringAsset ? configuringAsset.category : GENERATOR_MAP[configuringGenId]?.category}
                  </span>
                  <h3 className="text-sm font-extrabold uppercase text-[#F4F1EC]">
                    {configuringAsset ? configuringAsset.name : (GENERATOR_MAP[configuringGenId]?.label ?? configuringGenId)}
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (configuringAsset) {
                        onUseUploadedAssetInScene(configuringAsset, draftApariencia);
                      } else {
                        onSelectGenerator(configuringGenId, draftApariencia);
                      }
                      handleCloseModal();
                    }}
                    className="ds-btn-primary inline-flex items-center gap-1.5 rounded-[3px] px-3 py-1.5 text-xs font-extrabold uppercase tracking-[0.06em]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Insertar capa con esta apariencia</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfiguringGenId(null);
                      setConfiguringAsset(null);
                      setDraftApariencia(undefined);
                    }}
                    className="ds-btn-secondary rounded-[3px] px-2.5 py-1.5 text-xs font-bold uppercase"
                  >
                    Cerrar panel
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 items-start">
                <div className="lg:col-span-5">
                  <WebGLCanvas
                    sceneA={previewScene}
                    aspectRatio="16:9"
                    resolutionScale={0.75}
                    bpm={124}
                    audioReactivity={0.5}
                    masterOpacity={1}
                    blackout={false}
                    ephemeral
                    audioRef={previewAudioRef}
                    handRef={previewHandRef}
                    midiRef={previewMidiRef}
                    label={`Previsualización en vivo de ${configuringAsset ? configuringAsset.name : (GENERATOR_MAP[configuringGenId]?.label ?? configuringGenId)}`}
                  />
                </div>
                <div className="lg:col-span-7">
                  <AparienciaPanel
                    generatorId={configuringGenId}
                    category={configuringAsset ? configuringAsset.category : (GENERATOR_MAP[configuringGenId]?.category ?? 'Geometría y Líneas')}
                    layerLabel={configuringAsset ? configuringAsset.name : (GENERATOR_MAP[configuringGenId]?.label ?? configuringGenId)}
                    value={draftApariencia}
                    onChange={setDraftApariencia}
                    compact
                  />
                </div>
              </div>
            </section>
          )}

          {/* Immediate Pre-Upload Preview Panel (before confirming) */}
          {(stagingLoading || stagedAsset) && (
            <section
              aria-label="Previsualización previa a la subida"
              className="rounded-[4px] border border-[#FF2A1A] bg-[#151517] p-3"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#FF2A1A]">
                  PREVISUALIZACIÓN INMEDIATA · CONFIRMAR SUBIDA EN «{stagedAsset?.category ?? targetUploadCategory}»
                </span>
                <button
                  type="button"
                  onClick={handleCancelStaged}
                  className="text-xs text-[#A9A5A0] hover:text-[#F4F1EC]"
                >
                  Cancelar
                </button>
              </div>

              {stagingLoading || !stagedAsset ? (
                <div className="flex items-center gap-2 py-4 text-xs text-[#A9A5A0]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#FF2A1A]" aria-hidden="true" />
                  <span>Generando previsualización del archivo...</span>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 items-center">
                  <div className="overflow-hidden rounded-[3px] border border-white/12 sm:col-span-4">
                    {renderAssetPreviewBox(stagedAsset, 'h-28', true)}
                  </div>

                  <div className="space-y-2 sm:col-span-8">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <label className="block space-y-1">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A9A5A0]">
                          Nombre editable de la capa
                        </span>
                        <input
                          type="text"
                          value={stagedAsset.name}
                          onChange={(ev) =>
                            setStagedAsset((prev) =>
                              prev ? { ...prev, name: ev.target.value } : prev,
                            )
                          }
                          className="w-full rounded-[3px] border border-white/15 bg-[#070707] px-2.5 py-1.5 text-xs text-[#F4F1EC]"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A9A5A0]">
                          Categoría destino
                        </span>
                        <select
                          value={stagedAsset.category}
                          onChange={(ev) =>
                            setStagedAsset((prev) =>
                              prev
                                ? { ...prev, category: ev.target.value as GeneratorCategory }
                                : prev,
                            )
                          }
                          className="w-full rounded-[3px] border border-white/15 bg-[#070707] px-2 py-1.5 text-xs text-[#F4F1EC]"
                        >
                          {GENERATOR_CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#A9A5A0]">
                      <span className="ds-tabular">
                        Archivo: <strong className="text-[#F4F1EC]">{stagedAsset.fileName}</strong> ·{' '}
                        {stagedAsset.fileType} · {formatFileSize(stagedAsset.sizeBytes)}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleCancelStaged}
                          className="ds-btn-secondary rounded-[3px] px-3 py-1.5 text-xs font-bold uppercase"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={handleConfirmStagedUpload}
                          className="ds-btn-primary inline-flex items-center gap-1.5 rounded-[3px] px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-[0.06em]"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Confirmar subida</span>
                        </button>
                      </div>
                    </div>

                    {stagedAsset.errorMessage && (
                      <p role="alert" className="text-[11px] text-[#FF4D4D]">
                        {stagedAsset.errorMessage}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Uploaded Media Layers in Selected Category */}
          {filteredUploads.length > 0 && (
            <section aria-label="Archivos de capa subidos" className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#F4F1EC]">
                  ARCHIVOS SUBIDOS ({filteredUploads.length})
                </h3>
                <span className="text-[10px] uppercase tracking-[0.1em] text-[#A9A5A0]">
                  Previsualiza, edita el nombre, reemplaza o añade a la escena
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {filteredUploads.map((asset) => (
                  <article
                    key={asset.id}
                    className="flex flex-col overflow-hidden rounded-[4px] border border-[#A80D12]/80 bg-[#151517]"
                  >
                    {renderAssetPreviewBox(asset, 'h-28', true)}

                    <div className="flex flex-1 flex-col justify-between gap-2 p-2.5">
                      <div className="space-y-1">
                        <input
                          type="text"
                          aria-label={`Nombre de capa ${asset.fileName}`}
                          value={asset.name}
                          onChange={(ev) =>
                            onUpdateUploadedAsset(asset.id, { name: ev.target.value })
                          }
                          className="w-full rounded-[2px] border border-white/10 bg-[#070707] px-1.5 py-1 text-xs font-bold text-[#F4F1EC]"
                        />
                        <div className="flex items-center justify-between text-[10px] text-[#A9A5A0]">
                          <span className="truncate">{asset.fileName}</span>
                          <span className="ds-tabular shrink-0 pl-1">
                            {formatFileSize(asset.sizeBytes)}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1 border-t border-white/10 pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            onUseUploadedAssetInScene(asset);
                            handleCloseModal();
                          }}
                          className="ds-btn-primary inline-flex flex-1 items-center justify-center gap-1 rounded-[2px] px-2 py-1 text-[10px] font-bold uppercase"
                        >
                          <Plus className="h-3 w-3" aria-hidden="true" />
                          <span>Añadir</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const genId: GeneratorId =
                              asset.kind === 'video' ? 'video' : asset.kind === 'image' ? 'image' : 'text';
                            setConfiguringAsset(asset);
                            setConfiguringGenId(genId);
                            setDraftApariencia(
                              createDefaultAparienciaForGenerator(genId, asset.category, asset.name),
                            );
                          }}
                          aria-label={`Configurar apariencia de ${asset.name}`}
                          title="Configurar color, degradado y borde"
                          className="ds-btn-secondary rounded-[2px] p-1 hover:border-[#FF2A1A] hover:text-[#FF2A1A]"
                        >
                          <Palette className="h-3 w-3" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setLightboxAsset(asset)}
                          aria-label={`Previsualizar ${asset.name}`}
                          title="Previsualizar"
                          className="ds-btn-secondary rounded-[2px] p-1"
                        >
                          <Eye className="h-3 w-3" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            replacingIdRef.current = asset.id;
                            replaceInputRef.current?.click();
                          }}
                          aria-label={`Reemplazar archivo de ${asset.name}`}
                          title="Reemplazar"
                          className="ds-btn-secondary rounded-[2px] p-1"
                        >
                          <RefreshCw className="h-3 w-3" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (lightboxAsset?.id === asset.id) setLightboxAsset(null);
                            setPlayingVideoIds((prev) => {
                              if (!prev[asset.id]) return prev;
                              const next = { ...prev };
                              delete next[asset.id];
                              return next;
                            });
                            onDeleteUploadedAsset(asset.id);
                          }}
                          aria-label={`Eliminar capa subida ${asset.name}`}
                          title="Eliminar"
                          className="ds-btn-secondary rounded-[2px] p-1 hover:border-[#FF4D4D] hover:text-[#FF4D4D]"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* WebGL Generators Grid with Real Shader Previews */}
          <section aria-label="Generadores WebGL" className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#A9A5A0]">
                GENERADORES WEBGL ({filteredGenerators.length})
              </h3>
            </div>

            {filteredGenerators.length === 0 && filteredUploads.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-[4px] border border-dashed border-white/15 bg-[#070707] px-6 py-12 text-center text-xs text-[#A9A5A0]">
                <img
                  src={assetUrl('icons/icon-master.svg')}
                  alt=""
                  className="h-10 w-10 opacity-60"
                  aria-hidden="true"
                />
                <span>
                  {selectedCategory === 'favorites' && !query.trim()
                    ? 'Aún no tienes capas favoritas'
                    : `Sin resultados para «${query.trim()}»`}
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {filteredGenerators.map((gen) => {
                  const isFav = favorites.includes(gen.id);
                  const previewUrl = genPreviews[gen.id] ?? null;

                  return (
                    <div
                      key={gen.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        onSelectGenerator(gen.id);
                        handleCloseModal();
                      }}
                      onKeyDown={(ev) => {
                        if (ev.key === 'Enter' || ev.key === ' ') {
                          ev.preventDefault();
                          onSelectGenerator(gen.id);
                          handleCloseModal();
                        }
                      }}
                      className="group relative flex flex-col overflow-hidden rounded-[4px] border border-white/12 bg-[#151517] text-left transition-colors hover:border-[#FF2A1A] hover:bg-[#1C1C1F]"
                    >
                      {/* Real WebGL shader preview thumbnail */}
                      <div className="relative aspect-video w-full overflow-hidden border-b border-white/10 bg-[#070707]">
                        <SafePreviewImage
                          src={previewUrl}
                          alt={`Previsualización de ${gen.label}`}
                          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                          fallback={<MediaGeneratorFallback id={gen.id} />}
                        />
                        <span
                          className={`absolute bottom-1.5 left-1.5 rounded-[2px] border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] ${GPU_STYLE[gen.gpu]}`}
                        >
                          {gen.gpu}
                        </span>
                        <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              setConfiguringAsset(null);
                              setConfiguringGenId(gen.id);
                              setDraftApariencia(
                                createDefaultAparienciaForGenerator(gen.id, gen.category, gen.label),
                              );
                            }}
                            aria-label={`Configurar apariencia de ${gen.label}`}
                            title="Configurar color, degradado y borde"
                            className={`inline-flex items-center gap-1 rounded-[2px] border bg-[#070707]/90 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.06em] transition-colors ${
                              configuringGenId === gen.id && !configuringAsset
                                ? 'border-[#FF2A1A] text-[#FF2A1A]'
                                : 'border-white/20 text-[#F4F1EC] hover:border-[#FF2A1A] hover:text-[#FF2A1A]'
                            }`}
                          >
                            <Palette className="h-3 w-3" aria-hidden="true" />
                            <span>Color</span>
                          </button>
                          <button
                            type="button"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              onToggleFavorite(gen.id);
                            }}
                            aria-label={
                              isFav
                                ? `Quitar ${gen.label} de favoritos`
                                : `Añadir ${gen.label} a favoritos`
                            }
                            className={`rounded-[2px] bg-[#070707]/85 p-1 transition-colors ${
                              isFav
                                ? 'text-[#FFB020]'
                                : 'text-[#A9A5A0] hover:text-[#FFB020]'
                            }`}
                          >
                            <Star
                              className={`h-3.5 w-3.5 ${isFav ? 'fill-current' : ''}`}
                              aria-hidden="true"
                            />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-2.5">
                        <div>
                          <div className="text-xs font-bold uppercase tracking-[-0.01em] text-[#F4F1EC] group-hover:text-white">
                            {gen.label}
                          </div>
                          <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-[#A9A5A0]">
                            {gen.description}
                          </p>
                        </div>
                        <div className="mt-2 flex items-center justify-between border-t border-white/8 pt-1.5 text-[10px] text-[#A9A5A0]">
                          <span className="uppercase tracking-[0.06em]">{gen.category}</span>
                          <span className="ds-tabular text-[#FF2A1A]/85">{gen.id}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Lightbox Quick Preview for Uploaded Asset */}
      {lightboxAsset && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center bg-black/90 p-4"
          onClick={(ev) => {
            ev.stopPropagation();
            setLightboxAsset(null);
          }}
        >
          <div
            onClick={(ev) => ev.stopPropagation()}
            className="w-full max-w-2xl overflow-hidden rounded-[6px] border border-[#FF2A1A] bg-[#0D0D0F] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/12 bg-[#070707] px-4 py-2.5">
              <div className="min-w-0">
                <div className="truncate text-sm font-extrabold uppercase text-[#F4F1EC]">
                  {lightboxAsset.name}
                </div>
                <div className="ds-tabular text-[11px] text-[#A9A5A0]">
                  {lightboxAsset.fileName} · {lightboxAsset.fileType} ·{' '}
                  {formatFileSize(lightboxAsset.sizeBytes)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLightboxAsset(null)}
                aria-label="Cerrar vista ampliada"
                className="ds-btn-secondary rounded-[3px] p-1"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="flex max-h-[65vh] items-center justify-center bg-[#070707] p-3">
              {lightboxAsset.kind === 'image' || lightboxAsset.kind === 'svg' || lightboxAsset.kind === 'gif' ? (
                <SafePreviewImage
                  src={lightboxAsset.previewUrl || lightboxAsset.objectUrl}
                  alt={lightboxAsset.name}
                  className="max-h-[60vh] w-auto object-contain"
                  fallback={
                    <div className="py-12 text-xs text-[#FF4D4D]">
                      No se pudo mostrar la imagen.
                    </div>
                  }
                />
              ) : lightboxAsset.kind === 'video' ? (
                <video
                  src={lightboxAsset.objectUrl}
                  controls
                  autoPlay
                  playsInline
                  className="max-h-[60vh] w-full bg-black"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 py-12 text-xs text-[#A9A5A0]">
                  <FileIcon className="h-10 w-10 text-[#FF2A1A]" aria-hidden="true" />
                  <span>{lightboxAsset.fileName}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
