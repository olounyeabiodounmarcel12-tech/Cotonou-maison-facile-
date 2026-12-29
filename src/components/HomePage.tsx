import {
  Building2,
  Home,
  KeyRound,
  MapPin,
  Search,
  SlidersHorizontal,
  Store,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  Listing,
  ListingCategory,
  NEIGHBORHOODS,
  Neighborhood,
  SortOption,
} from '../types';
import { ListingCard } from './ListingCard';

interface HomePageProps {
  listings: Listing[];
  filteredListings: Listing[];
  categoryCounts: Record<ListingCategory, number>;
  searchQuery: string;
  selectedCategory: ListingCategory | null;
  selectedNeighborhood: 'Tous' | Neighborhood;
  sortBy: SortOption;
  favoriteIds: Set<string>;
  onSearchChange: (val: string) => void;
  onCategoryToggle: (cat: ListingCategory) => void;
  onNeighborhoodChange: (val: 'Tous' | Neighborhood) => void;
  onSortChange: (val: SortOption) => void;
  onResetFilters: () => void;
  onOpenListing: (id: string) => void;
  onToggleFavorite: (id: string) => void;
}

const BIG_CATEGORIES: {
  id: ListingCategory;
  label: string;
  icon: typeof Home;
}[] = [
  { id: 'louer', label: 'Maisons à louer', icon: KeyRound },
  { id: 'vendre', label: 'Maisons à vendre', icon: Home },
  { id: 'terrain', label: 'Terrains', icon: Building2 },
  { id: 'boutique', label: 'Boutiques', icon: Store },
];

export function HomePage({
  listings,
  filteredListings,
  categoryCounts,
  searchQuery,
  selectedCategory,
  selectedNeighborhood,
  sortBy,
  favoriteIds,
  onSearchChange,
  onCategoryToggle,
  onNeighborhoodChange,
  onSortChange,
  onResetFilters,
  onOpenListing,
  onToggleFavorite,
}: HomePageProps) {
  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedCategory !== null ||
    selectedNeighborhood !== 'Tous';

  return (
    <div className="space-y-6 pb-8">
      {/* Search + Neighborhood filter band */}
      <section className="rounded-2xl bg-[#FFF4E8] p-4 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#14181F] sm:text-3xl [text-wrap:balance]">
              Trouvez votre logement à Cotonou facilement
            </h1>
            <p className="mt-1.5 text-sm text-[#5A6270] sm:text-[15px]">
              Maisons, chambres, terrains et boutiques vérifiés à Godomey, Agla, Fidjrossè, Calavi et Akpakpa.
            </p>
          </div>
          <p className="text-sm font-semibold text-[#14181F] tabular-nums whitespace-nowrap shrink-0">
            {listings.length} annonces disponibles
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#5A6270]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cherche maison, quartier..."
              aria-label="Chercher une maison ou un quartier"
              className="min-h-[48px] w-full rounded-xl border border-[#E6E8EC] bg-white pl-11 pr-10 text-[15px] text-[#14181F] placeholder:text-[#7D8594] outline-none transition-colors focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20"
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

          <div className="relative md:col-span-3">
            <MapPin
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#00A651]"
              aria-hidden="true"
            />
            <select
              value={selectedNeighborhood}
              onChange={(e) => onNeighborhoodChange(e.target.value as 'Tous' | Neighborhood)}
              aria-label="Filtrer par quartier"
              className="min-h-[48px] w-full appearance-none rounded-xl border border-[#E6E8EC] bg-white pl-10 pr-8 text-sm font-medium text-[#14181F] outline-none transition-colors focus:border-[#00A651] focus:ring-2 focus:ring-[#00A651]/20"
            >
              <option value="Tous">Tous les quartiers</option>
              {NEIGHBORHOODS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          <div className="relative md:col-span-3">
            <SlidersHorizontal
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A6270]"
              aria-hidden="true"
            />
            <select
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              aria-label="Trier les annonces"
              className="min-h-[48px] w-full appearance-none rounded-xl border border-[#E6E8EC] bg-white pl-10 pr-8 text-sm font-medium text-[#14181F] outline-none transition-colors focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20"
            >
              <option value="recommended">VIP & récentes</option>
              <option value="price_asc">Prix croissant</option>
              <option value="price_desc">Prix décroissant</option>
            </select>
          </div>
        </div>
      </section>

      {/* 4 Big clickable category filter buttons */}
      <section aria-label="Filtrer par catégorie">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {BIG_CATEGORIES.map(({ id, label, icon: Icon }) => {
            const active = selectedCategory === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => onCategoryToggle(id)}
                className={`flex min-h-[76px] items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left transition-all duration-150 active:scale-[0.98] ${
                  active
                    ? 'border-[#FF7A00] bg-[#FF7A00] text-white shadow-md shadow-[#FF7A00]/20'
                    : 'border-[#E6E8EC] bg-white text-[#14181F] hover:border-[#FF7A00]/50 hover:bg-[#FFF9F3]'
                }`}
              >
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                    active ? 'bg-white/20 text-white' : 'bg-[#FFF4E8] text-[#FF7A00]'
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-display text-sm font-bold sm:text-[15px]">
                    {label}
                  </span>
                  <span
                    className={`mt-0.5 block text-xs tabular-nums ${
                      active ? 'text-white/90' : 'text-[#5A6270]'
                    }`}
                  >
                    {categoryCounts[id]} {categoryCounts[id] > 1 ? 'annonces' : 'annonce'}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Listings header + reset */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E8EC] pb-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#14181F] sm:text-xl">
              {selectedCategory ? CATEGORY_LABELS[selectedCategory] : 'Toutes les annonces'}
              {selectedNeighborhood !== 'Tous' ? ` à ${selectedNeighborhood}` : ''}
            </h2>
            <p className="text-xs text-[#5A6270] tabular-nums sm:text-sm">
              {filteredListings.length}{' '}
              {filteredListings.length > 1 ? 'résultats trouvés' : 'résultat trouvé'}
              {hasActiveFilters ? ' avec vos filtres' : ' · Les annonces VIP apparaissent en premier'}
            </p>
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
              Aucune annonce ne correspond à votre recherche
            </p>
            <p className="mt-1.5 text-sm text-[#5A6270]">
              Essayez un autre quartier ou effacez les filtres pour voir toutes les offres à Cotonou.
            </p>
            <button
              type="button"
              onClick={onResetFilters}
              className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#FF7A00] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#E06800]"
            >
              Voir toutes les annonces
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
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
