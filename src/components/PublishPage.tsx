import { useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Crown,
  MessageCircle,
  Trash2,
} from 'lucide-react';
import {
  Listing,
  ListingCategory,
  Neighborhood,
  PUBLISH_ZONES,
  PropertyKind,
  RoomPhoto,
  RoomSection,
  SUPPORT_WHATSAPP_NUMBER,
  TransactionType,
  buildWhatsappUrl,
  formatFcfa,
  maskPhoneNumber,
} from '../types';
import { PhotoPickerSheet } from './PhotoPickerSheet';
import { PhotoSwipeGallery } from './PhotoSwipeGallery';
import { PropertyImage } from './PropertyImage';

interface PublishPageProps {
  currentUserId: string;
  defaultDisplayName: string;
  defaultWhatsapp: string;
  onPublish: (listing: Listing) => void;
  onOpenListing: (id: string) => void;
  onGoToVip: (id: string) => void;
}

const PHOTO_UPLOAD_PARTS: { section: RoomSection; buttonLabel: string; shortLabel: string }[] = [
  { section: 'exterieur', buttonLabel: 'Ajouter photo Extérieur', shortLabel: 'Extérieur' },
  { section: 'salon', buttonLabel: 'Ajouter photo Salon', shortLabel: 'Salon' },
  { section: 'cuisine', buttonLabel: 'Ajouter photo Cuisine', shortLabel: 'Cuisine' },
  { section: 'chambre', buttonLabel: 'Ajouter photo Chambre', shortLabel: 'Chambre' },
];

