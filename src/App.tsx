import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Briefcase,
  Building2,
  CheckCircle2,
  Heart,
  Home,
  LayoutDashboard,
  LayoutGrid,
  Lock,
  LogIn,
  LogOut,
  MessageSquare,
  Package,
  Palette,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  Store,
  Tag,
  Truck,
  WifiOff,
  Wrench,
  X,
} from 'lucide-react';
import type {
  ApiEnvelope,
  AppSnapshot,
  AuthUser,
  BannerSettings,
  LanguageCode,
  ListingAttributes,
  ListingItem,
  ListingType,
  NotificationItem,
  NotificationPreferences,
  OfflineDraft,
  PaymentMethod,
  PlanOption,
  ProformaLineItem,
  ProformaRequest,
  ProformaTargetType,
  SocialChannelConfig,
  SocialPlatform,
  UserRole,
} from './types';
import { DEFAULT_BANNER_SETTINGS, MARKET_CATEGORIES, createInitialSeed } from './data/seed';
import { LANGUAGE_LABELS, TRANSLATIONS } from './i18n/translations';
import { UI_STRINGS, localizeListingType, localizeStatus } from './i18n/uiStrings';
import { SERVICE_STRINGS, localizeSubcategoryLabel } from './i18n/serviceStrings';
import { BUSINESS_STRINGS } from './i18n/businessStrings';
import { CATALOG_STRINGS, localizeBookSubcategory } from './i18n/catalogStrings';
import { applyPageSeo } from './utils/seo';
import { filterAndSortListings } from './utils/search';
import {
  deleteOfflineDraft,
  listOfflineDrafts,
  saveOfflineDraft,
} from './utils/indexedDb';
import { ListingCard } from './components/ListingCard';
import { SkeletonCard } from './components/SkeletonCard';
import { ListingDetail } from './components/ListingDetail';
import { ListingComposer } from './components/ListingComposer';
import { PlansBilling } from './components/PlansBilling';
import { DashboardHub } from './components/DashboardHub';
import { DirectoryView } from './components/DirectoryView';
import { InfoModal } from './components/InfoModal';
import { AuthModal } from './components/AuthModal';
import { NotificationBell } from './components/NotificationBell';
import { PWAInstallButton } from './components/PWAInstallButton';
import { LocationCombobox } from './components/LocationCombobox';
import { HeroBannerCarousel } from './components/HeroBannerCarousel';
import { LatestListingsSlider } from './components/LatestListingsSlider';
import { ProformaModal, type ProformaModalTarget } from './components/ProformaModal';
import { CATEGORY_BROWSER_COPY, CategoryBrowserModal } from './components/CategoryBrowserModal';

type ViewMode = 'explore' | 'detail' | 'directory' | 'saved' | 'messages' | 'dashboard' | 'plans' | 'compose';
type ThemeCode = 'merkato' | 'emerald';

const SAVED_KEY = 'maraki_saved_ids_v1';
const LANG_KEY = 'maraki_lang_v1';
const THEME_KEY = 'maraki_theme_v1';
const READ_NOTIFS_KEY = 'maraki_read_notifs_v1';
const ALERT_FILTER_KEY = 'maraki_alert_filter_v1';
const SEARCH_BUTTON_LABELS: Record<LanguageCode, string> = {
  am: 'ፈልግ',
  en: 'Search',
  om: 'Barbaadi',
  ti: 'ድለ',
  so: 'Raadi',
};
const THEME_LABELS: Record<LanguageCode, { merkato: string; emerald: string; aria: string }> = {
  am: { merkato: 'መርካቶ', emerald: 'አረንጓዴ', aria: 'ገጽታ ቀይር' },
  en: { merkato: 'Merkato', emerald: 'Green', aria: 'Switch theme' },
  om: { merkato: 'Merkato', emerald: 'Magariisa', aria: 'Bifa jijjiiri' },
  ti: { merkato: 'መርካቶ', emerald: 'ሓምለዋይ', aria: 'ቅዲ ቀይር' },
  so: { merkato: 'Merkato', emerald: 'Cagaar', aria: 'Beddel muuqaalka' },
};

