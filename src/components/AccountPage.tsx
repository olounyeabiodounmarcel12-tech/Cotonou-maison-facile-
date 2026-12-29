import { useState } from 'react';
import {
  Camera,
  Check,
  Crown,
  Heart,
  Home,
  LogIn,
  LogOut,
  RotateCcw,
  Settings,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  AccountTab,
  Listing,
  NEIGHBORHOODS,
  Neighborhood,
  UserSettings,
  formatPriceLine,
} from '../types';
import { ListingCard } from './ListingCard';
import { ReplacePhotosModal } from './PhotoPickerSheet';
import { PropertyImage } from './PropertyImage';
import { PWAInstallButton } from './PWAInstallButton';

interface AccountPageProps {
  user: User | null;
  authLoading: boolean;
  authError: string;
  activeTab: AccountTab;
  settings: UserSettings;
  allListings: Listing[];
  myListings: Listing[];
  favoriteListings: Listing[];
  favoriteIds: Set<string>;
  customPhotoListingIds: Set<string>;
  onTabChange: (tab: AccountTab) => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onSaveSettings: (next: UserSettings) => void;
  onOpenListing: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onDeleteListing: (id: string) => void;
  onGoToPublish: () => void;
  onGoToVip: (id: string) => void;
  onReplacePhotos: (listingId: string, newPhotos: string[]) => void;
  onRestorePhotos: (listingId: string) => void;
  onResetDemo: () => void;
}

