import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Crown,
  Heart,
  Home,
  MessageCircle,
  Plus,
  PlusCircle,
  User as UserIcon,
} from 'lucide-react';
import { AccountPage } from './components/AccountPage';
import { AdMobBannerSlot } from './components/AdMobBannerSlot';
import { HomePage } from './components/HomePage';
import { ListingDetailPage } from './components/ListingDetailPage';
import { LogoMark } from './components/LogoMark';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PhotoPickerSheet } from './components/PhotoPickerSheet';
import { PublishPage } from './components/PublishPage';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SplashScreen } from './components/SplashScreen';
import { VipPage } from './components/VipPage';
import { SEED_LISTINGS } from './data/seedListings';
import {
  activateVipInCloud,
  auth,
  deleteListingInCloud,
  fetchActiveCloudListings,
  fetchUserCloudData,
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
  PaymentMethod,
  ROOM_SECTIONS,
  RoomPhoto,
  RoomSection,
  SUPPORT_WHATSAPP_NUMBER,
  SortOption,
  TopFilterKey,
  UserSettings,
  buildWhatsappUrl,
  resolveListingZone,
  resolvePropertyKind,
} from './types';
import {
  MAX_PHOTOS,
  clearAllStoredPhotos,
  deleteListingPhotos,
  loadAllListingPhotos,
  saveListingPhotos,
} from './utils/photoStore';

const STORAGE_KEYS = {
  userListings: 'bm_user_listings_v2',
  vipOverrides: 'bm_vip_overrides_v2',
  favorites: 'bm_favorites_v2',
  settings: 'bm_settings_v2',
};

