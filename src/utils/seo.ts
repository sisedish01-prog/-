import type { LanguageCode, ListingItem } from '../types';

const DEFAULT_TITLE = 'Maraki Gebeya — ማራኪ ገበያ | Ethiopian Marketplace';
const DEFAULT_DESC =
  'Buy, sell, rent, hire, book services, and move freight across Ethiopia with verified shops and 0% commission.';

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(url: string): void {
  if (typeof document === 'undefined') return;
  let link = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

function upsertDynamicJsonLd(payload: Record<string, unknown> | null): void {
  if (typeof document === 'undefined') return;
  const id = 'mg-dynamic-jsonld';
  const existing = document.getElementById(id);
  if (!payload) {
    if (existing) existing.remove();
    return;
  }
  const script = existing ?? document.createElement('script');
  script.id = id;
  script.setAttribute('type', 'application/ld+json');
  script.textContent = JSON.stringify(payload);
  if (!existing) document.head.appendChild(script);
}

function buildListingSchema(listing: ListingItem, canonicalUrl: string, origin: string): Record<string, unknown> {
  const imageUrl = listing.images[0]
    ? listing.images[0].startsWith('http')
      ? listing.images[0]
      : `${origin}${listing.images[0]}`
    : undefined;
  const availability =
    listing.status === 'active'
      ? 'https://schema.org/InStock'
      : 'https://schema.org/OutOfStock';

  if (listing.listingType === 'jobs') {
    return {
      '@context': 'https://schema.org',
      '@type': 'JobPosting',
      title: listing.title,
      description: listing.description,
      datePosted: listing.createdAt.slice(0, 10),
      validThrough: listing.attributes.deadline || listing.expiresAt,
      hiringOrganization: {
        '@type': 'Organization',
        name: listing.seller.orgName || listing.seller.name,
      },
      jobLocation: {
        '@type': 'Place',
        address: {
          '@type': 'PostalAddress',
          addressLocality: listing.locationLabel,
          addressCountry: 'ET',
        },
      },
      baseSalary: {
        '@type': 'MonetaryAmount',
        currency: 'ETB',
        value: {
          '@type': 'QuantitativeValue',
          minValue: listing.attributes.salaryMin || listing.priceEtb,
          maxValue: listing.attributes.salaryMax || listing.priceEtb,
          unitText: 'MONTH',
        },
      },
      url: canonicalUrl,
    };
  }

  if (listing.listingType === 'services' || listing.listingType === 'logistics') {
    return {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: listing.title,
      description: listing.description,
      areaServed: listing.attributes.serviceArea || listing.locationLabel,
      provider: {
        '@type': 'LocalBusiness',
        name: listing.seller.orgName || listing.seller.name,
      },
      offers: {
        '@type': 'Offer',
        price: String(listing.priceEtb),
        priceCurrency: 'ETB',
        availability,
        url: canonicalUrl,
      },
      ...(imageUrl ? { image: imageUrl } : {}),
    };
  }

  if (listing.listingType === 'books') {
    return {
      '@context': 'https://schema.org',
      '@type': 'Book',
      name: listing.title,
      description: listing.description,
      ...(listing.attributes.author ? { author: { '@type': 'Person', name: listing.attributes.author } } : {}),
      ...(listing.attributes.publisher ? { publisher: { '@type': 'Organization', name: listing.attributes.publisher } } : {}),
      ...(listing.attributes.isbn ? { isbn: listing.attributes.isbn } : {}),
      ...(listing.attributes.bookLanguage ? { inLanguage: listing.attributes.bookLanguage } : {}),
      ...(listing.attributes.pages ? { numberOfPages: listing.attributes.pages } : {}),
      bookFormat: listing.attributes.binding === 'hardcover' ? 'https://schema.org/Hardcover' : 'https://schema.org/Paperback',
      ...(imageUrl ? { image: imageUrl } : {}),
      offers: {
        '@type': 'Offer',
        price: String(listing.priceEtb),
        priceCurrency: 'ETB',
        availability,
        url: canonicalUrl,
      },
    };
  }

  return {
    '@context': 'https://schema.org',
    '@type': listing.listingType === 'rentals' ? 'RealEstateListing' : 'Product',
    name: listing.title,
    description: listing.description,
    sku: listing.listingCode,
    ...(listing.attributes.brand ? { brand: { '@type': 'Brand', name: listing.attributes.brand } } : {}),
    ...(imageUrl ? { image: [imageUrl] } : {}),
    offers: {
      '@type': 'Offer',
      price: String(listing.priceEtb),
      priceCurrency: 'ETB',
      availability,
      url: canonicalUrl,
      seller: {
        '@type': 'Organization',
        name: listing.seller.orgName || listing.seller.name,
      },
    },
  };
}

export function applyPageSeo(listing: ListingItem | null, lang: LanguageCode): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const origin = window.location.origin;

  if (!listing) {
    const canonical = `${origin}${window.location.pathname}`;
    document.title = DEFAULT_TITLE;
    upsertCanonical(canonical);
    upsertMeta('name', 'description', DEFAULT_DESC);
    upsertMeta('property', 'og:title', DEFAULT_TITLE);
    upsertMeta('property', 'og:description', DEFAULT_DESC);
    upsertMeta('property', 'og:url', canonical);
    upsertMeta('property', 'og:type', 'website');
    upsertMeta('name', 'twitter:title', DEFAULT_TITLE);
    upsertMeta('name', 'twitter:description', DEFAULT_DESC);
    upsertDynamicJsonLd(null);
    return;
  }

  const displayTitle = (lang === 'am' || lang === 'ti') && listing.titleAm ? listing.titleAm : listing.title;
  const priceLabel = `${new Intl.NumberFormat('en-US').format(listing.priceEtb)} ETB`;
  const pageTitle = `${displayTitle} (${priceLabel}) | Maraki Gebeya`;
  const desc = listing.description.slice(0, 158);
  const canonical = `${origin}/?listing=${encodeURIComponent(listing.listingCode)}`;
  const imageUrl = listing.images[0]
    ? listing.images[0].startsWith('http')
      ? listing.images[0]
      : `${origin}${listing.images[0]}`
    : '';

  document.title = pageTitle;
  upsertCanonical(canonical);
  upsertMeta('name', 'description', desc);
  upsertMeta('property', 'og:title', pageTitle);
  upsertMeta('property', 'og:description', desc);
  upsertMeta('property', 'og:url', canonical);
  upsertMeta('property', 'og:type', 'product');
  if (imageUrl) {
    upsertMeta('property', 'og:image', imageUrl);
    upsertMeta('name', 'twitter:image', imageUrl);
  }
  upsertMeta('name', 'twitter:title', pageTitle);
  upsertMeta('name', 'twitter:description', desc);
  upsertDynamicJsonLd(buildListingSchema(listing, canonical, origin));
}
