import { useMemo, useState } from 'react';
import { Search, Star, X } from 'lucide-react';
import type { GeneratorCategory, GeneratorId, GpuTier } from '../../types/visuals';
import { GENERATOR_CATEGORIES, GENERATORS } from '../../data/catalogs';
import { useModalA11y } from '../../hooks/useModalA11y';
import { assetUrl } from '../../utils/assetUrl';

interface AddLayerModalProps {
  isOpen: boolean;
  favorites: GeneratorId[];
  onToggleFavorite: (id: GeneratorId) => void;
  onSelectGenerator: (id: GeneratorId) => void;
  onClose: () => void;
}

const GPU_STYLE: Record<GpuTier, string> = {
  'GPU Bajo': 'border-[#50C878]/50 bg-[#070707]/85 text-[#50C878]',
  'GPU Medio': 'border-[#FFB020]/50 bg-[#070707]/85 text-[#FFB020]',
  'GPU Alto': 'border-[#FF2A1A]/70 bg-[#5E0B10]/85 text-[#F4F1EC]',
};

const THUMB_GRADIENTS: Record<GeneratorCategory, string> = {
  'Geometría y Líneas': 'from-[#2A0609] via-[#120709] to-[#070707]',
  Fractales: 'from-[#42090D] via-[#17090B] to-[#070707]',
  'Audio y Ondas': 'from-[#5E0B10]/80 via-[#150A0B] to-[#070707]',
  'Atmósfera y Orgánico': 'from-[#250A0D] via-[#120C0D] to-[#070707]',
  'Cámaras, Media y Custom': 'from-[#1C1C1F] via-[#120A0B] to-[#070707]',
};

export function AddLayerModal({
  isOpen,
  favorites,
  onToggleFavorite,
  onSelectGenerator,
  onClose,
}: AddLayerModalProps) {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'favorites' | GeneratorCategory>('all');
  const modalRef = useModalA11y(isOpen, onClose);

  const filtered = useMemo(() => {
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
        aria-labelledby="cv-add-layer-title"
        tabIndex={-1}
        onClick={(ev) => ev.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-[6px] border border-[#A80D12] bg-[#0D0D0F] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/12 bg-[#070707] px-4 py-3">
          <div>
            <span className="block text-[9px] font-semibold uppercase tracking-[0.18em] text-[#FF2A1A]">
              CATÁLOGO · GENERADORES WEBGL
            </span>
            <h2 id="cv-add-layer-title" className="text-base font-extrabold uppercase tracking-[-0.01em] text-[#F4F1EC]">
              Añadir Capa Visual
            </h2>
            <p className="text-[11px] text-[#A9A5A0]">
              49 generadores WebGL en 5 categorías · Haz clic o pulsa Enter para añadir a la escena
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar catálogo de capas"
            className="ds-btn-secondary rounded-[3px] p-1.5"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Search & Category Console */}
        <div className="space-y-2.5 border-b border-white/12 bg-[#0D0D0F] px-4 py-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#A9A5A0]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(ev) => setQuery(ev.target.value)}
              placeholder="Buscar capa o shader..."
              aria-label="Buscar capa o shader"
              className="w-full rounded-[3px] border border-white/12 bg-[#151517] py-2 pr-3 pl-9 text-xs text-[#F4F1EC] placeholder:text-[#A9A5A0]/70"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Categorías de generadores">
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'all'}
              onClick={() => setSelectedCategory('all')}
              className={`rounded-[3px] border px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.06em] transition-colors ${
                selectedCategory === 'all'
                  ? 'border-[#FF2A1A] bg-[#A80D12] text-white'
                  : 'border-white/12 bg-[#151517] text-[#A9A5A0] hover:bg-[#1C1C1F] hover:text-[#F4F1EC]'
              }`}
            >
              Todas ({GENERATORS.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'favorites'}
              onClick={() => setSelectedCategory('favorites')}
              className={`inline-flex items-center gap-1 rounded-[3px] border px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.06em] transition-colors ${
                selectedCategory === 'favorites'
                  ? 'border-[#FFB020] bg-[#FFB020]/20 text-[#FFB020]'
                  : 'border-white/12 bg-[#151517] text-[#A9A5A0] hover:bg-[#1C1C1F] hover:text-[#F4F1EC]'
              }`}
            >
              <Star className="h-3 w-3" aria-hidden="true" />
              <span>Favoritos ({favorites.length})</span>
            </button>
            {GENERATOR_CATEGORIES.map((cat) => {
              const count = GENERATORS.filter((g) => g.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-[3px] border px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.06em] transition-colors ${
                    selectedCategory === cat
                      ? 'border-[#FF2A1A] bg-[#A80D12] text-white'
                      : 'border-white/12 bg-[#151517] text-[#A9A5A0] hover:bg-[#1C1C1F] hover:text-[#F4F1EC]'
                  }`}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Grid with dominant top visual and bottom metadata */}
        <div className="cv-scroll flex-1 overflow-y-auto p-4">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-[4px] border border-dashed border-white/15 bg-[#070707] px-6 py-12 text-center text-xs text-[#A9A5A0]">
              <img src={assetUrl('icons/icon-master.svg')} alt="" className="h-9 w-9 opacity-60" aria-hidden="true" />
              <span>
                {selectedCategory === 'favorites' && !query.trim()
                  ? 'Aún no tienes capas favoritas'
                  : `Sin resultados para «${query.trim()}»`}
              </span>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {filtered.map((gen) => {
                const isFav = favorites.includes(gen.id);
                return (
                  <div
                    key={gen.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      onSelectGenerator(gen.id);
                      onClose();
                    }}
                    onKeyDown={(ev) => {
                      if (ev.key === 'Enter' || ev.key === ' ') {
                        ev.preventDefault();
                        onSelectGenerator(gen.id);
                        onClose();
                      }
                    }}
                    className="group relative flex flex-col overflow-hidden rounded-[4px] border border-white/12 bg-[#151517] text-left transition-colors hover:border-[#FF2A1A] hover:bg-[#1C1C1F]"
                  >
                    <div
                      className={`relative flex h-24 items-end justify-between border-b border-white/10 bg-gradient-to-br p-2.5 ${THUMB_GRADIENTS[gen.category]}`}
                    >
                      <span
                        className={`rounded-[2px] border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] ${GPU_STYLE[gen.gpu]}`}
                      >
                        {gen.gpu}
                      </span>
                      <button
                        type="button"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          onToggleFavorite(gen.id);
                        }}
                        aria-label={isFav ? `Quitar ${gen.label} de favoritos` : `Añadir ${gen.label} a favoritos`}
                        className={`rounded-[2px] p-1 transition-colors ${
                          isFav
                            ? 'text-[#FFB020] hover:bg-black/40'
                            : 'text-[#A9A5A0] hover:bg-black/40 hover:text-[#FFB020]'
                        }`}
                      >
                        <Star className={`h-3.5 w-3.5 ${isFav ? 'fill-current' : ''}`} aria-hidden="true" />
                      </button>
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
        </div>
      </div>
    </div>
  );
}
