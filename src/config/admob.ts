/**
 * Configuration Google AdMob réelle pour Bénin Maisons (Android).
 * Aucune fausse publicité n'est affichée sur le web : la bannière s'active
 * automatiquement uniquement via le SDK natif Android (Capacitor AdMob ou
 * interface Javascript AndroidAdMob).
 */
export const ADMOB_CONFIG = {
  appId: 'ca-app-pub-2506203087553228~8278479955',
  bannerAdUnitId: 'ca-app-pub-2506203087553228/9507801146',
  defaultBannerHeightPx: 50,
} as const;

interface CapacitorAdMobPlugin {
  initialize: (options?: { initializeForTesting?: boolean }) => Promise<void>;
  showBanner: (options: {
    adId: string;
    adSize?: 'BANNER' | 'ADAPTIVE_BANNER';
    position?: 'BOTTOM_CENTER' | 'TOP_CENTER';
    margin?: number;
    isTesting?: boolean;
  }) => Promise<void>;
  hideBanner?: () => Promise<void>;
  removeBanner?: () => Promise<void>;
  addListener?: (
    eventName: string,
    listenerFunc: (info: { height?: number }) => void,
  ) => Promise<{ remove: () => Promise<void> }>;
}

interface AndroidAdMobBridge {
  initBanner?: (appId: string, bannerAdUnitId: string) => void;
  showBanner?: (bannerAdUnitId: string) => void;
  hideBanner?: () => void;
  getBannerHeight?: () => number;
}

declare global {
  interface Window {
    Capacitor?: {
      isNativePlatform?: () => boolean;
      getPlatform?: () => string;
      Plugins?: {
        AdMob?: CapacitorAdMobPlugin;
      };
    };
    AndroidAdMob?: AndroidAdMobBridge;
    __onAdMobBannerHeight?: (heightPx: number) => void;
  }
}

export function setAdMobBannerHeightCss(heightPx: number): void {
  const safeHeight = Number.isFinite(heightPx) && heightPx > 0 ? Math.round(heightPx) : 0;
  document.documentElement.style.setProperty('--admob-banner-height', `${safeHeight}px`);
}

export function hasNativeAndroidAdMob(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.AndroidAdMob && (window.AndroidAdMob.initBanner || window.AndroidAdMob.showBanner)) {
    return true;
  }
  const capacitor = window.Capacitor;
  const isAndroid =
    typeof capacitor?.getPlatform === 'function' ? capacitor.getPlatform() === 'android' : true;
  return Boolean(capacitor?.Plugins?.AdMob && capacitor?.isNativePlatform?.() && isAndroid);
}

/**
 * Initialise et charge automatiquement la vraie bannière AdMob Android au
 * lancement de l'application (isTesting: false, ID réel uniquement).
 */
export async function initAdMobBannerOnLaunch(
  onHeightChange: (heightPx: number) => void,
): Promise<() => void> {
  let active = true;
  const listenersToRemove: Array<{ remove: () => Promise<void> }> = [];

  const updateHeight = (heightPx: number) => {
    if (!active) return;
    const safe = Number.isFinite(heightPx) && heightPx > 0 ? Math.round(heightPx) : 0;
    setAdMobBannerHeightCss(safe);
    onHeightChange(safe);
  };

  window.__onAdMobBannerHeight = updateHeight;

  if (!hasNativeAndroidAdMob()) {
    updateHeight(0);
    return () => {
      active = false;
      if (window.__onAdMobBannerHeight === updateHeight) {
        delete window.__onAdMobBannerHeight;
      }
    };
  }

  try {
    // 1. Pont natif WebView Android (JavascriptInterface "AndroidAdMob")
    if (window.AndroidAdMob) {
      if (window.AndroidAdMob.initBanner) {
        window.AndroidAdMob.initBanner(ADMOB_CONFIG.appId, ADMOB_CONFIG.bannerAdUnitId);
      } else if (window.AndroidAdMob.showBanner) {
        window.AndroidAdMob.showBanner(ADMOB_CONFIG.bannerAdUnitId);
      }
      const reportedHeight = window.AndroidAdMob.getBannerHeight?.() || 0;
      if (reportedHeight > 0) {
        updateHeight(reportedHeight);
      }
    }

    // 2. Plugin natif Capacitor AdMob (@capacitor-community/admob)
    const capAdMob = window.Capacitor?.Plugins?.AdMob;
    if (capAdMob) {
      if (capAdMob.addListener) {
        const sizeListener = await capAdMob.addListener('bannerAdSizeChanged', (info) => {
          updateHeight(info.height ?? 0);
        });
        listenersToRemove.push(sizeListener);

        const loadedListener = await capAdMob.addListener('bannerAdLoaded', () => {
          updateHeight(ADMOB_CONFIG.defaultBannerHeightPx);
        });
        listenersToRemove.push(loadedListener);

        const failedListener = await capAdMob.addListener('bannerAdFailedToLoad', () => {
          updateHeight(0);
        });
        listenersToRemove.push(failedListener);
      }

      await capAdMob.initialize({ initializeForTesting: false });
      await capAdMob.showBanner({
        adId: ADMOB_CONFIG.bannerAdUnitId,
        adSize: 'BANNER',
        position: 'BOTTOM_CENTER',
        margin: 0,
        isTesting: false,
      });
    }
  } catch {
    updateHeight(0);
  }

  return () => {
    active = false;
    setAdMobBannerHeightCss(0);
    if (window.__onAdMobBannerHeight === updateHeight) {
      delete window.__onAdMobBannerHeight;
    }
    for (const listener of listenersToRemove) {
      listener.remove().catch(() => {});
    }
  };
}
