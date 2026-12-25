import { useState } from 'react';
import {
  BookOpen,
  Briefcase,
  Building2,
  Camera,
  Car,
  Coffee,
  GraduationCap,
  HardHat,
  HeartPulse,
  Home,
  Landmark,
  Laptop,
  Package,
  Scale,
  ShieldCheck,
  ShoppingBag,
  Snowflake,
  Sparkles,
  TrendingUp,
  Truck,
  Utensils,
  Warehouse,
  Wrench,
  Zap,
} from 'lucide-react';
import type { LanguageCode, ListingType } from '../types';
import { UI_STRINGS } from '../i18n/uiStrings';
import { SERVICE_STRINGS } from '../i18n/serviceStrings';
import { CATALOG_STRINGS } from '../i18n/catalogStrings';
import { MARKET_CATEGORIES } from '../data/seed';

const SUBCATEGORY_FALLBACK_MAP = new Map<string, { labelAm: string; labelEn: string }>(
  MARKET_CATEGORIES.flatMap((c) => c.subcategories.map((s) => [s.id, { labelAm: s.labelAm, labelEn: s.labelEn }]))
);

interface ListingVisualProps {
  src?: string;
  alt: string;
  listingCode: string;
  listingType: ListingType;
  subcategoryId?: string;
  subcategoryLabel?: string;
  lang?: LanguageCode;
  aspectClass?: string;
  showWatermark?: boolean;
}

const TYPE_META: Record<
  ListingType,
  { bg: string; fg: string; key: 'visSales' | 'visRentals' | 'visServices' | 'visJobs' | 'visLogistics' | 'books'; Icon: typeof Package }
> = {
  sales: { bg: 'bg-mk-primary-soft', fg: 'text-mk-primary', key: 'visSales', Icon: Package },
  rentals: { bg: 'bg-[#FEF7E6]', fg: 'text-[#B45309]', key: 'visRentals', Icon: Building2 },
  services: { bg: 'bg-[#F5F0EB]', fg: 'text-[#8A4A1C]', key: 'visServices', Icon: Wrench },
  jobs: { bg: 'bg-[#EAF3EE]', fg: 'text-mk-secondary', key: 'visJobs', Icon: Briefcase },
  logistics: { bg: 'bg-[#EBF3EE]', fg: 'text-mk-secondary', key: 'visLogistics', Icon: Truck },
  books: { bg: 'bg-[#FAF3E8]', fg: 'text-[#8B4513]', key: 'books', Icon: BookOpen },
};

const SERVICE_SUB_META: Record<string, { bg: string; iconBg: string; fg: string; Icon: typeof Wrench }> = {
  'sub-auto-care': { bg: 'bg-[#FFF3EB]', iconBg: 'bg-white/90', fg: 'text-[#C2410C]', Icon: Car },
  'sub-events': { bg: 'bg-[#FEF7E6]', iconBg: 'bg-white/90', fg: 'text-[#B45309]', Icon: Camera },
  'sub-home-care': { bg: 'bg-[#ECF6F1]', iconBg: 'bg-white/90', fg: 'text-[#1B5E3F]', Icon: Sparkles },
  'sub-construction': { bg: 'bg-[#EFF3F8]', iconBg: 'bg-white/90', fg: 'text-[#1E40AF]', Icon: ShieldCheck },
  'sub-legal-finance': { bg: 'bg-[#F5F0EB]', iconBg: 'bg-white/90', fg: 'text-[#7C4A21]', Icon: Scale },
  'sub-tech-repair': { bg: 'bg-[#FDF4E7]', iconBg: 'bg-white/90', fg: 'text-[#9A3412]', Icon: Zap },
  'sub-beauty-health': { bg: 'bg-[#FDF0F3]', iconBg: 'bg-white/90', fg: 'text-[#9F1239]', Icon: Sparkles },
  'sub-design': { bg: 'bg-[#EEF2FF]', iconBg: 'bg-white/90', fg: 'text-[#3730A3]', Icon: Laptop },
  'sub-tutoring': { bg: 'bg-[#EAF3EE]', iconBg: 'bg-white/90', fg: 'text-[#166534]', Icon: GraduationCap },
  'sub-book-literature': { bg: 'bg-[#FDF3EB]', iconBg: 'bg-white/90', fg: 'text-[#9A3412]', Icon: BookOpen },
  'sub-book-academic': { bg: 'bg-[#EEF2FF]', iconBg: 'bg-white/90', fg: 'text-[#1E40AF]', Icon: GraduationCap },
  'sub-book-history': { bg: 'bg-[#F6EFE6]', iconBg: 'bg-white/90', fg: 'text-[#7C4A21]', Icon: Landmark },
  'sub-book-religious': { bg: 'bg-[#F5F0FA]', iconBg: 'bg-white/90', fg: 'text-[#6B21A8]', Icon: BookOpen },
  'sub-book-children': { bg: 'bg-[#FEF7E6]', iconBg: 'bg-white/90', fg: 'text-[#B45309]', Icon: Sparkles },
  'sub-book-business': { bg: 'bg-[#ECF6F1]', iconBg: 'bg-white/90', fg: 'text-[#1B5E3F]', Icon: TrendingUp },
  'sub-book-dictionary': { bg: 'bg-[#EFF6FF]', iconBg: 'bg-white/90', fg: 'text-[#0369A1]', Icon: BookOpen },
  // Sales
  'sub-computers': { bg: 'bg-[#EEF2FF]', iconBg: 'bg-white/90', fg: 'text-[#3730A3]', Icon: Laptop },
  'sub-realestate-sale': { bg: 'bg-[#FEF7E6]', iconBg: 'bg-white/90', fg: 'text-[#B45309]', Icon: Home },
  'sub-building-materials': { bg: 'bg-[#F1F5F9]', iconBg: 'bg-white/90', fg: 'text-[#334155]', Icon: HardHat },
  'sub-agro-food': { bg: 'bg-[#ECFDF5]', iconBg: 'bg-white/90', fg: 'text-[#047857]', Icon: Coffee },
  'sub-health-beauty-goods': { bg: 'bg-[#FDF0F3]', iconBg: 'bg-white/90', fg: 'text-[#9F1239]', Icon: Sparkles },
  'sub-sports-kids': { bg: 'bg-[#FFF7ED]', iconBg: 'bg-white/90', fg: 'text-[#C2410C]', Icon: ShoppingBag },
  // Rentals
  'sub-villa-compound': { bg: 'bg-[#FEF7E6]', iconBg: 'bg-white/90', fg: 'text-[#92400E]', Icon: Home },
  'sub-furnished-short': { bg: 'bg-[#FFF1EB]', iconBg: 'bg-white/90', fg: 'text-[#C2410C]', Icon: Sparkles },
  'sub-warehouse-land': { bg: 'bg-[#F1F5F9]', iconBg: 'bg-white/90', fg: 'text-[#334155]', Icon: Warehouse },
  'sub-equipment-rent': { bg: 'bg-[#EFF3F8]', iconBg: 'bg-white/90', fg: 'text-[#1E40AF]', Icon: Wrench },
  // Jobs
  'sub-health-jobs': { bg: 'bg-[#FDF0F3]', iconBg: 'bg-white/90', fg: 'text-[#9F1239]', Icon: HeartPulse },
  'sub-education-jobs': { bg: 'bg-[#EAF3EE]', iconBg: 'bg-white/90', fg: 'text-[#166534]', Icon: GraduationCap },
  'sub-hospitality-jobs': { bg: 'bg-[#FEF7E6]', iconBg: 'bg-white/90', fg: 'text-[#B45309]', Icon: Utensils },
  'sub-construction-jobs': { bg: 'bg-[#F1F5F9]', iconBg: 'bg-white/90', fg: 'text-[#334155]', Icon: HardHat },
  'sub-ngo-admin': { bg: 'bg-[#EEF2FF]', iconBg: 'bg-white/90', fg: 'text-[#3730A3]', Icon: Briefcase },
  // Logistics
  'sub-city-delivery': { bg: 'bg-[#FFF1EB]', iconBg: 'bg-white/90', fg: 'text-[#C2410C]', Icon: Zap },
  'sub-construction-haul': { bg: 'bg-[#F1F5F9]', iconBg: 'bg-white/90', fg: 'text-[#334155]', Icon: Truck },
  'sub-cold-chain': { bg: 'bg-[#EFF6FF]', iconBg: 'bg-white/90', fg: 'text-[#0369A1]', Icon: Snowflake },
  'sub-import-customs': { bg: 'bg-[#ECF6F1]', iconBg: 'bg-white/90', fg: 'text-[#1B5E3F]', Icon: Landmark },
};

