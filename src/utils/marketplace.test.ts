import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeSearchText,
  filterAndSortListings,
  detectRiskSignals,
} from './search';
import {
  formatEtb,
  formatEthiopianPhone,
  isValidEthiopianPhone,
  maskPhoneNumber,
  validateComposerInput,
  checkPaymentProofDuplicates,
  csvEscape,
  maskIdentifierForExport,
} from './format';
import { createInitialSeed } from '../data/seed';

test('normalizeSearchText folds Ethiopic homophones and Latin diacritics', () => {
  assert.equal(normalizeSearchText('ሐዋሳ'), normalizeSearchText('ሀዋሳ'));
  assert.equal(normalizeSearchText('ሠላም ዓለም'), normalizeSearchText('ሰላም አለም'));
  assert.equal(normalizeSearchText('Café — Bole!'), 'cafe bole');
});

test('filterAndSortListings matches Amharic and English queries and filters', () => {
  const seed = createInitialSeed();
  const byAmharic = filterAndSortListings(seed.listings, {
    query: 'ቦሌ',
    listingType: 'all',
    locationId: 'all',
    condition: 'all',
    verifiedOnly: false,
    sortBy: 'newest',
  });
  assert.ok(byAmharic.length >= 1);
  assert.ok(byAmharic.some((l) => l.id === 'lst-1042'));

  const onlyLogistics = filterAndSortListings(seed.listings, {
    query: '',
    listingType: 'logistics',
    locationId: 'all',
    condition: 'all',
    verifiedOnly: true,
    sortBy: 'newest',
  });
  assert.equal(onlyLogistics.length, 2);
  assert.ok(onlyLogistics.some((l) => l.listingCode === 'MG-1039'));
  assert.ok(onlyLogistics.some((l) => l.listingCode === 'MG-1024'));

  const booksOnly = filterAndSortListings(seed.listings, {
    query: '',
    listingType: 'books',
    locationId: 'all',
    condition: 'all',
    verifiedOnly: false,
    sortBy: 'newest',
  });
  assert.equal(booksOnly.length, 4);

  const bookByAuthor = filterAndSortListings(seed.listings, {
    query: 'Haddis Alemayehu',
    listingType: 'books',
    locationId: 'all',
    condition: 'all',
    verifiedOnly: false,
    sortBy: 'newest',
  });
  assert.ok(bookByAuthor.some((l) => l.listingCode === 'MG-1029'));

  const bySeller = filterAndSortListings(seed.listings, {
    query: '',
    listingType: 'all',
    locationId: 'all',
    condition: 'all',
    verifiedOnly: false,
    sellerId: bookByAuthor[0].seller.id,
    sortBy: 'newest',
  });
  assert.ok(bySeller.length >= 1);
  assert.ok(bySeller.every((l) => l.seller.id === bookByAuthor[0].seller.id));

  const sortedAsc = filterAndSortListings(seed.listings, {
    query: '',
    listingType: 'all',
    locationId: 'all',
    condition: 'all',
    verifiedOnly: false,
    sortBy: 'price_asc',
  });
  assert.ok(sortedAsc[0].priceEtb <= sortedAsc[sortedAsc.length - 1].priceEtb);

  const byPriceAndCondition = filterAndSortListings(seed.listings, {
    query: '',
    listingType: 'sales',
    subcategoryId: 'sub-electronics',
    locationId: 'all',
    condition: 'new',
    minPrice: 100000,
    maxPrice: 300000,
    verifiedOnly: true,
    sortBy: 'newest',
  });
  assert.equal(byPriceAndCondition.length, 2);
  assert.ok(byPriceAndCondition.some((l) => l.listingCode === 'MG-1040'));
  assert.ok(byPriceAndCondition.some((l) => l.listingCode === 'MG-1025'));
});

test('detectRiskSignals flags suspicious links, unusually low prices, and duplicates', () => {
  const signals = detectRiskSignals({
    title: 'Modern 3-Bedroom Apartment in Bole Atlas',
    description: 'Pay advance via bit.ly/fastpay',
    priceEtb: 10,
    existingTitles: ['Modern 3-Bedroom Apartment in Bole Atlas'],
  });
  assert.ok(signals.includes('suspicious_external_link_or_prepayment'));
  assert.ok(signals.includes('unusually_low_price'));
  assert.ok(signals.includes('possible_duplicate_title'));
});

