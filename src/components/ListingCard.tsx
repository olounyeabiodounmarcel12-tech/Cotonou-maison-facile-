import { BadgeCheck, Camera, Crown, Heart, MessageCircle } from 'lucide-react';
import {
  Listing,
  buildSellerWhatsappUrl,
  formatPriceLine,
  formatSurface,
} from '../types';
import { PhotoSwipeGallery } from './PhotoSwipeGallery';

interface ListingCardProps {
  listing: Listing;
  isFavorite: boolean;
  onOpen: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onAddPhoto?: (listing: Listing) => void;
}

export function ListingCard({
  listing,
  isFavorite,
  onOpen,
  onToggleFavorite,
  onAddPhoto,
}: ListingCardProps) {
  const isVipActive =
    listing.isVip && (listing.vipExpiresAtMs === 0 || listing.vipExpiresAtMs > Date.now());
  const locationLabel = listing.subNeighborhood || listing.neighborhood;
  const whatsappUrl = buildSellerWhatsappUrl(listing);

  const slides =
    listing.roomPhotos && listing.roomPhotos.length > 0
      ? listing.roomPhotos.map((p) => ({
          url: p.url,
          label: p.label,
          fallbackUrl: p.fallbackUrl || listing.fallbackImage,
        }))
      : listing.images.map((url) => ({
          url,
          fallbackUrl: listing.fallbackImage,
        }));

  return (
    <article
      className={`group relative flex h-full flex-col overflow-hidden rounded-2xl border bg-white transition-shadow duration-200 hover:shadow-md ${
        isVipActive ? 'border-[#E8B840]' : 'border-[#E6E8EC]'
      }`}
    >
      <div className="relative">
        <PhotoSwipeGallery
          images={listing.images}
          slides={slides}
          title={listing.title}
          compact
          showThumbnails={false}
          onTapImage={() => onOpen(listing.id)}
          overlayTopLeft={
            <>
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
            </>
          }
        />

        <button
          type="button"
          aria-label={isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          aria-pressed={isFavorite}
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(listing.id);
          }}
          className="absolute right-2.5 top-2.5 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-[#14181F] shadow-sm transition-transform active:scale-95 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7A00]"
        >
          <Heart
            className={`h-5 w-5 transition-colors ${
              isFavorite ? 'fill-[#FF7A00] text-[#FF7A00]' : 'text-[#5A6270]'
            }`}
            aria-hidden="true"
          />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4">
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
          className="cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7A00] rounded-lg"
        >
          <p className="font-display text-xl font-extrabold tracking-tight text-[#FF7A00] tabular-nums">
            {formatPriceLine(listing)}
          </p>

          <h3 className="mt-1 line-clamp-2 font-display text-[15px] font-bold leading-snug text-[#14181F]">
            {listing.title}
          </h3>

          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-[#5A6270]">
            <span className="font-semibold text-[#14181F]">{locationLabel}</span>
            {listing.surfaceSqm > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{formatSurface(listing.surfaceSqm)}</span>
              </>
            )}
            {listing.rooms > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {listing.rooms} {listing.rooms > 1 ? 'chambres' : 'chambre'}
                </span>
              </>
            )}
            {listing.titleDeed && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-[#008A43]">{listing.titleDeed}</span>
              </>
            )}
          </div>
        </div>

        <div className="mt-auto pt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#00A651] px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-[#008A43] whitespace-nowrap"
          >
            <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            WhatsApp
          </a>

          {onAddPhoto && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onAddPhoto(listing);
              }}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#E6E8EC] bg-[#F6F7F8] px-3 py-2 text-xs font-bold text-[#14181F] transition-colors hover:border-[#FF7A00] hover:bg-[#FFF4E8] hover:text-[#E06800] whitespace-nowrap"
            >
              <Camera className="h-3.5 w-3.5 shrink-0 text-[#FF7A00]" aria-hidden="true" />
              Ajouter une photo
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
