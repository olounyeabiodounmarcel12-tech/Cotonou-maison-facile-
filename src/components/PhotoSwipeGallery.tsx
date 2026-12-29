import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { PropertyImage } from './PropertyImage';

interface PhotoSwipeGalleryProps {
  images: string[];
  title: string;
  overlayTopLeft?: React.ReactNode;
  showThumbnails?: boolean;
  onRemoveAt?: (index: number) => void;
  aspectClass?: string;
}

export function PhotoSwipeGallery({
  images,
  title,
  overlayTopLeft,
  showThumbnails = true,
  onRemoveAt,
  aspectClass = 'aspect-[4/3]',
}: PhotoSwipeGalleryProps) {
  const safeImages = images.length > 0 ? images : [''];
  const [activeIndex, setActiveIndex] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const startXRef = useRef<number | null>(null);
  const startYRef = useRef<number | null>(null);
  const horizontalLockRef = useRef<boolean | null>(null);

  const clampedIndex = Math.min(activeIndex, Math.max(0, safeImages.length - 1));
  const hasMultiple = safeImages.length > 1;

  const goTo = (index: number) => {
    const next = (index + safeImages.length) % safeImages.length;
    setActiveIndex(next);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!hasMultiple) return;
    startXRef.current = e.touches[0].clientX;
    startYRef.current = e.touches[0].clientY;
    horizontalLockRef.current = null;
    setIsDragging(true);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!hasMultiple || startXRef.current === null || startYRef.current === null) return;
    const dx = e.touches[0].clientX - startXRef.current;
    const dy = e.touches[0].clientY - startYRef.current;

    if (horizontalLockRef.current === null) {
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
        horizontalLockRef.current = Math.abs(dx) > Math.abs(dy);
      }
    }

    if (horizontalLockRef.current) {
      setDragOffset(dx);
    }
  };

  const handleTouchEnd = () => {
    if (startXRef.current !== null && horizontalLockRef.current) {
      if (dragOffset < -45) {
        goTo(clampedIndex + 1);
      } else if (dragOffset > 45) {
        goTo(clampedIndex - 1);
      }
    }
    startXRef.current = null;
    startYRef.current = null;
    horizontalLockRef.current = null;
    setDragOffset(0);
    setIsDragging(false);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || !hasMultiple) return;
    startXRef.current = e.clientX;
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || !hasMultiple || startXRef.current === null) return;
    setDragOffset(e.clientX - startXRef.current);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    if (startXRef.current !== null) {
      if (dragOffset < -50) {
        goTo(clampedIndex + 1);
      } else if (dragOffset > 50) {
        goTo(clampedIndex - 1);
      }
    }
    startXRef.current = null;
    setDragOffset(0);
    setIsDragging(false);
  };

  return (
    <div className="space-y-3">
      <div
        className={`relative ${aspectClass} overflow-hidden rounded-2xl border border-[#E6E8EC] bg-[#F6F7F8] select-none touch-pan-y`}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <div
          className={`flex h-full w-full ${
            isDragging ? '' : 'transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]'
          }`}
          style={{
            transform: `translate3d(calc(-${clampedIndex * 100}% + ${dragOffset}px), 0, 0)`,
          }}
        >
          {safeImages.map((src, idx) => (
            <div key={`${src.slice(0, 32)}-${idx}`} className="relative h-full w-full shrink-0">
              <PropertyImage
                src={src}
                alt={`${title} - photo ${idx + 1}`}
                className="h-full w-full object-cover pointer-events-none"
              />
            </div>
          ))}
        </div>

        {overlayTopLeft && (
          <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2">
            {overlayTopLeft}
          </div>
        )}

        {onRemoveAt && images.length > 0 && (
          <button
            type="button"
            aria-label="Supprimer cette photo"
            onClick={(e) => {
              e.stopPropagation();
              onRemoveAt(clampedIndex);
              if (clampedIndex >= images.length - 1 && clampedIndex > 0) {
                setActiveIndex(clampedIndex - 1);
              }
            }}
            className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-black/70 text-white shadow-sm transition-colors hover:bg-[#DC2626]"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        )}

        {hasMultiple && (
          <>
            <button
              type="button"
              aria-label="Photo précédente"
              onClick={(e) => {
                e.stopPropagation();
                goTo(clampedIndex - 1);
              }}
              className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-[#14181F] shadow-md transition-transform active:scale-95 hover:bg-white sm:h-11 sm:w-11"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Photo suivante"
              onClick={(e) => {
                e.stopPropagation();
                goTo(clampedIndex + 1);
              }}
              className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-[#14181F] shadow-md transition-transform active:scale-95 hover:bg-white sm:h-11 sm:w-11"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>

            {/* Bottom swipe dots + counter */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/55 to-transparent px-3 pb-2.5 pt-6">
              <div className="flex items-center gap-1.5">
                {safeImages.map((_, idx) => (
                  <span
                    key={`dot-${idx}`}
                    className={`h-2 rounded-full transition-all ${
                      idx === clampedIndex ? 'w-5 bg-white' : 'w-2 bg-white/55'
                    }`}
                  />
                ))}
              </div>
              <span className="rounded-md bg-black/60 px-2 py-0.5 text-xs font-semibold text-white tabular-nums">
                {clampedIndex + 1} / {safeImages.length}
              </span>
            </div>
          </>
        )}
      </div>

      {showThumbnails && hasMultiple && (
        <div className="grid grid-cols-6 gap-2">
          {safeImages.map((img, idx) => (
            <button
              key={`thumb-${idx}`}
              type="button"
              aria-label={`Afficher photo ${idx + 1}`}
              onClick={() => setActiveIndex(idx)}
              className={`aspect-[4/3] overflow-hidden rounded-xl border-2 transition-all ${
                idx === clampedIndex
                  ? 'border-[#FF7A00] ring-2 ring-[#FF7A00]/20'
                  : 'border-transparent opacity-70 hover:opacity-100'
              }`}
            >
              <PropertyImage
                src={img}
                alt={`Miniature ${idx + 1}`}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
