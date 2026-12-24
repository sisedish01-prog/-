import { useEffect, useRef, useState } from 'react';
import { Bell, BellRing, Check, Sparkles, X } from 'lucide-react';
import type { LanguageCode, ListingType, NotificationItem } from '../types';
import { localizeListingType } from '../i18n/uiStrings';
import { formatEtb } from '../utils/format';

interface NotificationBellProps {
  lang: LanguageCode;
  isEmerald?: boolean;
  notifications: NotificationItem[];
  unreadIds: Set<string>;
  categoryFilter: ListingType | 'all';
  onChangeCategoryFilter: (type: ListingType | 'all') => void;
  onMarkAllRead: () => void;
  onOpenListingById: (listingId: string) => void;
}

const ALERT_TYPES: (ListingType | 'all')[] = [
  'all',
  'sales',
  'rentals',
  'services',
  'jobs',
  'books',
  'logistics',
];

export function NotificationBell({
  lang,
  isEmerald = false,
  notifications,
  unreadIds,
  categoryFilter,
  onChangeCategoryFilter,
  onMarkAllRead,
  onOpenListingById,
}: NotificationBellProps) {
  const isAm = lang === 'am' || lang === 'ti';
  const [open, setOpen] = useState(false);
  const [pushPermission, setPushPermission] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });
  const containerRef = useRef<HTMLDivElement>(null);

  const visibleNotifs =
    categoryFilter === 'all'
      ? notifications
      : notifications.filter((n) => !n.listingType || n.listingType === categoryFilter);

  const unreadCount = visibleNotifs.filter((n) => unreadIds.has(n.id)).length;

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  async function requestBrowserAlerts() {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const perm = await Notification.requestPermission();
      setPushPermission(perm);
    } catch {
      // ignore blocked permission prompt
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={isAm ? 'ማሳወቂያዎች' : 'Notifications'}
        aria-expanded={open}
        className={`relative min-h-[38px] min-w-[38px] rounded-lg border inline-flex items-center justify-center transition-colors cursor-pointer ${
          isEmerald
            ? 'border-white/25 bg-white/10 text-white hover:bg-white/20'
            : 'border-mk-border bg-mk-bg text-mk-text hover:border-mk-primary'
        }`}
      >
        {unreadCount > 0 ? (
          <BellRing className="h-4 w-4 text-mk-accent" aria-hidden="true" />
        ) : (
          <Bell className="h-4 w-4" aria-hidden="true" />
        )}
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-bold flex items-center justify-center font-latin tabular-nums shadow-xs">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="region"
          aria-label={isAm ? 'የአዳዲስ ማስታወቂያዎች ዝርዝር' : 'New listing notifications'}
          className="fixed sm:absolute right-2 left-2 sm:left-auto sm:right-0 top-[68px] sm:top-[46px] z-50 sm:w-[370px] max-h-[78vh] flex flex-col rounded-2xl bg-white border border-mk-border shadow-xl text-mk-text overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-mk-border flex items-center justify-between gap-2 bg-mk-bg/60">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="h-4 w-4 text-mk-primary shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-mk-text truncate">
                  {isAm ? 'አዳዲስ ማስታወቂያዎች' : 'New Post Alerts'}
                </p>
                <p className="text-[11px] text-mk-muted truncate">
                  {isAm ? 'አዲስ ፖስት ሲወጣ ወዲያውኑ ይደርስዎታል' : 'Instant alerts when new items are posted'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={isAm ? 'ዝጋ' : 'Close'}
              className="p-1.5 rounded-lg text-mk-muted hover:bg-mk-bg cursor-pointer shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="px-3 py-2 border-b border-mk-divider flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {ALERT_TYPES.map((type) => {
              const active = categoryFilter === type;
              const label =
                type === 'all' ? (isAm ? 'ሁሉም' : 'All') : localizeListingType(type, lang);
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => onChangeCategoryFilter(type)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                    active
                      ? 'bg-mk-primary border-mk-primary text-white'
                      : 'bg-white border-mk-border text-mk-body hover:border-mk-primary'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="px-4 py-2 border-b border-mk-divider flex flex-wrap items-center justify-between gap-2 text-[11px]">
            {pushPermission === 'default' ? (
              <button
                type="button"
                onClick={requestBrowserAlerts}
                className="inline-flex items-center gap-1 font-semibold text-mk-primary hover:underline cursor-pointer"
              >
                <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isAm ? 'የስልክ/ብራውዘር ማንቂያ ክፈት' : 'Enable browser alerts'}</span>
              </button>
            ) : pushPermission === 'granted' ? (
              <span className="inline-flex items-center gap-1 text-mk-secondary font-medium">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isAm ? 'ፈጣን ማንቂያ በርቷል' : 'Instant alerts enabled'}</span>
              </span>
            ) : (
              <span className="text-mk-muted">
                {isAm ? 'ቀጥታ ማንቂያ በመተግበሪያው ውስጥ ይሰራል' : 'Live alerts active in app'}
              </span>
            )}
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="font-semibold text-mk-muted hover:text-mk-text cursor-pointer"
              >
                {isAm ? 'ሁሉንም አንብቤያለሁ' : 'Mark all read'}
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-mk-divider">
            {visibleNotifs.length === 0 ? (
              <div className="px-4 py-10 text-center space-y-1">
                <p className="text-xs font-semibold text-mk-text">
                  {isAm ? 'በዚህ ምድብ አዲስ ማሳወቂያ የለም' : 'No new alerts in this category yet'}
                </p>
                <p className="text-[11px] text-mk-muted">
                  {isAm ? 'አዲስ ማስታወቂያ ሲለጠፍ እዚህ ወዲያውኑ ይታያል።' : 'New posts will appear here instantly.'}
                </p>
              </div>
            ) : (
              visibleNotifs.slice(0, 15).map((item) => {
                const isUnread = unreadIds.has(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.listingId) {
                        onOpenListingById(item.listingId);
                        setOpen(false);
                      }
                    }}
                    className={`w-full text-left px-4 py-3 hover:bg-mk-bg/80 transition-colors cursor-pointer flex items-start gap-2.5 ${
                      isUnread ? 'bg-mk-primary-soft/35' : ''
                    }`}
                  >
                    <span
                      className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${
                        isUnread ? 'bg-mk-primary' : 'bg-mk-border'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-xs font-semibold text-mk-text line-clamp-1">{item.title}</p>
                      <p className="text-[11px] text-mk-muted line-clamp-2">
                        {item.priceEtb
                          ? `${item.locationLabel || ''} · ${formatEtb(item.priceEtb, lang)}`
                          : item.body}
                      </p>
                      <div className="flex items-center gap-2 text-[10px] text-mk-muted font-latin pt-0.5">
                        {item.listingType && (
                          <span className="font-semibold text-mk-primary">
                            {localizeListingType(item.listingType, lang)}
                          </span>
                        )}
                        {item.listingCode && <span>{item.listingCode}</span>}
                        <span>{item.createdAt.slice(0, 16).replace('T', ' ')}</span>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
