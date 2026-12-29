import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Crown,
  Heart,
  Home,
  MessageCircle,
  PlusCircle,
  User as UserIcon,
} from 'lucide-react';
import { AccountPage } from './components/AccountPage';
import { HomePage } from './components/HomePage';
import { ListingDetailPage } from './components/ListingDetailPage';
import { LogoMark } from './components/LogoMark';
import { PublishPage } from './components/PublishPage';
import { VipPage } from './components/VipPage';
import { SEED_LISTINGS } from './data/seedListings';
import {
  activateVipInCloud,
  auth,
  deleteListingInCloud,
  fetchActiveCloudListings,
  fetchUserCloudData,
  recordUnlockInCloud,
  saveListingToCloud,
  saveUserProfileToCloud,
  signInWithGoogle,
  signOutUser,
  toggleFavoriteInCloud,
} from './firebase';
import {
  AccountTab,
  AppPage,
  CATEGORY_LABELS,
  Listing,
  ListingCategory,
  Neighborhood,
  PaymentMethod,
  SUPPORT_WHATSAPP_NUMBER,
  SortOption,
  UnlockRecord,
  UserSettings,
  buildWhatsappUrl,
} from './types';
import {
  clearAllStoredPhotos,
  deleteListingPhotos,
  loadAllListingPhotos,
  saveListingPhotos,
} from './utils/photoStore';

const STORAGE_KEYS = {
  userListings: 'cmf_user_listings_v1',
  vipOverrides: 'cmf_vip_overrides_v1',
  favorites: 'cmf_favorites_v1',
  unlocks: 'cmf_unlocks_v1',
  settings: 'cmf_settings_v1',
};

