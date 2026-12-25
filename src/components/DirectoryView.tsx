import { Building2, CheckCircle2, FileSpreadsheet, MapPin, Phone, Star, Store } from 'lucide-react';
import type { BranchItem, LanguageCode, ListingItem, LocationNode } from '../types';
import { CATALOG_STRINGS } from '../i18n/catalogStrings';
import { BUSINESS_STRINGS } from '../i18n/businessStrings';
import { UI_STRINGS, localizeLocation, localizeTier } from '../i18n/uiStrings';

interface DirectoryViewProps {
  lang: LanguageCode;
  initialTab: 'merchants' | 'organizations';
  onTabChange: (tab: 'merchants' | 'organizations') => void;
  listings: ListingItem[];
  locations: LocationNode[];
  branches: BranchItem[];
  onViewSellerListings: (sellerId: string, sellerName: string) => void;
  onRequestProforma: (sellerId: string, sellerName: string, targetType: 'merchant' | 'enterprise') => void;
  onOpenBusinessSignup: () => void;
}

interface DirectoryProfile {
  id: string;
  name: string;
  phone: string;
  role: 'merchant' | 'enterprise';
  verificationTier: ListingItem['seller']['verificationTier'];
  rating: number;
  reviewCount: number;
  responseRate: number;
  memberSince: string;
  branchCount: number;
  locationLabel: string;
  activeListings: number;
  totalViews: number;
  sampleCategories: string[];
}

