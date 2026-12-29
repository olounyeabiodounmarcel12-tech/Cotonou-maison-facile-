import { useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Camera,
  Check,
  Copy,
  Crown,
  Heart,
  Lock,
  MapPin,
  MessageCircle,
  Phone,
  Share2,
} from 'lucide-react';
import {
  CATEGORY_SHORT_LABELS,
  Listing,
  PaymentMethod,
  buildShareWhatsappUrl,
  buildWhatsappUrl,
  formatPriceLine,
  formatRelativeDate,
} from '../types';
import { MomoPaymentModal } from './MomoPaymentModal';
import { ReplacePhotosModal } from './PhotoPickerSheet';
import { PhotoSwipeGallery } from './PhotoSwipeGallery';

interface ListingDetailPageProps {
  listing: Listing;
  isFavorite: boolean;
  isUnlocked: boolean;
  hasCustomPhotos: boolean;
  defaultPhone: string;
  onBack: () => void;
  onToggleFavorite: (id: string) => void;
  onUnlockConfirm: (
    listingId: string,
    method: PaymentMethod,
    payerPhone: string,
    reference: string,
  ) => void;
  onGoToVip: (listingId: string) => void;
  onReplacePhotos: (listingId: string, newPhotos: string[]) => void;
  onRestorePhotos: (listingId: string) => void;
}

