import { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import type { LanguageCode } from '../types';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface PWAInstallButtonProps {
  lang: LanguageCode;
  className?: string;
}

export function PWAInstallButton({ lang, className = '' }: PWAInstallButtonProps) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);

  const isAm = lang === 'am' || lang === 'ti';
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isIos = /iphone|ipad|ipod/i.test(ua);

  useEffect(() => {
    const standalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone) {
      setIsInstalled(true);
      return;
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (isInstalled || (!deferredPrompt && !isIos)) {
    return null;
  }

  async function handleClick() {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
      return;
    }
    if (isIos) {
      setShowIosGuide(true);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center gap-1.5 rounded-lg border border-mk-primary/40 bg-mk-primary/5 px-3 py-1.5 text-xs font-semibold text-mk-primary hover:bg-mk-primary/10 transition-colors cursor-pointer ${className}`}
      >
        <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{isAm ? 'መተግበሪያውን ጫን' : 'Install App'}</span>
      </button>

      {showIosGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white border border-mk-border p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-mk-text">
                {isAm ? 'በ iPhone / iPad ላይ ይጫኑ' : 'Install on iPhone / iPad'}
              </h3>
              <button
                type="button"
                onClick={() => setShowIosGuide(false)}
                aria-label={isAm ? 'ዝጋ' : 'Close'}
                className="p-1 rounded-lg text-mk-muted hover:bg-mk-bg cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-mk-body leading-relaxed flex items-start gap-2">
              <Share className="h-4 w-4 text-mk-primary shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                {isAm
                  ? 'በ Safari ውስጥ ከታች ያለውን Share አዝራር ተጭነው "Add to Home Screen" የሚለውን ይምረጡ።'
                  : 'In Safari, tap the Share button and choose "Add to Home Screen" to install Maraki Gebeya.'}
              </span>
            </p>
          </div>
        </div>
      )}
    </>
  );
}
