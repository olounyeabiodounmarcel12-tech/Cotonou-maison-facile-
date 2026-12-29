export type ListingCategory = 'louer' | 'vendre' | 'terrain' | 'boutique';

export type TransactionType = 'Louer' | 'Vendre';

export type PropertyKind = 'villa' | 'maison' | 'parcelle' | 'boutique';

export type RoomSection = 'exterieur' | 'salon' | 'cuisine' | 'chambre' | 'salle_de_bain';

export type TopFilterKey =
  | 'tous'
  | 'Calavi'
  | 'Fidjrossè'
  | 'Godomey'
  | 'Cotonou'
  | 'parcelles'
  | 'maisons'
  | 'villas';

export type Neighborhood =
  | 'Godomey'
  | 'Agla'
  | 'Fidjrossè'
  | 'Calavi'
  | 'Akpakpa'
  | 'Porto-Novo'
  | 'Cococodji';

export type PaymentMethod = 'MTN MoMo' | 'Moov Money';

export type AppPage = 'home' | 'detail' | 'publish' | 'vip' | 'account';

export type AccountTab = 'listings' | 'favorites' | 'settings';

export type SortOption = 'recommended' | 'price_asc' | 'price_desc';

export interface RoomPhoto {
  url: string;
  section: RoomSection;
  label: string;
  details?: string;
  fallbackUrl?: string;
}

export interface Listing {
  id: string;
  ownerId: string;
  ownerName: string;
  title: string;
  category: ListingCategory;
  transactionType: TransactionType;
  propertyKind?: PropertyKind;
  zone?: 'Calavi' | 'Fidjrossè' | 'Godomey' | 'Cotonou';
  subNeighborhood?: string;
  priceFcfa: number;
  neighborhood: Neighborhood;
  rooms: number;
  bathrooms?: number;
  surfaceSqm: number;
  titleDeed?: string;
  description: string;
  images: string[];
  roomPhotos?: RoomPhoto[];
  fallbackImage?: string;
  maskedPhone: string;
  whatsappPhone: string;
  isVerified: boolean;
  isVip: boolean;
  vipExpiresAtMs: number;
  status: 'active' | 'pending_validation' | 'archived';
  createdAtMs: number;
  isUserOwned?: boolean;
  isDemo?: boolean;
}

export interface UserSettings {
  displayName: string;
  defaultWhatsapp: string;
  preferredNeighborhood: 'Tous' | Neighborhood;
  notificationsEnabled: boolean;
}

export interface UnlockRecord {
  listingId: string;
  paymentMethod: PaymentMethod;
  amountFcfa: number;
  payerPhone: string;
  reference: string;
  unlockedAtMs: number;
}

export const ROOM_SECTIONS: { key: RoomSection; label: string }[] = [
  { key: 'exterieur', label: 'Extérieur' },
  { key: 'salon', label: 'Salon' },
  { key: 'cuisine', label: 'Cuisine' },
  { key: 'chambre', label: 'Chambres' },
  { key: 'salle_de_bain', label: 'Salle de bain' },
];

export const NEIGHBORHOODS: Neighborhood[] = [
  'Fidjrossè',
  'Calavi',
  'Godomey',
  'Akpakpa',
  'Agla',
  'Porto-Novo',
  'Cococodji',
];

export const PUBLISH_ZONES: ('Cotonou' | 'Calavi' | 'Godomey' | 'Fidjrossè')[] = [
  'Cotonou',
  'Calavi',
  'Godomey',
  'Fidjrossè',
];

export const TOP_FILTERS: { key: TopFilterKey; label: string }[] = [
  { key: 'tous', label: 'Tous' },
  { key: 'Calavi', label: 'Calavi' },
  { key: 'Fidjrossè', label: 'Fidjrossè' },
  { key: 'Godomey', label: 'Godomey' },
  { key: 'Cotonou', label: 'Cotonou' },
  { key: 'parcelles', label: 'Parcelles' },
  { key: 'maisons', label: 'Maisons' },
  { key: 'villas', label: 'Villas' },
];

export const CATEGORY_LABELS: Record<ListingCategory, string> = {
  louer: 'Maisons à louer',
  vendre: 'Maisons à vendre',
  terrain: 'Parcelles',
  boutique: 'Boutiques',
};

