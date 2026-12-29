import { useRef, useState } from 'react';
import { Camera, Check, Image as ImageIcon, RotateCcw, X } from 'lucide-react';
import { MAX_PHOTOS, compressPhotoFile } from '../utils/photoStore';
import { PhotoSwipeGallery } from './PhotoSwipeGallery';

interface PhotoPickerSheetProps {
  open: boolean;
  remainingSlots: number;
  onClose: () => void;
  onPhotosAdded: (newPhotos: string[]) => void;
}

export function PhotoPickerSheet({
  open,
  remainingSlots,
  onClose,
  onPhotosAdded,
}: PhotoPickerSheetProps) {
  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList).slice(0, Math.max(0, remainingSlots));
    if (files.length === 0) {
      setError(`Vous avez déjà atteint la limite de ${MAX_PHOTOS} photos.`);
      return;
    }

    setBusy(true);
    setError('');
    try {
      const compressed = await Promise.all(files.map((f) => compressPhotoFile(f)));
      onPhotosAdded(compressed);
      onClose();
    } catch {
      setError('Impossible de lire une ou plusieurs photos. Essayez JPG ou PNG.');
    } finally {
      setBusy(false);
      if (galleryRef.current) galleryRef.current.value = '';
      if (cameraRef.current) cameraRef.current.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="photo-picker-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#E6E8EC] sm:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="photo-picker-title" className="font-display text-lg font-bold text-[#14181F]">
              Ajouter des photos
            </h2>
            <p className="mt-1 text-sm text-[#5A6270] tabular-nums">
              {remainingSlots > 0
                ? `Vous pouvez encore ajouter ${remainingSlots} ${remainingSlots > 1 ? 'photos' : 'photo'} (max ${MAX_PHOTOS}).`
                : `Limite de ${MAX_PHOTOS} photos atteinte.`}
            </p>
          </div>
          <button
            type="button"
            aria-label="Fermer"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F6F7F8] text-[#5A6270] hover:bg-[#E6E8EC] hover:text-[#14181F]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <input
          ref={galleryRef}
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => {
            void handleFiles(e.target.files);
          }}
          className="hidden"
        />

        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(e) => {
            void handleFiles(e.target.files);
          }}
          className="hidden"
        />

        <div className="mt-5 grid grid-cols-1 gap-3">
          <button
            type="button"
            disabled={busy || remainingSlots <= 0}
            onClick={() => galleryRef.current?.click()}
            className="flex min-h-[60px] w-full items-center gap-3.5 rounded-2xl border-2 border-[#FF7A00] bg-[#FFF4E8] px-4 py-3 text-left transition-colors hover:bg-[#FFE9D1] disabled:opacity-50"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FF7A00] text-white">
              <ImageIcon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block font-display text-[15px] font-bold text-[#14181F]">
                Choisir dans la galerie
              </span>
              <span className="block text-xs text-[#5A6270]">
                Sélectionnez jusqu’à {MAX_PHOTOS} vraies photos d’un coup
              </span>
            </span>
          </button>

          <button
            type="button"
            disabled={busy || remainingSlots <= 0}
            onClick={() => cameraRef.current?.click()}
            className="flex min-h-[60px] w-full items-center gap-3.5 rounded-2xl border-2 border-[#00A651] bg-[#ECFDF5] px-4 py-3 text-left transition-colors hover:bg-[#D1FAE5] disabled:opacity-50"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#00A651] text-white">
              <Camera className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block font-display text-[15px] font-bold text-[#14181F]">
                Prendre une photo en direct
              </span>
              <span className="block text-xs text-[#5A6270]">
                Ouvre l’appareil photo de votre téléphone
              </span>
            </span>
          </button>
        </div>

        {busy && (
          <p className="mt-4 text-center text-sm font-medium text-[#5A6270]">
            Enregistrement des photos en cours...
          </p>
        )}

        {error && (
          <p className="mt-4 rounded-xl bg-[#FEF2F2] px-3.5 py-2.5 text-sm font-medium text-[#B91C1C]">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

interface ReplacePhotosModalProps {
  open: boolean;
  listingTitle: string;
  currentPhotos: string[];
  hasCustomPhotos: boolean;
  onClose: () => void;
  onSave: (newPhotos: string[]) => void;
  onRestoreOriginal?: () => void;
}

export function ReplacePhotosModal({
  open,
  listingTitle,
  currentPhotos,
  hasCustomPhotos,
  onClose,
  onSave,
  onRestoreOriginal,
}: ReplacePhotosModalProps) {
  const [draft, setDraft] = useState<string[]>(hasCustomPhotos ? currentPhotos : []);
  const [pickerOpen, setPickerOpen] = useState(false);

  if (!open) return null;

  const handleAdd = (added: string[]) => {
    setDraft((prev) => [...prev, ...added].slice(0, MAX_PHOTOS));
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-[2px] sm:items-center sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="replace-photos-title"
        onClick={onClose}
      >
        <div
          className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#E6E8EC] sm:hidden" />

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id="replace-photos-title" className="font-display text-lg font-bold text-[#14181F]">
                Mes vraies photos
              </h2>
              <p className="mt-0.5 truncate text-sm text-[#5A6270]">{listingTitle}</p>
            </div>
            <button
              type="button"
              aria-label="Fermer"
              onClick={onClose}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F6F7F8] text-[#5A6270] hover:bg-[#E6E8EC]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4">
            {draft.length > 0 ? (
              <PhotoSwipeGallery
                images={draft}
                title={listingTitle}
                onRemoveAt={(idx) => setDraft((prev) => prev.filter((_, i) => i !== idx))}
              />
            ) : (
              <div className="flex aspect-[4/3] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D8DCE3] bg-[#F6F7F8] px-6 text-center">
                <ImageIcon className="h-10 w-10 text-[#9CA3AF]" aria-hidden="true" />
                <p className="mt-3 font-display text-sm font-bold text-[#14181F]">
                  Remplacez les photos d’exemple par les vôtres
                </p>
                <p className="mt-1 text-xs text-[#5A6270]">
                  Elles seront enregistrées sur votre appareil même après fermeture.
                </p>
              </div>
            )}
          </div>

          <div className="mt-4 space-y-2.5">
            <button
              type="button"
              disabled={draft.length >= MAX_PHOTOS}
              onClick={() => setPickerOpen(true)}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-2 border-[#FF7A00] bg-[#FFF4E8] px-4 py-2.5 text-sm font-bold text-[#E06800] hover:bg-[#FFE9D1] disabled:opacity-50"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              Ajouter des photos ({draft.length} / {MAX_PHOTOS})
            </button>

            <button
              type="button"
              disabled={draft.length === 0}
              onClick={() => {
                onSave(draft);
                onClose();
              }}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#00A651] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#008A43] disabled:opacity-50"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              Enregistrer mes vraies photos
            </button>

            {hasCustomPhotos && onRestoreOriginal && (
              <button
                type="button"
                onClick={() => {
                  onRestoreOriginal();
                  onClose();
                }}
                className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#E6E8EC] px-4 py-2 text-xs font-semibold text-[#5A6270] hover:bg-[#F6F7F8]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Revenir aux photos par défaut
              </button>
            )}
          </div>
        </div>
      </div>

      <PhotoPickerSheet
        open={pickerOpen}
        remainingSlots={MAX_PHOTOS - draft.length}
        onClose={() => setPickerOpen(false)}
        onPhotosAdded={handleAdd}
      />
    </>
  );
}
