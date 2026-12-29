import { BadgeCheck, Crown, Heart } from 'lucide-react';
import {
  CATEGORY_SHORT_LABELS,
  Listing,
  formatPriceLine,
} from '../types';
import { PropertyImage } from './PropertyImage';

interface ListingCardProps {
  listing: Listing;
  isFavorite: boolean;
  onOpen: (id: string) => void;
  onToggleFavorite: (id: string) => void;
}

export function ListingCard({
  listing,
  isFavorite,
  onOpen,
  onToggleFavorite,
}: ListingCardProps) {
  const isVipActive = listing.isVip && (listing.vipExpiresAtMs === 0 || listing.vipExpiresAtMs > Date.now());

  return (
    <article
      className={`group relative flex h-full flex-col overflow-hidden rounded-2xl border bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
        isVipActive ? 'border-[#E8B840]' : 'border-[#E6E8EC]'
      }`}
    >
      <div
        role="button"
        tabIndex={0}
        onClick={() => onOpen(listing.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpen(listing.id);
          }
        }}
        className="relative aspect-[4/3] w-full cursor-pointer overflow-hidden bg-[#F6F7F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7A00]"
      >
        <PropertyImage
          src={listing.images[0] || ''}
          alt={listing.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/45 to-transparent" />

        <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2">
          {isVipActive && (
            <span className="inline-flex items-center gap-1 rounded-md bg-[#F59E0B] px-2 py-1 text-xs font-bold text-[#14181F] shadow-sm">
              <Crown className="h-3.5 w-3.5" aria-hidden="true" />
              VIP
            </span>
          )}
          {listing.isVerified && (
            <span className="inline-flex items-center gap-1 rounded-md bg-[#00A651] px-2 py-1 text-xs font-semibold text-white shadow-sm">
              <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Vérifiée
            </span>
          )}
        </div>

        {listing.images.length > 1 && (
          <span className="pointer-events-none absolute bottom-2.5 right-2.5 rounded-md bg-black/65 px-2 py-0.5 text-xs font-semibold text-white tabular-nums">
            {listing.images.length} photos
          </span>
        )}
      </div>

      <button
        type="button"
        aria-label={isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
        aria-pressed={isFavorite}
        onClick={(e) => {
          e.stopPropagation();
          onToggleFavorite(listing.id);
        }}
        className="absolute right-2.5 top-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-[#14181F] shadow-sm transition-transform active:scale-95 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7A00]"
      >
        <Heart
          className={`h-5 w-5 transition-colors ${
            isFavorite ? 'fill-[#FF7A00] text-[#FF7A00]' : 'text-[#5A6270]'
          }`}
          aria-hidden="true"
        />
      </button>

      <div
        role="button"
        tabIndex={0}
        onClick={() => onOpen(listing.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpen(listing.id);
          }
        }}
        className="flex flex-1 cursor-pointer flex-col p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FF7A00]"
      >
        <p className="font-display text-lg font-extrabold tracking-tight text-[#FF7A00] tabular-nums">
          {formatPriceLine(listing)}
        </p>

        <h3 className="mt-1 line-clamp-2 font-display text-[15px] font-bold leading-snug text-[#14181F]">
          {listing.title}
        </h3>

        <div className="mt-auto pt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-[#5A6270]">
          <span className="font-medium text-[#14181F]">{listing.neighborhood}</span>
          <span aria-hidden="true">·</span>
          <span>{CATEGORY_SHORT_LABELS[listing.category]}</span>
          {listing.rooms > 0 ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {listing.rooms} {listing.rooms > 1 ? 'chambres' : 'chambre'}
              </span>
            </>
          ) : listing.surfaceSqm > 0 ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{listing.surfaceSqm} m²</span>
            </>
          ) : null}
        </div>
      </div>
    </article>
  );
}
