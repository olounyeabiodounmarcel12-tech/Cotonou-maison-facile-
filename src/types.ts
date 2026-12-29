export type ListingCategory = 'louer' | 'vendre' | 'terrain' | 'boutique';

export type TransactionType = 'Louer' | 'Vendre';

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

export interface Listing {
  id: string;
  ownerId: string;
  ownerName: string;
  title: string;
  category: ListingCategory;
  transactionType: TransactionType;
  priceFcfa: number;
  neighborhood: Neighborhood;
  rooms: number;
  surfaceSqm: number;
  description: string;
  images: string[];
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

export const NEIGHBORHOODS: Neighborhood[] = [
  'Godomey',
  'Agla',
  'Fidjrossè',
  'Calavi',
  'Akpakpa',
  'Porto-Novo',
  'Cococodji',
];

export const CATEGORY_LABELS: Record<ListingCategory, string> = {
  louer: 'Maisons à louer',
  vendre: 'Maisons à vendre',
  terrain: 'Terrains',
  boutique: 'Boutiques',
};

export const CATEGORY_SHORT_LABELS: Record<ListingCategory, string> = {
  louer: 'À louer',
  vendre: 'À vendre',
  terrain: 'Terrain',
  boutique: 'Boutique',
};

export const SUPPORT_WHATSAPP_NUMBER = '2290197001122';

export function formatFcfa(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} FCFA`;
}

export function formatPriceLine(listing: Pick<Listing, 'priceFcfa' | 'transactionType' | 'category'>): string {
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
  return '+229 01 97 XX XX XX';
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

export function buildShareWhatsappUrl(listing: Listing): string {
  const message = [
    `Bonjour ! Regarde cette annonce sur Cotonou Maison Facile :`,
    `${listing.title}`,
    `Prix : ${formatPriceLine(listing)}`,
    `Quartier : ${listing.neighborhood}, Bénin`,
    listing.rooms > 0 ? `Chambres : ${listing.rooms}` : '',
    `Voir les détails sur Cotonou Maison Facile.`,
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