export function DirectoryView({
  lang,
  initialTab,
  onTabChange,
  listings,
  locations,
  branches,
  onViewSellerListings,
  onRequestProforma,
  onOpenBusinessSignup,
}: DirectoryViewProps) {
  const cs = CATALOG_STRINGS[lang];
  const ui = UI_STRINGS[lang];

  const profilesMap = new Map<string, DirectoryProfile>();
  for (const item of listings) {
    if (item.status === 'draft') continue;
    const role = item.seller.role;
    if (role !== 'merchant' && role !== 'enterprise') continue;

    const existing = profilesMap.get(item.seller.id);
    const displayLoc = localizeLocation(locations, item.locationId, item.locationLabel, lang);
    if (existing) {
      existing.activeListings += 1;
      existing.totalViews += item.views;
      if (item.seller.branchCount && item.seller.branchCount > existing.branchCount) {
        existing.branchCount = item.seller.branchCount;
      }
      if (!existing.sampleCategories.includes(item.listingType)) {
        existing.sampleCategories.push(item.listingType);
      }
    } else {
      profilesMap.set(item.seller.id, {
        id: item.seller.id,
        name: item.seller.orgName || item.seller.name,
        phone: item.seller.phone,
        role,
        verificationTier: item.seller.verificationTier,
        rating: item.seller.rating,
        reviewCount: item.seller.reviewCount,
        responseRate: item.seller.responseRate,
        memberSince: item.seller.memberSince,
        branchCount: item.seller.branchCount ?? 1,
        locationLabel: displayLoc,
        activeListings: 1,
        totalViews: item.views,
        sampleCategories: [item.listingType],
      });
    }
  }

  const allProfiles = Array.from(profilesMap.values());
  const merchants = allProfiles.filter((p) => p.role === 'merchant');
  const organizations = allProfiles.filter((p) => p.role === 'enterprise');
  const activeList = initialTab === 'merchants' ? merchants : organizations;
  const fmtNum = (n: number) => new Intl.NumberFormat('en-US').format(n);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl space-y-1.5">
          <h1 className="text-2xl font-bold text-mk-text">{cs.directoryTitle}</h1>
          <p className="text-sm text-mk-muted leading-relaxed">{cs.directorySubtitle}</p>
        </div>
        <button
          type="button"
          onClick={onOpenBusinessSignup}
          className="min-h-[40px] px-4 py-2 rounded-lg bg-mk-accent text-[#1F1612] text-xs sm:text-sm font-bold hover:bg-mk-accent-hover transition-colors cursor-pointer whitespace-nowrap"
        >
          {cs.joinAsBusinessCta}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-mk-border pb-3" role="tablist" aria-label={cs.directoryTitle}>
        <button
          type="button"
          role="tab"
          aria-selected={initialTab === 'merchants'}
          onClick={() => onTabChange('merchants')}
          className={`min-h-[40px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
            initialTab === 'merchants'
              ? 'bg-mk-primary text-white'
              : 'bg-white border border-mk-border-strong text-mk-text hover:border-mk-primary'
          }`}
        >
          <Store className="h-4 w-4" aria-hidden="true" />
          <span>{cs.tabMerchants}</span>
          <span className="font-latin tabular-nums opacity-85">({merchants.length})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={initialTab === 'organizations'}
          onClick={() => onTabChange('organizations')}
          className={`min-h-[40px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
            initialTab === 'organizations'
              ? 'bg-mk-primary text-white'
              : 'bg-white border border-mk-border-strong text-mk-text hover:border-mk-primary'
          }`}
        >
          <Building2 className="h-4 w-4" aria-hidden="true" />
          <span>{cs.tabOrganizations}</span>
          <span className="font-latin tabular-nums opacity-85">({organizations.length})</span>
        </button>
      </div>

      {/* Distinct Proforma Feature Banner for Merchants vs Organizations */}
      <div
        className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
          initialTab === 'organizations'
            ? 'bg-[#E9F5EE]/75 border-[#B7DFC7]'
            : 'bg-[#FFF1E8]/75 border-[#F5CEB8]'
        }`}
      >
        <div className="flex items-start gap-3 max-w-2xl">
          <div
            className={`h-10 w-10 rounded-xl flex items-center justify-center text-white shrink-0 ${
              initialTab === 'organizations' ? 'bg-mk-secondary' : 'bg-mk-primary'
            }`}
          >
            <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-bold text-mk-text">
              {initialTab === 'organizations'
                ? lang === 'am' || lang === 'ti'
                  ? 'ለድርጅቶች ሕጋዊ ፕሮፎርማ (B2B RFQ) ይጠይቁ'
                  : 'Request Official B2B Proforma (RFQ)'
                : lang === 'am' || lang === 'ti'
                  ? 'ለመርቸንት ሱቆች የእቃ ዋጋ (ፕሮፎርማ) ይጠይቁ'
                  : 'Request Shop Price Quote (Proforma)'}
            </p>
            <p className="text-xs text-mk-body leading-relaxed mt-0.5">
              {initialTab === 'organizations'
                ? lang === 'am' || lang === 'ti'
                  ? 'የድርጅትዎን ስም፣ TIN፣ የእቃ ዝርዝርና የክፍያ/ማስረከቢያ ውል ይላኩ — 15% VAT የጨመረ እና የሚታተም ፕሮፎርማ ይቀበሉ።'
                  : 'Submit company name, TIN, item specs, and payment/delivery terms to receive a 15% VAT printable proforma invoice.'
                : lang === 'am' || lang === 'ti'
                  ? 'የሚፈልጓቸውን እቃዎች እና ብዛት ለሱቁ ይፃፉ — ሱቁ የእቃዎቹን መገኘት፣ ዋጋ፣ ቅናሽ እና ማድረሻ ሞልቶ ይመልስልዎታል።'
                  : 'List the items and quantities you need — the shop replies with stock status, pricing, discounts, and delivery fees.'}
            </p>
          </div>
        </div>
      </div>

      {activeList.length === 0 ? (
        <div className="bg-white rounded-xl border border-mk-border p-10 text-center">
          <p className="text-sm font-medium text-mk-muted">
            {initialTab === 'merchants' ? cs.noMerchantsTitle : cs.noOrganizationsTitle}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {activeList.map((profile) => {
            const cleanPhone = profile.phone.replace(/[^\d+]/g, '');
            const isVerified = profile.verificationTier !== 'none';
            return (
              <article
                key={profile.id}
                className="flex flex-col bg-white rounded-xl border border-mk-border p-5 gap-4 transition-all hover:border-mk-border-hover hover:shadow-[0_10px_24px_-14px_rgba(20,35,28,0.16)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`h-11 w-11 rounded-xl shrink-0 flex items-center justify-center ${
                        profile.role === 'enterprise'
                          ? 'bg-mk-secondary/10 text-mk-secondary'
                          : 'bg-mk-primary-soft text-mk-primary'
                      }`}
                    >
                      {profile.role === 'enterprise' ? (
                        <Building2 className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <Store className="h-5 w-5" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h2 className="text-[15px] font-bold text-mk-text truncate">{profile.name}</h2>
                        {isVerified && (
                          <CheckCircle2
                            className="h-4 w-4 text-mk-secondary shrink-0"
                            strokeWidth={2.2}
                            aria-label={localizeTier(profile.verificationTier, ui)}
                          />
                        )}
                      </div>
                      <p className="text-xs text-mk-muted truncate">{localizeTier(profile.verificationTier, ui)}</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-mk-text font-latin tabular-nums shrink-0">
                    <Star className="h-3.5 w-3.5 fill-mk-accent text-mk-accent" aria-hidden="true" />
                    {profile.rating.toFixed(1)}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-mk-body">
                  <p className="flex items-center gap-1.5 text-mk-muted">
                    <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{profile.locationLabel}</span>
                  </p>
                  <p className="font-latin tabular-nums text-mk-muted">
                    {profile.activeListings} {cs.activeListingsLabel} · {fmtNum(profile.totalViews)} {cs.totalViewsLabel}
                  </p>
                  <p className="font-latin tabular-nums text-mk-muted">
                    {profile.responseRate}% {ui.responseRateLabel} · {ui.memberSinceLabel} {profile.memberSince}
                    {profile.branchCount > 1 ? ` · ${profile.branchCount} ${BUSINESS_STRINGS[lang].branchesSuffix}` : ''}
                  </p>
                </div>

                <div className="mt-auto pt-3 border-t border-mk-divider flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => onRequestProforma(profile.id, profile.name, profile.role)}
                    className={`w-full min-h-[38px] px-3 py-1.5 rounded-lg text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      profile.role === 'enterprise'
                        ? 'bg-mk-secondary hover:opacity-95'
                        : 'bg-mk-primary hover:bg-mk-primary-hover'
                    }`}
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {profile.role === 'enterprise'
                        ? lang === 'am' || lang === 'ti'
                          ? 'የድርጅት ፕሮፎርማ (RFQ) ጠይቅ'
                          : 'Request B2B Proforma (RFQ)'
                        : lang === 'am' || lang === 'ti'
                          ? 'ፕሮፎርማ ጠይቅ'
                          : 'Request Proforma'}
                    </span>
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onViewSellerListings(profile.id, profile.name)}
                      className="flex-1 min-h-[36px] px-3 py-1.5 rounded-lg border border-mk-border-strong bg-white text-mk-text text-xs font-semibold hover:border-mk-primary transition-colors cursor-pointer"
                    >
                      {cs.viewListingsBtn}
                    </button>
                    {cleanPhone && (
                      <a
                        href={`tel:${cleanPhone}`}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg border border-mk-border-strong text-xs font-medium text-mk-body hover:border-mk-primary hover:text-mk-primary inline-flex items-center gap-1.5"
                      >
                        <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{cs.callShopBtn}</span>
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {initialTab === 'organizations' && branches.length > 0 && (
        <section className="bg-white rounded-xl border border-mk-border p-6 space-y-4">
          <h2 className="text-base font-bold text-mk-text flex items-center gap-2">
            <Building2 className="h-4 w-4 text-mk-secondary" aria-hidden="true" />
            <span>{cs.branchesSectionTitle}</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {branches.map((br) => (
              <div key={br.id} className="rounded-lg border border-mk-border bg-mk-bg/60 p-4 space-y-1 text-xs">
                <p className="font-semibold text-mk-text text-sm">{br.name}</p>
                <p className="text-mk-muted flex items-center gap-1">
                  <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>{br.location}</span>
                </p>
                <p className="text-mk-muted">
                  {cs.branchManagerLabel} <span className="text-mk-body font-medium">{br.manager}</span>
                </p>
                <p className="text-mk-primary font-semibold font-latin tabular-nums pt-0.5">
                  {br.activeListings} {cs.activeListingsLabel}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
