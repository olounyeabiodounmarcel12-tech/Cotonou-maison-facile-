import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { Listing, Neighborhood, PaymentMethod, UnlockRecord, UserSettings } from './types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Veuillez vérifier votre configuration Firebase.');
    }
  }
}

void testConnection();

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_\-]+$/;

function safeDocId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 120);
  return VALID_ID_REGEX.test(cleaned) && cleaned.length > 0 ? cleaned : `item-${Date.now()}`;
}

export async function saveUserProfileToCloud(user: User, settings: UserSettings): Promise<void> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    const safeName = settings.displayName.trim().slice(0, 80) || user.displayName?.slice(0, 80) || 'Utilisateur';
    const safeWhatsapp = settings.defaultWhatsapp.replace(/[^0-9+\s\-]/g, '').slice(0, 24);
    if (snap.exists()) {
      await updateDoc(ref, {
        displayName: safeName,
        defaultWhatsapp: safeWhatsapp,
        preferredNeighborhood: settings.preferredNeighborhood,
        notificationsEnabled: settings.notificationsEnabled,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid: user.uid,
        displayName: safeName,
        defaultWhatsapp: safeWhatsapp,
        preferredNeighborhood: settings.preferredNeighborhood,
        notificationsEnabled: settings.notificationsEnabled,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserCloudData(uid: string): Promise<{
  settings: Partial<UserSettings> | null;
  favoriteIds: string[];
  unlocks: Record<string, UnlockRecord>;
}> {
  let settings: Partial<UserSettings> | null = null;
  const favoriteIds: string[] = [];
  const unlocks: Record<string, UnlockRecord> = {};

  try {
    const profileSnap = await getDoc(doc(db, 'users', uid));
    if (profileSnap.exists()) {
      const data = profileSnap.data();
      settings = {
        displayName: typeof data.displayName === 'string' ? data.displayName : undefined,
        defaultWhatsapp: typeof data.defaultWhatsapp === 'string' ? data.defaultWhatsapp : undefined,
        preferredNeighborhood:
          typeof data.preferredNeighborhood === 'string'
            ? (data.preferredNeighborhood as 'Tous' | Neighborhood)
            : undefined,
        notificationsEnabled:
          typeof data.notificationsEnabled === 'boolean' ? data.notificationsEnabled : undefined,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  try {
    const favQ = query(
      collection(db, 'users', uid, 'favorites'),
      where('userId', '==', uid),
      limit(100),
    );
    const favSnap = await getDocs(favQ);
    favSnap.forEach((d) => {
      const id = d.data().listingId;
      if (typeof id === 'string') favoriteIds.push(id);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/favorites`);
  }

  try {
    const unlockQ = query(
      collection(db, 'users', uid, 'unlocks'),
      where('userId', '==', uid),
      limit(100),
    );
    const unlockSnap = await getDocs(unlockQ);
    unlockSnap.forEach((d) => {
      const data = d.data();
      if (typeof data.listingId === 'string') {
        unlocks[data.listingId] = {
          listingId: data.listingId,
          paymentMethod: (data.paymentMethod as PaymentMethod) || 'MTN MoMo',
          amountFcfa: Number(data.amountFcfa) || 500,
          payerPhone: String(data.payerPhone || ''),
          reference: String(data.reference || ''),
          unlockedAtMs: Date.now(),
        };
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/unlocks`);
  }

  return { settings, favoriteIds, unlocks };
}

export async function toggleFavoriteInCloud(
  uid: string,
  listingId: string,
  shouldFavorite: boolean,
): Promise<void> {
  const safeListingId = safeDocId(listingId);
  const path = `users/${uid}/favorites/${safeListingId}`;
  try {
    const ref = doc(db, 'users', uid, 'favorites', safeListingId);
    if (shouldFavorite) {
      await setDoc(ref, {
        listingId: safeListingId,
        userId: uid,
        createdAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(ref);
    }
  } catch (error) {
    handleFirestoreError(error, shouldFavorite ? OperationType.CREATE : OperationType.DELETE, path);
  }
}

export async function recordUnlockInCloud(uid: string, record: UnlockRecord): Promise<void> {
  const safeListingId = safeDocId(record.listingId);
  const path = `users/${uid}/unlocks/${safeListingId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'unlocks', safeListingId), {
      listingId: safeListingId,
      userId: uid,
      paymentMethod: record.paymentMethod,
      amountFcfa: 500,
      payerPhone: record.payerPhone.replace(/[^0-9+\s\-]/g, '').slice(0, 24) || '+229 01 97 00 00 00',
      reference: safeDocId(record.reference).slice(0, 40),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveListingToCloud(uid: string, listing: Listing): Promise<void> {
  const safeId = safeDocId(listing.id);
  const path = `listings/${safeId}`;
  try {
    // Store short asset URLs or safe placeholders in Firestore (never huge base64 blobs)
    const cleanImageKeys = listing.images
      .filter((img) => typeof img === 'string' && img.length > 0 && img.length <= 300)
      .slice(0, 6);
    const imageKeys =
      cleanImageKeys.length > 0
        ? cleanImageKeys
        : ['/src/assets/images/maison_agla_1798440747970.jpg'];

    const batch = writeBatch(db);
    batch.set(doc(db, 'listings', safeId), {
      id: safeId,
      ownerId: uid,
      ownerName: listing.ownerName.slice(0, 80) || 'Propriétaire',
      title: listing.title.slice(0, 120),
      category: listing.category,
      transactionType: listing.transactionType,
      priceFcfa: Math.min(5000000000, Math.max(1000, Math.round(listing.priceFcfa))),
      neighborhood: listing.neighborhood,
      rooms: Math.min(50, Math.max(0, Math.round(listing.rooms))),
      surfaceSqm: Math.min(100000, Math.max(0, Math.round(listing.surfaceSqm))),
      description: listing.description.slice(0, 1500),
      imageKeys,
      maskedPhone: listing.maskedPhone.slice(0, 30),
      isVerified: false,
      isVip: listing.isVip,
      vipExpiresAtMs: listing.vipExpiresAtMs,
      status: listing.status === 'archived' ? 'archived' : 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'listings', safeId, 'contact', 'info'), {
      listingId: safeId,
      ownerId: uid,
      whatsappPhone: listing.whatsappPhone.replace(/[^0-9+\s\-]/g, '').slice(0, 24),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function activateVipInCloud(listingId: string, vipExpiresAtMs: number): Promise<void> {
  const safeId = safeDocId(listingId);
  const path = `listings/${safeId}`;
  try {
    await updateDoc(doc(db, 'listings', safeId), {
      isVip: true,
      vipExpiresAtMs,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteListingInCloud(listingId: string): Promise<void> {
  const safeId = safeDocId(listingId);
  const path = `listings/${safeId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'listings', safeId, 'contact', 'info'));
    batch.delete(doc(db, 'listings', safeId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchActiveCloudListings(): Promise<Listing[]> {
  const path = 'listings';
  try {
    const q = query(collection(db, 'listings'), where('status', '==', 'active'), limit(50));
    const snap = await getDocs(q);
    const items: Listing[] = [];
    snap.forEach((d) => {
      const data = d.data();
      items.push({
        id: String(data.id || d.id),
        ownerId: String(data.ownerId || ''),
        ownerName: String(data.ownerName || 'Propriétaire'),
        title: String(data.title || 'Annonce immobilière'),
        category: data.category,
        transactionType: data.transactionType,
        priceFcfa: Number(data.priceFcfa) || 0,
        neighborhood: data.neighborhood,
        rooms: Number(data.rooms) || 0,
        surfaceSqm: Number(data.surfaceSqm) || 0,
        description: String(data.description || ''),
        images: Array.isArray(data.imageKeys) && data.imageKeys.length > 0 ? data.imageKeys : [],
        maskedPhone: String(data.maskedPhone || '+229 01 97 XX XX XX'),
        whatsappPhone: '+229 01 97 00 11 22',
        isVerified: Boolean(data.isVerified),
        isVip: Boolean(data.isVip),
        vipExpiresAtMs: Number(data.vipExpiresAtMs) || 0,
        status: data.status || 'active',
        createdAtMs: Date.now(),
        isUserOwned: auth.currentUser?.uid === data.ownerId,
      });
    });
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