export function PublishPage({
  currentUserId,
  defaultDisplayName,
  defaultWhatsapp,
  onPublish,
  onOpenListing,
  onGoToVip,
}: PublishPageProps) {
  const [title, setTitle] = useState('');
  const [zone, setZone] = useState<'Cotonou' | 'Calavi' | 'Godomey' | 'Fidjrossè'>('Cotonou');
  const [propertyKind, setPropertyKind] = useState<PropertyKind>('maison');
  const [transactionType, setTransactionType] = useState<TransactionType>('Vendre');
  const [priceText, setPriceText] = useState('');
  const [surfaceText, setSurfaceText] = useState('');
  const [roomsText, setRoomsText] = useState('3');
  const [description, setDescription] = useState('');
  const [whatsappPhone, setWhatsappPhone] = useState(defaultWhatsapp || '+229 01 ');
  const [roomPhotosByPart, setRoomPhotosByPart] = useState<Record<RoomSection, string[]>>({
    exterieur: [],
    salon: [],
    cuisine: [],
    chambre: [],
    salle_de_bain: [],
  });
  const [activePickerPart, setActivePickerPart] = useState<RoomSection | null>(null);
  const [error, setError] = useState('');
  const [publishedListing, setPublishedListing] = useState<Listing | null>(null);

  const combinedRoomPhotos = useMemo<RoomPhoto[]>(() => {
    const list: RoomPhoto[] = [];
    for (const p of roomPhotosByPart.exterieur) {
      list.push({ url: p, section: 'exterieur', label: 'Extérieur' });
    }
    for (const p of roomPhotosByPart.salon) {
      list.push({ url: p, section: 'salon', label: 'Salon' });
    }
    for (const p of roomPhotosByPart.cuisine) {
      list.push({ url: p, section: 'cuisine', label: 'Cuisine' });
    }
    roomPhotosByPart.chambre.forEach((p, idx) => {
      list.push({
        url: p,
        section: 'chambre',
        label: `Chambre ${idx + 1}`,
        details: 'Lit double, Clim, Salle de bain privée',
      });
    });
    for (const p of roomPhotosByPart.salle_de_bain) {
      list.push({ url: p, section: 'salle_de_bain', label: 'Salle de bain' });
    }
    return list;
  }, [roomPhotosByPart]);

  const handleAddPhotosForSection = (section: RoomSection, added: string[]) => {
    setRoomPhotosByPart((prev) => ({
      ...prev,
      [section]: [...prev[section], ...added].slice(0, 6),
    }));
    setError('');
  };

  const handleRemovePhoto = (section: RoomSection, idx: number) => {
    setRoomPhotosByPart((prev) => ({
      ...prev,
      [section]: prev[section].filter((_, i) => i !== idx),
    }));
  };

  const resolveCategory = (): ListingCategory => {
    if (propertyKind === 'parcelle') return 'terrain';
    return transactionType === 'Louer' ? 'louer' : 'vendre';
  };

  const resolveNeighborhood = (): Neighborhood => {
    if (zone === 'Calavi') return 'Calavi';
    if (zone === 'Godomey') return 'Godomey';
    if (zone === 'Fidjrossè') return 'Fidjrossè';
    return 'Akpakpa';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(priceText.replace(/\s+/g, '').replace(/[^\d]/g, ''));
    const numericSurface = Math.max(0, Number(surfaceText.replace(/[^\d]/g, '')) || 0);
    const numericRooms = propertyKind === 'parcelle' ? 0 : Math.max(0, Number(roomsText) || 0);
    const digitsPhone = whatsappPhone.replace(/\D/g, '');

    if (combinedRoomPhotos.length === 0) {
      setError('Ajoutez au moins une photo (Extérieur, Salon, Cuisine ou Chambre).');
      return;
    }
    if (title.trim().length < 4) {
      setError('Veuillez entrer un titre clair (4 caractères minimum).');
      return;
    }
    if (!numericPrice || numericPrice < 1000) {
      setError('Veuillez entrer un prix valide en FCFA.');
      return;
    }
    if (digitsPhone.length < 8) {
      setError('Veuillez entrer un numéro WhatsApp valide (+229...).');
      return;
    }

    const finalListing: Listing = {
      id: `bm-${Date.now()}`,
      ownerId: currentUserId,
      ownerName: defaultDisplayName || 'Propriétaire Bénin',
      title: title.trim(),
      category: resolveCategory(),
      transactionType: propertyKind === 'parcelle' ? 'Vendre' : transactionType,
      propertyKind,
      zone,
      subNeighborhood: zone,
      priceFcfa: numericPrice,
      neighborhood: resolveNeighborhood(),
      rooms: numericRooms,
      surfaceSqm: numericSurface,
      description:
        description.trim() ||
        `${title.trim()} situé à ${zone}. Surface : ${numericSurface || '—'} m². Contactez le vendeur directement sur WhatsApp.`,
      roomPhotos: combinedRoomPhotos,
      images: combinedRoomPhotos.map((p) => p.url),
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
      `Bonjour Bénin Maisons ! Je viens de publier "${publishedListing.title}" (${formatFcfa(publishedListing.priceFcfa)} à ${publishedListing.zone || publishedListing.neighborhood}).`,
    );

    return (
      <div className="mx-auto max-w-xl space-y-4 py-4 pb-10">
        <PhotoSwipeGallery
          images={publishedListing.images}
          slides={(publishedListing.roomPhotos || []).map((p) => ({
            url: p.url,
            label: p.label,
          }))}
          title={publishedListing.title}
        />

        <div className="rounded-2xl border border-[#00A651]/40 bg-white p-6 text-center shadow-sm sm:p-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#ECFDF5] text-[#00A651]">
            <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-[#14181F]">
            Annonce publiée sur Bénin Maisons !
          </h1>
          <p className="mt-2 text-sm text-[#5A6270]">
            Toutes vos photos par pièce sont enregistrées et visibles immédiatement dans l’application.
          </p>

          <div className="mt-5 flex flex-col gap-3">
            <button
              type="button"
              onClick={() => onOpenListing(publishedListing.id)}
              className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#FF7A00] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#E06800]"
            >
              Voir mon annonce
            </button>
            <a
              href={validationWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#00A651] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#008A43]"
            >
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
              Envoyer sur WhatsApp
            </a>
            <button
              type="button"
              onClick={() => onGoToVip(publishedListing.id)}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#F5D270] bg-[#FFFBEB] px-4 py-2.5 text-sm font-bold text-[#9A6B00] hover:bg-[#FEF3C7]"
            >
              <Crown className="h-4 w-4 text-[#D99B00]" aria-hidden="true" />
              Mettre en VIP (5 000 FCFA / 7 jours)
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
          Publier une annonce
        </h1>
        <p className="mt-1 text-sm text-[#5A6270]">
          Ajoutez vos photos pour chaque partie : Extérieur, Salon, Cuisine et Chambre.
        </p>
      </div>

      {/* Live swipe preview when at least 1 photo is added */}
      {combinedRoomPhotos.length > 0 && (
        <PhotoSwipeGallery
          images={combinedRoomPhotos.map((p) => p.url)}
          slides={combinedRoomPhotos.map((p) => ({ url: p.url, label: p.label }))}
          title={title || 'Aperçu de votre maison'}
        />
      )}

      {/* Room-by-room Photo Upload Buttons */}
      <section className="rounded-2xl border border-[#E6E8EC] bg-white p-5 shadow-sm space-y-4">
        <h2 className="font-display text-base font-bold text-[#14181F]">
          Photos par pièce
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {PHOTO_UPLOAD_PARTS.map(({ section, buttonLabel, shortLabel }) => {
            const items = roomPhotosByPart[section];
            return (
              <div
                key={section}
                className="rounded-xl border border-[#E6E8EC] bg-[#F6F7F8] p-3 space-y-2.5"
              >
                <button
                  type="button"
                  onClick={() => setActivePickerPart(section)}
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#00A651] px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-[#008A43] sm:text-sm"
                >
                  <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {buttonLabel}
                </button>

                {items.length > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    {items.map((src, idx) => (
                      <div
                        key={`${section}-${idx}`}
                        className="relative aspect-[4/3] overflow-hidden rounded-lg border border-[#E6E8EC] bg-white"
                      >
                        <PropertyImage
                          src={src}
                          alt={`${shortLabel} ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          aria-label={`Supprimer photo ${shortLabel}`}
                          onClick={() => handleRemovePhoto(section, idx)}
                          className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white hover:bg-[#DC2626]"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-[#E6E8EC] bg-white p-5 shadow-sm sm:p-6"
      >
        <div>
          <label htmlFor="pub-title" className="block text-sm font-semibold text-[#14181F]">
            Titre
          </label>
          <input
            id="pub-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex : Villa moderne à Fidjrossè Plage"
            maxLength={120}
            className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#D8DCE3] bg-white px-3.5 text-sm text-[#14181F] outline-none focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pub-price" className="block text-sm font-semibold text-[#14181F]">
              Prix en FCFA
            </label>
            <input
              id="pub-price"
              type="text"
              inputMode="numeric"
              value={priceText}
              onChange={(e) => setPriceText(e.target.value.replace(/[^\d\s]/g, ''))}
              placeholder="Ex : 85000000"
              className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#D8DCE3] bg-white px-3.5 text-sm font-semibold text-[#14181F] tabular-nums outline-none focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20"
            />
          </div>

          <div>
            <label htmlFor="pub-zone" className="block text-sm font-semibold text-[#14181F]">
              Quartier
            </label>
            <select
              id="pub-zone"
              value={zone}
              onChange={(e) =>
                setZone(e.target.value as 'Cotonou' | 'Calavi' | 'Godomey' | 'Fidjrossè')
              }
              className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#D8DCE3] bg-white px-3.5 text-sm font-medium text-[#14181F] outline-none focus:border-[#00A651] focus:ring-2 focus:ring-[#00A651]/20"
            >
              {PUBLISH_ZONES.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pub-kind" className="block text-sm font-semibold text-[#14181F]">
              Type de bien
            </label>
            <select
              id="pub-kind"
              value={propertyKind}
              onChange={(e) => setPropertyKind(e.target.value as PropertyKind)}
              className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#D8DCE3] bg-white px-3.5 text-sm font-medium text-[#14181F] outline-none focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20"
            >
              <option value="maison">Maison / Appartement</option>
              <option value="villa">Villa</option>
              <option value="parcelle">Parcelle</option>
            </select>
          </div>

          <div>
            <span className="block text-sm font-semibold text-[#14181F]">Offre</span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {(['Vendre', 'Louer'] as TransactionType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTransactionType(t)}
                  className={`min-h-[48px] rounded-xl border-2 text-sm font-bold transition-colors ${
                    transactionType === t
                      ? 'border-[#FF7A00] bg-[#FFF4E8] text-[#FF7A00]'
                      : 'border-[#E6E8EC] bg-white text-[#5A6270]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pub-surface" className="block text-sm font-semibold text-[#14181F]">
              Surface (m²)
            </label>
            <input
              id="pub-surface"
              type="text"
              inputMode="numeric"
              value={surfaceText}
              onChange={(e) => setSurfaceText(e.target.value.replace(/[^\d]/g, ''))}
              placeholder="Ex : 300"
              className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#D8DCE3] bg-white px-3.5 text-sm font-medium text-[#14181F] tabular-nums outline-none focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20"
            />
          </div>

          {propertyKind !== 'parcelle' && (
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
        </div>

        <div>
          <label htmlFor="pub-desc" className="block text-sm font-semibold text-[#14181F]">
            Description (optionnel)
          </label>
          <textarea
            id="pub-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Détails sur les chambres, salles de bain, TF, piscine, accès..."
            maxLength={1500}
            className="mt-1.5 w-full rounded-xl border border-[#D8DCE3] bg-white p-3.5 text-sm text-[#14181F] outline-none focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20"
          />
        </div>

        <div>
          <label htmlFor="pub-phone" className="block text-sm font-semibold text-[#14181F]">
            Numéro WhatsApp du vendeur
          </label>
          <input
            id="pub-phone"
            type="tel"
            value={whatsappPhone}
            onChange={(e) => setWhatsappPhone(e.target.value)}
            placeholder="+229 01 52 63 17 17"
            className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#D8DCE3] bg-white px-3.5 text-sm font-medium text-[#14181F] outline-none focus:border-[#00A651] focus:ring-2 focus:ring-[#00A651]/20"
          />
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
          Publier l’annonce
        </button>
      </form>

      <PhotoPickerSheet
        open={Boolean(activePickerPart)}
        remainingSlots={6}
        onClose={() => setActivePickerPart(null)}
        onPhotosAdded={(added) => {
          if (activePickerPart) {
            handleAddPhotosForSection(activePickerPart, added);
          }
          setActivePickerPart(null);
        }}
      />
    </div>
  );
}
