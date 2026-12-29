import { useEffect, useState } from 'react';

interface SplashScreenProps {
  onDone?: () => void;
}

export function SplashScreen({ onDone }: SplashScreenProps) {
  const [fading, setFading] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => {
      setFading(true);
    }, 1050);

    const hideTimer = window.setTimeout(() => {
      setHidden(true);
      onDone?.();
    }, 1450);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, [onDone]);

  if (hidden) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Chargement de Bénin Maisons"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-white px-6 transition-opacity duration-400 ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center text-center">
        <div className="relative overflow-hidden rounded-3xl shadow-2xl shadow-[#00A651]/20 ring-4 ring-[#00A651]/15">
          <img
            src="/pwa-512x512.png"
            alt="Bénin Maisons"
            className="h-36 w-36 object-cover sm:h-44 sm:w-44"
          />
        </div>

        <h1 className="mt-6 font-display text-2xl font-extrabold tracking-tight text-[#14181F] sm:text-3xl">
          Bénin <span className="text-[#00A651]">Maisons</span>
        </h1>
        <p className="mt-1.5 text-sm font-medium text-[#5A6270]">
          Trouve ta maison au Bénin 🇧🇯
        </p>

        <div className="mt-7 h-1.5 w-44 overflow-hidden rounded-full bg-[#E6E8EC]">
          <div className="h-full w-full origin-left animate-pulse rounded-full bg-gradient-to-r from-[#00A651] via-[#F59E0B] to-[#FF7A00]" />
        </div>
      </div>
    </div>
  );
}