const DEFAULT_SETTINGS: UserSettings = {
  displayName: 'Visiteur Bénin',
  defaultWhatsapp: '+229 01 52 63 17 17',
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

function matchesTopFilter(listing: Listing, filter: TopFilterKey): boolean {
  if (filter === 'tous') return true;
  if (
    filter === 'Calavi' ||
    filter === 'Fidjrossè' ||
    filter === 'Godomey' ||
    filter === 'Cotonou'
  ) {
    return resolveListingZone(listing) === filter;
  }
  const kind = resolvePropertyKind(listing);
  if (filter === 'parcelles') return kind === 'parcelle';
  if (filter === 'maisons') return kind === 'maison';
  if (filter === 'villas') return kind === 'villa';
  return true;
}

export default function App() {
  const [page, setPage] = useState<AppPage>('home');
  const [accountTab, setAccountTab] = useState<AccountTab>('listings');
  const [selectedListingId, setSelectedListingId] = useState<string | null>(null);
  const [vipPreselectId, setVipPreselectId] = useState<string | null>(null);
  const [quickPhotoTarget, setQuickPhotoTarget] = useState<Listing | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTopFilter, setActiveTopFilter] = useState<TopFilterKey>('tous');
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
  const [settings, setSettings] = useState<UserSettings>(() =>
    readJson<UserSettings>(STORAGE_KEYS.settings, DEFAULT_SETTINGS),
  );
  const [photoOverrides, setPhotoOverrides] = useState<Record<string, string[]>>({});
  const [roomPhotoAdditions, setRoomPhotoAdditions] = useState<Record<string, RoomPhoto[]>>({});

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [adBannerHeightPx, setAdBannerHeightPx] = useState(0);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3000);
  };

  // Load saved real photos from IndexedDB on startup
  useEffect(() => {
    let active = true;
    loadAllListingPhotos()
      .then((loaded) => {
        if (active && Object.keys(loaded).length > 0) {
          setPhotoOverrides((prev) => ({ ...loaded, ...prev }));
        }
      })
      .catch(() => {});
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
        roomPhotos: (item.roomPhotos || []).filter((p) => !p.url.startsWith('data:')),
      }));
      window.localStorage.setItem(STORAGE_KEYS.userListings, JSON.stringify(compactListings));
    } catch {}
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
      })
      .catch(() => {});

    fetchActiveCloudListings()
      .then((items) => {
        if (!cancelled) setCloudListings(items);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  // Merge all listings cleanly (6 real Benin listings with exact URLs + cloud + user published)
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
      const addedRoomPhotos = roomPhotoAdditions[item.id] || [];

      const baseRoomPhotos: RoomPhoto[] =
        item.roomPhotos && item.roomPhotos.length > 0
          ? item.roomPhotos
          : item.images.map((url, idx) => ({
              url,
              section: idx === 0 ? 'exterieur' : 'chambre',
              label: idx === 0 ? 'Extérieur' : `Photo ${idx + 1}`,
              fallbackUrl: item.fallbackImage,
            }));

      let finalRoomPhotos: RoomPhoto[] =
        addedRoomPhotos.length > 0
          ? [...addedRoomPhotos, ...baseRoomPhotos]
          : realPhotos && realPhotos.length > 0
            ? realPhotos.map((url, idx) => ({
                url,
                section: baseRoomPhotos[idx]?.section || 'exterieur',
                label: baseRoomPhotos[idx]?.label || `Photo ${idx + 1}`,
                details: baseRoomPhotos[idx]?.details,
                fallbackUrl: baseRoomPhotos[idx]?.fallbackUrl || item.fallbackImage,
              }))
            : baseRoomPhotos;

      finalRoomPhotos = finalRoomPhotos.slice(0, 12);
      const nextImages = finalRoomPhotos.map((p) => p.url);

      if (overrideExpiry && overrideExpiry > Date.now()) {
        return {
          ...item,
          roomPhotos: finalRoomPhotos,
          images: nextImages,
          isVip: true,
          vipExpiresAtMs: overrideExpiry,
        };
      }
      return {
        ...item,
        roomPhotos: finalRoomPhotos,
        images: nextImages,
      };
    });
  }, [cloudListings, userListings, vipOverrides, photoOverrides, roomPhotoAdditions]);

  const customPhotoListingIds = useMemo(
    () =>
      new Set([
        ...Object.keys(photoOverrides).filter((id) => (photoOverrides[id]?.length || 0) > 0),
        ...Object.keys(roomPhotoAdditions).filter((id) => (roomPhotoAdditions[id]?.length || 0) > 0),
      ]),
    [photoOverrides, roomPhotoAdditions],
  );

  const favoriteIds = useMemo(() => new Set(favoriteIdsList), [favoriteIdsList]);

  const filterCounts = useMemo<Record<TopFilterKey, number>>(() => {
    const keys: TopFilterKey[] = [
      'tous',
      'Calavi',
      'Fidjrossè',
      'Godomey',
      'Cotonou',
      'parcelles',
      'maisons',
      'villas',
    ];
    const counts = {} as Record<TopFilterKey, number>;
    for (const key of keys) {
      counts[key] = allListings.filter((item) => matchesTopFilter(item, key)).length;
    }
    return counts;
  }, [allListings]);

  const filteredListings = useMemo<Listing[]>(() => {
    const q = normalizeText(searchQuery.trim());
    const list = allListings.filter((item) => {
      if (!matchesTopFilter(item, activeTopFilter)) return false;
      if (q) {
        const haystack = normalizeText(
          `${item.title} ${item.neighborhood} ${item.subNeighborhood || ''} ${item.zone || ''} ${item.description} ${CATEGORY_LABELS[item.category]} ${item.titleDeed || ''} ${item.ownerName}`,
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
  }, [allListings, searchQuery, activeTopFilter, sortBy]);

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

  const handleResetFilters = () => {
    setSearchQuery('');
    setActiveTopFilter('tous');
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

  const handlePublish = (listing: Listing) => {
    setUserListings((prev) => [listing, ...prev]);
    setPhotoOverrides((prev) => ({ ...prev, [listing.id]: listing.images }));
    if (listing.roomPhotos) {
      setRoomPhotoAdditions((prev) => ({ ...prev, [listing.id]: listing.roomPhotos || [] }));
    }
    void saveListingPhotos(listing.id, listing.images);
    showToast('Annonce publiée sur Bénin Maisons !');

    if (user && user.emailVerified) {
      saveListingToCloud(user.uid, listing).catch(() => {});
    }
  };

  const handleReplaceListingPhotos = (listingId: string, newPhotos: string[]) => {
    setPhotoOverrides((prev) => ({ ...prev, [listingId]: newPhotos }));
    setRoomPhotoAdditions((prev) => {
      const next = { ...prev };
      delete next[listingId];
      return next;
    });
    setUserListings((prev) =>
      prev.map((item) => (item.id === listingId ? { ...item, images: newPhotos } : item)),
    );
    void saveListingPhotos(listingId, newPhotos);
    showToast('Photos enregistrées !');
  };

  const handleAddRoomPhoto = (listingId: string, section: RoomSection, addedPhotos: string[]) => {
    const labelBase = ROOM_SECTIONS.find((s) => s.key === section)?.label || 'Photo';
    const newRoomEntries: RoomPhoto[] = addedPhotos.map((url, idx) => ({
      url,
      section,
      label:
        section === 'chambre'
          ? `Chambre ajoutée ${idx + 1}`
          : labelBase,
      details: section === 'chambre' ? 'Lit double, Clim, Salle de bain privée' : undefined,
    }));

    const existing = roomPhotoAdditions[listingId] || [];
    const updatedRooms = [...newRoomEntries, ...existing];
    setRoomPhotoAdditions((prev) => ({ ...prev, [listingId]: updatedRooms }));

    const target = allListings.find((l) => l.id === listingId);
    const mergedUrls = [...addedPhotos, ...(target?.images || [])].slice(0, MAX_PHOTOS);
    void saveListingPhotos(listingId, mergedUrls);
    showToast(`Photo ajoutée dans « ${labelBase} » !`);
  };

  const handleAppendPhotosToListing = (listing: Listing, addedPhotos: string[]) => {
    handleAddRoomPhoto(listing.id, 'exterieur', addedPhotos);
  };

  const handleRestoreListingPhotos = (listingId: string) => {
    setPhotoOverrides((prev) => {
      const next = { ...prev };
      delete next[listingId];
      return next;
    });
    setRoomPhotoAdditions((prev) => {
      const next = { ...prev };
      delete next[listingId];
      return next;
    });
    void deleteListingPhotos(listingId);
    showToast('Photos d’origine restaurées.');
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

    if (user && user.emailVerified && !listingId.startsWith('benin-')) {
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
    setRoomPhotoAdditions((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    void deleteListingPhotos(id);
    showToast('Annonce supprimée.');

    if (user && user.emailVerified && !id.startsWith('benin-')) {
      deleteListingInCloud(id).catch(() => {});
    }
  };

  const handleSaveSettings = (next: UserSettings) => {
    setSettings(next);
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
    setPhotoOverrides({});
    setRoomPhotoAdditions({});
    void clearAllStoredPhotos();
    setSettings(DEFAULT_SETTINGS);
    handleResetFilters();
    showToast('Données réinitialisées.');
  };

  const goToVipForListing = (listingId: string) => {
    setVipPreselectId(listingId);
    goToPage('vip');
  };

  const floatingWhatsappUrl = buildWhatsappUrl(
    SUPPORT_WHATSAPP_NUMBER,
    'Bonjour Bénin Maisons ! J’ai une question sur une maison au Bénin.',
  );

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#14181F]">
      {/* Branded loading / splash screen */}
      <SplashScreen />

      {/* Sticky top header — Bénin Maisons */}
      <header className="sticky top-0 z-30 border-b border-[#E6E8EC] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:h-16 sm:px-6 lg:gap-8">
          <button
            type="button"
            onClick={() => goToPage('home')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A651] rounded-lg"
          >
            <LogoMark className="h-8 w-8 sm:h-9 sm:w-9 shrink-0" />
            <span className="font-display text-base font-extrabold tracking-tight text-[#14181F] sm:text-lg">
              Bénin Maisons
            </span>
          </button>

          <nav
            aria-label="Navigation principale"
            className="hidden md:flex items-center gap-6 text-sm font-semibold text-[#5A6270]"
          >
            <button
              type="button"
              onClick={() => goToPage('home')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#14181F] ${
                page === 'home' || page === 'detail'
                  ? 'text-[#00A651] border-b-2 border-[#00A651]'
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
                page === 'vip' ? 'text-[#00A651] border-b-2 border-[#00A651]' : ''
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
                  ? 'text-[#00A651] border-b-2 border-[#00A651]'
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
                  ? 'text-[#00A651] border-b-2 border-[#00A651]'
                  : ''
              }`}
            >
              Mon compte
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={() => goToPage('publish')}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-[#FF7A00] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#E06800] whitespace-nowrap shrink-0 sm:min-h-[42px] sm:px-4 sm:text-sm"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Publier
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-5 pb-[calc(6rem+var(--admob-banner-height,0px))] sm:px-6 sm:pt-6 md:pb-[calc(3rem+var(--admob-banner-height,0px))]">
        {page === 'home' && (
          <HomePage
            listings={allListings}
            filteredListings={filteredListings}
            filterCounts={filterCounts}
            searchQuery={searchQuery}
            activeTopFilter={activeTopFilter}
            sortBy={sortBy}
            favoriteIds={favoriteIds}
            onSearchChange={setSearchQuery}
            onTopFilterChange={setActiveTopFilter}
            onSortChange={setSortBy}
            onResetFilters={handleResetFilters}
            onOpenListing={openListing}
            onToggleFavorite={handleToggleFavorite}
            onAddPhotoToListing={(listing) => setQuickPhotoTarget(listing)}
            onGoToPublish={() => goToPage('publish')}
          />
        )}

        {page === 'detail' && activeListing && (
          <ListingDetailPage
            listing={activeListing}
            isFavorite={favoriteIds.has(activeListing.id)}
            onBack={() => goToPage('home')}
            onToggleFavorite={handleToggleFavorite}
            onGoToVip={goToVipForListing}
            onAddRoomPhoto={handleAddRoomPhoto}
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

      {/* Clean footer */}
      <footer className="hidden border-t border-[#E6E8EC] bg-[#F6F7F8] md:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-5 text-xs text-[#5A6270]">
          <div className="flex items-center gap-2.5">
            <LogoMark className="h-7 w-7 shrink-0 rounded-lg" />
            <span className="font-medium text-[#14181F]">
              Bénin Maisons — Cotonou, Calavi, Fidjrossè et Godomey
            </span>
          </div>
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => goToPage('home')} className="hover:text-[#14181F]">
              Annonces
            </button>
            <button type="button" onClick={() => goToPage('publish')} className="hover:text-[#14181F]">
              Publier
            </button>
            <button type="button" onClick={() => goToPage('vip')} className="hover:text-[#14181F]">
              VIP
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
        className={`fixed bottom-[var(--admob-banner-height,0px)] left-0 right-0 z-40 border-t border-[#E6E8EC] bg-white/95 backdrop-blur-md md:hidden ${
          adBannerHeightPx > 0 ? '' : 'pb-safe'
        }`}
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
            const active = page === id || (id === 'home' && page === 'detail');
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  if (id === 'vip') setVipPreselectId(null);
                  goToPage(id);
                }}
                className={`flex h-full flex-col items-center justify-center gap-0.5 transition-colors ${
                  active ? 'text-[#00A651]' : 'text-[#5A6270]'
                }`}
              >
                <Icon className="h-[22px] w-[22px]" aria-hidden="true" />
                <span className="text-[11px] font-semibold tracking-tight">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Quick "Ajouter une photo" sheet triggered from cards */}
      <PhotoPickerSheet
        open={Boolean(quickPhotoTarget)}
        remainingSlots={MAX_PHOTOS}
        onClose={() => setQuickPhotoTarget(null)}
        onPhotosAdded={(added) => {
          if (quickPhotoTarget) {
            handleAppendPhotosToListing(quickPhotoTarget, added);
          }
          setQuickPhotoTarget(null);
        }}
      />

      {/* Floating WhatsApp button (bottom-right, shifted cleanly above nav & AdMob banner) */}
      <a
        href={floatingWhatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Contacter Bénin Maisons sur WhatsApp"
        title="Aide sur WhatsApp"
        className="fixed bottom-[calc(5rem+var(--admob-banner-height,0px))] right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#00A651] text-white shadow-lg shadow-[#00A651]/35 transition-transform hover:scale-105 hover:bg-[#008A43] active:scale-95 md:bottom-[calc(1.5rem+var(--admob-banner-height,0px))] md:right-6"
      >
        <MessageCircle className="h-7 w-7" aria-hidden="true" />
      </a>

      {/* Real Android Google AdMob Banner (all pages; hidden on regular web browsers, no fake ads) */}
      <AdMobBannerSlot
        bannerHeightPx={adBannerHeightPx}
        onHeightChange={setAdBannerHeightPx}
      />

      {/* Offline state indicator */}
      <OfflineIndicator />

      {/* Toast */}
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