export const CATEGORY_SHORT_LABELS: Record<ListingCategory, string> = {
  louer: 'À louer',
  vendre: 'À vendre',
  terrain: 'Parcelle',
  boutique: 'Boutique',
};

export const SUPPORT_WHATSAPP_NUMBER = '2290152631717';

export function resolveListingZone(
  listing: Pick<Listing, 'zone' | 'neighborhood'>,
): 'Calavi' | 'Fidjrossè' | 'Godomey' | 'Cotonou' {
  if (listing.zone) return listing.zone;
  if (listing.neighborhood === 'Calavi') return 'Calavi';
  if (listing.neighborhood === 'Fidjrossè') return 'Fidjrossè';
  if (listing.neighborhood === 'Godomey') return 'Godomey';
  return 'Cotonou';
}

export function resolvePropertyKind(
  listing: Pick<Listing, 'propertyKind' | 'category' | 'title'>,
): PropertyKind {
  if (listing.propertyKind) return listing.propertyKind;
  if (listing.category === 'terrain') return 'parcelle';
  if (listing.category === 'boutique') return 'boutique';
  if (/villa|manoir|duplex/i.test(listing.title)) return 'villa';
  return 'maison';
}

export function formatFcfa(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')} FCFA`;
}

export function formatSurface(sqm: number): string {
  const safe = Number.isFinite(sqm) ? Math.round(sqm) : 0;
  return `${safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')} m²`;
}

export function formatPriceLine(
  listing: Pick<Listing, 'priceFcfa' | 'transactionType' | 'category'>,
): string {
  const base = formatFcfa(listing.priceFcfa);
  if (listing.transactionType === 'Louer' && listing.category !== 'terrain') {
    return `${base} / mois`;
  }
  return base;
}

export function maskPhoneNumber(rawPhone: string): string {
  const cleaned = rawPhone.replace(/[^\d+]/g, '');
  if (cleaned.startsWith('+229') && cleaned.length >= 10) {
    const prefix = cleaned.slice(4, 8);
    return `+229 ${prefix.slice(0, 2)} ${prefix.slice(2, 4)} XX XX XX`;
  }
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length >= 8) {
    return `+229 ${digits.slice(0, 2)} ${digits.slice(2, 4)} XX XX XX`;
  }
  return '+229 01 52 XX XX XX';
}

export function normalizeWhatsappDigits(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.startsWith('229')) return digits;
  return `229${digits}`;
}

export function buildWhatsappUrl(phone: string, text: string): string {
  const digits = normalizeWhatsappDigits(phone);
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function buildSellerWhatsappUrl(listing: Listing): string {
  const locationLabel = listing.subNeighborhood || listing.neighborhood;
  const text = [
    `Bonjour, je vous contacte depuis Bénin Maisons concernant :`,
    `${listing.title}`,
    `Prix : ${formatPriceLine(listing)}`,
    `Quartier : ${locationLabel}`,
    listing.surfaceSqm > 0 ? `Surface : ${formatSurface(listing.surfaceSqm)}` : '',
    `Est-elle toujours disponible ?`,
  ]
    .filter(Boolean)
    .join('\n');
  return buildWhatsappUrl(listing.whatsappPhone, text);
}

export function buildShareWhatsappUrl(listing: Listing): string {
  const locationLabel = listing.subNeighborhood || listing.neighborhood;
  const message = [
    `Regarde cette annonce sur Bénin Maisons :`,
    `${listing.title}`,
    `Prix : ${formatPriceLine(listing)}`,
    `Quartier : ${locationLabel}`,
    listing.surfaceSqm > 0 ? `Surface : ${formatSurface(listing.surfaceSqm)}` : '',
    listing.rooms > 0 ? `Chambres : ${listing.rooms}` : '',
  ]
    .filter(Boolean)
    .join('\n');
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function formatRelativeDate(ms: number): string {
  const diffDays = Math.max(0, Math.floor((Date.now() - ms) / (1000 * 60 * 60 * 24)));
  if (diffDays === 0) return "Aujourd'hui";
  if (diffDays === 1) return 'Hier';
  if (diffDays < 7) return `Il y a ${diffDays} jours`;
  const weeks = Math.floor(diffDays / 7);
  return weeks === 1 ? 'Il y a 1 semaine' : `Il y a ${weeks} semaines`;
}
