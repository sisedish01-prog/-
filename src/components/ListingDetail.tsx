import { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  FileSpreadsheet,
  Flag,
  Heart,
  MapPin,
  MessageSquare,
  Phone,
  Rocket,
  Share2,
  Star,
} from 'lucide-react';
import type { LanguageCode, ListingItem, LocationNode, ReviewItem } from '../types';
import type { TranslationPack } from '../i18n/translations';
import {
  UI_STRINGS,
  localizeBillingPeriod,
  localizeCondition,
  localizeEmploymentType,
  localizeLocation,
  localizeTier,
} from '../i18n/uiStrings';
import { SERVICE_STRINGS, localizePricingType } from '../i18n/serviceStrings';
import { BUSINESS_STRINGS } from '../i18n/businessStrings';
import { CATALOG_STRINGS } from '../i18n/catalogStrings';
import { formatEtb, formatEthiopianPhone, maskPhoneNumber } from '../utils/format';
import { ListingVisual } from './ListingVisual';
import { ListingCard } from './ListingCard';

interface ListingDetailProps {
  listing: ListingItem;
  locations: LocationNode[];
  related: ListingItem[];
  reviews: ReviewItem[];
  lang: LanguageCode;
  t: TranslationPack;
  isSaved: boolean;
  savedIds: string[];
  onBack: () => void;
  onOpenListing: (listing: ListingItem) => void;
  onEditListing: (listing: ListingItem) => void;
  onDeleteListing: (listingId: string) => Promise<void>;
  onRenewListing: (listingId: string) => Promise<void>;
  onBoostListing: (listingId: string, days: 0 | 7 | 14 | 30) => Promise<void>;
  onToggleSave: (listingId: string) => void;
  onSendMessage: (listingId: string, body: string, channel: 'in_app' | 'whatsapp' | 'telegram' | 'sms' | 'phone_reveal') => Promise<void>;
  onSubmitReview: (listingId: string, rating: number, comment: string) => Promise<void>;
  onReplyReview: (reviewId: string, reply: string) => Promise<void>;
  onApplyJob: (listingId: string, payload: { applicantName: string; phone: string; cvReference: string; coverNote: string }) => Promise<{ ok: boolean; error?: string }>;
  onReportListing: (listingId: string, reason: string, details: string) => Promise<void>;
  onRequestProforma?: (sellerId: string, sellerName: string, targetType: 'merchant' | 'enterprise', itemName?: string) => void;
}