export function AccountPage({
  user,
  authLoading,
  authError,
  activeTab,
  settings,
  allListings,
  myListings,
  favoriteListings,
  favoriteIds,
  customPhotoListingIds,
  onTabChange,
  onSignIn,
  onSignOut,
  onSaveSettings,
  onOpenListing,
  onToggleFavorite,
  onDeleteListing,
  onGoToPublish,
  onGoToVip,
  onReplacePhotos,
  onRestorePhotos,
  onResetDemo,
}: AccountPageProps) {
  const [draft, setDraft] = useState<UserSettings>(settings);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [editingPhotosListingId, setEditingPhotosListingId] = useState<string | null>(null);

  const editingListing = editingPhotosListingId
    ? allListings.find((l) => l.id === editingPhotosListingId) || null
    : null;

  const existingDemoListings = allListings.filter((l) => l.isDemo);

  const handleSettingsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      ...draft,
      displayName: draft.displayName.trim() || 'Utilisateur Cotonou',
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      {/* Profile card */}
      <section className="flex flex-col gap-4 rounded-2xl border border-[#E6E8EC] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#FFF4E8] text-[#FF7A00]">
            <UserIcon className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate font-display text-lg font-extrabold text-[#14181F]">
              {user?.displayName || settings.displayName || 'Mon compte'}
            </h1>
            <p className="truncate text-xs text-[#5A6270]">
              {user
                ? user.email || 'Compte Google connecté'
                : 'Mode local actif · Vos photos restent enregistrées sur cet appareil'}
            </p>
          </div>
        </div>

        <div className="shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#E6E8EC] bg-white px-4 py-2 text-sm font-semibold text-[#14181F] hover:bg-[#F6F7F8]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Déconnexion
            </button>
          ) : (
            <button
              type="button"
              disabled={authLoading}
              onClick={onSignIn}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#00A651] px-4 py-2 text-sm font-bold text-white hover:bg-[#008A43] disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              Se connecter avec Google
            </button>
          )}
        </div>
      </section>

      {authError && (
        <div className="rounded-xl bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#B91C1C]">
          {authError}
        </div>
      )}

      {/* Segmented Tabs */}
      <div
        role="tablist"
        aria-label="Sections du compte"
        className="grid grid-cols-3 gap-1 rounded-xl bg-[#F6F7F8] p-1"
      >
        {(
          [
            { id: 'listings', label: 'Mes annonces', count: myListings.length, icon: Home },
            { id: 'favorites', label: 'Mes favoris', count: favoriteListings.length, icon: Heart },
            { id: 'settings', label: 'Paramètres', count: null, icon: Settings },
          ] as const
        ).map(({ id, label, count, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onTabChange(id)}
              className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-bold transition-colors whitespace-nowrap sm:text-sm ${
                active
                  ? 'bg-white text-[#FF7A00] shadow-sm'
                  : 'text-[#5A6270] hover:text-[#14181F]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{label}</span>
              {count !== null && (
                <span className="hidden tabular-nums text-xs opacity-80 sm:inline">({count})</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab content: Mes annonces + Remplacer les photos des maisons existantes */}
      {activeTab === 'listings' && (
        <section className="space-y-6">
          {myListings.length === 0 ? (
            <div className="rounded-2xl border border-[#E6E8EC] bg-white p-8 text-center">
              <p className="font-display text-base font-bold text-[#14181F]">
                Vous n’avez pas encore publié d’annonce
              </p>
              <p className="mt-1 text-sm text-[#5A6270]">
                Ajoutez votre maison, chambre, terrain ou boutique avec vos vraies photos.
              </p>
              <button
                type="button"
                onClick={onGoToPublish}
                className="mt-5 inline-flex min-h-[46px] items-center justify-center rounded-xl bg-[#FF7A00] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#E06800]"
              >
                Publier une maison
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {myListings.map((item) => {
                const isVipActive =
                  item.isVip && (item.vipExpiresAtMs === 0 || item.vipExpiresAtMs > Date.now());
                const askingDelete = confirmDeleteId === item.id;
                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 rounded-2xl border border-[#E6E8EC] bg-white p-4 sm:flex-row sm:items-center"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenListing(item.id)}
                      className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
                    >
                      <PropertyImage
                        src={item.images[0] || ''}
                        alt={item.title}
                        className="h-20 w-24 shrink-0 rounded-xl object-cover"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {isVipActive && (
                            <span className="inline-flex items-center gap-1 rounded bg-[#F59E0B] px-1.5 py-0.5 text-[11px] font-bold text-[#14181F]">
                              <Crown className="h-3 w-3" aria-hidden="true" />
                              VIP
                            </span>
                          )}
                          <span className="truncate font-display text-sm font-bold text-[#14181F]">
                            {item.title}
                          </span>
                        </div>
                        <p className="mt-1 font-display text-sm font-extrabold text-[#FF7A00] tabular-nums">
                          {formatPriceLine(item)}
                        </p>
                        <p className="mt-0.5 text-xs text-[#5A6270]">
                          {item.neighborhood} · {item.images.length}{' '}
                          {item.images.length > 1 ? 'photos' : 'photo'}
                        </p>
                      </div>
                    </button>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingPhotosListingId(item.id)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E6E8EC] bg-[#F6F7F8] px-3 py-2 text-xs font-bold text-[#14181F] hover:border-[#00A651] hover:bg-[#ECFDF5]"
                      >
                        <Camera className="h-3.5 w-3.5 text-[#00A651]" aria-hidden="true" />
                        Photos
                      </button>

                      {!isVipActive && (
                        <button
                          type="button"
                          onClick={() => onGoToVip(item.id)}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#F5D270] bg-[#FFFBEB] px-3 py-2 text-xs font-bold text-[#9A6B00] hover:bg-[#FEF3C7]"
                        >
                          <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                          Passer VIP
                        </button>
                      )}
                      {askingDelete ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(null);
                              onDeleteListing(item.id);
                            }}
                            className="min-h-[40px] rounded-xl bg-[#DC2626] px-3 py-2 text-xs font-bold text-white"
                          >
                            Confirmer
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[40px] rounded-xl border border-[#E6E8EC] px-3 py-2 text-xs font-semibold text-[#5A6270]"
                          >
                            Non
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          aria-label="Supprimer l’annonce"
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E6E8EC] text-[#5A6270] hover:border-[#FCA5A5] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Dedicated photo replacement manager for existing 12 Cotonou houses */}
          <div className="space-y-3 border-t border-[#E6E8EC] pt-6">
            <div>
              <h2 className="font-display text-base font-bold text-[#14181F]">
                Remplacer les photos des maisons déjà dans l’app ({existingDemoListings.length})
              </h2>
              <p className="mt-1 text-xs text-[#5A6270] sm:text-sm">
                Appuyez sur « Remplacer » pour charger vos propres vraies photos depuis la galerie ou l’appareil photo. Elles resteront enregistrées même après fermeture.
              </p>
            </div>

            <div className="divide-y divide-[#E6E8EC] overflow-hidden rounded-2xl border border-[#E6E8EC] bg-white">
              {existingDemoListings.map((item) => {
                const isReplaced = customPhotoListingIds.has(item.id);
                return (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 p-3 sm:gap-4 sm:p-3.5"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenListing(item.id)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <PropertyImage
                        src={item.images[0] || ''}
                        alt={item.title}
                        className="h-14 w-20 shrink-0 rounded-lg object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-bold text-[#14181F]">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs text-[#5A6270]">
                          {item.neighborhood} ·{' '}
                          <span className={isReplaced ? 'font-semibold text-[#00A651]' : ''}>
                            {isReplaced ? 'Vos vraies photos' : 'Photo par défaut'}
                          </span>
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditingPhotosListingId(item.id)}
                      className={`inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
                        isReplaced
                          ? 'bg-[#ECFDF5] text-[#008A43] hover:bg-[#D1FAE5]'
                          : 'bg-[#FF7A00] text-white hover:bg-[#E06800]'
                      }`}
                    >
                      <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                      {isReplaced ? 'Modifier' : 'Remplacer'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Tab content: Mes favoris */}
      {activeTab === 'favorites' && (
        <section>
          {favoriteListings.length === 0 ? (
            <div className="rounded-2xl border border-[#E6E8EC] bg-white p-8 text-center">
              <p className="font-display text-base font-bold text-[#14181F]">
                Aucun favori enregistré
              </p>
              <p className="mt-1 text-sm text-[#5A6270]">
                Appuyez sur le cœur d’une annonce pour la retrouver facilement ici.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {favoriteListings.map((listing) => (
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
      )}

      {/* Tab content: Paramètres */}
      {activeTab === 'settings' && (
        <section className="rounded-2xl border border-[#E6E8EC] bg-white p-5 sm:p-6">
          <form onSubmit={handleSettingsSubmit} className="space-y-4">
            <div>
              <label htmlFor="set-name" className="block text-sm font-semibold text-[#14181F]">
                Nom affiché
              </label>
              <input
                id="set-name"
                type="text"
                value={draft.displayName}
                onChange={(e) => setDraft({ ...draft, displayName: e.target.value })}
                className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#D8DCE3] bg-white px-3.5 text-sm text-[#14181F] outline-none focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20"
              />
            </div>

            <div>
              <label htmlFor="set-phone" className="block text-sm font-semibold text-[#14181F]">
                Numéro WhatsApp par défaut
              </label>
              <input
                id="set-phone"
                type="tel"
                value={draft.defaultWhatsapp}
                onChange={(e) => setDraft({ ...draft, defaultWhatsapp: e.target.value })}
                placeholder="+229 01 97 00 00 00"
                className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#D8DCE3] bg-white px-3.5 text-sm text-[#14181F] outline-none focus:border-[#00A651] focus:ring-2 focus:ring-[#00A651]/20"
              />
            </div>

            <div>
              <label htmlFor="set-quartier" className="block text-sm font-semibold text-[#14181F]">
                Quartier préféré
              </label>
              <select
                id="set-quartier"
                value={draft.preferredNeighborhood}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    preferredNeighborhood: e.target.value as 'Tous' | Neighborhood,
                  })
                }
                className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#D8DCE3] bg-white px-3.5 text-sm text-[#14181F] outline-none focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20"
              >
                <option value="Tous">Tous les quartiers</option>
                {NEIGHBORHOODS.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex min-h-[48px] cursor-pointer items-center justify-between gap-4 rounded-xl bg-[#F6F7F8] px-4 py-3">
              <div>
                <span className="block text-sm font-semibold text-[#14181F]">
                  Alertes nouvelles annonces
                </span>
                <span className="block text-xs text-[#5A6270]">
                  Être informé des nouvelles maisons dans votre quartier préféré.
                </span>
              </div>
              <input
                type="checkbox"
                checked={draft.notificationsEnabled}
                onChange={(e) =>
                  setDraft({ ...draft, notificationsEnabled: e.target.checked })
                }
                className="h-5 w-5 accent-[#00A651]"
              />
            </label>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#FF7A00] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#E06800]"
              >
                {savedNotice ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Paramètres enregistrés
                  </>
                ) : (
                  'Enregistrer les paramètres'
                )}
              </button>

              {confirmReset ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmReset(false);
                      onResetDemo();
                    }}
                    className="min-h-[44px] rounded-xl bg-[#DC2626] px-4 py-2 text-xs font-bold text-white"
                  >
                    Oui, réinitialiser
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[44px] rounded-xl border border-[#E6E8EC] px-3 py-2 text-xs font-semibold text-[#5A6270]"
                  >
                    Annuler
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E6E8EC] px-4 py-2 text-xs font-semibold text-[#5A6270] hover:bg-[#F6F7F8] hover:text-[#14181F]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Réinitialiser les données
                </button>
              )}
            </div>
          </form>

          <div className="mt-5 border-t border-[#E6E8EC] pt-5">
            <PWAInstallButton />
          </div>
        </section>
      )}

      {editingListing && (
        <ReplacePhotosModal
          open={Boolean(editingListing)}
          listingTitle={editingListing.title}
          currentPhotos={editingListing.images}
          hasCustomPhotos={customPhotoListingIds.has(editingListing.id)}
          onClose={() => setEditingPhotosListingId(null)}
          onSave={(newPhotos) => onReplacePhotos(editingListing.id, newPhotos)}
          onRestoreOriginal={() => onRestorePhotos(editingListing.id)}
        />
      )}
    </div>
  );
}
