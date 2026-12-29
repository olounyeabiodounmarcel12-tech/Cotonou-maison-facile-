const DB_NAME = 'cotonou_maison_facile_photos';
const DB_VERSION = 1;
const STORE_NAME = 'listing_photos';
const MAX_PHOTOS = 6;

export { MAX_PHOTOS };

function openPhotoDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB indisponible'));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Erreur IndexedDB'));
  });
}

export async function saveListingPhotos(listingId: string, photos: string[]): Promise<void> {
  const safePhotos = photos.slice(0, MAX_PHOTOS);
  try {
    const db = await openPhotoDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      if (safePhotos.length === 0) {
        store.delete(listingId);
      } else {
        store.put(safePhotos, listingId);
      }
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error || new Error('Erreur écriture photos'));
      };
    });
  } catch {
    // Fallback to localStorage for restricted browser contexts
    try {
      const raw = window.localStorage.getItem('cmf_photo_overrides_fallback');
      const map: Record<string, string[]> = raw ? (JSON.parse(raw) as Record<string, string[]>) : {};
      if (safePhotos.length === 0) {
        delete map[listingId];
      } else {
        map[listingId] = safePhotos;
      }
      window.localStorage.setItem('cmf_photo_overrides_fallback', JSON.stringify(map));
    } catch {
      // Ignore quota errors on fallback
    }
  }
}

export async function deleteListingPhotos(listingId: string): Promise<void> {
  await saveListingPhotos(listingId, []);
}

export async function loadAllListingPhotos(): Promise<Record<string, string[]>> {
  const result: Record<string, string[]> = {};
  try {
    const db = await openPhotoDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor) {
          const key = String(cursor.key);
          const value = cursor.value;
          if (Array.isArray(value) && value.length > 0) {
            result[key] = value.filter((item): item is string => typeof item === 'string').slice(0, MAX_PHOTOS);
          }
          cursor.continue();
        } else {
          resolve();
        }
      };
      req.onerror = () => reject(req.error || new Error('Erreur lecture photos'));
      tx.oncomplete = () => db.close();
      tx.onerror = () => db.close();
    });
  } catch {
    // Fallback read
    try {
      const raw = window.localStorage.getItem('cmf_photo_overrides_fallback');
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, string[]>;
        Object.assign(result, parsed);
      }
    } catch {
      // Ignore parse errors
    }
  }
  return result;
}

export async function clearAllStoredPhotos(): Promise<void> {
  try {
    const db = await openPhotoDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error || new Error('Erreur suppression photos'));
      };
    });
  } catch {
    // Ignore
  }
  try {
    window.localStorage.removeItem('cmf_photo_overrides_fallback');
  } catch {
    // Ignore
  }
}

export function compressPhotoFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 1200;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('Image illisible'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Lecture impossible'));
    reader.readAsDataURL(file);
  });
}
