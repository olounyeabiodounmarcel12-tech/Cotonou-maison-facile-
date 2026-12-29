import { useState } from 'react';
import { Check, Crown, TrendingUp } from 'lucide-react';
import { Listing, PaymentMethod, formatPriceLine } from '../types';
import { MomoPaymentModal } from './MomoPaymentModal';
import { PropertyImage } from './PropertyImage';

interface VipPageProps {
  listings: Listing[];
  preselectedListingId: string | null;
  defaultPhone: string;
  onActivateVip: (
    listingId: string,
    method: PaymentMethod,
    payerPhone: string,
    reference: string,
  ) => void;
  onOpenListing: (id: string) => void;
}

export function VipPage({
  listings,
  preselectedListingId,
  defaultPhone,
  onActivateVip,
  onOpenListing,
}: VipPageProps) {
  const candidateListings = [...listings].sort((a, b) => {
    if (a.isUserOwned && !b.isUserOwned) return -1;
    if (!a.isUserOwned && b.isUserOwned) return 1;
    return b.createdAtMs - a.createdAtMs;
  });

  const initialId =
    preselectedListingId && candidateListings.some((l) => l.id === preselectedListingId)
      ? preselectedListingId
      : candidateListings.find((l) => !l.isVip)?.id || candidateListings[0]?.id || '';

  const [selectedId, setSelectedId] = useState(initialId);
  const [modalOpen, setModalOpen] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const selectedListing = listings.find((l) => l.id === selectedId) || null;
  const vipListings = listings.filter(
    (l) => l.isVip && (l.vipExpiresAtMs === 0 || l.vipExpiresAtMs > Date.now()),
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-10">
      {/* Offer Card */}
      <section className="overflow-hidden rounded-2xl border-2 border-[#E8B840] bg-gradient-to-br from-[#FFFBEB] via-white to-[#FFF4E8] p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[#F59E0B] px-2.5 py-1 text-xs font-bold text-[#14181F]">
              <Crown className="h-3.5 w-3.5" aria-hidden="true" />
              Offre VIP
            </span>
            <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-[#14181F] sm:text-3xl">
              Louez ou vendez plus vite à Cotonou
            </h1>
            <p className="mt-1.5 text-sm text-[#5A6270]">
              Placez votre annonce tout en haut de l’accueil pendant 7 jours avec le badge doré VIP.
            </p>
          </div>
          <div className="shrink-0 text-left sm:text-right">
            <p className="font-display text-3xl font-extrabold text-[#14181F] tabular-nums">
              5 000 FCFA
            </p>
            <p className="text-sm font-medium text-[#9A6B00]">pour 7 jours</p>
          </div>
        </div>

        <ul className="mt-5 grid grid-cols-1 gap-2.5 text-sm text-[#14181F] sm:grid-cols-3">
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0 text-[#00A651]" aria-hidden="true" />
            En tête de page d’accueil
          </li>
          <li className="flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0 text-[#00A651]" aria-hidden="true" />
            Badge doré VIP visible
          </li>
          <li className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 shrink-0 text-[#FF7A00]" aria-hidden="true" />
            Prioritaire sur tous les filtres
          </li>
        </ul>

        <div className="mt-6 space-y-3 rounded-xl bg-white p-4 border border-[#E6E8EC]">
          <label htmlFor="vip-select" className="block text-sm font-semibold text-[#14181F]">
            Choisissez l’annonce à mettre en VIP
          </label>
          <select
            id="vip-select"
            value={selectedId}
            onChange={(e) => {
              setSelectedId(e.target.value);
              setSuccessMsg('');
            }}
            className="min-h-[48px] w-full rounded-xl border border-[#D8DCE3] bg-white px-3.5 text-sm font-medium text-[#14181F] outline-none focus:border-[#D99B00] focus:ring-2 focus:ring-[#F59E0B]/20"
          >
            {candidateListings.map((item) => (
              <option key={item.id} value={item.id}>
                {item.isUserOwned ? '[Mon annonce] ' : ''}
                {item.title} — {item.neighborhood} ({formatPriceLine(item)})
                {item.isVip ? ' [Déjà VIP]' : ''}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={!selectedListing}
            onClick={() => setModalOpen(true)}
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#FF7A00] px-5 py-3 text-base font-bold text-white shadow-sm transition-colors hover:bg-[#E06800] disabled:opacity-50"
          >
            <Crown className="h-5 w-5" aria-hidden="true" />
            Devenir VIP - 5000 FCFA / 7 jours
          </button>

          {successMsg && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#ECFDF5] px-4 py-3 text-sm font-semibold text-[#008A43]">
              <span>{successMsg}</span>
              {selectedListing && (
                <button
                  type="button"
                  onClick={() => onOpenListing(selectedListing.id)}
                  className="underline hover:text-[#14181F]"
                >
                  Voir l’annonce
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Currently VIP */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-[#14181F]">
          Annonces VIP en cours ({vipListings.length})
        </h2>
        <div className="divide-y divide-[#E6E8EC] overflow-hidden rounded-2xl border border-[#E6E8EC] bg-white">
          {vipListings.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onOpenListing(item.id)}
              className="flex w-full items-center gap-4 p-3.5 text-left transition-colors hover:bg-[#F6F7F8]"
            >
              <PropertyImage
                src={item.images[0] || ''}
                alt={item.title}
                className="h-16 w-20 shrink-0 rounded-xl object-cover"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded bg-[#F59E0B] px-1.5 py-0.5 text-[11px] font-bold text-[#14181F]">
                    VIP
                  </span>
                  <span className="truncate font-display text-sm font-bold text-[#14181F]">
                    {item.title}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#5A6270] tabular-nums">
                  {formatPriceLine(item)} · {item.neighborhood}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      <MomoPaymentModal
        open={modalOpen}
        title="Passer l’annonce en VIP"
        subtitle={
          selectedListing
            ? `Activez le badge doré VIP pendant 7 jours pour "${selectedListing.title}".`
            : 'Paiement par MTN MoMo ou Moov Money.'
        }
        amountFcfa={5000}
        confirmLabel="Payer 5 000 FCFA"
        defaultPhone={defaultPhone}
        onClose={() => setModalOpen(false)}
        onConfirm={(method, payerPhone, reference) => {
          setModalOpen(false);
          if (!selectedListing) return;
          onActivateVip(selectedListing.id, method, payerPhone, reference);
          setSuccessMsg(
            `Bravo ! "${selectedListing.title}" est maintenant en VIP en haut de l’accueil pendant 7 jours.`,
          );
        }}
      />
    </div>
  );
}
