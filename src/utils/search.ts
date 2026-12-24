import type { ListingItem, ListingType, LocationNode } from '../types.ts';

export const CUSTOM_LOCATION_ID = 'loc-custom';
export const CUSTOM_SUBCATEGORY_ID = 'sub-custom';

/**
 * Normalizes Ethiopic (Amharic/Tigrigna) homophones and Latin diacritics/casing
 * so keyword search works reliably across Amharic, English, Afaan Oromo, Tigrigna, and Somali.
 */
const ETHIOPIC_HOMOPHONE_MAP: Record<string, string> = {
  // ሐ/ኀ -> ሀ series
  ሐ: 'ሀ', ሑ: 'ሁ', ሒ: 'ሂ', ሓ: 'ሃ', ሔ: 'ሄ', ሕ: 'ህ', ሖ: 'ሆ',
  ኀ: 'ሀ', ኁ: 'ሁ', ኂ: 'ሂ', ኃ: 'ሃ', ኄ: 'ሄ', ኅ: 'ህ', ኆ: 'ሆ',
  // ሠ -> ሰ series
  ሠ: 'ሰ', ሡ: 'ሱ', ሢ: 'ሲ', ሣ: 'ሳ', ሤ: 'ሴ', ሥ: 'ስ', ሦ: 'ሶ',
  // ዐ -> አ series
  ዐ: 'አ', ዑ: 'ኡ', ዒ: 'ኢ', ዓ: 'አ', ዔ: 'ኤ', ዕ: 'እ', ዖ: 'ኦ',
  // ፀ -> ጸ series
  ፀ: 'ጸ', ፁ: 'ጹ', ፂ: 'ጺ', ፃ: 'ጻ', ፄ: 'ጼ', ፅ: 'ጽ', ፆ: 'ጾ',
};

export function normalizeSearchText(input: string): string {
  if (!input) return '';
  const lowered = input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

  let out = '';
  for (const ch of lowered) {
    out += ETHIOPIC_HOMOPHONE_MAP[ch] ?? ch;
  }

  return out
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface SearchFilters {
  query: string;
  listingType: ListingType | 'all';
  subcategoryId?: string;
  locationId: string;
  locationQuery?: string;
  condition: string;
  verifiedOnly: boolean;
  shopsOnly?: boolean;
  sellerId?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy: 'newest' | 'price_asc' | 'price_desc' | 'most_viewed';
}

export function buildListingSearchText(item: Pick<ListingItem, 'title' | 'titleAm' | 'description' | 'locationLabel' | 'subcategoryLabel' | 'listingCode' | 'attributes' | 'seller'>): string {
  return normalizeSearchText(
    [
      item.listingCode,
      item.title,
      item.titleAm ?? '',
      item.description,
      item.locationLabel,
      item.subcategoryLabel ?? '',
      item.attributes.brand ?? '',
      item.attributes.model ?? '',
      item.attributes.originLocation ?? '',
      item.attributes.destinationLocation ?? '',
      item.attributes.vehicleType ?? '',
      item.attributes.author ?? '',
      item.attributes.publisher ?? '',
      item.attributes.isbn ?? '',
      item.attributes.bookLanguage ?? '',
      item.seller.name,
      item.seller.orgName ?? '',
    ].join(' ')
  );
}

export function filterAndSortListings(
  listings: ListingItem[],
  filters: SearchFilters,
  locations: LocationNode[] = []
): ListingItem[] {
  const normalizedQuery = normalizeSearchText(filters.query);
  const tokens = normalizedQuery ? normalizedQuery.split(' ').filter(Boolean) : [];
  const locQueryNorm = filters.locationQuery ? normalizeSearchText(filters.locationQuery) : '';
  const locMap = locQueryNorm ? new Map(locations.map((l) => [l.id, l])) : null;

  const filtered = listings.filter((item) => {
    if (item.status === 'draft') return false;
    if (filters.listingType !== 'all' && item.listingType !== filters.listingType) return false;
    if (filters.subcategoryId && filters.subcategoryId !== 'all' && item.subcategoryId !== filters.subcategoryId) return false;
    if (locQueryNorm) {
      const node = locMap?.get(item.locationId);
      const locHaystack = normalizeSearchText(
        [
          item.locationLabel,
          node?.labelEn ?? '',
          node?.labelAm ?? '',
          node?.city ?? '',
          node?.subCity ?? '',
          node?.region ?? '',
          item.attributes.serviceArea ?? '',
        ].join(' ')
      );
      if (!locHaystack.includes(locQueryNorm)) return false;
    } else if (filters.locationId && filters.locationId !== 'all' && filters.locationId !== CUSTOM_LOCATION_ID && item.locationId !== filters.locationId) {
      return false;
    }
    if (filters.verifiedOnly && item.seller.verificationTier === 'none') return false;
    if (filters.shopsOnly && item.seller.role !== 'merchant' && item.seller.role !== 'enterprise') return false;
    if (filters.sellerId && item.seller.id !== filters.sellerId) return false;
    if (filters.condition && filters.condition !== 'all' && item.attributes.condition !== filters.condition) return false;
    if (typeof filters.minPrice === 'number' && !Number.isNaN(filters.minPrice) && filters.minPrice > 0 && item.priceEtb < filters.minPrice) return false;
    if (typeof filters.maxPrice === 'number' && !Number.isNaN(filters.maxPrice) && filters.maxPrice > 0 && item.priceEtb > filters.maxPrice) return false;

    if (tokens.length > 0) {
      const haystack = item.searchText || buildListingSearchText(item);
      for (const token of tokens) {
        if (!haystack.includes(token)) return false;
      }
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    // Featured listings stay prioritized for default newest view
    if (filters.sortBy === 'newest') {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
    if (filters.sortBy === 'price_asc') return a.priceEtb - b.priceEtb;
    if (filters.sortBy === 'price_desc') return b.priceEtb - a.priceEtb;
    if (filters.sortBy === 'most_viewed') return b.views - a.views;
    return 0;
  });

  return sorted;
}

export function detectRiskSignals(input: {
  title: string;
  description: string;
  priceEtb: number;
  existingTitles: string[];
}): string[] {
  const signals: string[] = [];
  const combined = `${input.title} ${input.description}`.toLowerCase();
  if (/(bit\.ly|tinyurl|t\.me\/\+|crypto|whatsapp.*advance|prepay|wire money)/.test(combined)) {
    signals.push('suspicious_external_link_or_prepayment');
  }
  if (input.priceEtb > 0 && input.priceEtb < 50) {
    signals.push('unusually_low_price');
  }
  const normalizedNew = normalizeSearchText(input.title);
  if (normalizedNew && input.existingTitles.some((t) => normalizeSearchText(t) === normalizedNew)) {
    signals.push('possible_duplicate_title');
  }
  return signals;
}
