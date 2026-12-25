import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Briefcase,
  Building2,
  Check,
  ChevronRight,
  LayoutGrid,
  Search,
  Tag,
  Truck,
  Wrench,
  X,
} from 'lucide-react';
import type { LanguageCode, ListingItem, ListingType } from '../types';
import { MARKET_CATEGORIES } from '../data/seed';
import { localizeSubcategoryLabel } from '../i18n/serviceStrings';
import { localizeBookSubcategory } from '../i18n/catalogStrings';

interface CategoryBrowserCopy {
  buttonLabel: string;
  title: string;
  subtitle: string;
  searchPlaceholder: string;
  allCategories: string;
  viewAllInCategory: string;
  subcategoriesCount: string;
  listingsCount: string;
  noResults: string;
  clearSearch: string;
  close: string;
  catLabels: Record<ListingType, string>;
}

export const CATEGORY_BROWSER_COPY: Record<LanguageCode, CategoryBrowserCopy> = {
  am: {
    buttonLabel: 'ምድቦች',
    title: 'ምድብ እና ንዑስ ምድብ',
    subtitle: 'ሁሉንም ምድቦች እና ንዑስ ምድቦች በአንድ ቦታ ይምረጡ ወይም ይፈልጉ',
    searchPlaceholder: 'ምድብ ወይም ንዑስ ምድብ ይፈልጉ...',
    allCategories: 'ሁሉም ምድቦች',
    viewAllInCategory: 'ሁሉንም እይ',
    subcategoriesCount: 'ንዑስ ምድቦች',
    listingsCount: 'ማስታወቂያ',
    noResults: 'ምንም ተዛማጅ ምድብ ወይም ንዑስ ምድብ አልተገኘም።',
    clearSearch: 'ፍለጋ አጽዳ',
    close: 'ዝጋ',
    catLabels: {
      sales: 'ሽያጭ',
      books: 'መፅሃፍት',
      rentals: 'ኪራይ',
      services: 'አገልግሎቶች',
      jobs: 'ስራዎች',
      logistics: 'ጭነት እና ትራንስፖርት',
    },
  },
  en: {
    buttonLabel: 'Categories',
    title: 'Categories & Subcategories',
    subtitle: 'Browse or search every category and subcategory in one place',
    searchPlaceholder: 'Search category or subcategory...',
    allCategories: 'All Categories',
    viewAllInCategory: 'View all',
    subcategoriesCount: 'subcategories',
    listingsCount: 'listings',
    noResults: 'No matching category or subcategory found.',
    clearSearch: 'Clear search',
    close: 'Close',
    catLabels: {
      sales: 'Sales',
      books: 'Books',
      rentals: 'Rentals',
      services: 'Services',
      jobs: 'Jobs',
      logistics: 'Logistics',
    },
  },
  om: {
    buttonLabel: 'Gosaalee',
    title: 'Gosa fi Gosa Xiqqaa',
    subtitle: 'Gosaalee fi gosaalee xixiqqaa hunda bakka tokkotti filadhaa ykn barbaadaa',
    searchPlaceholder: 'Gosa ykn gosa xiqqaa barbaadi...',
    allCategories: 'Gosaalee Hunda',
    viewAllInCategory: 'Hunda ilaali',
    subcategoriesCount: 'gosa xiqqaa',
    listingsCount: 'beeksisa',
    noResults: 'Gosti ykn gosti xiqqaan walsimu hin argamne.',
    clearSearch: 'Barbaacha haqi',
    close: 'Cufi',
    catLabels: {
      sales: 'Gurgurtaa',
      books: 'Kitaabota',
      rentals: 'Kiraa',
      services: 'Tajaajila',
      jobs: 'Hojii',
      logistics: 'Geejjibaa',
    },
  },
  ti: {
    buttonLabel: 'ምድባት',
    title: 'ምድብን ንኡስ ምድብን',
    subtitle: 'ኩሎም ምድባትን ንኡሳን ምድባትን ኣብ ሓደ ቦታ ምረጹ ወይ ድለዩ',
    searchPlaceholder: 'ምድብ ወይ ንኡስ ምድብ ድለ...',
    allCategories: 'ኩሎም ምድባት',
    viewAllInCategory: 'ኩሉ ርአ',
    subcategoriesCount: 'ንኡሳን ምድባት',
    listingsCount: 'ምልክታ',
    noResults: 'ዝሰማማዕ ምድብ ወይ ንኡስ ምድብ ኣይተረኽበን።',
    clearSearch: 'ድለያ ኣጽር',
    close: 'ዕጸው',
    catLabels: {
      sales: 'ሽያጥ',
      books: 'መጻሕፍቲ',
      rentals: 'ክራይ',
      services: 'ኣገልግሎት',
      jobs: 'ስራሕ',
      logistics: 'ጽዕነትን ትራንስፖርትን',
    },
  },
  so: {
    buttonLabel: 'Qaybaha',
    title: 'Qaybaha & Qayb-hoosaadyada',
    subtitle: 'Hal meel ka dooro ama ka raadi dhammaan qaybaha iyo qayb-hoosaadyada',
    searchPlaceholder: 'Raadi qayb ama qayb-hoosaad...',
    allCategories: 'Dhammaan Qaybaha',
    viewAllInCategory: 'Arag dhammaan',
    subcategoriesCount: 'qayb-hoosaad',
    listingsCount: 'xayeysiis',
    noResults: 'Wax qayb ama qayb-hoosaad ah oo ku habboon lama helin.',
    clearSearch: 'Nadiifi raadinta',
    close: 'Xidh',
    catLabels: {
      sales: 'Iib',
      books: 'Buugaag',
      rentals: 'Kiro',
      services: 'Adeegyo',
      jobs: 'Shaqooyin',
      logistics: 'Xamuul',
    },
  },
};