test('Ethiopian phone validation, formatting, masking, and ETB format', () => {
  assert.equal(isValidEthiopianPhone('0911245678'), true);
  assert.equal(isValidEthiopianPhone('+251712345678'), true);
  assert.equal(isValidEthiopianPhone('12345'), false);
  assert.equal(formatEthiopianPhone('0911245678'), '+251 91 124 5678');
  assert.ok(maskPhoneNumber('+251911245678').includes('•••'));
  assert.equal(formatEtb(95000, 'am'), '95,000 ብር');
  assert.equal(formatEtb(95000, 'en'), 'ETB 95,000');
});

test('validateComposerInput rejects invalid inputs and accepts valid listings', () => {
  const bad = validateComposerInput({
    title: 'Hi',
    description: 'short',
    priceEtb: 0,
    listingType: 'sales',
    locationId: '',
  });
  assert.ok(bad.title);
  assert.ok(bad.description);
  assert.ok(bad.priceEtb);
  assert.ok(bad.locationId);

  const ok = validateComposerInput({
    title: 'Samsung Galaxy S24 Ultra',
    description: 'Original unlocked unit with box and charger in Bole.',
    priceEtb: 145000,
    listingType: 'sales',
    locationId: 'loc-aa-bole',
  });
  assert.equal(Object.keys(ok).length, 0);
});

test('checkPaymentProofDuplicates catches reused Telebirr references and receipt hashes', () => {
  const existing = [
    { paymentMethod: 'telebirr' as const, transactionReference: 'TB-984120334', receiptHashSha256: 'abc123' },
  ];
  const dup = checkPaymentProofDuplicates(
    { paymentMethod: 'telebirr', transactionReference: 'tb-984120334', receiptHashSha256: 'abc123' },
    existing
  );
  assert.equal(dup.duplicateRefFlag, true);
  assert.equal(dup.duplicateHashFlag, true);

  const clean = checkPaymentProofDuplicates(
    { paymentMethod: 'cbe', transactionReference: 'FT-UNIQUE-1', receiptHashSha256: 'xyz999' },
    existing
  );
  assert.equal(clean.duplicateRefFlag, false);
  assert.equal(clean.duplicateHashFlag, false);
});

test('CSV export helpers escape commas/quotes and mask personal identifiers', () => {
  assert.equal(csvEscape('Bole, "Addis"'), '"Bole, ""Addis"""');
  assert.equal(maskIdentifierForExport('0911245678'), '09***78');
});

test('filterAndSortListings supports typed locationQuery for Amharic and custom locations', () => {
  const seed = createInitialSeed();
  const byAmharicLoc = filterAndSortListings(
    seed.listings,
    {
      query: '',
      listingType: 'all',
      locationId: 'loc-custom',
      locationQuery: 'ቦሌ',
      condition: 'all',
      verifiedOnly: false,
      sortBy: 'newest',
    },
    seed.locations
  );
  assert.ok(byAmharicLoc.length >= 1);
  assert.ok(byAmharicLoc.some((l) => l.locationId === 'loc-aa-bole'));

  const customItem = {
    ...seed.listings[0],
    id: 'lst-custom-loc-test',
    locationId: 'loc-custom',
    locationLabel: 'ባህር ዳር · ቀበሌ 14',
  };
  const byCustom = filterAndSortListings(
    [customItem, ...seed.listings],
    {
      query: '',
      listingType: 'all',
      locationId: 'loc-custom',
      locationQuery: 'ቀበሌ 14',
      condition: 'all',
      verifiedOnly: false,
      sortBy: 'newest',
    },
    seed.locations
  );
  assert.equal(byCustom.length, 1);
  assert.equal(byCustom[0].id, 'lst-custom-loc-test');
});

test('filterAndSortListings finds listings by custom subcategoryLabel', () => {
  const seed = createInitialSeed();
  const customSub = {
    ...seed.listings[0],
    id: 'lst-custom-sub-test',
    subcategoryId: 'sub-custom',
    subcategoryLabel: 'የፀሐይ ኃይል ፓነል',
    searchText: '',
  };
  const found = filterAndSortListings(
    [customSub, ...seed.listings],
    {
      query: 'የፀሀይ ሃይል',
      listingType: 'all',
      locationId: 'all',
      condition: 'all',
      verifiedOnly: false,
      sortBy: 'newest',
    },
    seed.locations
  );
  assert.equal(found.length, 1);
  assert.equal(found[0].id, 'lst-custom-sub-test');
});


