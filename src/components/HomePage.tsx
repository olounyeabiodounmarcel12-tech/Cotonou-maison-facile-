import {
  MapPin,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  Listing,
  SortOption,
  TOP_FILTERS,
  TopFilterKey,
} from '../types';
import { ListingCard } from './ListingCard';

interface HomePageProps {
  listings: Listing[];
  filteredListings: Listing[];
  filterCounts: Record<TopFilterKey, number>;
  searchQuery: string;
  activeTopFilter: TopFilterKey;
  sortBy: SortOption;
  favoriteIds: Set<string>;
  onSearchChange: (val: string) => void;
  onTopFilterChange: (key: TopFilterKey) => void;
  onSortChange: (val: SortOption) => void;
  onResetFilters: () => void;
  onOpenListing: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onAddPhotoToListing: (listing: Listing) => void;
  onGoToPublish: () => void;
}

export function HomePage({
  listings,
  filteredListings,
  filterCounts,
  searchQuery,
  activeTopFilter,
  sortBy,
  favoriteIds,
  onSearchChange,
  onTopFilterChange,
  onSortChange,
  onResetFilters,
  onOpenListing,
  onToggleFavorite,
  onAddPhotoToListing,
  onGoToPublish,
}: HomePageProps) {
  const hasActiveFilters = searchQuery.trim().length > 0 || activeTopFilter !== 'tous';
  const activeFilterLabel =
    TOP_FILTERS.find((f) => f.key === activeTopFilter)?.label || 'Tous';

  return (
    <div className="space-y-5 pb-8">
      {/* Top Hero + Search */}
      <section className="overflow-hidden rounded-2xl border border-[#00A651]/15 bg-[#ECFDF5]">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0E6B32] lg:col-span-5 lg:aspect-auto lg:min-h-[210px]">
            <img
              src="/assets/aistudio/IMG-20261229-WA0038_38dfefb6.jpg"
              alt="Bénin Maisons — Trouve ta maison au Bénin"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="flex flex-col justify-center gap-4 p-4 sm:p-6 lg:col-span-7">
            <div className="flex flex-col gap-3">
              <div>
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#14181F] sm:text-3xl [text-wrap:balance]">
                  Bénin Maisons — Trouve ta maison au Bénin 🇧🇯
                </h1>
                <p className="mt-1.5 text-sm leading-relaxed text-[#363E4A] sm:text-[15px]">
                  Maison, villa, appartement ou parcelle à Cotonou, Calavi, Godomey ou Fidjrossè : vraies photos par pièce (Extérieur, Salon, Cuisine, Chambres), prix en FCFA et WhatsApp direct du vendeur.
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onGoToPublish}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#FF7A00] px-4 py-2 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#E06800] whitespace-nowrap"
                >
                  Publier gratuitement
                </button>
                <span className="text-sm font-semibold text-[#008A43] tabular-nums whitespace-nowrap">
                  {listings.length} annonces
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-[#00A651]/15 p-4 sm:px-6 sm:py-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-8">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#5A6270]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cherche à Cotonou, Calavi, Godomey..."
              aria-label="Chercher à Cotonou, Calavi, Godomey"
              className="min-h-[48px] w-full rounded-xl border border-[#D8DCE3] bg-white pl-11 pr-10 text-[15px] text-[#14181F] placeholder:text-[#7D8594] outline-none transition-colors focus:border-[#00A651] focus:ring-2 focus:ring-[#00A651]/20"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Effacer la recherche"
                onClick={() => onSearchChange('')}
                className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-[#5A6270] hover:bg-[#F6F7F8] hover:text-[#14181F]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="relative md:col-span-4">
            <SlidersHorizontal
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A6270]"
              aria-hidden="true"
            />
            <select
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              aria-label="Trier les annonces"
              className="min-h-[48px] w-full appearance-none rounded-xl border border-[#D8DCE3] bg-white pl-10 pr-8 text-sm font-medium text-[#14181F] outline-none transition-colors focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20"
            >
              <option value="recommended">VIP & récentes</option>
              <option value="price_asc">Prix croissant</option>
              <option value="price_desc">Prix décroissant</option>
            </select>
          </div>
          </div>
        </div>
      </section>

      {/* Top filter bar: Tous | Calavi | Fidjrossè | Godomey | Cotonou | Parcelles | Maisons | Villas */}
      <section aria-label="Filtres rapides">
        <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {TOP_FILTERS.map(({ key, label }) => {
            const active = activeTopFilter === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => onTopFilterChange(key)}
                className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border px-4 py-2 text-sm font-bold whitespace-nowrap transition-colors ${
                  active
                    ? 'border-[#FF7A00] bg-[#FF7A00] text-white shadow-sm'
                    : 'border-[#E6E8EC] bg-white text-[#14181F] hover:border-[#00A651]/50 hover:bg-[#ECFDF5]'
                }`}
              >
                {label}
                <span
                  className={`text-xs font-semibold tabular-nums ${
                    active ? 'text-white/90' : 'text-[#5A6270]'
                  }`}
                >
                  {filterCounts[key]}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Results grid */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E8EC] pb-3">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-[#00A651]" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-[#14181F]">
              {activeTopFilter === 'tous' ? 'Toutes les propriétés' : activeFilterLabel}
              <span className="ml-2 text-sm font-medium text-[#5A6270] tabular-nums">
                ({filteredListings.length})
              </span>
            </h2>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#F6F7F8] px-3.5 py-2 text-xs font-semibold text-[#14181F] transition-colors hover:bg-[#E6E8EC] whitespace-nowrap shrink-0"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Tout afficher
            </button>
          )}
        </div>

        {filteredListings.length === 0 ? (
          <div className="rounded-2xl border border-[#E6E8EC] bg-[#F6F7F8] px-6 py-12 text-center">
            <p className="font-display text-base font-bold text-[#14181F]">
              Aucune annonce ne correspond à ce filtre
            </p>
            <button
              type="button"
              onClick={onResetFilters}
              className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#FF7A00] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#E06800]"
            >
              Voir toutes les maisons
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredListings.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                isFavorite={favoriteIds.has(listing.id)}
                onOpen={onOpenListing}
                onToggleFavorite={onToggleFavorite}
                onAddPhoto={onAddPhotoToListing}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