const DEFAULT_SETTINGS: UserSettings = {
  displayName: 'Visiteur Cotonou',
  defaultWhatsapp: '+229 01 97 ',
  preferredNeighborhood: 'Tous',
  notificationsEnabled: true,
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export default function App() {
  const [page, setPage] = useState<AppPage>('home');
  const [accountTab, setAccountTab] = useState<AccountTab>('listings');
  const [selectedListingId, setSelectedListingId] = useState<string | null>(null);
  const [vipPreselectId, setVipPreselectId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ListingCategory | null>(null);
  const [selectedNeighborhood, setSelectedNeighborhood] = useState<'Tous' | Neighborhood>('Tous');
  const [sortBy, setSortBy] = useState<SortOption>('recommended');

  const [userListings, setUserListings] = useState<Listing[]>(() =>
    readJson<Listing[]>(STORAGE_KEYS.userListings, []),
  );
  const [cloudListings, setCloudListings] = useState<Listing[]>([]);
  const [vipOverrides, setVipOverrides] = useState<Record<string, number>>(() =>
    readJson<Record<string, number>>(STORAGE_KEYS.vipOverrides, {}),
  );
  const [favoriteIdsList, setFavoriteIdsList] = useState<string[]>(() =>
    readJson<string[]>(STORAGE_KEYS.favorites, []),
  );
  const [unlocks, setUnlocks] = useState<Record<string, UnlockRecord>>(() =>
    readJson<Record<string, UnlockRecord>>(STORAGE_KEYS.unlocks, {}),
  );
  const [settings, setSettings] = useState<UserSettings>(() =>
    readJson<UserSettings>(STORAGE_KEYS.settings, DEFAULT_SETTINGS),
  );
  const [photoOverrides, setPhotoOverrides] = useState<Record<string, string[]>>({});

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3000);
  };

  // Load all real saved photos from IndexedDB on startup
  useEffect(() => {
    let active = true;
    loadAllListingPhotos()
      .then((loaded) => {
        if (active && Object.keys(loaded).length > 0) {
          setPhotoOverrides((prev) => ({ ...loaded, ...prev }));
        }
      })
      .catch(() => {
        // Keep defaults if IndexedDB unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  // Persist local metadata state (store heavy base64 images in IndexedDB only)
  useEffect(() => {
    try {
      const compactListings = userListings.map((item) => ({
        ...item,
        images: item.images.filter((src) => !src.startsWith('data:')),
      }));
      window.localStorage.setItem(STORAGE_KEYS.userListings, JSON.stringify(compactListings));
    } catch {
      // Ignore quota errors
    }
  }, [userListings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.vipOverrides, JSON.stringify(vipOverrides));
    } catch {}
  }, [vipOverrides]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favoriteIdsList));
    } catch {}
  }, [favoriteIdsList]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.unlocks, JSON.stringify(unlocks));
    } catch {}
  }, [unlocks]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {}
  }, [settings]);

  // Auth listener & optional cloud sync
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;
    let cancelled = false;
    fetchUserCloudData(user.uid)
      .then((cloud) => {
        if (cancelled) return;
        if (cloud.settings) {
          setSettings((prev) => ({
            ...prev,
            displayName: cloud.settings?.displayName || prev.displayName,
            defaultWhatsapp: cloud.settings?.defaultWhatsapp ?? prev.defaultWhatsapp,
            preferredNeighborhood:
              cloud.settings?.preferredNeighborhood || prev.preferredNeighborhood,
            notificationsEnabled:
              cloud.settings?.notificationsEnabled ?? prev.notificationsEnabled,
          }));
        }
        if (cloud.favoriteIds.length > 0) {
          setFavoriteIdsList((prev) => Array.from(new Set([...prev, ...cloud.favoriteIds])));
        }
        if (Object.keys(cloud.unlocks).length > 0) {
          setUnlocks((prev) => ({ ...cloud.unlocks, ...prev }));
        }
      })
      .catch(() => {
        // Silently keep local state working
      });

    fetchActiveCloudListings()
      .then((items) => {
        if (!cancelled) setCloudListings(items);
      })
      .catch(() => {
        // Keep seeded & local listings visible
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  // Merge all listings cleanly (user + cloud + 12 demo Cotonou listings)
  const allListings = useMemo<Listing[]>(() => {
    const map = new Map<string, Listing>();
    for (const item of SEED_LISTINGS) {
      map.set(item.id, item);
    }
    for (const item of cloudListings) {
      map.set(item.id, item);
    }
    for (const item of userListings) {
      map.set(item.id, { ...item, isUserOwned: true });
    }
    return Array.from(map.values()).map((item) => {
      const overrideExpiry = vipOverrides[item.id];
      const realPhotos = photoOverrides[item.id];
      const nextImages = realPhotos && realPhotos.length > 0 ? realPhotos : item.images;
      if (overrideExpiry && overrideExpiry > Date.now()) {
        return { ...item, images: nextImages, isVip: true, vipExpiresAtMs: overrideExpiry };
      }
      return realPhotos && realPhotos.length > 0 ? { ...item, images: nextImages } : item;
    });
  }, [cloudListings, userListings, vipOverrides, photoOverrides]);

  const customPhotoListingIds = useMemo(
    () =>
      new Set(
        Object.keys(photoOverrides).filter((id) => (photoOverrides[id]?.length || 0) > 0),
      ),
    [photoOverrides],
  );

  const favoriteIds = useMemo(() => new Set(favoriteIdsList), [favoriteIdsList]);

  const categoryCounts = useMemo<Record<ListingCategory, number>>(() => {
    const counts: Record<ListingCategory, number> = {
      louer: 0,
      vendre: 0,
      terrain: 0,
      boutique: 0,
    };
    for (const item of allListings) {
      counts[item.category] += 1;
    }
    return counts;
  }, [allListings]);

  const filteredListings = useMemo<Listing[]>(() => {
    const q = normalizeText(searchQuery.trim());
    const list = allListings.filter((item) => {
      if (selectedCategory && item.category !== selectedCategory) return false;
      if (selectedNeighborhood !== 'Tous' && item.neighborhood !== selectedNeighborhood) {
        return false;
      }
      if (q) {
        const haystack = normalizeText(
          `${item.title} ${item.neighborhood} ${item.description} ${CATEGORY_LABELS[item.category]} ${item.ownerName}`,
        );
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const now = Date.now();
    return [...list].sort((a, b) => {
      const aVip = a.isVip && (a.vipExpiresAtMs === 0 || a.vipExpiresAtMs > now);
      const bVip = b.isVip && (b.vipExpiresAtMs === 0 || b.vipExpiresAtMs > now);
      if (aVip && !bVip) return -1;
      if (!aVip && bVip) return 1;

      if (sortBy === 'price_asc') return a.priceFcfa - b.priceFcfa;
      if (sortBy === 'price_desc') return b.priceFcfa - a.priceFcfa;
      return b.createdAtMs - a.createdAtMs;
    });
  }, [allListings, searchQuery, selectedCategory, selectedNeighborhood, sortBy]);

  const myListings = useMemo(
    () =>
      allListings
        .filter((l) => l.isUserOwned || (user && l.ownerId === user.uid))
        .sort((a, b) => b.createdAtMs - a.createdAtMs),
    [allListings, user],
  );

  const favoriteListings = useMemo(
    () => allListings.filter((l) => favoriteIds.has(l.id)),
    [allListings, favoriteIds],
  );

  const activeListing = useMemo(
    () => (selectedListingId ? allListings.find((l) => l.id === selectedListingId) || null : null),
    [allListings, selectedListingId],
  );

  // Navigation helpers
  const goToPage = (next: AppPage) => {
    setPage(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openListing = (id: string) => {
    setSelectedListingId(id);
    goToPage('detail');
  };

  const handleCategoryToggle = (cat: ListingCategory) => {
    setSelectedCategory((prev) => (prev === cat ? null : cat));
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory(null);
    setSelectedNeighborhood('Tous');
    setSortBy('recommended');
  };

  const handleToggleFavorite = (id: string) => {
    const alreadyFav = favoriteIds.has(id);
    setFavoriteIdsList((prev) =>
      alreadyFav ? prev.filter((item) => item !== id) : [...prev, id],
    );
    showToast(alreadyFav ? 'Retiré des favoris' : 'Ajouté aux favoris');

    if (user && user.emailVerified) {
      toggleFavoriteInCloud(user.uid, id, !alreadyFav).catch(() => {});
    }
  };

  const handleUnlockConfirm = (
    listingId: string,
    paymentMethod: PaymentMethod,
    payerPhone: string,
    reference: string,
  ) => {
    const record: UnlockRecord = {
      listingId,
      paymentMethod,
      amountFcfa: 500,
      payerPhone,
      reference,
      unlockedAtMs: Date.now(),
    };
    setUnlocks((prev) => ({ ...prev, [listingId]: record }));
    showToast(`Paiement ${paymentMethod} validé — numéro WhatsApp affiché !`);

    if (user && user.emailVerified) {
      recordUnlockInCloud(user.uid, record).catch(() => {});
    }
  };

  const handlePublish = (listing: Listing) => {
    setUserListings((prev) => [listing, ...prev]);
    setPhotoOverrides((prev) => ({ ...prev, [listing.id]: listing.images }));
    void saveListingPhotos(listing.id, listing.images);
    showToast('Annonce et vraies photos enregistrées !');

    if (user && user.emailVerified) {
      saveListingToCloud(user.uid, listing).catch(() => {});
    }
  };

  const handleReplaceListingPhotos = (listingId: string, newPhotos: string[]) => {
    setPhotoOverrides((prev) => ({ ...prev, [listingId]: newPhotos }));
    setUserListings((prev) =>
      prev.map((item) => (item.id === listingId ? { ...item, images: newPhotos } : item)),
    );
    void saveListingPhotos(listingId, newPhotos);
    showToast('Vos vraies photos sont enregistrées !');
  };

  const handleRestoreListingPhotos = (listingId: string) => {
    setPhotoOverrides((prev) => {
      const next = { ...prev };
      delete next[listingId];
      return next;
    });
    void deleteListingPhotos(listingId);
    showToast('Photos par défaut restaurées.');
  };

  const handleActivateVip = (
    listingId: string,
    method: PaymentMethod,
    _payerPhone: string,
    _reference: string,
  ) => {
    const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000;
    setVipOverrides((prev) => ({ ...prev, [listingId]: expiresAt }));
    setUserListings((prev) =>
      prev.map((item) =>
        item.id === listingId ? { ...item, isVip: true, vipExpiresAtMs: expiresAt } : item,
      ),
    );
    showToast(`Badge VIP activé pour 7 jours (${method}) !`);

    if (user && user.emailVerified && !listingId.startsWith('demo-')) {
      activateVipInCloud(listingId, expiresAt).catch(() => {});
    }
  };

  const handleDeleteListing = (id: string) => {
    setUserListings((prev) => prev.filter((item) => item.id !== id));
    setCloudListings((prev) => prev.filter((item) => item.id !== id));
    setFavoriteIdsList((prev) => prev.filter((item) => item !== id));
    setPhotoOverrides((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    void deleteListingPhotos(id);
    showToast('Annonce supprimée.');

    if (user && user.emailVerified && !id.startsWith('demo-')) {
      deleteListingInCloud(id).catch(() => {});
    }
  };

  const handleSaveSettings = (next: UserSettings) => {
    setSettings(next);
    if (next.preferredNeighborhood !== 'Tous') {
      setSelectedNeighborhood(next.preferredNeighborhood);
    }
    showToast('Paramètres enregistrés.');

    if (user && user.emailVerified) {
      saveUserProfileToCloud(user, next).catch(() => {});
    }
  };

  const handleSignIn = async () => {
    setAuthError('');
    setAuthLoading(true);
    try {
      const loggedUser = await signInWithGoogle();
      showToast(`Bienvenue ${loggedUser.displayName || ''} !`);
    } catch {
      setAuthError('Connexion Google annulée ou bloquée dans cette fenêtre.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
      setCloudListings([]);
      showToast('Vous êtes déconnecté.');
    } catch {
      setAuthError('Impossible de vous déconnecter pour le moment.');
    }
  };

  const handleResetDemo = () => {
    setUserListings([]);
    setVipOverrides({});
    setFavoriteIdsList([]);
    setUnlocks({});
    setPhotoOverrides({});
    void clearAllStoredPhotos();
    setSettings(DEFAULT_SETTINGS);
    handleResetFilters();
    showToast('Données de démonstration réinitialisées.');
  };

  const goToVipForListing = (listingId: string) => {
    setVipPreselectId(listingId);
    goToPage('vip');
  };

  const floatingWhatsappUrl = buildWhatsappUrl(
    SUPPORT_WHATSAPP_NUMBER,
    'Bonjour Cotonou Maison Facile ! J’ai besoin d’aide pour trouver ou publier une annonce à Cotonou.',
  );

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#14181F]">
      {/* Sticky top header — strict 3-zone contract on desktop, compact on mobile */}
      <header className="sticky top-0 z-30 border-b border-[#E6E8EC] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:h-16 sm:px-6 lg:gap-8">
          {/* Zone 1: Logo + Brand wordmark */}
          <button
            type="button"
            onClick={() => goToPage('home')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7A00] rounded-lg"
          >
            <LogoMark className="h-8 w-8 sm:h-9 sm:w-9 shrink-0" />
            <span className="font-display text-base font-extrabold tracking-tight text-[#14181F] sm:text-lg">
              Cotonou Maison Facile
            </span>
          </button>

          {/* Zone 2: Desktop single-line nav links */}
          <nav
            aria-label="Navigation principale"
            className="hidden md:flex items-center gap-6 text-sm font-semibold text-[#5A6270]"
          >
            <button
              type="button"
              onClick={() => goToPage('home')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#14181F] ${
                page === 'home' || page === 'detail'
                  ? 'text-[#FF7A00] border-b-2 border-[#FF7A00]'
                  : ''
              }`}
            >
              Accueil
            </button>
            <button
              type="button"
              onClick={() => {
                setVipPreselectId(null);
                goToPage('vip');
              }}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#14181F] ${
                page === 'vip' ? 'text-[#FF7A00] border-b-2 border-[#FF7A00]' : ''
              }`}
            >
              VIP
            </button>
            <button
              type="button"
              onClick={() => {
                setAccountTab('favorites');
                goToPage('account');
              }}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#14181F] ${
                page === 'account' && accountTab === 'favorites'
                  ? 'text-[#FF7A00] border-b-2 border-[#FF7A00]'
                  : ''
              }`}
            >
              Favoris ({favoriteIdsList.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setAccountTab('listings');
                goToPage('account');
              }}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#14181F] ${
                page === 'account' && accountTab !== 'favorites'
                  ? 'text-[#FF7A00] border-b-2 border-[#FF7A00]'
                  : ''
              }`}
            >
              Mon compte
            </button>
          </nav>

          {/* Zone 3: 1 primary CTA on desktop + favorites shortcut on mobile */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              aria-label="Voir mes favoris"
              onClick={() => {
                setAccountTab('favorites');
                goToPage('account');
              }}
              className="relative flex h-11 w-11 items-center justify-center rounded-xl text-[#14181F] hover:bg-[#F6F7F8] md:hidden"
            >
              <Heart className="h-5 w-5" aria-hidden="true" />
              {favoriteIdsList.length > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#FF7A00] px-1 text-[10px] font-bold text-white tabular-nums">
                  {favoriteIdsList.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => goToPage('publish')}
              className="hidden md:inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#FF7A00] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#E06800] whitespace-nowrap shrink-0"
            >
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              Publier
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-5 pb-24 sm:px-6 sm:pt-6 md:pb-12">
        {page === 'home' && (
          <HomePage
            listings={allListings}
            filteredListings={filteredListings}
            categoryCounts={categoryCounts}
            searchQuery={searchQuery}
            selectedCategory={selectedCategory}
            selectedNeighborhood={selectedNeighborhood}
            sortBy={sortBy}
            favoriteIds={favoriteIds}
            onSearchChange={setSearchQuery}
            onCategoryToggle={handleCategoryToggle}
            onNeighborhoodChange={setSelectedNeighborhood}
            onSortChange={setSortBy}
            onResetFilters={handleResetFilters}
            onOpenListing={openListing}
            onToggleFavorite={handleToggleFavorite}
          />
        )}

        {page === 'detail' && activeListing && (
          <ListingDetailPage
            listing={activeListing}
            isFavorite={favoriteIds.has(activeListing.id)}
            isUnlocked={Boolean(unlocks[activeListing.id])}
            hasCustomPhotos={customPhotoListingIds.has(activeListing.id)}
            defaultPhone={settings.defaultWhatsapp}
            onBack={() => goToPage('home')}
            onToggleFavorite={handleToggleFavorite}
            onUnlockConfirm={handleUnlockConfirm}
            onGoToVip={goToVipForListing}
            onReplacePhotos={handleReplaceListingPhotos}
            onRestorePhotos={handleRestoreListingPhotos}
          />
        )}

        {page === 'detail' && !activeListing && (
          <div className="py-12 text-center">
            <p className="font-display text-lg font-bold text-[#14181F]">
              Cette annonce n’est plus disponible.
            </p>
            <button
              type="button"
              onClick={() => goToPage('home')}
              className="mt-4 inline-flex min-h-[44px] items-center rounded-xl bg-[#FF7A00] px-5 py-2.5 text-sm font-bold text-white"
            >
              Retour à l’accueil
            </button>
          </div>
        )}

        {page === 'publish' && (
          <PublishPage
            currentUserId={user?.uid || 'local-user'}
            defaultDisplayName={user?.displayName || settings.displayName}
            defaultWhatsapp={settings.defaultWhatsapp}
            onPublish={handlePublish}
            onOpenListing={openListing}
            onGoToVip={goToVipForListing}
          />
        )}

        {page === 'vip' && (
          <VipPage
            listings={allListings}
            preselectedListingId={vipPreselectId}
            defaultPhone={settings.defaultWhatsapp}
            onActivateVip={handleActivateVip}
            onOpenListing={openListing}
          />
        )}

        {page === 'account' && (
          <AccountPage
            user={user}
            authLoading={authLoading}
            authError={authError}
            activeTab={accountTab}
            settings={settings}
            allListings={allListings}
            myListings={myListings}
            favoriteListings={favoriteListings}
            favoriteIds={favoriteIds}
            customPhotoListingIds={customPhotoListingIds}
            onTabChange={setAccountTab}
            onSignIn={() => {
              void handleSignIn();
            }}
            onSignOut={() => {
              void handleSignOut();
            }}
            onSaveSettings={handleSaveSettings}
            onOpenListing={openListing}
            onToggleFavorite={handleToggleFavorite}
            onDeleteListing={handleDeleteListing}
            onGoToPublish={() => goToPage('publish')}
            onGoToVip={goToVipForListing}
            onReplacePhotos={handleReplaceListingPhotos}
            onRestorePhotos={handleRestoreListingPhotos}
            onResetDemo={handleResetDemo}
          />
        )}
      </main>

      {/* Clean quiet desktop footer */}
      <footer className="hidden border-t border-[#E6E8EC] bg-[#F6F7F8] md:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-5 text-xs text-[#5A6270]">
          <span>Cotonou Maison Facile — Immobilier simple à Cotonou, Bénin</span>
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => goToPage('home')} className="hover:text-[#14181F]">
              Annonces
            </button>
            <button type="button" onClick={() => goToPage('publish')} className="hover:text-[#14181F]">
              Publier
            </button>
            <button type="button" onClick={() => goToPage('vip')} className="hover:text-[#14181F]">
              Devenir VIP
            </button>
            <button
              type="button"
              onClick={() => {
                setAccountTab('settings');
                goToPage('account');
              }}
              className="hover:text-[#14181F]"
            >
              Mon compte
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Menu mobile"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#E6E8EC] bg-white/95 backdrop-blur-md pb-safe md:hidden"
      >
        <div className="grid h-16 grid-cols-4 items-center">
          {(
            [
              { id: 'home', label: 'Accueil', icon: Home },
              { id: 'publish', label: 'Publier', icon: PlusCircle },
              { id: 'vip', label: 'VIP', icon: Crown },
              { id: 'account', label: 'Compte', icon: UserIcon },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active =
              page === id || (id === 'home' && page === 'detail');
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  if (id === 'vip') setVipPreselectId(null);
                  goToPage(id);
                }}
                className={`flex h-full flex-col items-center justify-center gap-0.5 transition-colors ${
                  active ? 'text-[#FF7A00]' : 'text-[#5A6270]'
                }`}
              >
                <Icon className="h-[22px] w-[22px]" aria-hidden="true" />
                <span className="text-[11px] font-semibold tracking-tight">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Floating WhatsApp button (bottom-right) */}
      <a
        href={floatingWhatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Contacter le support sur WhatsApp"
        title="Aide sur WhatsApp"
        className="fixed bottom-20 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#00A651] text-white shadow-lg shadow-[#00A651]/35 transition-transform hover:scale-105 hover:bg-[#008A43] active:scale-95 md:bottom-6 md:right-6"
      >
        <MessageCircle className="h-7 w-7" aria-hidden="true" />
      </a>

      {/* Lightweight Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-1/2 top-20 z-50 -translate-x-1/2 rounded-xl bg-[#14181F] px-4 py-2.5 text-center text-sm font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
