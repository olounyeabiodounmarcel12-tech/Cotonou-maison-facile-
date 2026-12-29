import { useEffect, useState } from 'react';

const BENIN_FALLBACK_IMAGES = [
  '/src/assets/images/villa_blanche_fidjrosse_1798583688093.jpg',
  '/src/assets/images/villa_beige_zogbadje_1798583687340.jpg',
  '/src/assets/images/villa_grise_calavi_1798583687664.jpg',
  '/src/assets/images/appartement_meuble_cotonou_1798583689190.jpg',
  '/src/assets/images/villa_piscine_fidjrosse_1798583688514.jpg',
  '/src/assets/images/terrain_cococodji_1798440749516.jpg',
];

function pickStableFallback(alt: string): string {
  let hash = 0;
  for (let i = 0; i < alt.length; i += 1) {
    hash = (hash * 31 + alt.charCodeAt(i)) >>> 0;
  }
  return BENIN_FALLBACK_IMAGES[hash % BENIN_FALLBACK_IMAGES.length];
}

interface PropertyImageProps {
  src: string;
  alt: string;
  fallbackSrc?: string;
  className?: string;
}

export function PropertyImage({
  src,
  alt,
  fallbackSrc,
  className = '',
}: PropertyImageProps) {
  const backup = fallbackSrc || pickStableFallback(alt);
  const [currentSrc, setCurrentSrc] = useState(src || backup);
  const [triedPrimaryBackup, setTriedPrimaryBackup] = useState(false);

  useEffect(() => {
    setCurrentSrc(src || backup);
    setTriedPrimaryBackup(false);
  }, [src, backup]);

  const handleError = () => {
    if (!triedPrimaryBackup && currentSrc !== backup) {
      setTriedPrimaryBackup(true);
      setCurrentSrc(backup);
      return;
    }
    const finalBackup = BENIN_FALLBACK_IMAGES[0];
    if (currentSrc !== finalBackup) {
      setCurrentSrc(finalBackup);
    }
  };

  return (
    <img
      src={currentSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={handleError}
      className={className}
      loading="lazy"
    />
  );
}