export default function App() {
  const [lang, setLang] = useState<LanguageCode>(() => {
    try {
      const stored = localStorage.getItem(LANG_KEY) as LanguageCode | null;
      if (stored && stored in TRANSLATIONS) return stored;
    } catch {
      // default to Amharic
    }
    return 'am';
  });

  const [theme, setTheme] = useState<ThemeCode>(() => {
    try {
      const stored = localStorage.getItem(THEME_KEY);
      if (stored === 'emerald' || stored === 'merkato') return stored;
    } catch {
      // default to merkato
    }
    return 'merkato';
  });
  const isEmerald = theme === 'emerald';

  const t = TRANSLATIONS[lang];
  const ui = UI_STRINGS[lang];
  const cs = CATALOG_STRINGS[lang];

  const [snapshot, setSnapshot] = useState<AppSnapshot>(() => createInitialSeed());
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<ViewMode>('explore');
  const [selectedListingId, setSelectedListingId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState<OfflineDraft | null>(null);
  const [editingListing, setEditingListing] = useState<ListingItem | null>(null);
  const [composerDefaultType, setComposerDefaultType] = useState<ListingType | undefined>(undefined);
  const [activeRole, setActiveRole] = useState<UserRole>('buyer');
  const [infoModal, setInfoModal] = useState<'docs' | 'policies' | null>(null);
  const [toast, setToast] = useState<string>('');
  const [publicAlerts, setPublicAlerts] = useState<NotificationItem[]>([]);
  const [liveAlert, setLiveAlert] = useState<NotificationItem | null>(null);
  const [readNotifIds, setReadNotifIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(READ_NOTIFS_KEY);
      if (raw) return new Set(JSON.parse(raw) as string[]);
    } catch {
      // ignore
    }
    return new Set();
  });
  const [alertCategoryFilter, setAlertCategoryFilter] = useState<ListingType | 'all'>(() => {
    try {
      const raw = localStorage.getItem(ALERT_FILTER_KEY) as ListingType | 'all' | null;
      if (raw && ['all', 'sales', 'rentals', 'services', 'jobs', 'books', 'logistics'].includes(raw)) {
        return raw;
      }
    } catch {
      // ignore
    }
    return 'all';
  });

  const canAccessDashboard = Boolean(currentUser && currentUser.role !== 'buyer');
  const isAm = lang === 'am' || lang === 'ti';

  // Network / Offline mode
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const [browserOffline, setBrowserOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const isOffline = simulatedOffline || browserOffline;
  const [offlineDrafts, setOfflineDrafts] = useState<OfflineDraft[]>([]);

  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_KEY);
      return raw ? (JSON.parse(raw) as string[]) : ['lst-1042'];
    } catch {
      return ['lst-1042'];
    }
  });

  // Search & advanced discovery filters
  const [searchQuery, setSearchQuery] = useState('');
  const [activeType, setActiveType] = useState<ListingType | 'all'>('all');
  const [subcategoryFilter, setSubcategoryFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [locationQuery, setLocationQuery] = useState('');
  const [conditionFilter, setConditionFilter] = useState('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [showCategoryBrowser, setShowCategoryBrowser] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [shopsOnly, setShopsOnly] = useState(false);
  const [directoryTab, setDirectoryTab] = useState<'merchants' | 'organizations'>('merchants');
  const [proformaTarget, setProformaTarget] = useState<ProformaModalTarget | null>(null);
  const [sellerFilter, setSellerFilter] = useState<{ id: string; name: string } | null>(null);
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc' | 'most_viewed'>('newest');
  const [visibleLimit, setVisibleLimit] = useState(12);
  const loadMoreSentinelRef = useRef<HTMLDivElement>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? '' : curr));
    }, 3200);
  }, []);

  const refreshBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/v1/bootstrap');
      if (res.ok) {
        const json = (await res.json()) as ApiEnvelope<AppSnapshot>;
        if (json.success && json.data) {
          setSnapshot(json.data);
        }
      }
    } catch {
      // Retain existing snapshot offline
    } finally {
      setLoading(false);
    }
  }, []);

  const authFetch = useCallback(
    async (input: string, init: RequestInit = {}): Promise<Response> => {
      const headers = new Headers(init.headers);
      headers.set('X-Requested-With', 'fetch');
      if (csrfToken) {
        headers.set('X-CSRF-Token', csrfToken);
      }
      const res = await fetch(input, { ...init, headers });
      if (res.status === 401) {
        setAuthModalOpen(true);
        showToast(lang === 'am' || lang === 'ti' ? 'እባክዎ መጀመሪያ ይግቡ።' : 'Please sign in to perform this action.');
      } else if (res.status === 403) {
        try {
          const clone = await res.clone().json() as ApiEnvelope<unknown>;
          showToast(clone.error?.message || (lang === 'am' || lang === 'ti' ? 'ይህን ለማድረግ ፈቃድ የለዎትም።' : 'Permission denied.'));
        } catch {
          showToast(lang === 'am' || lang === 'ti' ? 'ይህን ለማድረግ ፈቃድ የለዎትም።' : 'Permission denied.');
        }
      }
      return res;
    },
    [csrfToken, lang, showToast]
  );

  const refreshPublicAlerts = useCallback(async () => {
    try {
      const res = await fetch('/api/v1/notifications/public');
      if (res.ok) {
        const json = (await res.json()) as ApiEnvelope<NotificationItem[]>;
        if (json.success && Array.isArray(json.data)) {
          setPublicAlerts(json.data);
        }
      }
    } catch {
      // keep existing alerts offline
    }
  }, []);

  useEffect(() => {
    refreshBootstrap();
    refreshPublicAlerts();
    listOfflineDrafts().then(setOfflineDrafts).catch(() => {});
    fetch('/api/v1/auth/me')
      .then((r) => r.json())
      .then((json: ApiEnvelope<{ user: AuthUser | null; csrfToken?: string | null }>) => {
        if (json.success && json.data?.user) {
          setCurrentUser(json.data.user);
          setActiveRole(json.data.user.role);
          setCsrfToken(json.data.csrfToken ?? null);
        }
      })
      .catch(() => {});
  }, [refreshBootstrap, refreshPublicAlerts]);

  useEffect(() => {
    try {
      localStorage.setItem(READ_NOTIFS_KEY, JSON.stringify(Array.from(readNotifIds)));
    } catch {
      // ignore
    }
  }, [readNotifIds]);

  useEffect(() => {
    try {
      localStorage.setItem(ALERT_FILTER_KEY, alertCategoryFilter);
    } catch {
      // ignore
    }
  }, [alertCategoryFilter]);

  // Real-time SSE stream for instant new-listing notifications (guests, buyers & all users)
  useEffect(() => {
    if (isOffline || typeof EventSource === 'undefined') return;
    let source: EventSource | null = null;
    try {
      source = new EventSource('/api/v1/events');
      source.addEventListener('new_listing', (evt) => {
        try {
          const notif = JSON.parse((evt as MessageEvent).data) as NotificationItem;
          setPublicAlerts((prev) => [notif, ...prev.filter((n) => n.id !== notif.id)].slice(0, 30));
          refreshBootstrap();
          const matchesFilter = alertCategoryFilter === 'all' || !notif.listingType || notif.listingType === alertCategoryFilter;
          if (matchesFilter) {
            setLiveAlert(notif);
            setTimeout(() => {
              setLiveAlert((curr) => (curr?.id === notif.id ? null : curr));
            }, 6500);
            if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
              try {
                new Notification(notif.title, {
                  body: notif.body,
                  icon: '/pwa-192x192.png',
                });
              } catch {
                // ignore notification constructor errors on restricted devices
              }
            }
          }
        } catch {
          // ignore malformed event payload
        }
      });
      source.addEventListener('banner_updated', (evt) => {
        try {
          const updated = JSON.parse((evt as MessageEvent).data) as BannerSettings;
          setSnapshot((prev) => ({
            ...prev,
            platformSettings: {
              ...prev.platformSettings,
              bannerSettings: updated,
            },
          }));
        } catch {
          refreshBootstrap();
        }
      });
      source.addEventListener('proforma_updated', () => {
        refreshBootstrap();
      });
    } catch {
      // ignore EventSource errors
    }
    return () => {
      source?.close();
    };
  }, [isOffline, alertCategoryFilter, refreshBootstrap]);

  const unreadNotifIds = useMemo(() => {
    const s = new Set<string>();
    for (const n of publicAlerts) {
      if (!readNotifIds.has(n.id)) s.add(n.id);
    }
    return s;
  }, [publicAlerts, readNotifIds]);

  const handleMarkAllPublicAlertsRead = useCallback(() => {
    setReadNotifIds((prev) => {
      const next = new Set(prev);
      for (const n of publicAlerts) next.add(n.id);
      return next;
    });
    if (currentUser) {
      authFetch('/api/v1/notifications/read-all', { method: 'POST' }).catch(() => {});
    }
  }, [publicAlerts, currentUser, authFetch]);

  const handleOpenListingById = useCallback(
    (listingId: string) => {
      const matched = snapshot.listings.find((l) => l.id === listingId);
      if (matched) {
        setSelectedListingId(matched.id);
        setView('detail');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        refreshBootstrap().then(() => {
          setSelectedListingId(listingId);
          setView('detail');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
      }
    },
    [snapshot.listings, refreshBootstrap]
  );

  useEffect(() => {
    const onOnline = () => setBrowserOffline(false);
    const onOffline = () => setBrowserOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(LANG_KEY, lang);
      document.documentElement.lang = lang;
    } catch {
      // ignore
    }
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_KEY, theme);
      document.documentElement.dataset.theme = theme;
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', theme === 'emerald' ? '#0D683A' : '#D9480F');
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(savedIds));
    } catch {
      // ignore
    }
  }, [savedIds]);

  const availableSubcategories = useMemo(() => {
    if (activeType === 'all') return [];
    return MARKET_CATEGORIES.find((c) => c.listingType === activeType)?.subcategories ?? [];
  }, [activeType]);

  const filteredListings = useMemo(
    () =>
      filterAndSortListings(
        snapshot.listings,
        {
          query: searchQuery,
          listingType: activeType,
          subcategoryId: subcategoryFilter,
          locationId: locationFilter,
          locationQuery,
          condition: conditionFilter,
          verifiedOnly,
          shopsOnly,
          sellerId: sellerFilter?.id,
          minPrice: minPrice ? Number(minPrice) : undefined,
          maxPrice: maxPrice ? Number(maxPrice) : undefined,
          sortBy,
        },
        snapshot.locations
      ),
    [snapshot.listings, snapshot.locations, searchQuery, activeType, subcategoryFilter, locationFilter, locationQuery, conditionFilter, verifiedOnly, shopsOnly, sellerFilter, minPrice, maxPrice, sortBy]
  );

  const hasMoreListings = filteredListings.length > visibleLimit;
  const visibleListings = filteredListings.slice(0, visibleLimit);

  useEffect(() => {
    if (view !== 'explore' || loading || !hasMoreListings) return;
    const node = loadMoreSentinelRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      // Fallback for older browsers without IntersectionObserver: show all listings automatically
      setVisibleLimit(filteredListings.length);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleLimit((prev) => Math.min(filteredListings.length, prev + 12));
        }
      },
      { rootMargin: '500px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [view, loading, hasMoreListings, filteredListings.length, visibleLimit]);

  const selectedListing = useMemo(
    () => snapshot.listings.find((l) => l.id === selectedListingId) ?? null,
    [snapshot.listings, selectedListingId]
  );

  const deepLinkHandledRef = useRef(false);

  useEffect(() => {
    if (deepLinkHandledRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const code = params.get('listing');
    const viewParam = params.get('view');
    if (viewParam === 'plans') {
      deepLinkHandledRef.current = true;
      setView('plans');
      return;
    }
    if (viewParam === 'dashboard') {
      deepLinkHandledRef.current = true;
      setView('dashboard');
      return;
    }
    if (viewParam === 'directory') {
      deepLinkHandledRef.current = true;
      const tabParam = params.get('tab');
      if (tabParam === 'organizations' || tabParam === 'merchants') {
        setDirectoryTab(tabParam);
      }
      setView('directory');
      return;
    }
    if (!code) {
      deepLinkHandledRef.current = true;
      return;
    }
    if (snapshot.listings.length > 0) {
      const matched = snapshot.listings.find((l) => l.listingCode.toLowerCase() === code.toLowerCase());
      deepLinkHandledRef.current = true;
      if (matched) {
        setSelectedListingId(matched.id);
        setView('detail');
      }
    }
  }, [snapshot.listings]);

  useEffect(() => {
    applyPageSeo(view === 'detail' ? selectedListing : null, lang);
    if (!deepLinkHandledRef.current) return;
    try {
      const url = new URL(window.location.href);
      if (view === 'detail' && selectedListing) {
        url.searchParams.set('listing', selectedListing.listingCode);
        url.searchParams.delete('view');
        url.searchParams.delete('tab');
      } else if (view === 'plans') {
        url.searchParams.set('view', 'plans');
        url.searchParams.delete('listing');
        url.searchParams.delete('tab');
      } else if (view === 'directory') {
        url.searchParams.set('view', 'directory');
        url.searchParams.set('tab', directoryTab);
        url.searchParams.delete('listing');
      } else {
        url.searchParams.delete('listing');
        url.searchParams.delete('view');
        url.searchParams.delete('tab');
      }
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore history errors
    }
  }, [view, selectedListing, directoryTab, lang]);
  const savedListings = useMemo(
    () => snapshot.listings.filter((l) => savedIds.includes(l.id)),
    [snapshot.listings, savedIds]
  );

  function toggleSave(listingId: string) {
    setSavedIds((prev) => {
      const exists = prev.includes(listingId);
      showToast(exists ? ui.toastRemovedSaved : ui.toastSavedList);
      return exists ? prev.filter((id) => id !== listingId) : [...prev, listingId];
    });
  }

  async function openListing(listing: ListingItem) {
    setSelectedListingId(listing.id);
    setView('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (!isOffline) {
      try {
        const res = await fetch(`/api/v1/listings/${listing.id}/view`, { method: 'POST' });
        if (res.ok) {
          const json = (await res.json()) as ApiEnvelope<{ views: number }>;
          if (json.success && json.data) {
            setSnapshot((prev) => ({
              ...prev,
              listings: prev.listings.map((item) =>
                item.id === listing.id ? { ...item, views: json.data.views } : item
              ),
            }));
          }
        }
      } catch {
        // ignore offline
      }
    }
  }

  async function handlePublishListing(payload: {
    clientUuid: string;
    baseListingId?: string;
    baseUpdatedAt?: string;
    listingType: ListingType;
    categoryId: string;
    subcategoryId?: string;
    subcategoryLabel?: string;
    title: string;
    description: string;
    priceEtb: number;
    negotiable: boolean;
    locationId: string;
    locationLabel?: string;
    attributes: ListingAttributes;
    images: string[];
  }): Promise<{ ok: boolean; error?: string; fields?: Record<string, string> }> {
    try {
      const isEditingExisting = Boolean(editingListing?.id);
      const url = isEditingExisting ? `/api/v1/listings/${editingListing!.id}` : '/api/v1/listings';
      const method = isEditingExisting ? 'PUT' : 'POST';

      const res = await authFetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': payload.clientUuid,
        },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as ApiEnvelope<ListingItem>;
      if (!res.ok || !json.success || !json.data) {
        return { ok: false, error: json.error?.message || 'Failed to save listing.', fields: json.error?.fields };
      }
      setSnapshot((prev) => ({
        ...prev,
        listings: [json.data, ...prev.listings.filter((l) => l.id !== json.data.id)],
      }));
      if (editingDraft) {
        await deleteOfflineDraft(editingDraft.clientUuid);
        setOfflineDrafts(await listOfflineDrafts());
        setEditingDraft(null);
      }
      setEditingListing(null);
      setActiveType('all');
      setSearchQuery('');
      setSelectedListingId(json.data.id);
      setView('detail');
      showToast(isEditingExisting ? `${ui.toastUpdated}: ${json.data.listingCode}` : `${ui.toastPublished}: ${json.data.listingCode}`);
      return { ok: true };
    } catch {
      return { ok: false, error: ui.toastNetworkDraft };
    }
  }

  async function handleDeleteListing(id: string) {
    const res = await authFetch(`/api/v1/listings/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await refreshBootstrap();
      if (selectedListingId === id) {
        setSelectedListingId(null);
        setView('explore');
      }
      showToast(ui.toastDeleted);
    }
  }

  async function handleRenewListing(id: string) {
    const res = await authFetch(`/api/v1/listings/${id}/renew`, { method: 'POST' });
    if (res.ok) {
      await refreshBootstrap();
      showToast(ui.toastRenewed);
    }
  }

  async function handleSaveDraft(draft: OfflineDraft) {
    await saveOfflineDraft(draft);
    setOfflineDrafts(await listOfflineDrafts());
    setEditingDraft(null);
    setEditingListing(null);
    setView(canAccessDashboard ? 'dashboard' : 'explore');
    showToast(ui.toastDraftSaved);
  }

  async function handleDeleteDraft(clientUuid: string) {
    await deleteOfflineDraft(clientUuid);
    setOfflineDrafts(await listOfflineDrafts());
    showToast(ui.toastDraftDeleted);
  }

  async function handleSyncDrafts() {
    if (isOffline) return;
    let syncedCount = 0;
    let conflictCount = 0;
    for (const draft of offlineDrafts) {
      try {
        const res = await authFetch('/api/v1/listings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Idempotency-Key': draft.clientUuid },
          body: JSON.stringify({
            clientUuid: draft.clientUuid,
            baseListingId: draft.baseListingId,
            baseUpdatedAt: draft.baseUpdatedAt,
            listingType: draft.listingType,
            categoryId: draft.categoryId,
            subcategoryId: draft.subcategoryId,
            subcategoryLabel: draft.subcategoryLabel,
            title: draft.title,
            description: draft.description || ui.untitledDraft,
            priceEtb: draft.priceEtb || 1000,
            negotiable: draft.negotiable,
            locationId: draft.locationId,
            locationLabel: draft.locationLabel,
            attributes: draft.attributes,
            images: draft.images,
          }),
        });
        if (res.status === 409) {
          conflictCount += 1;
          await saveOfflineDraft({ ...draft, syncState: 'conflict', syncError: ui.toastConflict });
          continue;
        }
        if (res.ok) {
          await deleteOfflineDraft(draft.clientUuid);
          syncedCount += 1;
        }
      } catch {
        // remain local
      }
    }
    setOfflineDrafts(await listOfflineDrafts());
    await refreshBootstrap();
    if (conflictCount > 0) showToast(`${conflictCount} ${ui.toastConflict}`);
    else if (syncedCount > 0) showToast(`${syncedCount} ${ui.toastSynced}`);
  }

  async function handleSaveSearch() {
    try {
      const res = await fetch('/api/v1/saved-searches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: searchQuery || ui.allListingsQuery, listingType: activeType, locationId: locationFilter, verifiedOnly }),
      });
      if (res.ok) {
        await refreshBootstrap();
        showToast(ui.toastSearchSaved);
      }
    } catch {
      showToast(ui.toastSearchOffline);
    }
  }

  async function handleSendMessage(listingId: string, body: string, channel: 'in_app' | 'whatsapp' | 'telegram' | 'sms' | 'phone_reveal') {
    try {
      const res = await fetch('/api/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listingId, body, channel, senderName: currentUser?.name }),
      });
      if (res.ok) await refreshBootstrap();
    } catch {
      // ignore offline
    }
  }

  async function handleSubmitReview(listingId: string, rating: number, comment: string) {
    const res = await fetch('/api/v1/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ listingId, rating, comment, authorName: currentUser?.name || 'Verified Buyer' }),
    });
    if (res.ok) {
      await refreshBootstrap();
      showToast(ui.toastReviewAdded);
    }
  }

  async function handleReplyReview(reviewId: string, reply: string) {
    const res = await authFetch(`/api/v1/reviews/${reviewId}/reply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reply }),
    });
    if (res.ok) {
      await refreshBootstrap();
      showToast(ui.toastReplySaved);
    }
  }

  async function handleApplyJob(listingId: string, payload: { applicantName: string; phone: string; cvReference: string; coverNote: string }) {
    try {
      const res = await fetch(`/api/v1/jobs/${listingId}/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as ApiEnvelope<unknown>;
      if (!res.ok || !json.success) return { ok: false, error: json.error?.message };
      await refreshBootstrap();
      return { ok: true };
    } catch {
      return { ok: false, error: ui.toastOfflineAction };
    }
  }

  async function handleReportListing(listingId: string, reason: string, details: string) {
    const res = await fetch('/api/v1/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ listingId, reason, details }),
    });
    if (res.ok) {
      await refreshBootstrap();
      showToast(ui.toastReportQueued);
    }
  }

  async function handleSubmitProof(payload: {
    planName: string;
    amountEtb: number;
    paymentMethod: PaymentMethod;
    transactionReference: string;
    receiptHashSha256: string;
    receiptDataUrl?: string;
  }) {
    try {
      const res = await authFetch('/api/v1/payment-proofs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, userName: currentUser?.name }),
      });
      const json = (await res.json()) as ApiEnvelope<unknown>;
      if (!res.ok || !json.success) return { ok: false, error: json.error?.message };
      await refreshBootstrap();
      return { ok: true };
    } catch {
      return { ok: false, error: ui.toastOfflineAction };
    }
  }

  async function handleReviewProof(id: string, status: 'approved' | 'rejected', reason: string) {
    const res = await authFetch(`/api/v1/admin/payment-proofs/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, reason }),
    });
    if (res.ok) {
      await refreshBootstrap();
      showToast(`${ui.toastProofPrefix} ${localizeStatus(status, ui)}`);
    }
  }

  async function handleRefundProof(id: string, reason: string) {
    const res = await authFetch(`/api/v1/admin/payment-proofs/${id}/refund`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason }),
    });
    if (res.ok) {
      await refreshBootstrap();
      showToast(`${ui.toastProofPrefix} ${localizeStatus('refunded', ui)}`);
    }
  }

  async function handleReviewVerification(id: string, status: 'approved' | 'rejected', reason: string) {
    const res = await authFetch(`/api/v1/admin/verifications/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, reason }),
    });
    if (res.ok) {
      await refreshBootstrap();
      showToast(`${ui.toastVerificationPrefix} ${localizeStatus(status, ui)}`);
    }
  }

  async function handleReviewReport(id: string, status: 'dismissed' | 'actioned', note: string) {
    const res = await authFetch(`/api/v1/admin/reports/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, moderatorNote: note }),
    });
    if (res.ok) {
      await refreshBootstrap();
      showToast(`${ui.toastReportPrefix} ${localizeStatus(status, ui)}`);
    }
  }

  async function handleReplyTicket(id: string, reply: string, status: 'answered' | 'resolved') {
    const res = await authFetch(`/api/v1/admin/tickets/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reply, status }),
    });
    if (res.ok) {
      await refreshBootstrap();
      showToast(ui.toastTicketUpdated);
    }
  }

  async function handleAddLocation(payload: { region: string; city: string; subCity: string; labelAm: string }) {
    const res = await authFetch('/api/v1/admin/locations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await refreshBootstrap();
      showToast(ui.toastLocationAdded);
    }
  }

  async function handleTogglePlansEnabled(enabled: boolean) {
    const res = await authFetch('/api/v1/admin/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plansEnabled: enabled }),
    });
    if (res.ok) {
      await refreshBootstrap();
      showToast(
        enabled
          ? (isAm ? 'እቅዶች አክቲቭ (ክፍት) ሆነዋል።' : 'Plans enabled.')
          : (isAm ? 'እቅዶች ዲአክቲቭ (ዝግ) ሆነዋል።' : 'Plans deactivated.')
      );
    }
  }

  async function handleCreatePlan(payload: Omit<PlanOption, 'id'>) {
    try {
      const res = await authFetch('/api/v1/admin/plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as ApiEnvelope<PlanOption>;
      if (!res.ok || !json.success) return { ok: false, error: json.error?.message };
      await refreshBootstrap();
      showToast(isAm ? 'አዲስ እቅድ ተጨምሯል።' : 'Plan added.');
      return { ok: true };
    } catch {
      return { ok: false, error: ui.toastOfflineAction };
    }
  }

  async function handleUpdatePlan(id: string, payload: Partial<PlanOption>) {
    try {
      const res = await authFetch(`/api/v1/admin/plans/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as ApiEnvelope<PlanOption>;
      if (!res.ok || !json.success) return { ok: false, error: json.error?.message };
      await refreshBootstrap();
      showToast(isAm ? 'እቅዱ ተዘምኗል።' : 'Plan updated.');
      return { ok: true };
    } catch {
      return { ok: false, error: ui.toastOfflineAction };
    }
  }

  async function handleDeletePlan(id: string) {
    try {
      const res = await authFetch(`/api/v1/admin/plans/${id}`, { method: 'DELETE' });
      const json = (await res.json()) as ApiEnvelope<{ deletedId: string }>;
      if (!res.ok || !json.success) return { ok: false, error: json.error?.message };
      await refreshBootstrap();
      showToast(isAm ? 'እቅዱ ተሰርዟል።' : 'Plan deleted.');
      return { ok: true };
    } catch {
      return { ok: false, error: ui.toastOfflineAction };
    }
  }

  async function handleSaveSocialSettings(payload: { socialAutoQueue: boolean; socialChannels: SocialChannelConfig[] }) {
    try {
      const res = await authFetch('/api/v1/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as ApiEnvelope<unknown>;
      if (!res.ok || !json.success) return { ok: false, error: json.error?.message };
      await refreshBootstrap();
      showToast(isAm ? 'የሶሻል ሚዲያ ቻናሎች ተቀምጠዋል።' : 'Social channel settings saved.');
      return { ok: true };
    } catch {
      return { ok: false, error: ui.toastOfflineAction };
    }
  }

  async function handleQueueSocialPost(payload: { listingId?: string; title?: string; caption?: string }) {
    try {
      const res = await authFetch('/api/v1/admin/social/queue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as ApiEnvelope<unknown>;
      if (!res.ok || !json.success) return { ok: false, error: json.error?.message };
      await refreshBootstrap();
      showToast(isAm ? 'ፖስቱ ለ4ቱም ቻናሎች ተዘጋጅቷል።' : 'Social post queued.');
      return { ok: true };
    } catch {
      return { ok: false, error: ui.toastOfflineAction };
    }
  }

  async function handleUpdateSocialStatus(id: string, platform: SocialPlatform, status: 'pending' | 'posted' | 'skipped') {
    const res = await authFetch(`/api/v1/admin/social/queue/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ platform, status }),
    });
    if (res.ok) {
      await refreshBootstrap();
    }
  }

  async function handleDeleteSocialPost(id: string) {
    const res = await authFetch(`/api/v1/admin/social/queue/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await refreshBootstrap();
    }
  }

  async function handleSaveBannerSettings(payload: BannerSettings) {
    try {
      const res = await authFetch('/api/v1/admin/banner', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as ApiEnvelope<BannerSettings>;
      if (!res.ok || !json.success) return { ok: false, error: json.error?.message };
      setSnapshot((prev) => ({
        ...prev,
        platformSettings: {
          ...prev.platformSettings,
          bannerSettings: json.data,
        },
      }));
      showToast(isAm ? 'የባነር እና የYouTube ቪዲዮ ቅንብሮች ተቀምጠዋል።' : 'Banner settings saved.');
      return { ok: true };
    } catch {
      return { ok: false, error: ui.toastOfflineAction };
    }
  }

  async function handleUploadBannerImage(file: File): Promise<{ ok: boolean; url?: string; error?: string }> {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      return {
        ok: false,
        error: isAm
          ? 'የሚፈቀዱት የፎቶ ዓይነቶች JPG, PNG, WebP ወይም GIF ብቻ ናቸው።'
          : 'Only JPG, PNG, WebP, or GIF images are allowed.',
      };
    }
    if (file.size > 5 * 1024 * 1024) {
      return {
        ok: false,
        error: isAm ? 'የፎቶው መጠን ከ 5MB መብለጥ የለበትም።' : 'Image size must be 5MB or less.',
      };
    }
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => (typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('read_error')));
        reader.onerror = () => reject(new Error('read_error'));
        reader.readAsDataURL(file);
      });
      const res = await authFetch('/api/v1/admin/banner/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl }),
      });
      const json = (await res.json()) as ApiEnvelope<{ url: string }>;
      if (!res.ok || !json.success || !json.data?.url) {
        return { ok: false, error: json.error?.message };
      }
      return { ok: true, url: json.data.url };
    } catch {
      return { ok: false, error: ui.toastOfflineAction };
    }
  }

  async function handleAddBranch(payload: { name: string; location: string; manager: string }) {
    const res = await authFetch('/api/v1/enterprise/branches', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await refreshBootstrap();
      showToast(ui.toastBranchCreated);
    }
  }

  async function handleAddSku(payload: { sku: string; name: string; variant: string; branchId: string; quantity: number; lowStockThreshold: number; unitPriceEtb: number }) {
    const res = await authFetch('/api/v1/enterprise/inventory', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await refreshBootstrap();
      showToast(ui.toastSkuAdded);
    }
  }

  async function handleBoostListing(listingId: string, days: 0 | 7 | 14 | 30) {
    const res = await authFetch(`/api/v1/listings/${listingId}/boost`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ days }),
    });
    if (res.ok) {
      await refreshBootstrap();
      showToast(days === 0 ? BUSINESS_STRINGS[lang].toastBoostStopped : BUSINESS_STRINGS[lang].toastBoosted);
    }
  }

  async function handleAdjustStock(inventoryId: string, delta: number, reason: string) {
    const res = await authFetch(`/api/v1/enterprise/inventory/${inventoryId}/adjust`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ delta, reason }),
    });
    if (res.ok) {
      await refreshBootstrap();
      showToast(ui.toastInventoryUpdated);
    }
  }

  async function handleUpdateJobApp(id: string, status: 'shortlisted' | 'rejected') {
    const res = await authFetch(`/api/v1/jobs/applications/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await refreshBootstrap();
      showToast(`${ui.toastAppPrefix} ${localizeStatus(status, ui)}`);
    }
  }

  async function handleCreateProforma(payload: {
    targetType: ProformaTargetType;
    sellerId: string;
    sellerName: string;
    requesterName: string;
    requesterPhone: string;
    requesterEmail?: string;
    requesterCompany?: string;
    requesterTin?: string;
    title: string;
    notes?: string;
    deliveryLocation?: string;
    neededByDate?: string;
    paymentTerms?: string;
    deliveryTerms?: string;
    includeVat?: boolean;
    items: Omit<ProformaLineItem, 'id'>[];
  }): Promise<ProformaRequest> {
    const res = await authFetch('/api/v1/proformas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as ApiEnvelope<ProformaRequest>;
    if (!res.ok || !json.success || !json.data) {
      throw new Error(json.error?.message || (isAm ? 'ፕሮፎርማውን መላክ አልተቻለም።' : 'Could not send proforma request.'));
    }
    await refreshBootstrap();
    showToast(isAm ? `የፕሮፎርማ ጥያቄ ተልኳል (${json.data.referenceCode})` : `Proforma sent (${json.data.referenceCode})`);
    return json.data;
  }

  async function handleQuoteProforma(
    id: string,
    payload: {
      items: { id: string; unitPriceEtb: number; available: boolean; itemNote?: string }[];
      includeVat: boolean;
      discountEtb: number;
      deliveryFeeEtb: number;
      validUntil?: string;
      sellerTin?: string;
      quoteReference?: string;
      sellerNote?: string;
    }
  ): Promise<ProformaRequest> {
    const res = await authFetch(`/api/v1/proformas/${id}/quote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as ApiEnvelope<ProformaRequest>;
    if (!res.ok || !json.success || !json.data) {
      throw new Error(json.error?.message || (isAm ? 'ዋጋውን መላክ አልተቻለም።' : 'Could not send quote.'));
    }
    await refreshBootstrap();
    showToast(isAm ? `ፕሮፎርማ ዋጋ ተልኳል (${json.data.referenceCode})` : `Quote sent (${json.data.referenceCode})`);
    return json.data;
  }

  async function handleRespondProforma(id: string, status: 'accepted' | 'declined' | 'cancelled'): Promise<void> {
    const res = await authFetch(`/api/v1/proformas/${id}/respond`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await refreshBootstrap();
      showToast(
        isAm
          ? status === 'accepted' ? 'ፕሮፎርማውን ተቀብለዋል' : 'ፕሮፎርማው ተዘምኗል'
          : `Proforma marked ${status}`
      );
    }
  }

  async function handleMarkNotificationsRead() {
    const res = await authFetch('/api/v1/notifications/read-all', { method: 'POST' });
    if (res.ok) await refreshBootstrap();
  }

  async function handleUpdateNotifPrefs(prefs: Partial<NotificationPreferences>) {
    const res = await authFetch('/api/v1/notifications/prefs', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(prefs),
    });
    if (res.ok) {
      await refreshBootstrap();
      showToast(ui.toastPrefsSaved);
    }
  }

  async function handleUpdateListingStatus(id: string, status: ListingItem['status']) {
    const res = await authFetch(`/api/v1/listings/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await refreshBootstrap();
      showToast(`${ui.toastStatusPrefix} ${localizeStatus(status, ui)}`);
    }
  }

  async function handleSubmitTicket(subject: string, category: string, message: string) {
    const res = await fetch('/api/v1/support/tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subject, category, message }),
    });
    if (res.ok) {
      await refreshBootstrap();
      showToast(ui.toastTicketOpened);
    }
  }

  async function handleLogout() {
    await fetch('/api/v1/auth/logout', { method: 'POST' });
    setCurrentUser(null);
    setCsrfToken(null);
    setActiveRole('buyer');
    if (view === 'dashboard') setView('explore');
    await refreshBootstrap();
    showToast(ui.toastSignedOut);
  }

  async function handleRequestOtp(phone: string) {
    try {
      const res = await fetch('/api/v1/auth/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });
      const json = (await res.json()) as ApiEnvelope<{ sandboxCode: string }>;
      if (!res.ok || !json.success) return { ok: false, error: json.error?.message };
      return { ok: true, code: json.data.sandboxCode };
    } catch {
      return { ok: false, error: ui.toastOfflineAction };
    }
  }

  async function handleVerifyOtp(phone: string, code: string) {
    try {
      const res = await fetch('/api/v1/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code }),
      });
      const json = (await res.json()) as ApiEnvelope<{ verified: boolean }>;
      if (!res.ok || !json.success) return { ok: false, error: json.error?.message };
      return { ok: true };
    } catch {
      return { ok: false, error: ui.toastOfflineAction };
    }
  }

  function resetFilters() {
    setSearchQuery('');
    setActiveType('all');
    setSubcategoryFilter('all');
    setLocationFilter('all');
    setLocationQuery('');
    setConditionFilter('all');
    setMinPrice('');
    setMaxPrice('');
    setVerifiedOnly(false);
    setShopsOnly(false);
    setSellerFilter(null);
    setSortBy('newest');
  }

  const categoryTabs: { id: ListingType | 'all'; label: string; iconColor: string; circleBg: string; Icon: typeof Package }[] = [
    { id: 'all', label: t.allCategories, iconColor: 'text-mk-primary', circleBg: 'bg-mk-primary-soft', Icon: Home },
    { id: 'sales', label: t.sales, iconColor: 'text-mk-secondary', circleBg: 'bg-[#E9F5EE]', Icon: Tag },
    { id: 'books', label: cs.booksTabLabel, iconColor: 'text-[#8B4513]', circleBg: 'bg-[#FAF3E8]', Icon: BookOpen },
    { id: 'rentals', label: t.rentals, iconColor: 'text-[#B45309]', circleBg: 'bg-[#FEF7E6]', Icon: Building2 },
    { id: 'services', label: t.services, iconColor: 'text-[#52635B]', circleBg: 'bg-[#EFF3F1]', Icon: Wrench },
    { id: 'jobs', label: t.jobs, iconColor: 'text-[#14231C]', circleBg: 'bg-[#E8ECEA]', Icon: Briefcase },
    { id: 'logistics', label: t.logistics, iconColor: 'text-[#D9480F]', circleBg: 'bg-[#FFF1E8]', Icon: Truck },
  ];

  const plansEnabled = snapshot.platformSettings?.plansEnabled !== false;
  const bannerSettings = snapshot.platformSettings?.bannerSettings ?? DEFAULT_BANNER_SETTINGS;
  const latestActiveListings = useMemo(() => {
    return snapshot.listings
      .filter((l) => l.status === 'active')
      .slice()
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [snapshot.listings]);
  const navItems: { id: ViewMode; label: string }[] = [
    { id: 'explore', label: t.navExplore },
    { id: 'saved', label: t.navSaved },
    { id: 'messages', label: t.navMessages },
    ...(canAccessDashboard ? [{ id: 'dashboard' as ViewMode, label: t.navDashboard }] : []),
  ];

  return (
    <div className="min-h-screen flex flex-col bg-mk-bg text-mk-body">
      {isOffline && (
        <div role="status" className="bg-mk-warn-bg text-mk-warn-text px-4 py-2 text-xs font-medium flex flex-wrap items-center justify-center gap-3 border-b border-mk-accent/25">
          <span className="inline-flex items-center gap-1.5">
            <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t.offlineBanner}</span>
          </span>
          {simulatedOffline && (
            <button type="button" onClick={() => setSimulatedOffline(false)} className="underline font-semibold cursor-pointer">
              {t.goOnline}
            </button>
          )}
        </div>
      )}

      {/* Strict 3-Zone Top Bar */}
      <header
        className={`sticky top-0 z-30 h-16 backdrop-blur-sm border-b transition-colors ${
          isEmerald
            ? 'bg-mk-primary text-white border-mk-primary-hover'
            : 'bg-white/95 text-mk-text border-mk-border'
        }`}
      >
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => { setView('explore'); setSelectedListingId(null); }}
            className={`inline-flex items-center gap-2 text-lg font-extrabold tracking-tight whitespace-nowrap shrink-0 cursor-pointer ${
              isEmerald ? 'text-white' : 'text-mk-primary'
            }`}
          >
            <img
              src="/assets/maraki-logo.png"
              alt=""
              width={36}
              height={36}
              className={`h-9 w-9 rounded-lg object-cover bg-white shrink-0 ${
                isEmerald ? 'ring-1 ring-white/25 shadow-sm' : 'ring-1 ring-black/10'
              }`}
              aria-hidden="true"
            />
            <span>{t.brand}</span>
          </button>

          <nav className="hidden md:flex items-center gap-3.5 lg:gap-6 text-xs lg:text-sm font-medium" aria-label="Primary navigation">
            {navItems.map((item) => {
              const active = view === item.id || (item.id === 'explore' && view === 'detail');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => { setView(item.id); if (item.id !== 'detail') setSelectedListingId(null); }}
                  className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                    isEmerald
                      ? active
                        ? 'border-mk-accent text-white font-semibold'
                        : 'border-transparent text-white/85 hover:text-white'
                      : active
                        ? 'border-mk-primary text-mk-primary font-semibold'
                        : 'border-transparent text-mk-body hover:text-mk-primary'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'merkato' ? 'emerald' : 'merkato'))}
              aria-label={THEME_LABELS[lang].aria}
              title={`${THEME_LABELS[lang].aria}: ${isEmerald ? THEME_LABELS[lang].merkato : THEME_LABELS[lang].emerald}`}
              className={`min-h-[38px] min-w-[38px] px-2 rounded-lg border inline-flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                isEmerald
                  ? 'border-white/25 bg-white/10 text-white hover:bg-white/20'
                  : 'border-mk-border bg-mk-bg text-mk-text hover:border-mk-primary'
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-3 w-3 rounded-full shrink-0 ${isEmerald ? 'bg-[#D9480F]' : 'bg-[#0D683A]'}`}
              />
              <Palette className="h-3.5 w-3.5 hidden sm:inline shrink-0" aria-hidden="true" />
            </button>
            <select
              aria-label="Language"
              value={lang}
              onChange={(e) => setLang(e.target.value as LanguageCode)}
              className={`min-h-[38px] px-2 rounded-lg border text-xs font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mk-accent ${
                isEmerald
                  ? 'border-white/25 bg-white/10 text-white [&>option]:text-[#14231C]'
                  : 'border-mk-border bg-mk-bg text-mk-text'
              }`}
            >
              {(['am', 'en', 'om', 'ti', 'so'] as LanguageCode[]).map((code) => (
                <option key={code} value={code}>
                  {LANGUAGE_LABELS[code]}
                </option>
              ))}
            </select>
            <NotificationBell
              lang={lang}
              isEmerald={isEmerald}
              notifications={publicAlerts}
              unreadIds={unreadNotifIds}
              categoryFilter={alertCategoryFilter}
              onChangeCategoryFilter={setAlertCategoryFilter}
              onMarkAllRead={handleMarkAllPublicAlertsRead}
              onOpenListingById={handleOpenListingById}
            />
            {currentUser ? (
              !canAccessDashboard && (
                <button
                  type="button"
                  onClick={handleLogout}
                  title={ui.signOut}
                  className={`hidden sm:inline-flex items-center gap-1 min-h-[38px] px-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    isEmerald
                      ? 'border-white/25 bg-white/10 text-white hover:bg-white/20'
                      : 'border-mk-border bg-mk-bg text-mk-text hover:border-mk-primary'
                  }`}
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="max-w-[90px] truncate">{currentUser.name}</span>
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className={`hidden sm:inline-flex items-center gap-1 min-h-[38px] px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  isEmerald
                    ? 'border-white/25 bg-white/10 text-white hover:bg-white/20'
                    : 'border-mk-border bg-mk-bg text-mk-text hover:border-mk-primary'
                }`}
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isAm ? 'ግባ' : 'Sign In'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => { setComposerDefaultType(undefined); setEditingDraft(null); setEditingListing(null); setView('compose'); }}
              className="hidden sm:inline-flex items-center min-h-[38px] px-4 py-1.5 rounded-lg bg-mk-accent hover:bg-mk-accent-hover text-[#1F1612] text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[0_1px_2px_rgba(20,35,28,0.12)]"
            >
              {t.postListing}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-5 sm:pt-6 pb-24 md:pb-12">
        {view === 'explore' && (
          <div className="space-y-6 sm:space-y-8">
            <section className="relative grid grid-cols-1 lg:grid-cols-12 items-stretch rounded-2xl bg-gradient-to-br from-mk-primary-hover via-mk-primary to-mk-primary-end hero-shadow">
              <div className="relative z-20 flex flex-col justify-between gap-3 sm:gap-6 lg:col-span-7 p-3.5 sm:p-9 lg:pr-12">
                <div className="space-y-1.5 sm:space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex items-center gap-1 p-0.5 bg-white/15 backdrop-blur-sm rounded-lg border border-white/20" role="group" aria-label={THEME_LABELS[lang].aria}>
                        <button
                          type="button"
                          onClick={() => setTheme('merkato')}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 sm:py-1 text-[11px] sm:text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                            !isEmerald ? 'bg-white text-[#D9480F]' : 'text-white/90 hover:bg-white/15'
                          }`}
                        >
                          <span aria-hidden="true" className="h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full bg-[#D9480F] ring-1 ring-white/40" />
                          <span>{THEME_LABELS[lang].merkato}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setTheme('emerald')}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 sm:py-1 text-[11px] sm:text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                            isEmerald ? 'bg-white text-[#0D683A]' : 'text-white/90 hover:bg-white/15'
                          }`}
                        >
                          <span aria-hidden="true" className="h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full bg-[#0D683A] ring-1 ring-white/40" />
                          <span>{THEME_LABELS[lang].emerald}</span>
                        </button>
                      </div>
                    </div>

                    <button type="button" onClick={() => setSimulatedOffline((prev) => !prev)} className="text-[11px] sm:text-xs text-white/90 hover:text-white underline-offset-2 hover:underline cursor-pointer whitespace-nowrap">
                      {isOffline ? t.goOnline : t.simulateOffline}
                    </button>
                  </div>

                  <h1 className="text-[19px] sm:text-4xl lg:text-[40px] font-extrabold tracking-tight text-white leading-[1.2] sm:leading-[1.15] max-w-xl">
                    {t.heroTitle}
                  </h1>
                  <p className="text-[11px] sm:text-[15px] text-white/90 max-w-xl leading-snug sm:leading-relaxed line-clamp-2 sm:line-clamp-none">
                    {t.heroSubtitle}
                  </p>
                </div>

                <div className="space-y-1.5 sm:space-y-2">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      document.getElementById('marketplace-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1 sm:gap-0 bg-white rounded-xl p-1 sm:p-1.5 shadow-[0_10px_24px_-12px_rgba(20,35,28,0.28)]"
                  >
                    <div className="relative flex-1 min-w-0">
                      <Search className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-mk-muted absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        aria-label={t.searchPlaceholder}
                        placeholder={t.searchPlaceholder}
                        className="w-full min-h-[36px] sm:min-h-[42px] pl-8 sm:pl-9 pr-2.5 sm:pr-3 rounded-lg bg-transparent text-xs sm:text-sm text-mk-text placeholder:text-mk-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mk-primary"
                      />
                    </div>
                    <span className="hidden sm:block h-6 w-px bg-mk-border mx-1 shrink-0" aria-hidden="true" />
                    <div className="flex items-center gap-1 border-t border-mk-border/60 pt-1 sm:contents sm:border-t-0 sm:pt-0">
                      <div className="relative flex-1 min-w-0 sm:flex-none sm:w-56 sm:shrink-0">
                        <LocationCombobox
                          id="hero-location-filter"
                          lang={lang}
                          locations={snapshot.locations}
                          valueId={locationFilter}
                          customLabel={locationQuery}
                          mode="filter"
                          allLabel={t.allLocations}
                          ariaLabel={t.allLocations}
                          inputClassName="min-h-[36px] sm:min-h-[42px] rounded-lg bg-transparent text-xs sm:text-sm text-mk-text placeholder:text-mk-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mk-primary"
                          onChange={({ locationId: nextId, customLabel: nextCustom }) => {
                            setLocationFilter(nextId);
                            setLocationQuery(nextCustom);
                          }}
                        />
                      </div>
                      <button
                        type="submit"
                        className="min-h-[36px] sm:min-h-[42px] px-4 sm:px-5 rounded-lg bg-mk-accent hover:bg-mk-accent-hover text-[#1F1612] text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer sm:ml-1"
                      >
                        {SEARCH_BUTTON_LABELS[lang]}
                      </button>
                    </div>
                  </form>
                  <p className="text-[10.5px] sm:text-xs text-mk-warn-bg font-medium leading-tight">{t.zeroCommissionNote}</p>
                </div>
              </div>

              <HeroBannerCarousel
                lang={lang}
                bannerSettings={bannerSettings}
                latestListings={latestActiveListings}
                heroImageAlt={ui.heroImageAlt}
                onOpenListing={openListing}
              />
            </section>

            <LatestListingsSlider
              lang={lang}
              listings={latestActiveListings}
              onOpenListing={openListing}
              onSeeAll={() => {
                setSortBy('newest');
                setActiveType('all');
                document.getElementById('marketplace-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            />

            {/* Category Scroller + Advanced Filters */}
            <section id="marketplace-results" className="space-y-4">
              {isEmerald ? (
                <div className="space-y-4 border-b border-mk-border pb-4">
                  <div className="flex items-start gap-3 sm:gap-5 overflow-x-auto no-scrollbar py-1">
                    {categoryTabs.map((cat) => {
                      const Icon = cat.Icon;
                      const active = activeType === cat.id;
                      const isJobs = cat.id === 'jobs';
                      return (
                        <div key={cat.id} className="contents">
                          <button
                            type="button"
                            onClick={() => { setActiveType(cat.id); setSubcategoryFilter('all'); setVisibleLimit(12); }}
                            className="flex flex-col items-center gap-1.5 shrink-0 min-w-[64px] sm:min-w-[74px] group cursor-pointer"
                          >
                            <span
                              className={`h-12 w-12 sm:h-14 sm:w-14 rounded-full flex items-center justify-center transition-all border ${
                                active
                                  ? 'bg-mk-primary border-mk-primary text-white shadow-sm scale-105'
                                  : `${cat.circleBg} border-mk-border group-hover:border-mk-primary`
                              }`}
                            >
                              <Icon className={`h-5 w-5 sm:h-6 sm:w-6 ${active ? 'text-white' : cat.iconColor}`} strokeWidth={2} aria-hidden="true" />
                            </span>
                            <span className={`text-[11px] sm:text-xs leading-tight text-center whitespace-nowrap ${active ? 'text-mk-primary font-bold' : 'text-mk-body font-medium'}`}>
                              {cat.label}
                            </span>
                          </button>
                          {cat.id === 'all' && (
                            <button
                              type="button"
                              onClick={() => setShowCategoryBrowser(true)}
                              aria-haspopup="dialog"
                              aria-expanded={showCategoryBrowser}
                              className="flex flex-col items-center gap-1.5 shrink-0 min-w-[64px] sm:min-w-[74px] group cursor-pointer"
                            >
                              <span
                                className={`h-12 w-12 sm:h-14 sm:w-14 rounded-full flex items-center justify-center transition-all border ${
                                  showCategoryBrowser || subcategoryFilter !== 'all'
                                    ? 'bg-mk-primary border-mk-primary text-white shadow-sm scale-105'
                                    : 'bg-mk-primary-soft border-mk-border group-hover:border-mk-primary'
                                }`}
                              >
                                <LayoutGrid
                                  className={`h-5 w-5 sm:h-6 sm:w-6 ${
                                    showCategoryBrowser || subcategoryFilter !== 'all' ? 'text-white' : 'text-mk-primary'
                                  }`}
                                  strokeWidth={2}
                                  aria-hidden="true"
                                />
                              </span>
                              <span
                                className={`text-[11px] sm:text-xs leading-tight text-center whitespace-nowrap ${
                                  showCategoryBrowser || subcategoryFilter !== 'all'
                                    ? 'text-mk-primary font-bold'
                                    : 'text-mk-body font-medium'
                                }`}
                              >
                                {CATEGORY_BROWSER_COPY[lang].buttonLabel}
                              </span>
                            </button>
                          )}
                          {isJobs && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setDirectoryTab('merchants');
                                  setView('directory');
                                  window.scrollTo({ top: 0, behavior: 'smooth' });
                                }}
                                className="flex flex-col items-center gap-1.5 shrink-0 min-w-[64px] sm:min-w-[74px] group cursor-pointer"
                              >
                                <span className="h-12 w-12 sm:h-14 sm:w-14 rounded-full flex items-center justify-center transition-all border bg-[#FFF1E8] border-mk-border group-hover:border-mk-primary">
                                  <Store className="h-5 w-5 sm:h-6 sm:w-6 text-mk-primary" strokeWidth={2} aria-hidden="true" />
                                </span>
                                <span className="text-[11px] sm:text-xs leading-tight text-center whitespace-nowrap text-mk-body font-medium">
                                  {cs.quickBrowseMerchants}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setDirectoryTab('organizations');
                                  setView('directory');
                                  window.scrollTo({ top: 0, behavior: 'smooth' });
                                }}
                                className="flex flex-col items-center gap-1.5 shrink-0 min-w-[64px] sm:min-w-[74px] group cursor-pointer"
                              >
                                <span className="h-12 w-12 sm:h-14 sm:w-14 rounded-full flex items-center justify-center transition-all border bg-[#E9F5EE] border-mk-border group-hover:border-mk-secondary">
                                  <Building2 className="h-5 w-5 sm:h-6 sm:w-6 text-mk-secondary" strokeWidth={2} aria-hidden="true" />
                                </span>
                                <span className="text-[11px] sm:text-xs leading-tight text-center whitespace-nowrap text-mk-body font-medium">
                                  {cs.quickBrowseOrgs}
                                </span>
                              </button>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => setShowMoreFilters((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-mk-border-strong bg-white text-mk-body hover:border-mk-primary cursor-pointer whitespace-nowrap font-medium"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{ui.moreFilters}</span>
                    </button>

                    <label className="inline-flex items-center gap-1.5 text-mk-body cursor-pointer whitespace-nowrap font-medium">
                      <input type="checkbox" checked={verifiedOnly} onChange={(e) => setVerifiedOnly(e.target.checked)} className="h-3.5 w-3.5 accent-mk-secondary" />
                      <CheckCircle2 className="h-3.5 w-3.5 text-mk-secondary" strokeWidth={2.2} aria-hidden="true" />
                      <span>{t.verifiedOnly}</span>
                    </label>

                    <select aria-label={t.sortNewest} value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} className="rounded-lg border border-mk-border-strong bg-white px-2.5 py-1.5 text-xs text-mk-text">
                      <option value="newest">{t.sortNewest}</option>
                      <option value="price_asc">{t.sortPriceAsc}</option>
                      <option value="price_desc">{t.sortPriceDesc}</option>
                      <option value="most_viewed">{t.sortMostViewed}</option>
                    </select>

                    <button type="button" onClick={handleSaveSearch} className="inline-flex items-center gap-1 text-mk-primary font-medium hover:underline cursor-pointer whitespace-nowrap">
                      <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.saveSearch}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-mk-border pb-3.5">
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
                    {categoryTabs.map((cat) => {
                      const Icon = cat.Icon;
                      const active = activeType === cat.id;
                      const isJobs = cat.id === 'jobs';
                      return (
                        <div key={cat.id} className="contents">
                          <button
                            type="button"
                            onClick={() => { setActiveType(cat.id); setSubcategoryFilter('all'); setVisibleLimit(12); }}
                            className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                              active
                                ? 'bg-mk-primary text-white shadow-[0_6px_14px_-8px_rgba(217,72,15,0.65)]'
                                : 'bg-white border border-mk-border-strong text-mk-text hover:border-mk-primary'
                            }`}
                          >
                            <Icon className={`h-4 w-4 ${active ? 'text-white' : cat.iconColor}`} strokeWidth={2} aria-hidden="true" />
                            <span>{cat.label}</span>
                          </button>
                          {cat.id === 'all' && (
                            <button
                              type="button"
                              onClick={() => setShowCategoryBrowser(true)}
                              aria-haspopup="dialog"
                              aria-expanded={showCategoryBrowser}
                              className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                                showCategoryBrowser || subcategoryFilter !== 'all'
                                  ? 'bg-mk-primary-soft border border-mk-primary text-mk-primary shadow-sm'
                                  : 'bg-white border border-mk-border-strong text-mk-text hover:border-mk-primary hover:text-mk-primary'
                              }`}
                            >
                              <LayoutGrid className="h-4 w-4 text-mk-primary" strokeWidth={2} aria-hidden="true" />
                              <span>{CATEGORY_BROWSER_COPY[lang].buttonLabel}</span>
                            </button>
                          )}
                          {isJobs && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setDirectoryTab('merchants');
                                  setView('directory');
                                  window.scrollTo({ top: 0, behavior: 'smooth' });
                                }}
                                className="min-h-[42px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer bg-white border border-mk-border-strong text-mk-text hover:border-mk-primary hover:text-mk-primary"
                              >
                                <Store className="h-4 w-4 text-mk-primary" strokeWidth={2} aria-hidden="true" />
                                <span>{cs.quickBrowseMerchants}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setDirectoryTab('organizations');
                                  setView('directory');
                                  window.scrollTo({ top: 0, behavior: 'smooth' });
                                }}
                                className="min-h-[42px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer bg-white border border-mk-border-strong text-mk-text hover:border-mk-secondary hover:text-mk-secondary"
                              >
                                <Building2 className="h-4 w-4 text-mk-secondary" strokeWidth={2} aria-hidden="true" />
                                <span>{cs.quickBrowseOrgs}</span>
                              </button>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => setShowMoreFilters((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-mk-border-strong bg-white text-mk-body hover:border-mk-primary cursor-pointer whitespace-nowrap font-medium"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{ui.moreFilters}</span>
                    </button>

                    <label className="inline-flex items-center gap-1.5 text-mk-body cursor-pointer whitespace-nowrap font-medium">
                      <input type="checkbox" checked={verifiedOnly} onChange={(e) => setVerifiedOnly(e.target.checked)} className="h-3.5 w-3.5 accent-mk-secondary" />
                      <CheckCircle2 className="h-3.5 w-3.5 text-mk-secondary" strokeWidth={2.2} aria-hidden="true" />
                      <span>{t.verifiedOnly}</span>
                    </label>

                    <select aria-label={t.sortNewest} value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} className="rounded-lg border border-mk-border-strong bg-white px-2.5 py-1.5 text-xs text-mk-text">
                      <option value="newest">{t.sortNewest}</option>
                      <option value="price_asc">{t.sortPriceAsc}</option>
                      <option value="price_desc">{t.sortPriceDesc}</option>
                      <option value="most_viewed">{t.sortMostViewed}</option>
                    </select>

                    <button type="button" onClick={handleSaveSearch} className="inline-flex items-center gap-1 text-mk-primary font-medium hover:underline cursor-pointer whitespace-nowrap">
                      <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.saveSearch}</span>
                    </button>
                  </div>
                </div>
              )}


              {sellerFilter && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-mk-primary/25 bg-mk-primary-soft/60 px-3.5 py-2 text-xs text-mk-text">
                  <Store className="h-3.5 w-3.5 text-mk-primary shrink-0" aria-hidden="true" />
                  <span>
                    {cs.filteringBySellerPrefix}{' '}
                    <strong className="font-bold">{sellerFilter.name}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSellerFilter(null)}
                    className="ml-auto inline-flex items-center gap-1 font-semibold text-mk-primary hover:underline cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{cs.clearSellerFilter}</span>
                  </button>
                </div>
              )}

              {availableSubcategories.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5" role="group" aria-label={ui.subcategory}>
                  <button
                    type="button"
                    onClick={() => { setSubcategoryFilter('all'); setVisibleLimit(12); }}
                    className={`min-h-[34px] px-3.5 py-1 rounded-full text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                      subcategoryFilter === 'all'
                        ? 'bg-mk-primary border-mk-primary text-white'
                        : 'bg-white border-mk-border-strong text-mk-body hover:border-mk-primary'
                    }`}
                  >
                    {activeType === 'services'
                      ? SERVICE_STRINGS[lang].allServicesChip
                      : activeType === 'books'
                        ? cs.allBooksChip
                        : ui.allSubcategories}
                  </button>
                  {availableSubcategories.map((sub) => {
                    const active = subcategoryFilter === sub.id;
                    const label = activeType === 'books'
                      ? localizeBookSubcategory(sub, lang)
                      : localizeSubcategoryLabel(sub, lang);
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => { setSubcategoryFilter(sub.id); setVisibleLimit(12); }}
                        className={`min-h-[34px] px-3.5 py-1 rounded-full text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                          active
                            ? 'bg-mk-primary border-mk-primary text-white'
                            : 'bg-white border-mk-border-strong text-mk-body hover:border-mk-primary'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              )}

              {showMoreFilters && (
                <div className="bg-white rounded-xl border border-mk-border p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div>
                    <label htmlFor="flt-subcat" className="block text-mk-muted mb-1">{ui.subcategory}</label>
                    <select id="flt-subcat" value={subcategoryFilter} onChange={(e) => setSubcategoryFilter(e.target.value)} className="w-full rounded-lg border border-mk-border-strong bg-white px-2.5 py-1.5">
                      <option value="all">{ui.allSubcategories}</option>
                      {availableSubcategories.map((sub) => (
                        <option key={sub.id} value={sub.id}>
                          {activeType === 'books' ? localizeBookSubcategory(sub, lang) : localizeSubcategoryLabel(sub, lang)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="flt-cond" className="block text-mk-muted mb-1">{ui.condition}</label>
                    <select id="flt-cond" value={conditionFilter} onChange={(e) => setConditionFilter(e.target.value)} className="w-full rounded-lg border border-mk-border-strong bg-white px-2.5 py-1.5">
                      <option value="all">{ui.anyCondition}</option>
                      <option value="new">{ui.condNew}</option>
                      <option value="like_new">{ui.condLikeNew}</option>
                      <option value="used">{ui.condUsed}</option>
                      <option value="refurbished">{ui.condRefurbished}</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="flt-min" className="block text-mk-muted mb-1">{ui.minPriceEtb}</label>
                    <input id="flt-min" type="number" min={0} value={minPrice} onChange={(e) => setMinPrice(e.target.value)} placeholder="0" className="w-full rounded-lg border border-mk-border-strong px-2.5 py-1.5 tabular-nums" />
                  </div>
                  <div>
                    <label htmlFor="flt-max" className="block text-mk-muted mb-1">{ui.maxPriceEtb}</label>
                    <input id="flt-max" type="number" min={0} value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder={ui.any} className="w-full rounded-lg border border-mk-border-strong px-2.5 py-1.5 tabular-nums" />
                  </div>
                  <div className="sm:col-span-2 lg:col-span-4 pt-1 border-t border-mk-divider flex items-center gap-4">
                    <label className="inline-flex items-center gap-2 text-mk-body font-medium cursor-pointer">
                      <input type="checkbox" checked={shopsOnly} onChange={(e) => { setShopsOnly(e.target.checked); setVisibleLimit(12); }} className="h-3.5 w-3.5 accent-mk-primary" />
                      <span>{BUSINESS_STRINGS[lang].shopsOnlyFilter}</span>
                    </label>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between text-xs text-mk-muted">
                <p className="font-latin tabular-nums">{filteredListings.length} {t.resultsCount}</p>
                {offlineDrafts.length > 0 && canAccessDashboard && (
                  <button type="button" onClick={() => setView('dashboard')} className="text-mk-warn-text font-medium underline cursor-pointer">
                    {offlineDrafts.length} {ui.offlineDraftsCount}
                  </button>
                )}
              </div>

              {loading ? (
                <div className={`grid ${isEmerald ? 'grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'}`}>
                  {[1, 2, 3, 4, 5, 6].map((n) => <SkeletonCard key={n} />)}
                </div>
              ) : filteredListings.length === 0 ? (
                <div className="bg-white rounded-xl border border-mk-border p-12 text-center space-y-3">
                  <p className="text-base font-semibold text-mk-text">{t.noResultsTitle}</p>
                  <p className="text-sm text-mk-muted">{t.noResultsDesc}</p>
                  <button type="button" onClick={resetFilters} className="mt-2 px-5 py-2 rounded-lg bg-mk-primary text-white text-sm font-semibold hover:bg-mk-primary-hover cursor-pointer">
                    {t.resetFilters}
                  </button>
                </div>
              ) : (
                <>
                  <div className={`grid ${isEmerald ? 'grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'}`}>
                    {visibleListings.map((item) => (
                      <ListingCard
                        key={item.id}
                        listing={item}
                        locations={snapshot.locations}
                        lang={lang}
                        t={t}
                        isSaved={savedIds.includes(item.id)}
                        compactMobile={isEmerald}
                        onOpen={openListing}
                        onToggleSave={toggleSave}
                      />
                    ))}
                  </div>
                  {hasMoreListings ? (
                    <div
                      ref={loadMoreSentinelRef}
                      aria-live="polite"
                      className="pt-4 pb-2 flex items-center justify-center gap-2 text-xs text-mk-muted"
                    >
                      <span className="h-4 w-4 rounded-full border-2 border-mk-border-strong border-t-mk-primary animate-spin" aria-hidden="true" />
                      <span>
                        {isAm
                          ? `ተጨማሪ ማስታወቂያዎች በመጫን ላይ... (${visibleListings.length}/${filteredListings.length})`
                          : `Loading more listings... (${visibleListings.length}/${filteredListings.length})`}
                      </span>
                    </div>
                  ) : filteredListings.length > 0 ? (
                    <p className="pt-3 text-center text-xs text-mk-muted font-latin tabular-nums">
                      {isAm
                        ? `ሁሉም ${filteredListings.length} ማስታወቂያዎች ታይተዋል`
                        : `Showing all ${filteredListings.length} listings`}
                    </p>
                  ) : null}
                </>
              )}
            </section>
          </div>
        )}

        {view === 'detail' && selectedListing && (
          <ListingDetail
            listing={selectedListing}
            locations={snapshot.locations}
            related={snapshot.listings.filter((l) => l.id !== selectedListing.id && l.listingType === selectedListing.listingType).slice(0, 3)}
            reviews={snapshot.reviews.filter((r) => r.listingId === selectedListing.id)}
            lang={lang}
            t={t}
            isSaved={savedIds.includes(selectedListing.id)}
            savedIds={savedIds}
            onBack={() => setView('explore')}
            onOpenListing={openListing}
            onEditListing={(lst) => { setEditingListing(lst); setEditingDraft(null); setView('compose'); }}
            onDeleteListing={handleDeleteListing}
            onRenewListing={handleRenewListing}
            onBoostListing={handleBoostListing}
            onToggleSave={toggleSave}
            onSendMessage={handleSendMessage}
            onSubmitReview={handleSubmitReview}
            onReplyReview={handleReplyReview}
            onApplyJob={handleApplyJob}
            onReportListing={handleReportListing}
            onRequestProforma={(sellerId, sellerName, targetType, itemName) =>
              setProformaTarget({ sellerId, sellerName, targetType, initialItemName: itemName })
            }
          />
        )}

        {view === 'compose' && (
          <ListingComposer
            lang={lang}
            t={t}
            locations={snapshot.locations}
            isOffline={isOffline}
            defaultListingType={composerDefaultType}
            initialDraft={editingDraft}
            editingListing={editingListing}
            onPublish={handlePublishListing}
            onSaveDraft={handleSaveDraft}
            onCancel={() => { setComposerDefaultType(undefined); setEditingDraft(null); setEditingListing(null); setView('explore'); }}
          />
        )}

        {view === 'saved' && (
          <div className="space-y-8">
            <h1 className="text-2xl font-bold text-mk-text">{t.navSaved}</h1>
            {savedListings.length === 0 ? (
              <div className="bg-white rounded-xl border border-mk-border p-10 text-center space-y-2">
                <p className="text-sm font-medium text-mk-text">{ui.noSavedTitle}</p>
                <button type="button" onClick={() => setView('explore')} className="text-sm text-mk-primary font-medium hover:underline cursor-pointer">{ui.browseMarket}</button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {savedListings.map((item) => (
                  <ListingCard key={item.id} listing={item} locations={snapshot.locations} lang={lang} t={t} isSaved onOpen={openListing} onToggleSave={toggleSave} />
                ))}
              </div>
            )}

            <section className="bg-white rounded-xl border border-mk-border p-6 space-y-3">
              <h2 className="text-base font-semibold text-mk-text">{ui.savedSearchesTitle}</h2>
              <div className="divide-y divide-mk-divider">
                {snapshot.savedSearches.map((ss) => (
                  <div key={ss.id} className="py-2.5 flex items-center justify-between text-sm">
                    <div>
                      <p className="font-medium text-mk-text">{ss.query}</p>
                      <p className="text-xs text-mk-muted">{localizeListingType(ss.listingType, lang)} · {ss.verifiedOnly ? t.verifiedOnly : ui.allSellers} · {ui.alertsActive}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery(ss.query === 'All listings' || ss.query === ui.allListingsQuery ? '' : ss.query);
                        setActiveType(ss.listingType);
                        setLocationFilter(ss.locationId);
                        setLocationQuery('');
                        setVerifiedOnly(ss.verifiedOnly);
                        setView('explore');
                      }}
                      className="text-xs font-medium text-mk-primary hover:underline cursor-pointer"
                    >
                      {ui.runSearch}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {view === 'messages' && (
          <div className="max-w-3xl space-y-6">
            <h1 className="text-2xl font-bold text-mk-text">{t.navMessages}</h1>
            <div className="bg-white rounded-xl border border-mk-border divide-y divide-mk-border">
              {snapshot.messages.length === 0 ? (
                <p className="p-8 text-sm text-mk-muted text-center">{ui.noInquiriesYet}</p>
              ) : (
                snapshot.messages.map((msg) => (
                  <div key={msg.id} className="p-5 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-mk-muted">
                      <span className="font-semibold text-mk-text">{msg.senderName}</span>
                      <span className="font-latin">{msg.channel.replace('_', ' ')} · {msg.createdAt.slice(0, 16).replace('T', ' ')}</span>
                    </div>
                    <p className="text-xs font-medium text-mk-primary">{msg.listingTitle}</p>
                    <p className="text-sm text-mk-body">{msg.body}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {view === 'directory' && (
          <DirectoryView
            lang={lang}
            initialTab={directoryTab}
            onTabChange={setDirectoryTab}
            listings={snapshot.listings}
            locations={snapshot.locations}
            branches={snapshot.branches}
            onViewSellerListings={(sellerId, sellerName) => {
              resetFilters();
              setSellerFilter({ id: sellerId, name: sellerName });
              setVisibleLimit(12);
              setView('explore');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onRequestProforma={(sellerId, sellerName, targetType) =>
              setProformaTarget({ sellerId, sellerName, targetType })
            }
            onOpenBusinessSignup={() => {
              setActiveRole('merchant');
              setView('plans');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {view === 'plans' && (
          <PlansBilling
            lang={lang}
            plans={snapshot.plans}
            plansEnabled={plansEnabled}
            paymentProofs={snapshot.paymentProofs}
            onSubmitProof={handleSubmitProof}
          />
        )}

        {view === 'dashboard' && (
          canAccessDashboard ? (
            <DashboardHub
              lang={lang}
              syncNowLabel={t.syncNow}
              snapshot={snapshot}
              currentUser={currentUser}
              offlineDrafts={offlineDrafts}
              isOffline={isOffline}
              activeRole={activeRole}
              onChangeRole={setActiveRole}
              onOpenAuth={() => setAuthModalOpen(true)}
              onLogout={handleLogout}
              onOpenListing={openListing}
              onEditListing={(lst) => { setEditingListing(lst); setEditingDraft(null); setView('compose'); }}
              onDeleteListing={handleDeleteListing}
              onRenewListing={handleRenewListing}
              onBoostListing={handleBoostListing}
              onUpdateListingStatus={handleUpdateListingStatus}
              onSyncDrafts={handleSyncDrafts}
              onEditDraft={(d) => { setEditingDraft(d); setEditingListing(null); setView('compose'); }}
              onDeleteDraft={handleDeleteDraft}
              onReviewProof={handleReviewProof}
              onRefundProof={handleRefundProof}
              onReviewVerification={handleReviewVerification}
              onReviewReport={handleReviewReport}
              onReplyTicket={handleReplyTicket}
              onAddLocation={handleAddLocation}
              onAddBranch={handleAddBranch}
              onAddSku={handleAddSku}
              onAdjustStock={handleAdjustStock}
              onUpdateJobApp={handleUpdateJobApp}
              onMarkNotificationsRead={handleMarkNotificationsRead}
              onUpdateNotifPrefs={handleUpdateNotifPrefs}
              onSubmitTicket={handleSubmitTicket}
              onRequestOtp={handleRequestOtp}
              onVerifyOtp={handleVerifyOtp}
              onQuickPost={(type) => {
                setComposerDefaultType(type);
                setEditingDraft(null);
                setEditingListing(null);
                setView('compose');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onTogglePlansEnabled={handleTogglePlansEnabled}
              onCreatePlan={handleCreatePlan}
              onUpdatePlan={handleUpdatePlan}
              onDeletePlan={handleDeletePlan}
              onSaveSocialSettings={handleSaveSocialSettings}
              onQueueSocialPost={handleQueueSocialPost}
              onUpdateSocialStatus={handleUpdateSocialStatus}
              onDeleteSocialPost={handleDeleteSocialPost}
              onSaveBannerSettings={handleSaveBannerSettings}
              onUploadBannerImage={handleUploadBannerImage}
              onQuoteProforma={handleQuoteProforma}
              onRespondProforma={handleRespondProforma}
            />
          ) : (
            <div className="max-w-lg mx-auto my-10 bg-white rounded-2xl border border-mk-border p-8 text-center space-y-4">
              <div className="mx-auto h-12 w-12 rounded-full bg-mk-primary-soft flex items-center justify-center text-mk-primary">
                <Lock className="h-6 w-6" aria-hidden="true" />
              </div>
              <h1 className="text-xl font-bold text-mk-text">
                {isAm ? 'ዳሽቦርድ ለንግድ እና አስተዳዳሪዎች ብቻ ነው' : 'Dashboard is for Business & Staff Roles'}
              </h1>
              <p className="text-sm text-mk-muted leading-relaxed">
                {isAm
                  ? 'ዳሽቦርድ ለተመልካች እና ለገዢ አይታይም። ሻጭ፣ አከራይ፣ አገልግሎት ሰጪ፣ መርቸንት፣ ድርጅት፣ ቀጣሪ ወይም መፅሃፍ ሻጭ ሆነው ከገቡ የራስዎን ዳሽቦርድ ያያሉ።'
                  : 'The dashboard is hidden from viewers and buyers. Sign in as a Seller, Property Owner, Service Provider, Merchant, Enterprise, Employer, or Bookseller to access your role-specific workspace.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setView('explore')}
                  className="px-4 py-2 rounded-lg border border-mk-border-strong text-sm font-semibold text-mk-text hover:border-mk-primary cursor-pointer"
                >
                  {isAm ? 'ወደ ገበያ ተመለስ' : 'Back to Marketplace'}
                </button>
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="px-4 py-2 rounded-lg bg-mk-primary text-white text-sm font-semibold hover:bg-mk-primary-hover cursor-pointer"
                >
                  {isAm ? 'በሚናዎ ይግቡ / ይመዝገቡ' : 'Sign In / Create Account'}
                </button>
              </div>
            </div>
          )
        )}
      </main>

      <footer className="hidden md:block border-t border-mk-border bg-white">
        <div className="max-w-7xl mx-auto px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-mk-muted">
          <p>{t.footerDisclaimer}</p>
          <div className="flex items-center gap-5">
            <PWAInstallButton lang={lang} />
            <button type="button" onClick={() => setInfoModal('policies')} className="hover:text-mk-primary cursor-pointer">{t.policies}</button>
          </div>
        </div>
      </footer>

      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-[60px] bg-white/95 backdrop-blur-md border-t border-mk-border grid grid-cols-5 items-center" aria-label="Mobile navigation">
        <button type="button" onClick={() => setView('explore')} className={`flex flex-col items-center justify-center h-full text-[10px] font-medium cursor-pointer ${view === 'explore' || view === 'detail' ? 'text-mk-primary' : 'text-mk-muted'}`}>
          <Home className="h-5 w-5" strokeWidth={1.8} />
          <span className="mt-0.5 truncate">{t.navExplore}</span>
        </button>
        <button type="button" onClick={() => setView('saved')} className={`flex flex-col items-center justify-center h-full text-[10px] font-medium cursor-pointer ${view === 'saved' ? 'text-mk-primary' : 'text-mk-muted'}`}>
          <Heart className="h-5 w-5" strokeWidth={1.8} />
          <span className="mt-0.5 truncate">{t.navSaved}</span>
        </button>
        <div className="flex items-center justify-center">
          <button type="button" onClick={() => { setComposerDefaultType(undefined); setEditingDraft(null); setEditingListing(null); setView('compose'); }} aria-label={t.postListing} className="h-11 w-11 -mt-3 rounded-full bg-mk-accent text-mk-text flex items-center justify-center shadow-sm hover:bg-mk-accent-hover cursor-pointer">
            <Plus className="h-6 w-6" strokeWidth={2.2} />
          </button>
        </div>
        <button type="button" onClick={() => setView('messages')} className={`flex flex-col items-center justify-center h-full text-[10px] font-medium cursor-pointer ${view === 'messages' ? 'text-mk-primary' : 'text-mk-muted'}`}>
          <MessageSquare className="h-5 w-5" strokeWidth={1.8} />
          <span className="mt-0.5 truncate">{t.navMessages}</span>
        </button>
        {canAccessDashboard ? (
          <button type="button" onClick={() => setView('dashboard')} className={`flex flex-col items-center justify-center h-full text-[10px] font-medium cursor-pointer ${view === 'dashboard' || view === 'plans' ? 'text-mk-primary' : 'text-mk-muted'}`}>
            <LayoutDashboard className="h-5 w-5" strokeWidth={1.8} />
            <span className="mt-0.5 truncate">{t.navDashboard}</span>
          </button>
        ) : currentUser ? (
          <button type="button" onClick={() => setView('directory')} className={`flex flex-col items-center justify-center h-full text-[10px] font-medium cursor-pointer ${view === 'directory' ? 'text-mk-primary' : 'text-mk-muted'}`}>
            <Store className="h-5 w-5" strokeWidth={1.8} />
            <span className="mt-0.5 truncate">{cs.directoryNavLabel}</span>
          </button>
        ) : (
          <button type="button" onClick={() => setAuthModalOpen(true)} className="flex flex-col items-center justify-center h-full text-[10px] font-medium cursor-pointer text-mk-muted">
            <LogIn className="h-5 w-5" strokeWidth={1.8} />
            <span className="mt-0.5 truncate">{isAm ? 'ግባ' : 'Sign In'}</span>
          </button>
        )}
      </nav>

      {liveAlert && (
        <div
          role="status"
          className="fixed top-[72px] right-3 left-3 sm:left-auto sm:right-5 sm:w-[340px] z-50 rounded-xl bg-white border border-mk-primary/40 shadow-xl p-3.5 flex items-start gap-3"
        >
          <div className="h-8 w-8 rounded-full bg-mk-primary-soft text-mk-primary flex items-center justify-center shrink-0">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-[11px] font-bold text-mk-primary">
              {isAm ? 'አዲስ ማስታወቂያ ወጣ!' : 'New listing posted!'}
            </p>
            <p className="text-xs font-semibold text-mk-text line-clamp-1">{liveAlert.title}</p>
            <p className="text-[11px] text-mk-muted line-clamp-1">{liveAlert.body}</p>
            <div className="flex items-center gap-3 pt-1">
              {liveAlert.listingId && (
                <button
                  type="button"
                  onClick={() => {
                    handleOpenListingById(liveAlert.listingId!);
                    setLiveAlert(null);
                  }}
                  className="text-[11px] font-bold text-mk-primary hover:underline cursor-pointer"
                >
                  {isAm ? 'አሁን እይ →' : 'View now →'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setLiveAlert(null)}
                className="text-[11px] text-mk-muted hover:text-mk-text cursor-pointer"
              >
                {isAm ? 'ዝጋ' : 'Dismiss'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div role="status" className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-lg bg-mk-text text-white px-4 py-2 text-xs font-medium shadow-md whitespace-nowrap">
          {toast}
        </div>
      )}

      <InfoModal lang={lang} mode={infoModal} onClose={() => setInfoModal(null)} />
      <CategoryBrowserModal
        open={showCategoryBrowser}
        lang={lang}
        activeType={activeType}
        activeSubcategory={subcategoryFilter}
        listings={snapshot.listings}
        onClose={() => setShowCategoryBrowser(false)}
        onSelect={(nextType, nextSub) => {
          setActiveType(nextType);
          setSubcategoryFilter(nextSub);
          setVisibleLimit(12);
          document.getElementById('marketplace-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
      />
      {proformaTarget && (
        <ProformaModal
          lang={lang}
          target={proformaTarget}
          currentUser={currentUser}
          onClose={() => setProformaTarget(null)}
          onSubmit={handleCreateProforma}
        />
      )}
      <AuthModal
        lang={lang}
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={(user, token) => {
          setCurrentUser(user);
          setCsrfToken(token);
          setActiveRole(user.role);
          if (user.role === 'buyer' && view === 'dashboard') {
            setView('explore');
          }
          refreshBootstrap();
          refreshPublicAlerts();
          showToast(`${ui.welcomePrefix} ${user.name}`);
        }}
      />
    </div>
  );
}