export function ListingDetail({
  listing,
  locations,
  related,
  reviews,
  lang,
  t,
  isSaved,
  savedIds,
  onBack,
  onOpenListing,
  onEditListing,
  onDeleteListing,
  onRenewListing,
  onBoostListing,
  onToggleSave,
  onSendMessage,
  onSubmitReview,
  onReplyReview,
  onApplyJob,
  onReportListing,
  onRequestProforma,
}: ListingDetailProps) {
  const ui = UI_STRINGS[lang];
  const ss = SERVICE_STRINGS[lang];
  const bs = BUSINESS_STRINGS[lang];
  const cs = CATALOG_STRINGS[lang];
  const [phoneRevealed, setPhoneRevealed] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [messageSent, setMessageSent] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewFeedback, setReviewFeedback] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('scam');
  const [reportDetails, setReportDetails] = useState('');
  const [reportDone, setReportDone] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [applicantName, setApplicantName] = useState('');
  const [applicantPhone, setApplicantPhone] = useState('0911');
  const [cvFileLabel, setCvFileLabel] = useState('');
  const [coverNote, setCoverNote] = useState('');
  const [jobFeedback, setJobFeedback] = useState('');
  const [quoteDate, setQuoteDate] = useState('');
  const [quoteArea, setQuoteArea] = useState('');
  const [quoteScope, setQuoteScope] = useState('');
  const [quoteBudget, setQuoteBudget] = useState('');
  const [quoteError, setQuoteError] = useState('');
  const [quoteSubmitted, setQuoteSubmitted] = useState(false);

  const displayTitle = (lang === 'am' || lang === 'ti') && listing.titleAm ? listing.titleAm : listing.title;
  const displayLocation = localizeLocation(locations, listing.locationId, listing.locationLabel, lang);
  const isVerified = listing.seller.verificationTier !== 'none';
  const tierLabel = localizeTier(listing.seller.verificationTier, ui);
  const billingText = localizeBillingPeriod(listing.attributes.billingPeriod, ui);

  const reportReasonMap: Record<string, string> = {
    scam: ui.reportReasonScam,
    duplicate: ui.reportReasonDuplicate,
    prohibited: ui.reportReasonProhibited,
    misleading: ui.reportReasonMisleading,
  };

  const cleanPhoneDigits = listing.seller.phone.replace(/\D/g, '');
  const shareUrl = typeof window !== 'undefined' ? `${window.location.origin}/?listing=${listing.listingCode}` : '';
  const shareText = `${displayTitle} — ${formatEtb(listing.priceEtb, lang)} (${displayLocation})`;

  async function handleRevealPhone() {
    setPhoneRevealed(true);
    await onSendMessage(listing.id, `Revealed contact phone for ${listing.listingCode}`, 'phone_reveal');
  }

  async function handleSendInApp(e: React.FormEvent) {
    e.preventDefault();
    if (!messageText.trim()) return;
    await onSendMessage(listing.id, messageText.trim(), 'in_app');
    setMessageText('');
    setMessageSent(true);
    setTimeout(() => setMessageSent(false), 3000);
  }

  async function handleReview(e: React.FormEvent) {
    e.preventDefault();
    if (reviewText.trim().length < 4) {
      setReviewFeedback(ui.reviewMinChars);
      return;
    }
    await onSubmitReview(listing.id, reviewRating, reviewText.trim());
    setReviewText('');
    setReviewFeedback(ui.reviewPosted);
    setTimeout(() => setReviewFeedback(''), 3000);
  }

  async function handleReport(e: React.FormEvent) {
    e.preventDefault();
    await onReportListing(listing.id, reportReasonMap[reportReason] ?? ui.reportReasonScam, reportDetails);
    setReportDone(true);
    setShowReport(false);
    setReportDetails('');
  }

  function handleCopyShare() {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(`${shareText} — ${shareUrl}`).catch(() => {});
    }
    setShareCopied(true);
    setTimeout(() => setShareCopied(false), 2000);
  }

  const attrRows: { label: string; value: string }[] = [];
  if (listing.attributes.condition) attrRows.push({ label: ui.attrCondition, value: localizeCondition(listing.attributes.condition, ui) });
  if (listing.attributes.brand) attrRows.push({ label: ui.attrBrand, value: listing.attributes.brand });
  if (listing.attributes.model) attrRows.push({ label: ui.attrModel, value: listing.attributes.model });
  if (listing.attributes.warranty) attrRows.push({ label: ui.attrWarranty, value: listing.attributes.warranty });
  if (listing.attributes.billingPeriod) attrRows.push({ label: ui.attrBillingPeriod, value: billingText });
  if (listing.attributes.depositEtb) attrRows.push({ label: ui.attrDeposit, value: formatEtb(listing.attributes.depositEtb, lang) });
  if (listing.attributes.bedrooms) attrRows.push({ label: ui.attrBedrooms, value: String(listing.attributes.bedrooms) });
  if (listing.attributes.availabilityDate) attrRows.push({ label: ui.attrAvailableFrom, value: listing.attributes.availabilityDate });
  if (listing.attributes.pricingType) attrRows.push({ label: ss.pricingTypeLabel, value: localizePricingType(listing.attributes.pricingType, lang) });
  if (listing.attributes.serviceArea) attrRows.push({ label: ui.attrServiceArea, value: listing.attributes.serviceArea });
  if (listing.attributes.experienceYears) attrRows.push({ label: ui.attrExperience, value: `${listing.attributes.experienceYears} ${ui.attrYearsSuffix}` });
  if (listing.attributes.employmentType) attrRows.push({ label: ui.attrEmployment, value: localizeEmploymentType(listing.attributes.employmentType, ui) });
  if (listing.attributes.deadline) attrRows.push({ label: ui.attrDeadline, value: listing.attributes.deadline });
  if (listing.attributes.originLocation) attrRows.push({ label: ui.attrOrigin, value: listing.attributes.originLocation });
  if (listing.attributes.destinationLocation) attrRows.push({ label: ui.attrDestination, value: listing.attributes.destinationLocation });
  if (listing.attributes.vehicleType) attrRows.push({ label: ui.attrVehicle, value: listing.attributes.vehicleType });
  if (listing.attributes.payloadKg) attrRows.push({ label: ui.attrPayload, value: `${listing.attributes.payloadKg} kg` });
  if (listing.attributes.author) attrRows.push({ label: cs.authorLabel, value: listing.attributes.author });
  if (listing.attributes.publisher) attrRows.push({ label: cs.publisherLabel, value: listing.attributes.publisher });
  if (listing.attributes.bookLanguage) attrRows.push({ label: cs.bookLangLabel, value: listing.attributes.bookLanguage });
  if (listing.attributes.binding) attrRows.push({ label: cs.bindingLabel, value: listing.attributes.binding === 'hardcover' ? cs.bindingHardcover : cs.bindingPaperback });
  if (listing.attributes.isbn) attrRows.push({ label: cs.isbnLabel, value: listing.attributes.isbn });
  if (listing.attributes.publishYear) attrRows.push({ label: cs.publishYearLabel, value: String(listing.attributes.publishYear) });
  if (listing.attributes.pages) attrRows.push({ label: cs.pagesLabel, value: String(listing.attributes.pages) });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-mk-primary hover:underline cursor-pointer min-h-[40px]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t.backToMarket}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => onBoostListing(listing.id, listing.featured ? 0 : 7)}
            className={`px-3 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer ${
              listing.featured
                ? 'bg-mk-warn-bg border border-mk-accent text-mk-warn-text'
                : 'bg-mk-accent text-[#1F1612] hover:bg-mk-accent-hover'
            }`}
          >
            <Rocket className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{listing.featured ? bs.stopBoostBtn : bs.promoteBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => onEditListing(listing)}
            className="px-3 py-1.5 rounded-lg border border-mk-border-strong bg-white hover:border-mk-primary text-mk-body font-medium cursor-pointer"
          >
            {ui.edit}
          </button>
          <button
            type="button"
            onClick={() => onRenewListing(listing.id)}
            className="px-3 py-1.5 rounded-lg border border-mk-border-strong bg-white hover:border-mk-primary text-mk-primary font-medium cursor-pointer"
          >
            {ui.renew60}
          </button>
          <button
            type="button"
            onClick={() => onDeleteListing(listing.id)}
            className="px-3 py-1.5 rounded-lg border border-mk-warn-text/40 bg-white text-mk-warn-text font-medium cursor-pointer"
          >
            {ui.delete}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-xl border border-mk-border p-3">
            <ListingVisual
              src={listing.images[0]}
              alt={displayTitle}
              listingCode={listing.listingCode}
              listingType={listing.listingType}
              subcategoryId={listing.subcategoryId}
              subcategoryLabel={listing.subcategoryLabel}
              lang={lang}
              aspectClass="aspect-[4/3]"
            />
          </div>

          <section className="bg-white rounded-xl border border-mk-border p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-mk-muted">
              <span>
                {listing.listingCode} · {displayLocation}{listing.subcategoryLabel ? ` · ${listing.subcategoryLabel}` : ''} · {listing.views} {ui.viewsLabel} · {listing.leadsCount} {ui.inquiriesLabel}
              </span>
              <span>{ui.expiresLabel} {listing.expiresAt}</span>
            </div>

            <h1 className="text-2xl font-bold text-mk-text leading-snug">{displayTitle}</h1>
            <p className="text-[15px] leading-relaxed text-mk-body whitespace-pre-line">
              {listing.description}
            </p>

            {attrRows.length > 0 && (
              <div className="pt-4 border-t border-mk-border grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4">
                {attrRows.map((row) => (
                  <div key={row.label}>
                    <p className="text-xs text-mk-muted">{row.label}</p>
                    <p className="mt-0.5 text-sm font-medium text-mk-text font-latin tabular-nums">
                      {row.value}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {listing.riskSignals.length > 0 && (
              <div className="rounded-lg bg-mk-warn-bg text-mk-warn-text px-4 py-3 text-xs">
                {ui.trustSignalPrefix} {listing.riskSignals.join(', ')}. {ui.trustSignalSuffix}
              </div>
            )}
          </section>

          <section className="bg-white rounded-xl border border-mk-border p-6 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg font-semibold text-mk-text">{t.reviewsTitle}</h2>
              <span className="text-sm text-mk-muted font-latin tabular-nums flex items-center gap-1">
                <Star className="h-4 w-4 fill-mk-accent text-mk-accent" aria-hidden="true" />
                {listing.seller.rating.toFixed(1)} ({reviews.length})
              </span>
            </div>

            <form onSubmit={handleReview} className="space-y-3 border-b border-mk-border pb-5">
              <div className="flex items-center gap-2">
                <label htmlFor="review-rating" className="text-sm text-mk-body">{ui.ratingLabel}</label>
                <select
                  id="review-rating"
                  value={reviewRating}
                  onChange={(e) => setReviewRating(Number(e.target.value))}
                  className="rounded-lg border border-mk-border-strong bg-white px-3 py-1.5 text-sm text-mk-text"
                >
                  <option value={5}>{ui.rating5}</option>
                  <option value={4}>{ui.rating4}</option>
                  <option value={3}>{ui.rating3}</option>
                  <option value={2}>{ui.rating2}</option>
                  <option value={1}>{ui.rating1}</option>
                </select>
              </div>
              <textarea
                rows={2}
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder={ui.reviewPlaceholder}
                className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm text-mk-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mk-primary"
              />
              <div className="flex items-center justify-between gap-3">
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium rounded-lg bg-mk-primary text-white hover:bg-mk-primary-hover transition-colors cursor-pointer"
                >
                  {t.submitReview}
                </button>
                {reviewFeedback && <span className="text-xs text-mk-primary font-medium">{reviewFeedback}</span>}
              </div>
            </form>

            {reviews.length === 0 ? (
              <p className="text-sm text-mk-muted">{ui.noReviewsYet}</p>
            ) : (
              <div className="space-y-4">
                {reviews.map((rev) => (
                  <div key={rev.id} className="border-b last:border-b-0 border-mk-divider pb-3 last:pb-0">
                    <div className="flex items-center justify-between text-xs text-mk-muted">
                      <span className="font-semibold text-mk-text">{rev.authorName}</span>
                      <span className="font-latin tabular-nums">{rev.rating}/5 · {rev.createdAt.slice(0, 10)}</span>
                    </div>
                    <p className="mt-1 text-sm text-mk-body">{rev.comment}</p>
                    {rev.sellerReply ? (
                      <p className="mt-1.5 text-xs text-mk-muted pl-3">
                        {ui.sellerReplyLabel} {rev.sellerReply}
                      </p>
                    ) : (
                      <div className="mt-2 flex gap-2">
                        <input
                          type="text"
                          value={replyDrafts[rev.id] ?? ''}
                          onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [rev.id]: e.target.value }))}
                          placeholder={ui.replyPlaceholder}
                          className="flex-1 rounded-lg border border-mk-border px-2.5 py-1 text-xs"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            const txt = (replyDrafts[rev.id] ?? '').trim();
                            if (!txt) return;
                            await onReplyReview(rev.id, txt);
                            setReplyDrafts((prev) => ({ ...prev, [rev.id]: '' }));
                          }}
                          className="px-2.5 py-1 rounded-lg border border-mk-primary text-mk-primary text-xs font-medium cursor-pointer"
                        >
                          {ui.replyBtn}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="lg:col-span-5 lg:sticky lg:top-20 space-y-5">
          <div className="bg-white rounded-xl border border-mk-border p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-2xl font-bold text-mk-text font-latin tabular-nums">
                  {formatEtb(listing.priceEtb, lang)}
                  {listing.listingType === 'rentals' && billingText && (
                    <span className="text-sm font-normal text-mk-muted"> / {billingText}</span>
                  )}
                </p>
                <p className="mt-1 text-xs text-mk-muted">
                  {listing.negotiable ? `${t.negotiable} · ` : ''}{ui.zeroCommissionDirect}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onToggleSave(listing.id)}
                className={`min-h-[40px] px-3 py-2 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  isSaved
                    ? 'border-mk-accent bg-mk-warn-bg/40 text-mk-warn-text'
                    : 'border-mk-border-strong bg-white text-mk-body hover:border-mk-primary'
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${isSaved ? 'fill-mk-accent text-mk-accent' : ''}`} aria-hidden="true" />
                <span>{isSaved ? t.savedItem : t.saveItem}</span>
              </button>
            </div>

            <div className="pt-4 border-t border-mk-border space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-mk-text text-[15px]">
                  {listing.seller.orgName || listing.seller.name}
                </span>
                {isVerified && (
                  <CheckCircle2 className="h-4 w-4 text-mk-secondary shrink-0" strokeWidth={2.2} aria-label={tierLabel} />
                )}
                {(listing.seller.role === 'merchant' || listing.seller.role === 'enterprise') && (
                  <span className="rounded bg-mk-secondary/10 text-mk-secondary px-1.5 py-0.5 text-[10px] font-semibold">
                    {listing.seller.role === 'enterprise' ? bs.enterpriseBadge : bs.shopBadge}
                    {listing.seller.branchCount && listing.seller.branchCount > 1
                      ? ` · ${listing.seller.branchCount} ${bs.branchesSuffix}`
                      : ''}
                  </span>
                )}
              </div>
              <p className="text-xs text-mk-muted">
                {tierLabel} · {listing.seller.responseRate}% {ui.responseRateLabel} · {ui.memberSinceLabel} {listing.seller.memberSince}
              </p>
              <p className="text-xs text-mk-muted flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{displayLocation}</span>
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleRevealPhone}
                className="w-full min-h-[44px] rounded-lg bg-mk-primary text-white font-semibold text-sm hover:bg-mk-primary-hover transition-colors inline-flex items-center justify-center gap-2 cursor-pointer font-latin tabular-nums"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                <span>
                  {phoneRevealed ? formatEthiopianPhone(listing.seller.phone) : `${t.revealPhone} (${maskPhoneNumber(listing.seller.phone)})`}
                </span>
              </button>

              {(listing.seller.role === 'merchant' || listing.seller.role === 'enterprise') && onRequestProforma && (
                <button
                  type="button"
                  onClick={() =>
                    onRequestProforma(
                      listing.seller.id,
                      listing.seller.orgName || listing.seller.name,
                      listing.seller.role as 'merchant' | 'enterprise',
                      displayTitle
                    )
                  }
                  className={`w-full min-h-[42px] rounded-lg border font-bold text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer ${
                    listing.seller.role === 'enterprise'
                      ? 'border-mk-secondary bg-[#E9F5EE] text-mk-secondary hover:bg-[#d8efe2]'
                      : 'border-mk-primary bg-[#FFF1E8] text-mk-primary hover:bg-[#ffe3d1]'
                  }`}
                >
                  <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {listing.seller.role === 'enterprise'
                      ? lang === 'am' || lang === 'ti'
                        ? 'የድርጅት ፕሮፎርማ (RFQ) ጠይቅ'
                        : 'Request B2B Proforma (RFQ)'
                      : lang === 'am' || lang === 'ti'
                        ? 'ፕሮፎርማ ጠይቅ (ዋጋ ዝርዝር)'
                        : 'Request Proforma Quote'}
                  </span>
                </button>
              )}

              <div className="grid grid-cols-3 gap-2">
                <a
                  href={`https://wa.me/${cleanPhoneDigits}?text=${encodeURIComponent(`Hello, I saw ${listing.listingCode} on Maraki Gebeya: ${listing.title}`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[40px] rounded-lg border border-mk-border-strong text-xs font-medium text-mk-body hover:border-mk-primary hover:text-mk-primary flex items-center justify-center transition-colors"
                >
                  WhatsApp
                </a>
                <a
                  href={`https://t.me/+${cleanPhoneDigits}`}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[40px] rounded-lg border border-mk-border-strong text-xs font-medium text-mk-body hover:border-mk-primary hover:text-mk-primary flex items-center justify-center transition-colors"
                >
                  Telegram
                </a>
                <a
                  href={`sms:${listing.seller.phone}?body=${encodeURIComponent(`Maraki Gebeya inquiry (${listing.listingCode}): ${listing.title}`)}`}
                  className="min-h-[40px] rounded-lg border border-mk-border-strong text-xs font-medium text-mk-body hover:border-mk-primary hover:text-mk-primary flex items-center justify-center transition-colors"
                >
                  SMS
                </a>
              </div>
            </div>

            {listing.listingType === 'jobs' && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await onApplyJob(listing.id, {
                    applicantName: applicantName.trim(),
                    phone: applicantPhone.trim(),
                    cvReference: cvFileLabel || ui.noCvAttached,
                    coverNote: coverNote.trim(),
                  });
                  if (res.ok) {
                    setJobFeedback(ui.appSubmitted);
                    setApplicantName('');
                    setCoverNote('');
                    setCvFileLabel('');
                  } else {
                    setJobFeedback(res.error || ui.appFailed);
                  }
                }}
                className="pt-4 border-t border-mk-border space-y-2.5"
              >
                <p className="text-xs font-semibold text-mk-text">{ui.applyJobTitle}</p>
                <input
                  type="text"
                  required
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  placeholder={ui.fullNamePlaceholder}
                  className="w-full rounded-lg border border-mk-border-strong px-3 py-1.5 text-xs"
                />
                <input
                  type="tel"
                  required
                  value={applicantPhone}
                  onChange={(e) => setApplicantPhone(e.target.value)}
                  placeholder={ui.phonePlaceholder}
                  className="w-full rounded-lg border border-mk-border-strong px-3 py-1.5 text-xs font-latin"
                />
                <label className="block rounded-lg border border-dashed border-mk-border-strong px-3 py-1.5 text-xs text-mk-muted cursor-pointer">
                  <span>{cvFileLabel || ui.attachCvLabel}</span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    className="hidden"
                    onChange={(e) => setCvFileLabel(e.target.files?.[0]?.name || '')}
                  />
                </label>
                <textarea
                  rows={2}
                  required
                  value={coverNote}
                  onChange={(e) => setCoverNote(e.target.value)}
                  placeholder={ui.coverNotePlaceholder}
                  className="w-full rounded-lg border border-mk-border-strong px-3 py-1.5 text-xs"
                />
                <button
                  type="submit"
                  className="w-full min-h-[40px] rounded-lg bg-mk-primary text-white text-xs font-semibold hover:bg-mk-primary-hover cursor-pointer"
                >
                  {ui.submitApplication}
                </button>
                {jobFeedback && <p className="text-xs text-mk-primary font-medium">{jobFeedback}</p>}
              </form>
            )}

            {listing.listingType === 'services' && (
              <div className="pt-4 border-t border-mk-border space-y-3">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-mk-text">{ss.quoteSectionTitle}</p>
                  <p className="text-[11px] leading-relaxed text-mk-muted">{ss.quoteSectionSubtitle}</p>
                </div>

                {quoteSubmitted ? (
                  <div className="rounded-lg bg-mk-primary-soft border border-mk-border p-3 space-y-2">
                    <p className="text-xs font-semibold text-mk-primary">{ss.quoteSentTitle}</p>
                    <p className="text-[11px] text-mk-body leading-relaxed">{ss.quoteSentDesc}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setQuoteSubmitted(false);
                        setQuoteError('');
                      }}
                      className="text-[11px] font-semibold text-mk-primary hover:underline cursor-pointer"
                    >
                      {ss.quoteSendAnother}
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const trimmedScope = quoteScope.trim();
                      if (trimmedScope.length < 10) {
                        setQuoteError(ss.quoteMinScopeError);
                        return;
                      }
                      setQuoteError('');
                      const parts = [
                        `[${ss.quoteSectionTitle}]`,
                        quoteDate ? `${ss.quoteDateLabel}: ${quoteDate}` : '',
                        quoteArea.trim() ? `${ss.quoteAreaLabel}: ${quoteArea.trim()}` : '',
                        quoteBudget.trim() ? `${ss.quoteBudgetLabel}: ${quoteBudget.trim()} ETB` : '',
                        `${ss.quoteScopeLabel}: ${trimmedScope}`,
                      ].filter(Boolean);
                      await onSendMessage(listing.id, parts.join(' | '), 'in_app');
                      setQuoteDate('');
                      setQuoteArea('');
                      setQuoteScope('');
                      setQuoteBudget('');
                      setQuoteSubmitted(true);
                    }}
                    className="space-y-2.5"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label htmlFor="quote-date" className="block text-[11px] font-medium text-mk-muted mb-1">
                          {ss.quoteDateLabel}
                        </label>
                        <input
                          id="quote-date"
                          type="date"
                          value={quoteDate}
                          onChange={(e) => setQuoteDate(e.target.value)}
                          className="w-full rounded-lg border border-mk-border-strong bg-white px-2.5 py-1.5 text-xs text-mk-text font-latin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mk-primary"
                        />
                      </div>
                      <div>
                        <label htmlFor="quote-area" className="block text-[11px] font-medium text-mk-muted mb-1">
                          {ss.quoteAreaLabel}
                        </label>
                        <input
                          id="quote-area"
                          type="text"
                          value={quoteArea}
                          onChange={(e) => setQuoteArea(e.target.value)}
                          placeholder={ss.quoteAreaPlaceholder}
                          className="w-full rounded-lg border border-mk-border-strong bg-white px-2.5 py-1.5 text-xs text-mk-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mk-primary"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="quote-scope" className="block text-[11px] font-medium text-mk-muted mb-1">
                        {ss.quoteScopeLabel}
                      </label>
                      <textarea
                        id="quote-scope"
                        rows={3}
                        value={quoteScope}
                        onChange={(e) => {
                          setQuoteScope(e.target.value);
                          if (quoteError) setQuoteError('');
                        }}
                        placeholder={ss.quoteScopePlaceholder}
                        className="w-full rounded-lg border border-mk-border-strong bg-white px-3 py-2 text-xs text-mk-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mk-primary"
                      />
                    </div>

                    <div>
                      <label htmlFor="quote-budget" className="block text-[11px] font-medium text-mk-muted mb-1">
                        {ss.quoteBudgetLabel}
                      </label>
                      <input
                        id="quote-budget"
                        type="number"
                        min={0}
                        value={quoteBudget}
                        onChange={(e) => setQuoteBudget(e.target.value)}
                        placeholder="5000"
                        className="w-full rounded-lg border border-mk-border-strong bg-white px-2.5 py-1.5 text-xs text-mk-text font-latin tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mk-primary"
                      />
                    </div>

                    {quoteError && <p className="text-[11px] text-mk-warn-text font-medium">{quoteError}</p>}

                    <button
                      type="submit"
                      className="w-full min-h-[40px] rounded-lg bg-mk-primary text-white text-xs font-semibold hover:bg-mk-primary-hover transition-colors cursor-pointer"
                    >
                      {ss.quoteSubmitBtn}
                    </button>
                  </form>
                )}

                <div className="rounded-lg bg-mk-bg border border-mk-border px-3 py-2 space-y-0.5">
                  <p className="text-[11px] font-semibold text-mk-text">{ss.portfolioNoteTitle}</p>
                  <p className="text-[11px] leading-relaxed text-mk-muted">{ss.portfolioNoteDesc}</p>
                </div>
              </div>
            )}

            {listing.listingType === 'books' && (
              <div className="rounded-lg bg-[#FAF3E8] border border-mk-border px-3.5 py-2.5 space-y-0.5">
                <p className="text-[11px] font-semibold text-[#8B4513]">{cs.booksPrintOnlyTitle}</p>
                <p className="text-[11px] leading-relaxed text-mk-body">{cs.bookSafetyNote}</p>
              </div>
            )}

            <form onSubmit={handleSendInApp} className="pt-4 border-t border-mk-border space-y-2.5">
              <label htmlFor="in-app-msg" className="text-xs font-semibold text-mk-text flex items-center gap-1.5">
                <MessageSquare className="h-3.5 w-3.5 text-mk-primary" aria-hidden="true" />
                <span>{t.sendMessage}</span>
              </label>
              <textarea
                id="in-app-msg"
                rows={2}
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder={ui.messagePlaceholder}
                className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm text-mk-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mk-primary"
              />
              <button
                type="submit"
                className="w-full min-h-[42px] rounded-lg bg-mk-accent text-mk-text font-semibold text-sm hover:bg-mk-accent-hover transition-colors cursor-pointer"
              >
                {t.sendMessage}
              </button>
              {messageSent && (
                <p className="text-xs text-mk-primary font-medium">{ui.messageRecorded}</p>
              )}
            </form>

            <div className="pt-4 border-t border-mk-border space-y-2.5">
              <p className="text-xs font-semibold text-mk-text flex items-center gap-1.5">
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.shareListing} {ui.manualShareSuffix}</span>
              </p>
              <div className="flex flex-wrap gap-2 text-xs">
                {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                  <button
                    type="button"
                    onClick={() => {
                      navigator.share({ title: displayTitle, text: shareText, url: shareUrl }).catch(() => {});
                    }}
                    className="px-3 py-1.5 rounded-lg bg-mk-primary text-white font-medium cursor-pointer"
                  >
                    {bs.nativeShareBtn}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleCopyShare}
                  className="px-3 py-1.5 rounded-lg border border-mk-border-strong hover:border-mk-primary text-mk-body cursor-pointer"
                >
                  {shareCopied ? ui.linkCopied : ui.copyLink}
                </button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg border border-mk-border-strong hover:border-mk-primary text-mk-body"
                >
                  {bs.whatsappShare}
                </a>
                <a
                  href={`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg border border-mk-border-strong hover:border-mk-primary text-mk-body"
                >
                  Telegram
                </a>
                <a
                  href={`https://x.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg border border-mk-border-strong hover:border-mk-primary text-mk-body"
                >
                  X
                </a>
                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg border border-mk-border-strong hover:border-mk-primary text-mk-body"
                >
                  Facebook
                </a>
              </div>
              <p className="text-[11px] text-mk-muted">{ui.socialOauthNote}</p>
            </div>

            <div className="pt-3 border-t border-mk-border">
              {reportDone ? (
                <p className="text-xs text-mk-primary">{ui.reportSubmitted}</p>
              ) : !showReport ? (
                <button
                  type="button"
                  onClick={() => setShowReport(true)}
                  className="inline-flex items-center gap-1.5 text-xs text-mk-muted hover:text-mk-warn-text cursor-pointer"
                >
                  <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.reportListing}</span>
                </button>
              ) : (
                <form onSubmit={handleReport} className="space-y-2.5">
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="w-full rounded-lg border border-mk-border-strong px-3 py-1.5 text-xs text-mk-text"
                  >
                    <option value="scam">{ui.reportReasonScam}</option>
                    <option value="duplicate">{ui.reportReasonDuplicate}</option>
                    <option value="prohibited">{ui.reportReasonProhibited}</option>
                    <option value="misleading">{ui.reportReasonMisleading}</option>
                  </select>
                  <input
                    type="text"
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    placeholder={ui.reportDetailsPlaceholder}
                    className="w-full rounded-lg border border-mk-border-strong px-3 py-1.5 text-xs text-mk-text"
                  />
                  <div className="flex gap-2">
                    <button type="submit" className="px-3 py-1.5 rounded-lg bg-mk-warn-text text-white text-xs font-medium cursor-pointer">
                      {ui.submitReport}
                    </button>
                    <button type="button" onClick={() => setShowReport(false)} className="px-3 py-1.5 rounded-lg border border-mk-border-strong text-xs cursor-pointer">
                      {ui.cancel}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>

          <p className="text-xs text-mk-muted px-1 leading-relaxed">{ui.safetyReminder}</p>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="pt-4 border-t border-mk-border space-y-4">
          <h2 className="text-lg font-semibold text-mk-text">{t.relatedListings}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {related.map((item) => (
              <ListingCard
                key={item.id}
                listing={item}
                locations={locations}
                lang={lang}
                t={t}
                isSaved={savedIds.includes(item.id)}
                onOpen={onOpenListing}
                onToggleSave={onToggleSave}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