const ORDERED_TYPES: ListingType[] = ['sales', 'books', 'rentals', 'services', 'jobs', 'logistics'];

const TYPE_META: Record<ListingType, { Icon: typeof Tag; iconColor: string; bgColor: string }> = {
  sales: { Icon: Tag, iconColor: 'text-mk-secondary', bgColor: 'bg-[#E9F5EE]' },
  books: { Icon: BookOpen, iconColor: 'text-[#8B4513]', bgColor: 'bg-[#FAF3E8]' },
  rentals: { Icon: Building2, iconColor: 'text-[#B45309]', bgColor: 'bg-[#FEF7E6]' },
  services: { Icon: Wrench, iconColor: 'text-[#52635B]', bgColor: 'bg-[#EFF3F1]' },
  jobs: { Icon: Briefcase, iconColor: 'text-[#14231C]', bgColor: 'bg-[#E8ECEA]' },
  logistics: { Icon: Truck, iconColor: 'text-[#D9480F]', bgColor: 'bg-[#FFF1E8]' },
};

interface Props {
  open: boolean;
  lang: LanguageCode;
  activeType: ListingType | 'all';
  activeSubcategory: string;
  listings: ListingItem[];
  onClose: () => void;
  onSelect: (type: ListingType | 'all', subcategoryId: string) => void;
}

