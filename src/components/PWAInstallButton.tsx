import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          void install();
        }}
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#00A651] font-bold text-white shadow-sm transition-colors hover:bg-[#008A43] whitespace-nowrap shrink-0 ${
          compact ? 'min-h-[40px] px-3 py-2 text-xs' : 'min-h-[46px] w-full px-4 py-2.5 text-sm'
        }`}
      >
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        {compact ? 'Installer' : 'Installer l’application'}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#00A651]/40 bg-[#ECFDF5] font-bold text-[#008A43] transition-colors hover:bg-[#D1FAE5] whitespace-nowrap shrink-0 ${
            compact ? 'min-h-[40px] px-3 py-2 text-xs' : 'min-h-[46px] w-full px-4 py-2.5 text-sm'
          }`}
        >
          <Share className="h-4 w-4 shrink-0" aria-hidden="true" />
          {compact ? 'Installer' : 'Installer sur iPhone / iPad'}
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src="/logo-square.png"
                    alt="Bénin Maisons"
                    className="h-12 w-12 rounded-xl object-cover shadow-sm"
                  />
                  <h3 className="font-display text-lg font-extrabold text-[#14181F]">
                    Installer Bénin Maisons
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Fermer"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[#5A6270] hover:bg-[#F6F7F8]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <ol className="mt-4 space-y-2 text-sm text-[#363E4A]">
                <li>
                  1. Appuyez sur le bouton <strong>Partager</strong> dans Safari.
                </li>
                <li>
                  2. Faites défiler et choisissez <strong>Sur l’écran d’accueil</strong>.
                </li>
                <li>
                  3. Appuyez sur <strong>Ajouter</strong> pour afficher l’icône Bénin Maisons.
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 min-h-[44px] w-full rounded-xl bg-[#00A651] py-2.5 text-sm font-bold text-white hover:bg-[#008A43]"
              >
                Compris
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
