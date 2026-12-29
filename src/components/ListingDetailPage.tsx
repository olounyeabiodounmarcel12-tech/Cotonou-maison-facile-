import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Camera,
  Check,
  Copy,
  Crown,
  Heart,
  MapPin,
  MessageCircle,
  Phone,
  Share2,
} from 'lucide-react';
import {
  Listing,
  ROOM_SECTIONS,
  RoomPhoto,
  RoomSection,
  buildSellerWhatsappUrl,
  buildShareWhatsappUrl,
  formatPriceLine,
  formatRelativeDate,
  formatSurface,
} from '../types';
import { PhotoPickerSheet } from './PhotoPickerSheet';
import { PhotoSwipeGallery } from './PhotoSwipeGallery';
import { PropertyImage } from './PropertyImage';

interface ListingDetailPageProps {
  listing: Listing;
  isFavorite: boolean;
  onBack: () => void;
  onToggleFavorite: (id: string) => void;
  onGoToVip: (listingId: string) => void;
  onAddRoomPhoto: (listingId: string, section: RoomSection, addedPhotos: string[]) => void;
}

export function ListingDetailPage({
  listing,
  isFavorite,
  onBack,
  onToggleFavorite,
  onGoToVip,
  onAddRoomPhoto,
}: ListingDetailPageProps) {
  const [selectedRoom, setSelectedRoom] = useState<'all' | RoomSection>('all');
  const [pickerSection, setPickerSection] = useState<RoomSection | null>(null);
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  const isVipActive =
    listing.isVip && (listing.vipExpiresAtMs === 0 || listing.vipExpiresAtMs > Date.now());
  const locationLabel = listing.subNeighborhood || listing.neighborhood;
  const whatsappContactUrl = buildSellerWhatsappUrl(listing);

  const allRoomPhotos = useMemo<RoomPhoto[]>(() => {
    if (listing.roomPhotos && listing.roomPhotos.length > 0) {
      return listing.roomPhotos;
    }
    return listing.images.map((url, idx) => ({
      url,
      section: idx === 0 ? 'exterieur' : 'chambre',
      label: idx === 0 ? 'Extérieur' : `Photo ${idx + 1}`,
      fallbackUrl: listing.fallbackImage,
    }));
  }, [listing]);

  const sectionCounts = useMemo<Record<RoomSection, number>>(() => {
    const counts: Record<RoomSection, number> = {
      exterieur: 0,
      salon: 0,
      cuisine: 0,
      chambre: 0,
      salle_de_bain: 0,
    };
    for (const p of allRoomPhotos) {
      counts[p.section] += 1;
    }
    return counts;
  }, [allRoomPhotos]);

  const visiblePhotos = useMemo<RoomPhoto[]>(() => {
    if (selectedRoom === 'all') return allRoomPhotos;
    return allRoomPhotos.filter((p) => p.section === selectedRoom);
  }, [allRoomPhotos, selectedRoom]);

  const bedroomPhotos = useMemo(
    () => allRoomPhotos.filter((p) => p.section === 'chambre'),
    [allRoomPhotos],
  );

  const activeSectionLabel =
    selectedRoom === 'all'
      ? 'Toutes les photos'
      : ROOM_SECTIONS.find((s) => s.key === selectedRoom)?.label || '';

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard.writeText(listing.whatsappPhone);
      setCopiedPhone(true);
      window.setTimeout(() => setCopiedPhone(false), 2000);
    } catch {
      setCopiedPhone(false);
    }
  };

  const handleShare = () => {
    const shareUrl = buildShareWhatsappUrl(listing);
    const link = document.createElement('a');
    link.href = shareUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
    if (navigator.clipboard) {
      navigator.clipboard
        .writeText(`${listing.title} — ${formatPriceLine(listing)} (${locationLabel}) sur Bénin Maisons.`)
        .then(() => {
          setCopiedShare(true);
          window.setTimeout(() => setCopiedShare(false), 2500);
        })
        .catch(() => {});
    }
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Top back bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#E6E8EC] bg-white px-4 py-2 text-sm font-semibold text-[#14181F] transition-colors hover:bg-[#F6F7F8]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Retour
        </button>

        <button
          type="button"
          aria-pressed={isFavorite}
          onClick={() => onToggleFavorite(listing.id)}
          className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors ${
            isFavorite
              ? 'border-[#FF7A00] bg-[#FFF4E8] text-[#FF7A00]'
              : 'border-[#E6E8EC] bg-white text-[#14181F] hover:bg-[#F6F7F8]'
          }`}
        >
          <Heart
            className={`h-4 w-4 ${isFavorite ? 'fill-[#FF7A00] text-[#FF7A00]' : ''}`}
            aria-hidden="true"
          />
          {isFavorite ? 'Enregistrée' : 'Favori'}
        </button>
      </div>

      {/* Main 2-column detail layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Gallery column */}
        <div className="space-y-4 lg:col-span-7">
          {visiblePhotos.length > 0 ? (
            <PhotoSwipeGallery
              images={visiblePhotos.map((p) => p.url)}
              slides={visiblePhotos.map((p) => ({
                url: p.url,
                label: p.details ? `${p.label} — ${p.details}` : p.label,
                fallbackUrl: p.fallbackUrl || listing.fallbackImage,
              }))}
              title={listing.title}
              overlayTopLeft={
                <>
                  {isVipActive && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#F59E0B] px-2.5 py-1 text-xs font-bold text-[#14181F] shadow-sm">
                      <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                      VIP
                    </span>
                  )}
                  {listing.isVerified && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#00A651] px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
                      <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Vérifiée
                    </span>
                  )}
                </>
              }
            />
          ) : (
            <div className="flex aspect-[4/3] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D8DCE3] bg-[#F6F7F8] px-6 text-center">
              <Camera className="h-9 w-9 text-[#00A651]" aria-hidden="true" />
              <p className="mt-3 font-display text-base font-bold text-[#14181F]">
                Aucune photo ajoutée pour « {activeSectionLabel} »
              </p>
              <p className="mt-1 text-sm text-[#5A6270]">
                {selectedRoom === 'salle_de_bain' && listing.bathrooms
                  ? `Cette propriété dispose de ${listing.bathrooms} ${listing.bathrooms > 1 ? 'salles de bain' : 'salle de bain'}.`
                  : 'Ajoutez une photo réelle depuis votre galerie ou votre téléphone.'}
              </p>
              {selectedRoom !== 'all' && (
                <button
                  type="button"
                  onClick={() => setPickerSection(selectedRoom)}
                  className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#00A651] px-4 py-2 text-sm font-bold text-white hover:bg-[#008A43]"
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  Ajouter photo {activeSectionLabel}
                </button>
              )}
            </div>
          )}

          {/* 5 Room Buttons right under the gallery: Extérieur | Salon | Cuisine | Chambres | Salle de bain */}
          <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {ROOM_SECTIONS.map(({ key, label }) => {
              const active = selectedRoom === key;
              const count = sectionCounts[key];
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedRoom((prev) => (prev === key ? 'all' : key))}
                  className={`inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold whitespace-nowrap transition-colors sm:text-sm ${
                    active
                      ? 'border-[#00A651] bg-[#00A651] text-white shadow-sm'
                      : 'border-[#E6E8EC] bg-white text-[#14181F] hover:border-[#00A651]/50 hover:bg-[#ECFDF5]'
                  }`}
                >
                  {label}
                  {count > 0 && (
                    <span
                      className={`tabular-nums text-xs ${
                        active ? 'text-white/90' : 'text-[#5A6270]'
                      }`}
                    >
                      ({count})
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {selectedRoom !== 'all' && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setSelectedRoom('all')}
                className="text-xs font-semibold text-[#FF7A00] hover:underline"
              >
                Voir toutes les photos ({allRoomPhotos.length})
              </button>
              <button
                type="button"
                onClick={() => setPickerSection(selectedRoom)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#E6E8EC] bg-[#F6F7F8] px-3 py-1.5 text-xs font-bold text-[#14181F] hover:border-[#FF7A00] hover:bg-[#FFF4E8]"
              >
                <Camera className="h-3.5 w-3.5 text-[#FF7A00]" aria-hidden="true" />
                Ajouter photo {activeSectionLabel}
              </button>
            </div>
          )}

          {/* Detailed bedrooms list when "Chambres" is clicked */}
          {selectedRoom === 'chambre' && bedroomPhotos.length > 0 && (
            <div className="space-y-3 rounded-2xl border border-[#E6E8EC] bg-white p-4 sm:p-5">
              <h2 className="font-display text-base font-bold text-[#14181F]">
                Détails des chambres
              </h2>
              <div className="space-y-3">
                {bedroomPhotos.map((room, idx) => (
                  <div
                    key={`bedroom-${idx}`}
                    className="flex items-center gap-3.5 rounded-xl border border-[#E6E8EC] bg-[#F6F7F8] p-2.5"
                  >
                    <PropertyImage
                      src={room.url}
                      fallbackSrc={room.fallbackUrl || listing.fallbackImage}
                      alt={room.label}
                      className="h-20 w-28 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0">
                      <p className="font-display text-sm font-bold text-[#14181F]">
                        {room.label || `Chambre ${idx + 1}`}
                      </p>
                      <p className="mt-0.5 text-sm text-[#5A6270]">
                        {room.details || 'Lit double, Clim, Salle de bain privée'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Description block */}
          <div className="rounded-2xl border border-[#E6E8EC] bg-white p-5 sm:p-6">
            <h2 className="font-display text-base font-bold text-[#14181F]">Description</h2>
            <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-[#363E4A]">
              {listing.description}
            </p>
          </div>
        </div>

        {/* Contact column */}
        <div className="space-y-4 lg:col-span-5 lg:sticky lg:top-24">
          <div className="rounded-2xl border border-[#E6E8EC] bg-white p-5 shadow-sm sm:p-6">
            <p className="font-display text-3xl font-extrabold tracking-tight text-[#FF7A00] tabular-nums">
              {formatPriceLine(listing)}
            </p>
            <h1 className="mt-2 font-display text-xl font-bold leading-snug text-[#14181F]">
              {listing.title}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-[#5A6270]">
              <span className="inline-flex items-center gap-1 font-semibold text-[#14181F]">
                <MapPin className="h-4 w-4 text-[#00A651]" aria-hidden="true" />
                {locationLabel}
              </span>
              {listing.titleDeed && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#008A43]">{listing.titleDeed}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>{formatRelativeDate(listing.createdAtMs)}</span>
            </div>

            <div className="mt-5 grid grid-cols-3 divide-x divide-[#E6E8EC] rounded-xl bg-[#F6F7F8] py-3 text-center">
              <div className="px-2">
                <span className="block text-xs text-[#5A6270]">Surface</span>
                <span className="mt-0.5 block text-sm font-bold text-[#14181F] tabular-nums">
                  {listing.surfaceSqm > 0 ? formatSurface(listing.surfaceSqm) : '—'}
                </span>
              </div>
              <div className="px-2">
                <span className="block text-xs text-[#5A6270]">Chambres</span>
                <span className="mt-0.5 block text-sm font-bold text-[#14181F] tabular-nums">
                  {listing.rooms > 0 ? listing.rooms : '—'}
                </span>
              </div>
              <div className="px-2">
                <span className="block text-xs text-[#5A6270]">Salles de bain</span>
                <span className="mt-0.5 block text-sm font-bold text-[#14181F] tabular-nums">
                  {listing.bathrooms && listing.bathrooms > 0 ? listing.bathrooms : '—'}
                </span>
              </div>
            </div>

            {/* Direct seller WhatsApp contact */}
            <div className="mt-5 rounded-xl border border-[#E6E8EC] bg-[#F6F7F8] p-4">
              <span className="block text-xs text-[#5A6270]">Vendeur</span>
              <span className="text-sm font-bold text-[#14181F]">{listing.ownerName}</span>

              <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-[#E6E8EC] bg-white px-3.5 py-2.5">
                <span className="font-mono text-base font-bold tracking-wide text-[#14181F] tabular-nums">
                  {listing.whatsappPhone}
                </span>
                <button
                  type="button"
                  onClick={handleCopyPhone}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[#F6F7F8] px-2.5 text-xs font-semibold text-[#14181F] hover:bg-[#E6E8EC]"
                >
                  {copiedPhone ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#00A651]" aria-hidden="true" />
                      Copié
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copier
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Action buttons */}
            <div className="mt-5 space-y-2.5">
              <a
                href={whatsappContactUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#00A651] px-4 py-3 text-[15px] font-bold text-white transition-colors hover:bg-[#008A43]"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                WhatsApp
              </a>

              <a
                href={`tel:${listing.whatsappPhone.replace(/\s+/g, '')}`}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#FF7A00] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#E06800]"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                Appeler
              </a>

              <button
                type="button"
                onClick={handleShare}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#E6E8EC] bg-white px-4 py-2.5 text-sm font-semibold text-[#14181F] transition-colors hover:bg-[#F6F7F8]"
              >
                <Share2 className="h-4 w-4 text-[#00A651]" aria-hidden="true" />
                {copiedShare ? 'Message copié pour WhatsApp !' : 'Partager sur WhatsApp'}
              </button>

              {!isVipActive && (
                <button
                  type="button"
                  onClick={() => onGoToVip(listing.id)}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#F5D270] bg-[#FFFBEB] px-4 py-2 text-xs font-bold text-[#9A6B00] transition-colors hover:bg-[#FEF3C7]"
                >
                  <Crown className="h-4 w-4 text-[#D99B00]" aria-hidden="true" />
                  Mettre en VIP (5 000 FCFA / 7 jours)
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <PhotoPickerSheet
        open={Boolean(pickerSection)}
        remainingSlots={6}
        onClose={() => setPickerSection(null)}
        onPhotosAdded={(added) => {
          if (pickerSection) {
            onAddRoomPhoto(listing.id, pickerSection, added);
          }
          setPickerSection(null);
        }}
      />
    </div>
  );
}
