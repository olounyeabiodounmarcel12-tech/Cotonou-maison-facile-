import { useEffect } from 'react';
import {
  ADMOB_CONFIG,
  initAdMobBannerOnLaunch,
} from '../config/admob';

interface AdMobBannerSlotProps {
  bannerHeightPx: number;
  onHeightChange: (heightPx: number) => void;
}

/**
 * Emplacement réservé à la vraie bannière Google AdMob Android.
 * Sur navigateur web classique (sans SDK Android), rien n'est affiché
 * afin de ne jamais montrer de fausse publicité ni masquer les prix ou WhatsApp.
 */
export function AdMobBannerSlot({
  bannerHeightPx,
  onHeightChange,
}: AdMobBannerSlotProps) {
  useEffect(() => {
    let cleanup: (() => void) | undefined;
    void initAdMobBannerOnLaunch(onHeightChange).then((fn) => {
      cleanup = fn;
    });

    return () => {
      cleanup?.();
    };
  }, [onHeightChange]);

  if (bannerHeightPx <= 0) {
    return null;
  }

  return (
    <div
      data-admob-app-id={ADMOB_CONFIG.appId}
      data-admob-unit-id={ADMOB_CONFIG.bannerAdUnitId}
      aria-label="Zone bannière publicitaire AdMob"
      className="fixed bottom-0 left-0 right-0 z-30 flex h-[var(--admob-banner-height,0px)] w-full items-center justify-center bg-white"
    />
  );
}
