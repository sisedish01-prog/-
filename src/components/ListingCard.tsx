import { CheckCircle2, Heart, Phone } from 'lucide-react';
import type { LanguageCode, ListingItem, LocationNode } from '../types';
import type { TranslationPack } from '../i18n/translations';
import {
  UI_STRINGS,
  localizeBillingPeriod,
  localizeLocation,
  localizeStatus,
} from '../i18n/uiStrings';
import { SERVICE_STRINGS } from '../i18n/serviceStrings';
import { CATALOG_STRINGS } from '../i18n/catalogStrings';
import { formatEtb } from '../utils/format';
import { ListingVisual } from './ListingVisual';

interface ListingCardProps {
  listing: ListingItem;
  locations?: LocationNode[];
  lang: LanguageCode;
  t: TranslationPack;
  isSaved: boolean;
  compactMobile?: boolean;
  onOpen: (listing: ListingItem) => void;
  onToggleSave: (listingId: string) => void;
}

const CALL_LABELS: Record<LanguageCode, string> = {
  am: 'ደውል',
  en: 'Call',
  om: 'Bilbili',
  ti: 'ደውል',
  so: 'Wac',
};

export function ListingCard({
  listing,
  locations = [],
  lang,
  t,
  isSaved,
  compactMobile = false,
  onOpen,
  onToggleSave,
}: ListingCardProps) {
  const ui = UI_STRINGS[lang];
  const displayTitle = (lang === 'am' || lang === 'ti') && listing.titleAm ? listing.titleAm : listing.title;
  const displayLocation = localizeLocation(locations, listing.locationId, listing.locationLabel, lang);
  const isVerified = listing.seller.verificationTier !== 'none';
  const typeLabel =
    listing.listingType === 'sales'
      ? t.sales
      : listing.listingType === 'rentals'
        ? t.rentals
        : listing.listingType === 'services'
          ? t.services
          : listing.listingType === 'jobs'
            ? t.jobs
            : listing.listingType === 'books'
              ? CATALOG_STRINGS[lang].booksTabLabel
              : t.logistics;

  const billingText = localizeBillingPeriod(listing.attributes.billingPeriod, ui);

  const priceDisplay =
    listing.listingType === 'jobs' && listing.attributes.salaryMin && listing.attributes.salaryMax
      ? `${new Intl.NumberFormat('en-US').format(listing.attributes.salaryMin)}–${formatEtb(listing.attributes.salaryMax, lang)}`
      : listing.listingType === 'rentals' && billingText
        ? `${formatEtb(listing.priceEtb, lang)} / ${billingText}`
        : formatEtb(listing.priceEtb, lang);

  const cleanPhone = (listing.seller.phone || '').replace(/[^\d+]/g, '');

  return (
    <article className="group flex flex-col bg-white rounded-xl border border-mk-border transition-all duration-200 hover:-translate-y-0.5 hover:border-mk-border-hover hover:shadow-[0_12px_28px_-14px_rgba(20,35,28,0.16)] overflow-hidden">
      <button
        type="button"
        onClick={() => onOpen(listing)}
        className={`relative w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mk-primary focus-visible:ring-offset-2 rounded-t-xl cursor-pointer ${
          compactMobile ? 'p-1.5 sm:p-2.5 pb-0' : 'p-2.5 pb-0'
        }`}
        aria-label={displayTitle}
      >
        <ListingVisual
          src={listing.images[0]}
          alt={displayTitle}
          listingCode={listing.listingCode}
          listingType={listing.listingType}
          subcategoryId={listing.subcategoryId}
          subcategoryLabel={listing.subcategoryLabel}
          lang={lang}
          showWatermark={!compactMobile}
        />
        {isVerified && (
          <span
            className={`pointer-events-none absolute inline-flex items-center gap-1 bg-mk-secondary text-white shadow-sm ${
              compactMobile
                ? 'top-3 right-3 sm:top-4 sm:right-4 rounded-full p-1 sm:rounded-md sm:px-2 sm:py-0.5 text-[11px] font-semibold'
                : 'top-4 right-4 rounded-md px-2 py-0.5 text-[11px] font-semibold'
            }`}
          >
            <CheckCircle2 className="h-3 w-3 shrink-0" strokeWidth={2.4} aria-hidden="true" />
            <span className={compactMobile ? 'hidden sm:inline' : ''}>{t.verifiedSeller}</span>
          </span>
        )}
      </button>

      <div className={`flex flex-1 flex-col ${compactMobile ? 'p-2.5 sm:p-4 pt-2 sm:pt-3' : 'p-4 pt-3'}`}>
        <div className="flex items-center justify-between gap-1.5 text-[11px] sm:text-xs text-mk-muted">
          <p className="truncate">
            <span>{typeLabel}</span>
            <span aria-hidden="true"> · </span>
            <span>{displayLocation}</span>
            {listing.featured && !compactMobile && (
              <>
                <span aria-hidden="true"> · </span>
                <span className="font-semibold text-[#B45309]">{t.featuredLabel}</span>
              </>
            )}
          </p>
          <button
            type="button"
            onClick={() => onToggleSave(listing.id)}
            aria-label={isSaved ? `${t.savedItem}: ${displayTitle}` : `${t.saveItem}: ${displayTitle}`}
            aria-pressed={isSaved}
            className="shrink-0 min-h-[32px] min-w-[32px] sm:min-h-[36px] sm:min-w-[36px] -m-1.5 flex items-center justify-center rounded-lg text-mk-muted hover:text-mk-primary hover:bg-mk-primary-soft transition-colors cursor-pointer"
          >
            <Heart
              className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${isSaved ? 'fill-mk-accent text-mk-accent' : ''}`}
              strokeWidth={1.8}
            />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onOpen(listing)}
          className="mt-1 text-left cursor-pointer focus-visible:outline-none focus-visible:underline"
        >
          <h3 className={`font-semibold leading-snug text-mk-text line-clamp-2 group-hover:text-mk-primary transition-colors ${compactMobile ? 'text-xs sm:text-[15px]' : 'text-[15px]'}`}>
            {displayTitle}
          </h3>
        </button>

        <div className={`mt-auto flex items-center justify-between gap-2 border-t border-mk-divider ${compactMobile ? 'pt-2 sm:pt-3' : 'pt-3'}`}>
          <div className="min-w-0 flex items-baseline gap-1.5">
            <p className={`font-bold text-mk-primary font-latin tabular-nums truncate ${compactMobile ? 'text-xs sm:text-[16px]' : 'text-[16px]'}`}>
              {priceDisplay}
            </p>
            {listing.listingType === 'services' && listing.attributes.pricingType === 'quote' && !compactMobile && (
              <span className="text-[11px] font-medium text-mk-muted whitespace-nowrap shrink-0">
                · {SERVICE_STRINGS[lang].quoteBadgeLabel}
              </span>
            )}
            {listing.listingType === 'books' && listing.attributes.binding && !compactMobile && (
              <span className="text-[11px] font-medium text-mk-muted whitespace-nowrap shrink-0">
                · {listing.attributes.binding === 'hardcover' ? CATALOG_STRINGS[lang].bindingHardcover.split(' ')[0] : CATALOG_STRINGS[lang].bindingPaperback.split(' ')[0]}
              </span>
            )}
          </div>
          {cleanPhone ? (
            <a
              href={`tel:${cleanPhone}`}
              onClick={(e) => e.stopPropagation()}
              aria-label={`${CALL_LABELS[lang]}: ${listing.seller.orgName || listing.seller.name}`}
              title={`${CALL_LABELS[lang]}: ${listing.seller.phone}`}
              className="shrink-0 h-7 w-7 sm:h-8 sm:w-8 rounded-full bg-mk-secondary/10 text-mk-secondary hover:bg-mk-secondary hover:text-white flex items-center justify-center transition-colors"
            >
              <Phone className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
            </a>
          ) : listing.listingType === 'services' && listing.attributes.pricingType === 'quote' ? (
            <span className="text-[11px] sm:text-xs text-mk-muted whitespace-nowrap shrink-0">
              {SERVICE_STRINGS[lang].quoteBadgeLabel}
            </span>
          ) : listing.negotiable ? (
            <span className="text-[11px] sm:text-xs text-mk-muted whitespace-nowrap shrink-0">
              {t.negotiable}
            </span>
          ) : null}
        </div>

        <div className={`mt-1.5 flex items-center justify-between gap-2 text-[11px] sm:text-xs text-mk-muted ${compactMobile ? 'hidden sm:flex' : 'flex'}`}>
          <span className="flex items-center gap-1 truncate">
            {isVerified && (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-mk-secondary" strokeWidth={2.2} aria-label={t.verifiedSeller} />
            )}
            <span className="truncate">{listing.seller.orgName || listing.seller.name}</span>
          </span>
          <span className="shrink-0 font-latin tabular-nums">
            {listing.status !== 'active' ? localizeStatus(listing.status, ui) : listing.listingCode}
          </span>
        </div>
      </div>
    </article>
  );
}