export function CategoryBrowserModal({
  open,
  lang,
  activeType,
  activeSubcategory,
  listings,
  onClose,
  onSelect,
}: Props) {
  const copy = CATEGORY_BROWSER_COPY[lang];
  const [selectedType, setSelectedType] = useState<ListingType>(
    activeType !== 'all' ? activeType : 'sales'
  );
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setSelectedType(activeType !== 'all' ? activeType : 'sales');
    setQuery('');
    const timer = window.setTimeout(() => {
      searchRef.current?.focus();
    }, 40);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, activeType, onClose]);

  const orderedCategories = useMemo(() => {
    return ORDERED_TYPES.map((lt) => {
      const found = MARKET_CATEGORIES.find((c) => c.listingType === lt);
      return found ?? { id: `cat-${lt}`, listingType: lt, labelKey: lt, subcategories: [] };
    });
  }, []);

  const counts = useMemo(() => {
    const byType = new Map<ListingType, number>();
    const bySub = new Map<string, number>();
    let total = 0;
    for (const item of listings) {
      if (item.status !== 'active') continue;
      total += 1;
      byType.set(item.listingType, (byType.get(item.listingType) ?? 0) + 1);
      if (item.subcategoryId) {
        const key = `${item.listingType}:${item.subcategoryId}`;
        bySub.set(key, (bySub.get(key) ?? 0) + 1);
      }
    }
    return { total, byType, bySub };
  }, [listings]);

  const totalSubcategories = useMemo(
    () => orderedCategories.reduce((acc, c) => acc + c.subcategories.length, 0),
    [orderedCategories]
  );

  const getSubLabel = (lt: ListingType, sub: { id: string; labelEn: string; labelAm: string }) =>
    lt === 'books' ? localizeBookSubcategory(sub, lang) : localizeSubcategoryLabel(sub, lang);

  const trimmedQuery = query.trim().toLowerCase();

  const searchGroups = useMemo(() => {
    if (!trimmedQuery) return [];
    return orderedCategories
      .map((cat) => {
        const catLabel = copy.catLabels[cat.listingType];
        const catMatches =
          catLabel.toLowerCase().includes(trimmedQuery) ||
          cat.listingType.toLowerCase().includes(trimmedQuery);
        const matchedSubs = cat.subcategories.filter((sub) => {
          if (catMatches) return true;
          const localized = getSubLabel(cat.listingType, sub).toLowerCase();
          return (
            localized.includes(trimmedQuery) ||
            sub.labelAm.toLowerCase().includes(trimmedQuery) ||
            sub.labelEn.toLowerCase().includes(trimmedQuery)
          );
        });
        return { cat, catLabel, matchedSubs };
      })
      .filter((g) => g.matchedSubs.length > 0);
  }, [trimmedQuery, orderedCategories, copy.catLabels, lang]);

  const currentCategory = useMemo(
    () => orderedCategories.find((c) => c.listingType === selectedType) ?? orderedCategories[0],
    [orderedCategories, selectedType]
  );

  if (!open) return null;

  const CurrentIcon = TYPE_META[currentCategory.listingType].Icon;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={copy.title}
    >
      <div
        className="fixed inset-0 bg-[#14231C]/45 backdrop-blur-[2px]"
        aria-hidden="true"
        onClick={onClose}
      />

      <div className="relative z-10 w-full sm:max-w-4xl bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-mk-border flex flex-col max-h-[88vh] sm:max-h-[82vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-mk-border shrink-0 bg-mk-bg/50">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="h-9 w-9 rounded-xl bg-mk-primary-soft text-mk-primary flex items-center justify-center shrink-0">
              <LayoutGrid className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-mk-text truncate">{copy.title}</h2>
              <p className="text-[11px] sm:text-xs text-mk-muted truncate">
                {copy.subtitle} ({totalSubcategories} {copy.subcategoriesCount})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.close}
            className="h-9 w-9 rounded-xl inline-flex items-center justify-center text-mk-muted hover:text-mk-text hover:bg-mk-border/40 transition-colors cursor-pointer shrink-0"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Search bar */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-mk-border shrink-0 bg-white">
          <div className="relative">
            <Search
              className="h-4 w-4 text-mk-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              ref={searchRef}
              type="text"
              role="searchbox"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={copy.searchPlaceholder}
              aria-label={copy.searchPlaceholder}
              className="w-full min-h-[40px] pl-9 pr-9 rounded-xl border border-mk-border-strong bg-mk-bg/40 text-xs sm:text-sm text-mk-text placeholder:text-mk-muted focus:outline-none focus:ring-2 focus:ring-mk-primary focus:border-mk-primary"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={copy.clearSearch}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 h-6 w-6 rounded-md inline-flex items-center justify-center text-mk-muted hover:text-mk-text cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Body */}
        {trimmedQuery ? (
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
            {searchGroups.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <p className="text-sm text-mk-muted">{copy.noResults}</p>
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="px-4 py-2 rounded-xl border border-mk-border-strong text-xs font-semibold text-mk-text hover:border-mk-primary cursor-pointer"
                >
                  {copy.clearSearch}
                </button>
              </div>
            ) : (
              searchGroups.map(({ cat, catLabel, matchedSubs }) => {
                const { Icon, iconColor, bgColor } = TYPE_META[cat.listingType];
                return (
                  <div key={cat.id} className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onSelect(cat.listingType, 'all');
                          onClose();
                        }}
                        className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-mk-text hover:text-mk-primary cursor-pointer"
                      >
                        <span className={`h-7 w-7 rounded-lg ${bgColor} inline-flex items-center justify-center`}>
                          <Icon className={`h-4 w-4 ${iconColor}`} aria-hidden="true" />
                        </span>
                        <span>{catLabel}</span>
                        <span className="text-[11px] font-medium text-mk-muted tabular-nums">
                          ({matchedSubs.length})
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSelect(cat.listingType, 'all');
                          onClose();
                        }}
                        className="text-[11px] font-semibold text-mk-primary hover:underline cursor-pointer"
                      >
                        {copy.viewAllInCategory}
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {matchedSubs.map((sub) => {
                        const isSelected =
                          activeType === cat.listingType && activeSubcategory === sub.id;
                        const subCount = counts.bySub.get(`${cat.listingType}:${sub.id}`) ?? 0;
                        return (
                          <button
                            key={`${cat.listingType}-${sub.id}`}
                            type="button"
                            onClick={() => {
                              onSelect(cat.listingType, sub.id);
                              onClose();
                            }}
                            className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left text-xs transition-colors cursor-pointer min-h-[42px] ${
                              isSelected
                                ? 'bg-mk-primary border-mk-primary text-white font-semibold'
                                : 'bg-white border-mk-border hover:border-mk-primary hover:bg-mk-primary-soft/30 text-mk-text'
                            }`}
                          >
                            <span className="truncate">{getSubLabel(cat.listingType, sub)}</span>
                            <span
                              className={`text-[11px] tabular-nums shrink-0 ${
                                isSelected ? 'text-white/90' : 'text-mk-muted'
                              }`}
                            >
                              {isSelected ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : subCount || ''}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          <div className="flex-1 flex flex-col sm:flex-row min-h-0 overflow-hidden">
            {/* Categories rail (horizontal on mobile, vertical sidebar on desktop) */}
            <div className="flex sm:flex-col gap-1.5 sm:gap-1 p-3 sm:p-3 overflow-x-auto sm:overflow-y-auto no-scrollbar sm:w-60 lg:w-64 shrink-0 border-b sm:border-b-0 sm:border-r border-mk-border bg-mk-bg/35">
              <button
                type="button"
                onClick={() => {
                  onSelect('all', 'all');
                  onClose();
                }}
                className={`flex items-center justify-between gap-2 px-3 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                  activeType === 'all' && activeSubcategory === 'all'
                    ? 'bg-mk-primary-soft/80 border-mk-primary/40 text-mk-primary'
                    : 'bg-white sm:bg-transparent border-mk-border sm:border-transparent text-mk-text hover:bg-white'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <LayoutGrid className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{copy.allCategories}</span>
                </span>
                <span className="text-[11px] tabular-nums opacity-75">{counts.total}</span>
              </button>

              {orderedCategories.map((cat) => {
                const { Icon, iconColor, bgColor } = TYPE_META[cat.listingType];
                const isFocused = currentCategory.listingType === cat.listingType;
                const typeCount = counts.byType.get(cat.listingType) ?? 0;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedType(cat.listingType)}
                    className={`flex items-center justify-between gap-2 px-3 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                      isFocused
                        ? 'bg-white border-mk-primary text-mk-primary shadow-sm'
                        : 'bg-white sm:bg-transparent border-mk-border sm:border-transparent text-mk-text hover:bg-white'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <span
                        className={`h-6 w-6 sm:h-7 sm:w-7 rounded-lg ${bgColor} inline-flex items-center justify-center shrink-0`}
                      >
                        <Icon className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${iconColor}`} aria-hidden="true" />
                      </span>
                      <span className="truncate">{copy.catLabels[cat.listingType]}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-mk-muted tabular-nums shrink-0">
                      <span>{typeCount}</span>
                      <ChevronRight className="hidden sm:block h-3.5 w-3.5 opacity-60" aria-hidden="true" />
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Subcategories panel */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-mk-border">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`h-9 w-9 rounded-xl ${TYPE_META[currentCategory.listingType].bgColor} inline-flex items-center justify-center shrink-0`}
                  >
                    <CurrentIcon
                      className={`h-5 w-5 ${TYPE_META[currentCategory.listingType].iconColor}`}
                      aria-hidden="true"
                    />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-bold text-mk-text truncate">
                      {copy.catLabels[currentCategory.listingType]}
                    </h3>
                    <p className="text-[11px] text-mk-muted tabular-nums">
                      {currentCategory.subcategories.length} {copy.subcategoriesCount} ·{' '}
                      {counts.byType.get(currentCategory.listingType) ?? 0} {copy.listingsCount}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onSelect(currentCategory.listingType, 'all');
                    onClose();
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-mk-primary hover:bg-mk-primary-hover text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>
                    {copy.viewAllInCategory} ({counts.byType.get(currentCategory.listingType) ?? 0})
                  </span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {currentCategory.subcategories.map((sub) => {
                  const isSelected =
                    activeType === currentCategory.listingType && activeSubcategory === sub.id;
                  const subCount = counts.bySub.get(`${currentCategory.listingType}:${sub.id}`) ?? 0;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => {
                        onSelect(currentCategory.listingType, sub.id);
                        onClose();
                      }}
                      className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left text-xs transition-colors cursor-pointer min-h-[42px] ${
                        isSelected
                          ? 'bg-mk-primary border-mk-primary text-white font-semibold'
                          : 'bg-white border-mk-border hover:border-mk-primary hover:bg-mk-primary-soft/30 text-mk-text'
                      }`}
                    >
                      <span className="truncate">{getSubLabel(currentCategory.listingType, sub)}</span>
                      <span
                        className={`text-[11px] tabular-nums shrink-0 ${
                          isSelected ? 'text-white/90' : 'text-mk-muted'
                        }`}
                      >
                        {isSelected ? (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : subCount > 0 ? (
                          subCount
                        ) : (
                          ''
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
