import { useCallback, useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export interface PWAInstallInfo {
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  isStandalone: boolean;
  installState: "idle" | "installing" | "accepted" | "dismissed";
  promptInstall: () => Promise<boolean>;
}

export function usePWAInstall(): PWAInstallInfo {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    const isStandaloneDisplay = window.matchMedia("(display-mode: standalone)").matches;
    const isNavigatorStandalone = Boolean(
      (window.navigator as unknown as { standalone?: boolean }).standalone
    );
    return isStandaloneDisplay || isNavigatorStandalone;
  });
  const [installState, setInstallState] = useState<"idle" | "installing" | "accepted" | "dismissed">("idle");

  const isIOS = typeof window !== "undefined" &&
    /iPad|iPhone|iPod/.test(navigator.userAgent) &&
    !(window as unknown as { MSStream?: unknown }).MSStream;

  const isStandalone = isInstalled;

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setInstallState("accepted");
    };

    const mql = window.matchMedia("(display-mode: standalone)");
    const handleDisplayModeChange = (e: MediaQueryListEvent) => {
      setIsInstalled(e.matches);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    if (mql.addEventListener) {
      mql.addEventListener("change", handleDisplayModeChange);
    } else {
      mql.addListener(handleDisplayModeChange);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
      if (mql.removeEventListener) {
        mql.removeEventListener("change", handleDisplayModeChange);
      } else {
        mql.removeListener(handleDisplayModeChange);
      }
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<boolean> => {
    if (!deferredPrompt) {
      return false;
    }
    setInstallState("installing");
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setInstallState("accepted");
        setDeferredPrompt(null);
        setIsInstalled(true);
        return true;
      } else {
        setInstallState("dismissed");
        return false;
      }
    } catch {
      setInstallState("idle");
      return false;
    }
  }, [deferredPrompt]);

  return {
    isInstallable: Boolean(deferredPrompt) || (isIOS && !isInstalled),
    isInstalled,
    isIOS,
    isStandalone,
    installState,
    promptInstall,
  };
}
