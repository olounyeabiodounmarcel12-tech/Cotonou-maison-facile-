import { useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Crown,
  ImagePlus,
  MessageCircle,
} from 'lucide-react';
import {
  Listing,
  ListingCategory,
  NEIGHBORHOODS,
  Neighborhood,
  SUPPORT_WHATSAPP_NUMBER,
  TransactionType,
  buildWhatsappUrl,
  formatFcfa,
  maskPhoneNumber,
} from '../types';
import { MAX_PHOTOS } from '../utils/photoStore';
import { PhotoPickerSheet } from './PhotoPickerSheet';
import { PhotoSwipeGallery } from './PhotoSwipeGallery';

interface PublishPageProps {
  currentUserId: string;
  defaultDisplayName: string;
  defaultWhatsapp: string;
  onPublish: (listing: Listing) => void;
  onOpenListing: (id: string) => void;
  onGoToVip: (id: string) => void;
}

export function PublishPage({
  currentUserId,
  defaultDisplayName,
  defaultWhatsapp,
  onPublish,
  onOpenListing,
  onGoToVip,
}: PublishPageProps) {
  const [title, setTitle] = useState('');
  const [transactionType, setTransactionType] = useState<TransactionType>('Louer');
  const [kind, setKind] = useState<'maison' | 'terrain' | 'boutique'>('maison');
  const [priceText, setPriceText] = useState('');
  const [neighborhood, setNeighborhood] = useState<Neighborhood>('Godomey');
  const [roomsText, setRoomsText] = useState('2');
  const [surfaceText, setSurfaceText] = useState('');
  const [description, setDescription] = useState('');
  const [whatsappPhone, setWhatsappPhone] = useState(defaultWhatsapp || '+229 01 ');
  const [photos, setPhotos] = useState<string[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState('');
  const [publishedListing, setPublishedListing] = useState<Listing | null>(null);

  const resolveCategory = (): ListingCategory => {
    if (kind === 'terrain') return 'terrain';
    if (kind === 'boutique') return 'boutique';
    return transactionType === 'Louer' ? 'louer' : 'vendre';
  };

  const handlePhotosAdded = (newPhotos: string[]) => {
    setPhotos((prev) => [...prev, ...newPhotos].slice(0, MAX_PHOTOS));
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(priceText.replace(/\s+/g, '').replace(/[^\d]/g, ''));
    const numericRooms = kind === 'maison' ? Math.max(0, Number(roomsText) || 0) : 0;
    const numericSurface = Math.max(0, Number(surfaceText.replace(/[^\d]/g, '')) || 0);
    const digitsPhone = whatsappPhone.replace(/\D/g, '');

    if (photos.length === 0) {
      setError('Ajoutez au moins une vraie photo avec le bouton "Ajouter des photos".');
      return;
    }
    if (title.trim().length < 4) {
      setError('Veuillez donner un titre clair à votre annonce (4 caractères minimum).');
      return;
    }
    if (!numericPrice || numericPrice < 1000) {
      setError('Veuillez indiquer un prix valide en FCFA (ex: 150000).');
      return;
    }
    if (description.trim().length < 10) {
      setError('Veuillez décrire votre bien en quelques mots (10 caractères minimum).');
      return;
    }
    if (digitsPhone.length < 8) {
      setError('Veuillez entrer un numéro WhatsApp valide (ex: +229 01 97 00 00 00).');
      return;
    }

    const finalListing: Listing = {
      id: `cmf-${Date.now()}`,
      ownerId: currentUserId,
      ownerName: defaultDisplayName || 'Propriétaire Cotonou',
      title: title.trim(),
      category: resolveCategory(),
      transactionType: kind === 'terrain' ? 'Vendre' : transactionType,
      priceFcfa: numericPrice,
      neighborhood,
      rooms: numericRooms,
      surfaceSqm: numericSurface,
      description: description.trim(),
      images: photos.slice(0, MAX_PHOTOS),
      maskedPhone: maskPhoneNumber(whatsappPhone),
      whatsappPhone: whatsappPhone.trim(),
      isVerified: false,
      isVip: false,
      vipExpiresAtMs: 0,
      status: 'active',
      createdAtMs: Date.now(),
      isUserOwned: true,
    };

    setError('');
    onPublish(finalListing);
    setPublishedListing(finalListing);
  };

  if (publishedListing) {
    const validationWhatsappUrl = buildWhatsappUrl(
      SUPPORT_WHATSAPP_NUMBER,
      `Bonjour Cotonou Maison Facile ! Je viens de publier l'annonce "${publishedListing.title}" (${formatFcfa(publishedListing.priceFcfa)} à ${publishedListing.neighborhood}). Voici la capture de mon paiement MoMo de 1 000 FCFA pour validation.`,
    );

    return (
      <div className="mx-auto max-w-xl py-4 pb-10 space-y-4">
        <PhotoSwipeGallery
          images={publishedListing.images}
          title={publishedListing.title}
        />

        <div className="rounded-2xl border border-[#00A651]/40 bg-white p-6 text-center shadow-sm sm:p-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#ECFDF5] text-[#00A651]">
            <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-[#14181F]">
            Annonce publiée avec vos vraies photos !
          </h1>

          <div className="mt-4 rounded-xl border border-[#FF7A00]/30 bg-[#FFF4E8] p-4 text-left">
            <p className="text-[15px] font-bold text-[#14181F]">
              Paiement 1000 FCFA par MoMo pour valider - Envoie la capture sur WhatsApp
            </p>
            <p className="mt-1.5 text-sm text-[#5A6270]">
              Envoyez <span className="font-semibold text-[#14181F]">1 000 FCFA</span> par MTN MoMo ou Moov Money au{' '}
              <span className="font-mono font-bold text-[#14181F]">+229 01 97 00 11 22</span>, puis envoyez la capture sur WhatsApp pour activer le badge <span className="font-semibold text-[#00A651]">Vérifiée</span>.
            </p>
          </div>

          <div className="mt-5 flex flex-col gap-3">
            <a
              href={validationWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#00A651] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-[#008A43]"
            >
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
              Envoyer la capture sur WhatsApp
            </a>

            <button
              type="button"
              onClick={() => onOpenListing(publishedListing.id)}
              className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#FF7A00] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#E06800]"
            >
              Voir mon annonce
            </button>

            <button
              type="button"
              onClick={() => onGoToVip(publishedListing.id)}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#F5D270] bg-[#FFFBEB] px-4 py-2.5 text-sm font-bold text-[#9A6B00] hover:bg-[#FEF3C7]"
            >
              <Crown className="h-4 w-4 text-[#D99B00]" aria-hidden="true" />
              Passer en VIP (5 000 FCFA / 7 jours)
            </button>

            <button
              type="button"
              onClick={() => {
                setPublishedListing(null);
                setTitle('');
                setPriceText('');
                setDescription('');
                setPhotos([]);
                setSurfaceText('');
              }}
              className="min-h-[44px] text-sm font-semibold text-[#5A6270] hover:text-[#14181F]"
            >
              Publier une autre maison
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 pb-10">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#14181F]">
          Publier une maison
        </h1>
        <p className="mt-1 text-sm text-[#5A6270]">
          Ajoutez jusqu’à {MAX_PHOTOS} vraies photos depuis votre galerie ou en direct avec votre téléphone.
        </p>
      </div>

      {/* Large swipeable preview directly at the top of the listing */}
      <section className="rounded-2xl border border-[#E6E8EC] bg-white p-4 shadow-sm sm:p-5 space-y-3">
        {photos.length > 0 ? (
          <PhotoSwipeGallery
            images={photos}
            title={title || 'Aperçu de votre maison'}
            onRemoveAt={(idx) => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
          />
        ) : (
          <div className="flex aspect-[4/3] w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D8DCE3] bg-[#F6F7F8] px-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#FF7A00] shadow-sm">
              <ImagePlus className="h-7 w-7" aria-hidden="true" />
            </div>
            <p className="mt-3 font-display text-base font-bold text-[#14181F]">
              Vos photos apparaîtront ici en grand
            </p>
            <p className="mt-1 text-xs text-[#5A6270]">
              Glissez (swipe) ensuite vers la gauche ou la droite pour voir toutes vos photos.
            </p>
          </div>
        )}

        <button
          type="button"
          disabled={photos.length >= MAX_PHOTOS}
          onClick={() => setPickerOpen(true)}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#00A651] px-5 py-3 text-[15px] font-bold text-white shadow-sm transition-colors hover:bg-[#008A43] active:scale-[0.99] disabled:opacity-55"
        >
          <Camera className="h-5 w-5" aria-hidden="true" />
          Ajouter des photos
          <span className="ml-1 text-sm font-semibold text-white/90 tabular-nums">
            ({photos.length}/{MAX_PHOTOS})
          </span>
        </button>
      </section>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-[#E6E8EC] bg-white p-5 shadow-sm sm:p-6"
      >
        {/* Type Louer / Vendre */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <span className="block text-sm font-semibold text-[#14181F]">Type d’offre</span>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(['Louer', 'Vendre'] as TransactionType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTransactionType(t)}
                  className={`min-h-[46px] rounded-xl border-2 text-sm font-bold transition-colors ${
                    transactionType === t
                      ? 'border-[#FF7A00] bg-[#FFF4E8] text-[#FF7A00]'
                      : 'border-[#E6E8EC] bg-white text-[#5A6270] hover:border-[#D0D4DC]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="pub-kind" className="block text-sm font-semibold text-[#14181F]">
              Catégorie du bien
            </label>
            <select
              id="pub-kind"
              value={kind}
              onChange={(e) => {
                const next = e.target.value as 'maison' | 'terrain' | 'boutique';
                setKind(next);
                if (next === 'terrain') setTransactionType('Vendre');
              }}
              className="mt-2 min-h-[46px] w-full rounded-xl border border-[#D8DCE3] bg-white px-3.5 text-sm font-medium text-[#14181F] outline-none focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20"
            >
              <option value="maison">Maison ou Chambre</option>
              <option value="terrain">Terrain / Parcelle</option>
              <option value="boutique">Boutique / Local commercial</option>
            </select>
          </div>
        </div>

        {/* Titre */}
        <div>
          <label htmlFor="pub-title" className="block text-sm font-semibold text-[#14181F]">
            Titre de l’annonce
          </label>
          <input
            id="pub-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex : Chambre-salon carrelée proche du goudron à Godomey"
            maxLength={120}
            className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#D8DCE3] bg-white px-3.5 text-sm text-[#14181F] outline-none focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20"
          />
        </div>

        {/* Prix + Quartier */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pub-price" className="block text-sm font-semibold text-[#14181F]">
              Prix en FCFA {transactionType === 'Louer' && kind !== 'terrain' ? '(par mois)' : ''}
            </label>
            <input
              id="pub-price"
              type="text"
              inputMode="numeric"
              value={priceText}
              onChange={(e) => setPriceText(e.target.value.replace(/[^\d\s]/g, ''))}
              placeholder="Ex : 150000"
              className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#D8DCE3] bg-white px-3.5 text-sm font-semibold text-[#14181F] tabular-nums outline-none focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20"
            />
          </div>

          <div>
            <label htmlFor="pub-neighborhood" className="block text-sm font-semibold text-[#14181F]">
              Quartier
            </label>
            <select
              id="pub-neighborhood"
              value={neighborhood}
              onChange={(e) => setNeighborhood(e.target.value as Neighborhood)}
              className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#D8DCE3] bg-white px-3.5 text-sm font-medium text-[#14181F] outline-none focus:border-[#00A651] focus:ring-2 focus:ring-[#00A651]/20"
            >
              {NEIGHBORHOODS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Chambres + Surface */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {kind === 'maison' && (
            <div>
              <label htmlFor="pub-rooms" className="block text-sm font-semibold text-[#14181F]">
                Nombre de chambres
              </label>
              <input
                id="pub-rooms"
                type="number"
                min={1}
                max={20}
                value={roomsText}
                onChange={(e) => setRoomsText(e.target.value)}
                className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#D8DCE3] bg-white px-3.5 text-sm font-medium text-[#14181F] tabular-nums outline-none focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20"
              />
            </div>
          )}

          <div className={kind === 'maison' ? '' : 'sm:col-span-2'}>
            <label htmlFor="pub-surface" className="block text-sm font-semibold text-[#14181F]">
              Surface en m² (optionnel)
            </label>
            <input
              id="pub-surface"
              type="text"
              inputMode="numeric"
              value={surfaceText}
              onChange={(e) => setSurfaceText(e.target.value.replace(/[^\d]/g, ''))}
              placeholder={kind === 'terrain' ? 'Ex : 400' : 'Ex : 80'}
              className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#D8DCE3] bg-white px-3.5 text-sm font-medium text-[#14181F] tabular-nums outline-none focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20"
            />
          </div>
        </div>

        {/* Description */}
        <div>
          <label htmlFor="pub-desc" className="block text-sm font-semibold text-[#14181F]">
            Description
          </label>
          <textarea
            id="pub-desc"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Décrivez l'accès, eau SONEB, électricité SBEE, avance demandée, cour, sécurité..."
            maxLength={1500}
            className="mt-1.5 w-full rounded-xl border border-[#D8DCE3] bg-white p-3.5 text-sm text-[#14181F] outline-none focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20"
          />
        </div>

        {/* Numéro WhatsApp */}
        <div>
          <label htmlFor="pub-phone" className="block text-sm font-semibold text-[#14181F]">
            Numéro WhatsApp du propriétaire
          </label>
          <input
            id="pub-phone"
            type="tel"
            value={whatsappPhone}
            onChange={(e) => setWhatsappPhone(e.target.value)}
            placeholder="+229 01 97 00 00 00"
            className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#D8DCE3] bg-white px-3.5 text-sm font-medium text-[#14181F] outline-none focus:border-[#00A651] focus:ring-2 focus:ring-[#00A651]/20"
          />
          <p className="mt-1 text-xs text-[#5A6270]">
            Votre numéro reste masqué (XXX) publiquement pour éviter le spam.
          </p>
        </div>

        {error && (
          <div className="rounded-xl bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#B91C1C]">
            {error}
          </div>
        )}

        <button
          type="submit"
          className="flex min-h-[52px] w-full items-center justify-center rounded-xl bg-[#FF7A00] px-6 py-3 text-base font-bold text-white shadow-sm transition-colors hover:bg-[#E06800] active:scale-[0.99]"
        >
          Publier
        </button>
      </form>

      <PhotoPickerSheet
        open={pickerOpen}
        remainingSlots={MAX_PHOTOS - photos.length}
        onClose={() => setPickerOpen(false)}
        onPhotosAdded={handlePhotosAdded}
      />
    </div>
  );
}