export function ListingVisual({
  src,
  alt,
  listingCode,
  listingType,
  subcategoryId,
  subcategoryLabel,
  lang = 'am',
  aspectClass = 'aspect-[4/3]',
  showWatermark = true,
}: ListingVisualProps) {
  const [failed, setFailed] = useState(false);
  const ui = UI_STRINGS[lang];
  const cs = CATALOG_STRINGS[lang];
  const meta = TYPE_META[listingType] ?? TYPE_META.sales;
  const subMeta = subcategoryId ? SERVICE_SUB_META[subcategoryId] : undefined;
  const Icon = subMeta?.Icon ?? meta.Icon;
  const subFallback = subcategoryId ? SUBCATEGORY_FALLBACK_MAP.get(subcategoryId) : undefined;
  const label =
    subcategoryId && SERVICE_STRINGS[lang].subcategories[subcategoryId]
      ? SERVICE_STRINGS[lang].subcategories[subcategoryId]
      : listingType === 'books' && subcategoryId && cs.bookSubcategories[subcategoryId]
        ? cs.bookSubcategories[subcategoryId]
        : subcategoryLabel?.trim()
          ? subcategoryLabel.trim()
          : subFallback
            ? (lang === 'am' || lang === 'ti' ? subFallback.labelAm : subFallback.labelEn)
            : meta.key === 'books'
              ? cs.visBooks
              : ui[meta.key];

  if (!src || failed) {
    return (
      <div
        className={`relative ${aspectClass} w-full overflow-hidden rounded-lg ${subMeta?.bg ?? meta.bg} flex flex-col items-center justify-center p-5 text-center`}
      >
        <div className={`h-14 w-14 rounded-2xl ${subMeta?.iconBg ?? 'bg-white/75'} shadow-sm flex items-center justify-center mb-3`}>
          <Icon className={`h-7 w-7 ${subMeta?.fg ?? meta.fg}`} strokeWidth={1.8} aria-hidden="true" />
        </div>
        <p className={`text-xs sm:text-sm font-semibold leading-snug max-w-[90%] ${subMeta?.fg ?? meta.fg}`}>{label}</p>
        <p className="mt-1 text-[11px] text-mk-muted font-latin tabular-nums">
          MARAKI · {listingCode}
        </p>
      </div>
    );
  }

  return (
    <div className={`relative ${aspectClass} w-full overflow-hidden rounded-lg bg-mk-skeleton`}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
      />
      {showWatermark && (
        <span
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-2 right-2 rounded bg-mk-text/50 px-2 py-0.5 text-[10px] font-medium tracking-wide text-white/90 font-latin tabular-nums"
        >
          MARAKI · {listingCode}
        </span>
      )}
    </div>
  );
}