export function ListingDetailPage({
  listing,
  isFavorite,
  isUnlocked,
  hasCustomPhotos,
  defaultPhone,
  onBack,
  onToggleFavorite,
  onUnlockConfirm,
  onGoToVip,
  onReplacePhotos,
  onRestorePhotos,
}: ListingDetailPageProps) {
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [replaceModalOpen, setReplaceModalOpen] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [unlockNotice, setUnlockNotice] = useState('');

  const canSeePhone = isUnlocked || Boolean(listing.isUserOwned);
  const isVipActive =
    listing.isVip && (listing.vipExpiresAtMs === 0 || listing.vipExpiresAtMs > Date.now());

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
        .writeText(
          `${listing.title} — ${formatPriceLine(listing)} (${listing.neighborhood}, Cotonou) sur Cotonou Maison Facile.`,
        )
        .then(() => {
          setCopiedShare(true);
          window.setTimeout(() => setCopiedShare(false), 2500);
        })
        .catch(() => {});
    }
  };

  const handleCallOwner = () => {
    if (!canSeePhone) {
      setUnlockNotice('Payez 500 FCFA par MTN MoMo ou Moov Money pour afficher et appeler le propriétaire.');
      setPayModalOpen(true);
      return;
    }
    window.location.href = `tel:${listing.whatsappPhone.replace(/\s+/g, '')}`;
  };

  const whatsappContactUrl = buildWhatsappUrl(
    listing.whatsappPhone,
    `Bonjour, je vous contacte depuis Cotonou Maison Facile pour l'annonce : "${listing.title}" (${formatPriceLine(listing)} à ${listing.neighborhood}). Est-elle toujours disponible ?`,
  );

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
          Retour aux annonces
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
        <div className="space-y-3 lg:col-span-7">
          <PhotoSwipeGallery
            images={listing.images}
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

          <button
            type="button"
            onClick={() => setReplaceModalOpen(true)}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#E6E8EC] bg-[#F6F7F8] px-4 py-2.5 text-sm font-semibold text-[#14181F] transition-colors hover:border-[#00A651] hover:bg-[#ECFDF5] hover:text-[#008A43]"
          >
            <Camera className="h-4 w-4 text-[#00A651]" aria-hidden="true" />
            {hasCustomPhotos ? 'Modifier mes vraies photos' : 'Remplacer par mes vraies photos'}
          </button>

          {/* Description block */}
          <div className="rounded-2xl border border-[#E6E8EC] bg-white p-5 sm:p-6">
            <h2 className="font-display text-base font-bold text-[#14181F]">Description</h2>
            <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-[#363E4A]">
              {listing.description}
            </p>
          </div>
        </div>

        {/* Purchase / Contact column */}
        <div className="space-y-4 lg:col-span-5 lg:sticky lg:top-24">
          <div className="rounded-2xl border border-[#E6E8EC] bg-white p-5 shadow-sm sm:p-6">
            <p className="font-display text-2xl font-extrabold tracking-tight text-[#FF7A00] tabular-nums sm:text-3xl">
              {formatPriceLine(listing)}
            </p>
            <h1 className="mt-2 font-display text-xl font-bold leading-snug text-[#14181F]">
              {listing.title}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-[#5A6270]">
              <span className="inline-flex items-center gap-1 font-semibold text-[#14181F]">
                <MapPin className="h-4 w-4 text-[#00A651]" aria-hidden="true" />
                {listing.neighborhood}
              </span>
              <span aria-hidden="true">·</span>
              <span>{CATEGORY_SHORT_LABELS[listing.category]}</span>
              <span aria-hidden="true">·</span>
              <span>{formatRelativeDate(listing.createdAtMs)}</span>
            </div>

            <div className="mt-5 grid grid-cols-3 divide-x divide-[#E6E8EC] rounded-xl bg-[#F6F7F8] py-3 text-center">
              <div className="px-2">
                <span className="block text-xs text-[#5A6270]">Type</span>
                <span className="mt-0.5 block text-sm font-bold text-[#14181F]">
                  {listing.transactionType}
                </span>
              </div>
              <div className="px-2">
                <span className="block text-xs text-[#5A6270]">Chambres</span>
                <span className="mt-0.5 block text-sm font-bold text-[#14181F] tabular-nums">
                  {listing.rooms > 0 ? listing.rooms : '—'}
                </span>
              </div>
              <div className="px-2">
                <span className="block text-xs text-[#5A6270]">Surface</span>
                <span className="mt-0.5 block text-sm font-bold text-[#14181F] tabular-nums">
                  {listing.surfaceSqm > 0 ? `${listing.surfaceSqm} m²` : '—'}
                </span>
              </div>
            </div>

            {/* Owner contact card */}
            <div className="mt-5 rounded-xl border border-[#E6E8EC] bg-[#F6F7F8] p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="block text-xs text-[#5A6270]">Propriétaire / Agence</span>
                  <span className="text-sm font-bold text-[#14181F]">{listing.ownerName}</span>
                </div>
                {!canSeePhone && (
                  <Lock className="h-4 w-4 shrink-0 text-[#5A6270]" aria-hidden="true" />
                )}
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-[#E6E8EC] bg-white px-3.5 py-2.5">
                <span className="font-mono text-base font-bold tracking-wide text-[#14181F] tabular-nums">
                  {canSeePhone ? listing.whatsappPhone : listing.maskedPhone}
                </span>
                {canSeePhone && (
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
                )}
              </div>

              {unlockNotice && !canSeePhone && (
                <p className="mt-2 text-xs font-medium text-[#E06800]">{unlockNotice}</p>
              )}
              {canSeePhone && isUnlocked && !listing.isUserOwned && (
                <p className="mt-2 text-xs font-semibold text-[#00A651]">
                  Numéro débloqué avec succès. Vous pouvez contacter le propriétaire.
                </p>
              )}
            </div>

            {/* Action buttons */}
            <div className="mt-5 space-y-2.5">
              {canSeePhone ? (
                <a
                  href={whatsappContactUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#00A651] px-4 py-3 text-[15px] font-bold text-white transition-colors hover:bg-[#008A43]"
                >
                  <MessageCircle className="h-5 w-5" aria-hidden="true" />
                  Écrire sur WhatsApp ({listing.whatsappPhone})
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setUnlockNotice('');
                    setPayModalOpen(true);
                  }}
                  className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#00A651] px-4 py-3 text-[15px] font-bold text-white transition-colors hover:bg-[#008A43]"
                >
                  <MessageCircle className="h-5 w-5" aria-hidden="true" />
                  Voir le numéro WhatsApp
                </button>
              )}

              <button
                type="button"
                onClick={handleCallOwner}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#FF7A00] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#E06800]"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                Appeler le propriétaire
              </button>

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
                  Booster cette annonce en VIP (5 000 FCFA / 7 jours)
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <MomoPaymentModal
        open={payModalOpen}
        title="Voir le numéro WhatsApp"
        subtitle="Payez 500 FCFA par MTN MoMo ou Moov Money pour afficher le numéro complet et contacter le propriétaire."
        amountFcfa={500}
        confirmLabel="Payer 500 FCFA"
        defaultPhone={defaultPhone}
        onClose={() => setPayModalOpen(false)}
        onConfirm={(method, payerPhone, reference) => {
          setPayModalOpen(false);
          setUnlockNotice('');
          onUnlockConfirm(listing.id, method, payerPhone, reference);
        }}
      />

      <ReplacePhotosModal
        open={replaceModalOpen}
        listingTitle={listing.title}
        currentPhotos={listing.images}
        hasCustomPhotos={hasCustomPhotos}
        onClose={() => setReplaceModalOpen(false)}
        onSave={(newPhotos) => onReplacePhotos(listing.id, newPhotos)}
        onRestoreOriginal={() => onRestorePhotos(listing.id)}
      />
    </div>
  );
}
