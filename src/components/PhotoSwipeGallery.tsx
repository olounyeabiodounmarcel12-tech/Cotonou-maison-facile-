import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { PropertyImage } from './PropertyImage';

interface GallerySlide {
  url: string;
  label?: string;
  fallbackUrl?: string;
}

interface PhotoSwipeGalleryProps {
  images: string[];
  slides?: GallerySlide[];
  title: string;
  overlayTopLeft?: React.ReactNode;
  showThumbnails?: boolean;
  compact?: boolean;
  onRemoveAt?: (index: number) => void;
  onTapImage?: () => void;
  aspectClass?: string;
}

export function PhotoSwipeGallery({
  images,
  slides,
  title,
  overlayTopLeft,
  showThumbnails = true,
  compact = false,
  onRemoveAt,
  onTapImage,
  aspectClass = 'aspect-[4/3]',
}: PhotoSwipeGalleryProps) {
  const effectiveSlides: GallerySlide[] =
    slides && slides.length > 0
      ? slides
      : images.length > 0
        ? images.map((url) => ({ url }))
        : [{ url: '' }];

  const [activeIndex, setActiveIndex] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const startXRef = useRef<number | null>(null);
  const startYRef = useRef<number | null>(null);
  const didSwipeRef = useRef(false);
  const horizontalLockRef = useRef<boolean | null>(null);

  useEffect(() => {
    setActiveIndex(0);
  }, [effectiveSlides.length, effectiveSlides[0]?.url]);

  const clampedIndex = Math.min(activeIndex, Math.max(0, effectiveSlides.length - 1));
  const hasMultiple = effectiveSlides.length > 1;
  const activeSlide = effectiveSlides[clampedIndex];

  const goTo = (index: number) => {
    const next = (index + effectiveSlides.length) % effectiveSlides.length;
    setActiveIndex(next);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    didSwipeRef.current = false;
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
      didSwipeRef.current = Math.abs(dx) > 10;
      setDragOffset(dx);
    }
  };

  const handleTouchEnd = () => {
    if (startXRef.current !== null && horizontalLockRef.current) {
      if (dragOffset < -40) {
        didSwipeRef.current = true;
        goTo(clampedIndex + 1);
      } else if (dragOffset > 40) {
        didSwipeRef.current = true;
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
    didSwipeRef.current = false;
    if (e.pointerType === 'touch' || !hasMultiple) return;
    startXRef.current = e.clientX;
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || !hasMultiple || startXRef.current === null) return;
    const dx = e.clientX - startXRef.current;
    if (Math.abs(dx) > 8) didSwipeRef.current = true;
    setDragOffset(dx);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    if (startXRef.current !== null) {
      if (dragOffset < -45) {
        didSwipeRef.current = true;
        goTo(clampedIndex + 1);
      } else if (dragOffset > 45) {
        didSwipeRef.current = true;
        goTo(clampedIndex - 1);
      }
    }
    startXRef.current = null;
    setDragOffset(0);
    setIsDragging(false);
  };

  return (
    <div className={compact ? '' : 'space-y-3'}>
      <div
        className={`relative ${aspectClass} overflow-hidden ${
          compact ? 'rounded-t-2xl border-b border-[#E6E8EC]' : 'rounded-2xl border border-[#E6E8EC]'
        } bg-[#F6F7F8] select-none touch-pan-y ${onTapImage ? 'cursor-pointer' : ''}`}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onClick={() => {
          if (onTapImage && !didSwipeRef.current) {
            onTapImage();
          }
        }}
      >
        <div
          className={`flex h-full w-full ${
            isDragging ? '' : 'transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]'
          }`}
          style={{
            transform: `translate3d(calc(-${clampedIndex * 100}% + ${dragOffset}px), 0, 0)`,
          }}
        >
          {effectiveSlides.map((slide, idx) => (
            <div key={`${slide.url.slice(0, 32)}-${idx}`} className="relative h-full w-full shrink-0">
              <PropertyImage
                src={slide.url}
                fallbackSrc={slide.fallbackUrl}
                alt={slide.label ? `${title} - ${slide.label}` : `${title} - photo ${idx + 1}`}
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

        {onRemoveAt && effectiveSlides.length > 0 && (
          <button
            type="button"
            aria-label="Supprimer cette photo"
            onClick={(e) => {
              e.stopPropagation();
              onRemoveAt(clampedIndex);
              if (clampedIndex >= effectiveSlides.length - 1 && clampedIndex > 0) {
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
              className={`absolute left-2.5 top-1/2 flex -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-[#14181F] shadow-md transition-transform active:scale-95 hover:bg-white ${
                compact ? 'h-9 w-9' : 'h-10 w-10 sm:h-11 sm:w-11'
              }`}
            >
              <ChevronLeft className={compact ? 'h-4 w-4' : 'h-5 w-5'} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Photo suivante"
              onClick={(e) => {
                e.stopPropagation();
                goTo(clampedIndex + 1);
              }}
              className={`absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-[#14181F] shadow-md transition-transform active:scale-95 hover:bg-white ${
                compact ? 'h-9 w-9' : 'h-10 w-10 sm:h-11 sm:w-11'
              }`}
            >
              <ChevronRight className={compact ? 'h-4 w-4' : 'h-5 w-5'} aria-hidden="true" />
            </button>
          </>
        )}

        {/* Bottom bar with room label + swipe dots + counter */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/65 to-transparent px-3 pb-2 pt-7">
          <div className="flex items-center gap-2 min-w-0">
            {activeSlide?.label && (
              <span className="truncate rounded-md bg-black/55 px-2 py-0.5 text-[11px] font-semibold text-white">
                {activeSlide.label}
              </span>
            )}
            {hasMultiple && (
              <div className="flex items-center gap-1.5">
                {effectiveSlides.map((_, idx) => (
                  <span
                    key={`dot-${idx}`}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === clampedIndex ? 'w-4 bg-white' : 'w-1.5 bg-white/60'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
          <span className="shrink-0 rounded-md bg-black/60 px-2 py-0.5 text-[11px] font-semibold text-white tabular-nums">
            {clampedIndex + 1}/{effectiveSlides.length}
          </span>
        </div>
      </div>

      {showThumbnails && hasMultiple && (
        <div className="grid grid-cols-5 gap-2 sm:grid-cols-6">
          {effectiveSlides.map((slide, idx) => (
            <button
              key={`thumb-${idx}`}
              type="button"
              aria-label={`Afficher ${slide.label || `photo ${idx + 1}`}`}
              onClick={() => setActiveIndex(idx)}
              className={`aspect-[4/3] overflow-hidden rounded-xl border-2 transition-all ${
                idx === clampedIndex
                  ? 'border-[#FF7A00] ring-2 ring-[#FF7A00]/20'
                  : 'border-transparent opacity-70 hover:opacity-100'
              }`}
            >
              <PropertyImage
                src={slide.url}
                fallbackSrc={slide.fallbackUrl}
                alt={slide.label || `Miniature ${idx + 1}`}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
