import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Briefcase,
  Building2,
  Check,
  ImagePlus,
  Package,
  Trash2,
  Truck,
  WifiOff,
  Wrench,
} from 'lucide-react';
import type { LanguageCode, ListingAttributes, ListingItem, ListingType, LocationNode, OfflineDraft } from '../types';
import type { TranslationPack } from '../i18n/translations';
import { UI_STRINGS, localizeListingType, localizeLocation } from '../i18n/uiStrings';
import { SERVICE_STRINGS, localizeSubcategoryLabel } from '../i18n/serviceStrings';
import { CATALOG_STRINGS, localizeBookSubcategory } from '../i18n/catalogStrings';
import { MARKET_CATEGORIES } from '../data/seed';
import { formatEtb, validateComposerInput } from '../utils/format';
import { processAndWatermarkImage } from '../utils/watermark';
import { generateClientUuid } from '../utils/indexedDb';
import { CUSTOM_LOCATION_ID, CUSTOM_SUBCATEGORY_ID } from '../utils/search';
import { LocationCombobox } from './LocationCombobox';
import { SubcategoryCombobox } from './SubcategoryCombobox';

interface ListingComposerProps {
  lang: LanguageCode;
  t: TranslationPack;
  locations: LocationNode[];
  isOffline: boolean;
  initialDraft?: OfflineDraft | null;
  editingListing?: ListingItem | null;
  defaultListingType?: ListingType;
  onPublish: (payload: {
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
  }) => Promise<{ ok: boolean; error?: string; fields?: Record<string, string> }>;
  onSaveDraft: (draft: OfflineDraft) => Promise<void>;
  onCancel: () => void;
}

const LISTING_TYPES: {
  id: ListingType;
  labelKey?: keyof TranslationPack;
  descKey: 'typeDescSales' | 'typeDescRentals' | 'typeDescServices' | 'typeDescJobs' | 'typeDescLogistics' | 'typeDescBooks';
  Icon: typeof Package;
}[] = [
  { id: 'sales', labelKey: 'sales', descKey: 'typeDescSales', Icon: Package },
  { id: 'books', descKey: 'typeDescBooks', Icon: BookOpen },
  { id: 'rentals', labelKey: 'rentals', descKey: 'typeDescRentals', Icon: Building2 },
  { id: 'services', labelKey: 'services', descKey: 'typeDescServices', Icon: Wrench },
  { id: 'jobs', labelKey: 'jobs', descKey: 'typeDescJobs', Icon: Briefcase },
  { id: 'logistics', labelKey: 'logistics', descKey: 'typeDescLogistics', Icon: Truck },
];

const DIGITAL_BOOK_PATTERN = /\b(pdf|ebook|e-book|epub|kindle|mobi|digital download|soft\s*copy)\b|ዲጂታል\s*ፋይል|ፒዲኤፍ/i;

export function ListingComposer({
  lang,
  t,
  locations,
  isOffline,
  initialDraft,
  editingListing,
  defaultListingType,
  onPublish,
  onSaveDraft,
  onCancel,
}: ListingComposerProps) {
  const ui = UI_STRINGS[lang];
  const cs = CATALOG_STRINGS[lang];
  const [step, setStep] = useState<1 | 2 | 3>(initialDraft || editingListing ? 2 : 1);
  const [clientUuid] = useState(initialDraft?.clientUuid ?? generateClientUuid());
  const [listingType, setListingType] = useState<ListingType>(
    editingListing?.listingType ?? initialDraft?.listingType ?? defaultListingType ?? 'sales'
  );
  const [subcategoryId, setSubcategoryId] = useState<string>(
    editingListing?.subcategoryId ?? initialDraft?.subcategoryId ?? ''
  );
  const [subcategoryLabel, setSubcategoryLabel] = useState<string>(
    editingListing?.subcategoryLabel ?? initialDraft?.subcategoryLabel ?? ''
  );
  const [title, setTitle] = useState(editingListing?.title ?? initialDraft?.title ?? '');
  const [description, setDescription] = useState(editingListing?.description ?? initialDraft?.description ?? '');
  const [priceEtb, setPriceEtb] = useState<string>(
    editingListing?.priceEtb ? String(editingListing.priceEtb) : initialDraft?.priceEtb ? String(initialDraft.priceEtb) : ''
  );
  const [negotiable, setNegotiable] = useState(editingListing?.negotiable ?? initialDraft?.negotiable ?? true);
  const initialLocId = editingListing?.locationId ?? initialDraft?.locationId ?? locations[0]?.id ?? 'loc-aa-bole';
  const initialIsCustom =
    initialLocId === CUSTOM_LOCATION_ID ||
    !locations.some((l) => l.id === initialLocId);
  const [locationId, setLocationId] = useState(initialLocId);
  const [customLocation, setCustomLocation] = useState(
    editingListing && initialIsCustom
      ? editingListing.locationLabel
      : initialDraft?.locationLabel ?? ''
  );
  const [attributes, setAttributes] = useState<ListingAttributes>(
    editingListing?.attributes ?? initialDraft?.attributes ?? { condition: 'new' }
  );
  const [images, setImages] = useState<string[]>(editingListing?.images ?? initialDraft?.images ?? []);
  const [uploadError, setUploadError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const availableSubs = MARKET_CATEGORIES.find((c) => c.listingType === listingType)?.subcategories ?? [];
  const validationMessages = {
    titleMin: ui.errTitleMin,
    descMin: ui.errDescMin,
    priceInvalid: ui.errPriceInvalid,
    locationReq: ui.errLocationReq,
  };

  function updateAttr<K extends keyof ListingAttributes>(key: K, value: ListingAttributes[K]) {
    setAttributes((prev) => ({ ...prev, [key]: value }));
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    setUploadError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (images.length >= 4) {
      setUploadError(ui.maxPhotosError);
      return;
    }
    const result = await processAndWatermarkImage(file, `MG-${clientUuid.slice(0, 4).toUpperCase()}`);
    if (result.error) {
      setUploadError(result.error);
      return;
    }
    setImages((prev) => [...prev, result.dataUrl]);
    e.target.value = '';
  }

  function handleNextToPreview() {
    const numericPrice = Number(priceEtb || (listingType === 'jobs' ? attributes.salaryMin || 0 : 0));
    const errs = validateComposerInput(
      { title, description, priceEtb: numericPrice, listingType, locationId },
      validationMessages
    );
    if (locationId === CUSTOM_LOCATION_ID && customLocation.trim().length < 2) {
      errs.locationId = ui.errLocationReq;
    }
    if (listingType === 'books' && DIGITAL_BOOK_PATTERN.test(`${title} ${description}`)) {
      errs.description = cs.digitalNotAllowedError;
    }
    setFieldErrors(errs);
    if (Object.keys(errs).length === 0) {
      setStep(3);
    }
  }

  async function handleSaveDraftLocal() {
    const numericPrice = Number(priceEtb || 0);
    await onSaveDraft({
      clientUuid,
      baseListingId: editingListing?.id ?? initialDraft?.baseListingId,
      baseUpdatedAt: editingListing?.updatedAt ?? initialDraft?.baseUpdatedAt,
      listingType,
      categoryId: `cat-${listingType}`,
      subcategoryId: subcategoryId || undefined,
      subcategoryLabel: subcategoryId === CUSTOM_SUBCATEGORY_ID ? subcategoryLabel.trim() : undefined,
      title: title.trim() || ui.untitledDraft,
      description: description.trim(),
      priceEtb: Number.isFinite(numericPrice) ? numericPrice : 0,
      negotiable,
      locationId,
      locationLabel: locationId === CUSTOM_LOCATION_ID ? customLocation.trim() : undefined,
      attributes,
      images,
      updatedAt: new Date().toISOString(),
      syncState: 'local',
    });
  }

  async function handlePublish() {
    const numericPrice = Number(priceEtb || (listingType === 'jobs' ? attributes.salaryMin || 0 : 0));
    const errs = validateComposerInput(
      { title, description, priceEtb: numericPrice, listingType, locationId },
      validationMessages
    );
    if (locationId === CUSTOM_LOCATION_ID && customLocation.trim().length < 2) {
      errs.locationId = ui.errLocationReq;
    }
    if (listingType === 'books' && DIGITAL_BOOK_PATTERN.test(`${title} ${description}`)) {
      errs.description = cs.digitalNotAllowedError;
    }
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setStep(2);
      return;
    }

    if (isOffline) {
      await handleSaveDraftLocal();
      return;
    }

    setSubmitting(true);
    setSubmitError('');
    const result = await onPublish({
      clientUuid,
      baseListingId: editingListing?.id ?? initialDraft?.baseListingId,
      baseUpdatedAt: editingListing?.updatedAt ?? initialDraft?.baseUpdatedAt,
      listingType,
      categoryId: `cat-${listingType}`,
      subcategoryId: subcategoryId || undefined,
      subcategoryLabel: subcategoryId === CUSTOM_SUBCATEGORY_ID ? subcategoryLabel.trim() : undefined,
      title: title.trim(),
      description: description.trim(),
      priceEtb: numericPrice,
      negotiable,
      locationId,
      locationLabel: locationId === CUSTOM_LOCATION_ID ? customLocation.trim() : undefined,
      attributes,
      images,
    });
    setSubmitting(false);
    if (!result.ok) {
      if (result.fields) setFieldErrors(result.fields);
      setSubmitError(result.error || ui.toastNetworkDraft);
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-2 text-sm font-medium text-mk-primary hover:underline cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t.backToMarket}</span>
        </button>
        <p className="text-xs text-mk-muted font-latin tabular-nums">{ui.stepOfLabel} {step} / 3</p>
      </div>

      <div className="relative flex items-start justify-between px-2">
        <div aria-hidden="true" className="absolute top-4 left-[16.666%] right-[16.666%] h-0.5 bg-mk-border" />
        <div
          aria-hidden="true"
          className="absolute top-4 left-[16.666%] h-0.5 bg-mk-secondary transition-all duration-300"
          style={{ width: step === 1 ? '0%' : step === 2 ? '33.333%' : '66.666%' }}
        />
        {[
          { num: 1, label: t.step1Title },
          { num: 2, label: t.step2Title },
          { num: 3, label: t.step3Title },
        ].map((item) => {
          const active = step === item.num;
          const done = step > item.num;
          return (
            <button
              key={item.num}
              type="button"
              onClick={() => { if (item.num < step) setStep(item.num as 1 | 2 | 3); }}
              className="relative z-10 flex flex-col items-center gap-1.5 text-center w-1/3 cursor-pointer"
            >
              <span
                className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold font-latin tabular-nums transition-colors ${
                  done
                    ? 'bg-mk-secondary text-white'
                    : active
                      ? 'bg-mk-primary text-white ring-4 ring-mk-primary/15'
                      : 'bg-white border-2 border-mk-border text-mk-muted'
                }`}
              >
                {done ? <Check className="h-4 w-4" strokeWidth={2.6} /> : item.num}
              </span>
              <span
                className={`text-[11px] sm:text-xs leading-tight ${
                  active ? 'text-mk-text font-bold' : done ? 'text-mk-secondary font-semibold' : 'text-mk-muted'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>

      <div className="bg-white rounded-xl border border-mk-border p-6 space-y-6">
        {isOffline && (
          <div className="rounded-lg bg-mk-warn-bg text-mk-warn-text px-4 py-3 text-xs flex items-center gap-2">
            <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.offlineBanner}</span>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <h1 className="text-xl font-bold text-mk-text">{t.step1Title}</h1>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {LISTING_TYPES.map((type) => {
                const Icon = type.Icon;
                const selected = listingType === type.id;
                return (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => {
                      setListingType(type.id);
                      setSubcategoryId('');
                      setSubcategoryLabel('');
                      setAttributes(
                        type.id === 'sales'
                          ? { condition: 'new' }
                          : type.id === 'books'
                            ? { condition: 'like_new', binding: 'paperback' }
                            : {}
                      );
                    }}
                    className={`flex items-start gap-3 p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-mk-primary bg-mk-primary/[0.04]'
                        : 'border-mk-border bg-white hover:border-mk-border-strong'
                    }`}
                  >
                    <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${selected ? 'text-mk-primary' : 'text-mk-muted'}`} strokeWidth={1.8} />
                    <div>
                      <p className="text-sm font-semibold text-mk-text">
                        {type.id === 'books' ? cs.booksTabLabel : String(t[type.labelKey!])}
                      </p>
                      <p className="mt-0.5 text-xs text-mk-muted">
                        {type.descKey === 'typeDescBooks' ? cs.typeDescBooks : ui[type.descKey]}
                      </p>
                    </div>
                    {selected && <Check className="h-4 w-4 text-mk-primary ml-auto shrink-0" />}
                  </button>
                );
              })}
            </div>
            <div className="pt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="min-h-[44px] px-6 rounded-lg bg-mk-accent text-mk-text font-semibold text-sm hover:bg-mk-accent-hover transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <span>{t.nextStep}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <h1 className="text-xl font-bold text-mk-text">{t.step2Title}</h1>

            <div className="space-y-4">
              <div>
                <label htmlFor="composer-title" className="block text-sm font-medium text-mk-text mb-1">
                  {ui.titleLabel}
                </label>
                <input
                  id="composer-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={ui.titlePlaceholder}
                  className="w-full rounded-lg border border-mk-border-strong px-3.5 py-2.5 text-sm text-mk-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mk-primary"
                />
                {fieldErrors.title && <p className="mt-1 text-xs text-mk-warn-text">{fieldErrors.title}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="composer-price" className="block text-sm font-medium text-mk-text mb-1">
                    {listingType === 'jobs' ? ui.salaryMonthlyLabel : ui.priceEtbLabel}
                  </label>
                  <input
                    id="composer-price"
                    type="number"
                    min={0}
                    value={priceEtb}
                    onChange={(e) => setPriceEtb(e.target.value)}
                    placeholder="45000"
                    className="w-full rounded-lg border border-mk-border-strong px-3.5 py-2.5 text-sm text-mk-text font-latin tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mk-primary"
                  />
                  {fieldErrors.priceEtb && <p className="mt-1 text-xs text-mk-warn-text">{fieldErrors.priceEtb}</p>}
                </div>

                <div>
                  <label htmlFor="composer-location" className="block text-sm font-medium text-mk-text mb-1">
                    {ui.locationLabel}
                  </label>
                  <LocationCombobox
                    id="composer-location"
                    lang={lang}
                    locations={locations}
                    valueId={locationId}
                    customLabel={customLocation}
                    mode="select"
                    showHelper
                    inputClassName="rounded-lg border border-mk-border-strong bg-white py-2.5 text-sm text-mk-text placeholder:text-mk-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mk-primary"
                    onChange={({ locationId: nextId, customLabel: nextCustom }) => {
                      setLocationId(nextId);
                      setCustomLocation(nextCustom);
                      if (fieldErrors.locationId && nextId) {
                        setFieldErrors((prev) => {
                          const copy = { ...prev };
                          delete copy.locationId;
                          return copy;
                        });
                      }
                    }}
                  />
                  {fieldErrors.locationId && <p className="mt-1 text-xs text-mk-warn-text">{fieldErrors.locationId}</p>}
                </div>
              </div>

              <div>
                <label htmlFor="composer-subcat" className="block text-sm font-medium text-mk-text mb-1">
                  {ui.subcategoryLabel}
                </label>
                <SubcategoryCombobox
                  id="composer-subcat"
                  lang={lang}
                  listingType={listingType}
                  subcategories={availableSubs}
                  valueId={subcategoryId}
                  customLabel={subcategoryLabel}
                  generalLabel={ui.generalOption}
                  onChange={({ subcategoryId: nextId, customLabel: nextCustom }) => {
                    setSubcategoryId(nextId);
                    setSubcategoryLabel(nextCustom);
                  }}
                />
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-mk-body cursor-pointer">
                <input
                  type="checkbox"
                  checked={negotiable}
                  onChange={(e) => setNegotiable(e.target.checked)}
                  className="h-4 w-4 accent-mk-primary"
                />
                <span>{t.negotiable}</span>
              </label>

              <div className="pt-3 border-t border-mk-border grid grid-cols-1 sm:grid-cols-2 gap-4">
                {listingType === 'sales' && (
                  <>
                    <div className="sm:col-span-2">
                      <p className="block text-xs font-medium text-mk-muted mb-2">{ui.attrCondition}</p>
                      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={ui.attrCondition}>
                        {(
                          [
                            { id: 'new', label: ui.condNew },
                            { id: 'like_new', label: ui.condLikeNew },
                            { id: 'used', label: ui.condUsed },
                            { id: 'refurbished', label: ui.condRefurbished },
                          ] as const
                        ).map((opt) => {
                          const selected = (attributes.condition ?? 'new') === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              role="radio"
                              aria-checked={selected}
                              onClick={() => updateAttr('condition', opt.id)}
                              className={`min-h-[38px] px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                                selected
                                  ? 'bg-mk-primary border-mk-primary text-white'
                                  : 'bg-white border-mk-border-strong text-mk-body hover:border-mk-primary'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="attr-brand" className="block text-xs font-medium text-mk-muted mb-1">{ui.brandLabel}</label>
                      <input
                        id="attr-brand"
                        type="text"
                        value={attributes.brand ?? ''}
                        onChange={(e) => updateAttr('brand', e.target.value)}
                        placeholder={ui.brandPlaceholder}
                        className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm"
                      />
                    </div>
                  </>
                )}

                {listingType === 'rentals' && (
                  <>
                    <div>
                      <label htmlFor="attr-billing" className="block text-xs font-medium text-mk-muted mb-1">{ui.billingPeriodLabel}</label>
                      <select
                        id="attr-billing"
                        value={attributes.billingPeriod ?? 'monthly'}
                        onChange={(e) => updateAttr('billingPeriod', e.target.value as ListingAttributes['billingPeriod'])}
                        className="w-full rounded-lg border border-mk-border-strong bg-white px-3 py-2 text-sm"
                      >
                        <option value="hourly">{ui.periodHourly}</option>
                        <option value="daily">{ui.periodDaily}</option>
                        <option value="monthly">{ui.periodMonthly}</option>
                        <option value="yearly">{ui.periodYearly}</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="attr-deposit" className="block text-xs font-medium text-mk-muted mb-1">{ui.depositEtbLabel}</label>
                      <input
                        id="attr-deposit"
                        type="number"
                        value={attributes.depositEtb ?? ''}
                        onChange={(e) => updateAttr('depositEtb', Number(e.target.value))}
                        placeholder="50000"
                        className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm tabular-nums"
                      />
                    </div>
                  </>
                )}

                {listingType === 'services' && (
                  <>
                    <div className="sm:col-span-2">
                      <p className="block text-xs font-medium text-mk-muted mb-2">{SERVICE_STRINGS[lang].pricingTypeLabel}</p>
                      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={SERVICE_STRINGS[lang].pricingTypeLabel}>
                        {(
                          [
                            { id: 'fixed', label: SERVICE_STRINGS[lang].priceFixed },
                            { id: 'hourly', label: SERVICE_STRINGS[lang].priceHourly },
                            { id: 'quote', label: SERVICE_STRINGS[lang].priceQuote },
                          ] as const
                        ).map((opt) => {
                          const selected = (attributes.pricingType ?? 'fixed') === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              role="radio"
                              aria-checked={selected}
                              onClick={() => updateAttr('pricingType', opt.id)}
                              className={`min-h-[38px] px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                                selected
                                  ? 'bg-mk-primary border-mk-primary text-white'
                                  : 'bg-white border-mk-border-strong text-mk-body hover:border-mk-primary'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div>
                      <label htmlFor="attr-area" className="block text-xs font-medium text-mk-muted mb-1">{ui.serviceAreaLabel}</label>
                      <input
                        id="attr-area"
                        type="text"
                        value={attributes.serviceArea ?? ''}
                        onChange={(e) => updateAttr('serviceArea', e.target.value)}
                        placeholder={ui.serviceAreaPlaceholder}
                        className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="attr-exp" className="block text-xs font-medium text-mk-muted mb-1">{ui.experienceYearsLabel}</label>
                      <input
                        id="attr-exp"
                        type="number"
                        value={attributes.experienceYears ?? ''}
                        onChange={(e) => updateAttr('experienceYears', Number(e.target.value))}
                        className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm tabular-nums"
                      />
                    </div>
                  </>
                )}

                {listingType === 'jobs' && (
                  <>
                    <div>
                      <label htmlFor="attr-emp" className="block text-xs font-medium text-mk-muted mb-1">{ui.employmentTypeLabel}</label>
                      <select
                        id="attr-emp"
                        value={attributes.employmentType ?? 'full_time'}
                        onChange={(e) => updateAttr('employmentType', e.target.value as ListingAttributes['employmentType'])}
                        className="w-full rounded-lg border border-mk-border-strong bg-white px-3 py-2 text-sm"
                      >
                        <option value="full_time">{ui.empFullTime}</option>
                        <option value="part_time">{ui.empPartTime}</option>
                        <option value="contract">{ui.empContract}</option>
                        <option value="remote">{ui.empRemote}</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="attr-deadline" className="block text-xs font-medium text-mk-muted mb-1">{ui.deadlineLabel}</label>
                      <input
                        id="attr-deadline"
                        type="date"
                        value={attributes.deadline ?? ''}
                        onChange={(e) => updateAttr('deadline', e.target.value)}
                        className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm font-latin"
                      />
                    </div>
                  </>
                )}

                {listingType === 'logistics' && (
                  <>
                    <div>
                      <label htmlFor="attr-origin" className="block text-xs font-medium text-mk-muted mb-1">{ui.routeLabel}</label>
                      <input
                        id="attr-origin"
                        type="text"
                        value={attributes.destinationLocation ?? ''}
                        onChange={(e) => updateAttr('destinationLocation', e.target.value)}
                        placeholder={ui.routePlaceholder}
                        className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="attr-payload" className="block text-xs font-medium text-mk-muted mb-1">{ui.payloadKgLabel}</label>
                      <input
                        id="attr-payload"
                        type="number"
                        value={attributes.payloadKg ?? ''}
                        onChange={(e) => updateAttr('payloadKg', Number(e.target.value))}
                        placeholder="5000"
                        className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm tabular-nums"
                      />
                    </div>
                  </>
                )}

                {listingType === 'books' && (
                  <>
                    <div className="sm:col-span-2 rounded-lg border border-[#8B4513]/25 bg-[#FAF3E8] px-3.5 py-2.5 text-xs text-[#5C2E0E] flex items-start gap-2">
                      <BookOpen className="h-4 w-4 shrink-0 mt-0.5 text-[#8B4513]" aria-hidden="true" />
                      <div>
                        <p className="font-bold">{cs.booksPrintOnlyTitle}</p>
                        <p className="opacity-90 mt-0.5">{cs.booksPrintOnlyNote}</p>
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <p className="block text-xs font-medium text-mk-muted mb-2">{ui.attrCondition}</p>
                      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={ui.attrCondition}>
                        {(
                          [
                            { id: 'new', label: ui.condNew },
                            { id: 'like_new', label: ui.condLikeNew },
                            { id: 'used', label: ui.condUsed },
                          ] as const
                        ).map((opt) => {
                          const selected = (attributes.condition ?? 'like_new') === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              role="radio"
                              aria-checked={selected}
                              onClick={() => updateAttr('condition', opt.id)}
                              className={`min-h-[38px] px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                                selected
                                  ? 'bg-mk-primary border-mk-primary text-white'
                                  : 'bg-white border-mk-border-strong text-mk-body hover:border-mk-primary'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <p className="block text-xs font-medium text-mk-muted mb-2">{cs.bindingLabel}</p>
                      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={cs.bindingLabel}>
                        {(
                          [
                            { id: 'hardcover', label: cs.bindingHardcover },
                            { id: 'paperback', label: cs.bindingPaperback },
                          ] as const
                        ).map((opt) => {
                          const selected = (attributes.binding ?? 'paperback') === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              role="radio"
                              aria-checked={selected}
                              onClick={() => updateAttr('binding', opt.id)}
                              className={`min-h-[38px] px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                                selected
                                  ? 'bg-mk-primary border-mk-primary text-white'
                                  : 'bg-white border-mk-border-strong text-mk-body hover:border-mk-primary'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label htmlFor="attr-author" className="block text-xs font-medium text-mk-muted mb-1">{cs.authorLabel}</label>
                      <input
                        id="attr-author"
                        type="text"
                        value={attributes.author ?? ''}
                        onChange={(e) => updateAttr('author', e.target.value)}
                        placeholder={cs.authorPlaceholder}
                        className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="attr-publisher" className="block text-xs font-medium text-mk-muted mb-1">{cs.publisherLabel}</label>
                      <input
                        id="attr-publisher"
                        type="text"
                        value={attributes.publisher ?? ''}
                        onChange={(e) => updateAttr('publisher', e.target.value)}
                        placeholder={cs.publisherPlaceholder}
                        className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="attr-book-lang" className="block text-xs font-medium text-mk-muted mb-1">{cs.bookLangLabel}</label>
                      <input
                        id="attr-book-lang"
                        type="text"
                        value={attributes.bookLanguage ?? ''}
                        onChange={(e) => updateAttr('bookLanguage', e.target.value)}
                        placeholder={cs.bookLangPlaceholder}
                        className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="attr-isbn" className="block text-xs font-medium text-mk-muted mb-1">{cs.isbnLabel}</label>
                      <input
                        id="attr-isbn"
                        type="text"
                        value={attributes.isbn ?? ''}
                        onChange={(e) => updateAttr('isbn', e.target.value)}
                        placeholder="978-99944-..."
                        className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm font-latin"
                      />
                    </div>
                    <div>
                      <label htmlFor="attr-pub-year" className="block text-xs font-medium text-mk-muted mb-1">{cs.publishYearLabel}</label>
                      <input
                        id="attr-pub-year"
                        type="number"
                        min={1900}
                        max={2030}
                        value={attributes.publishYear ?? ''}
                        onChange={(e) => updateAttr('publishYear', e.target.value ? Number(e.target.value) : undefined)}
                        placeholder="2016"
                        className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm font-latin tabular-nums"
                      />
                    </div>
                    <div>
                      <label htmlFor="attr-pages" className="block text-xs font-medium text-mk-muted mb-1">{cs.pagesLabel}</label>
                      <input
                        id="attr-pages"
                        type="number"
                        min={1}
                        value={attributes.pages ?? ''}
                        onChange={(e) => updateAttr('pages', e.target.value ? Number(e.target.value) : undefined)}
                        placeholder="320"
                        className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm font-latin tabular-nums"
                      />
                    </div>
                  </>
                )}
              </div>

              <div>
                <label htmlFor="composer-desc" className="block text-sm font-medium text-mk-text mb-1">
                  {ui.descriptionLabel}
                </label>
                <textarea
                  id="composer-desc"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={ui.descriptionPlaceholder}
                  className="w-full rounded-lg border border-mk-border-strong px-3.5 py-2.5 text-sm text-mk-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mk-primary"
                />
                {fieldErrors.description && <p className="mt-1 text-xs text-mk-warn-text">{fieldErrors.description}</p>}
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium text-mk-text">{ui.photosLabel}</p>
                <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-1">
                  <label className="shrink-0 h-24 w-24 rounded-xl border-2 border-dashed border-mk-border-strong bg-mk-bg hover:border-mk-primary hover:bg-mk-primary-soft/40 flex flex-col items-center justify-center gap-1.5 text-[11px] font-medium text-mk-muted cursor-pointer text-center px-1 transition-colors">
                    <ImagePlus className="h-5 w-5 text-mk-primary" aria-hidden="true" />
                    <span className="leading-tight">{ui.addPhoto}</span>
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleImageUpload} />
                  </label>
                  {images.map((src, idx) => (
                    <div key={idx} className="relative shrink-0 h-24 w-28 rounded-xl overflow-hidden border border-mk-border bg-white">
                      <img src={src} alt={`${idx + 1}`} className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label={ui.delete}
                        className="absolute top-1.5 right-1.5 rounded-full bg-mk-text/75 p-1 text-white cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
                {uploadError && <p className="text-xs text-mk-warn-text">{uploadError}</p>}
              </div>
            </div>

            <div className="pt-4 flex flex-wrap items-center justify-between gap-3 border-t border-mk-border">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="min-h-[42px] px-4 rounded-lg border border-mk-border-strong text-sm font-medium text-mk-body cursor-pointer"
              >
                {t.prevStep}
              </button>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleSaveDraftLocal}
                  className="min-h-[42px] px-4 rounded-lg border border-mk-primary text-sm font-medium text-mk-primary hover:bg-mk-primary/5 cursor-pointer"
                >
                  {t.saveDraftOffline}
                </button>
                <button
                  type="button"
                  onClick={handleNextToPreview}
                  className="min-h-[44px] px-6 rounded-lg bg-mk-accent text-mk-text font-semibold text-sm hover:bg-mk-accent-hover transition-colors inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>{t.nextStep}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <h1 className="text-xl font-bold text-mk-text">{t.step3Title}</h1>

            <div className="rounded-xl border border-mk-border p-4 space-y-3 bg-mk-bg">
              {images[0] && (
                <img
                  src={images[0]}
                  alt={title}
                  className="w-full max-h-64 object-cover rounded-lg"
                />
              )}
              <p className="text-xs text-mk-muted">
                {localizeListingType(listingType, lang)}
                {subcategoryLabel
                  ? ` · ${subcategoryLabel}`
                  : subcategoryId
                    ? (() => {
                        const s = availableSubs.find((x) => x.id === subcategoryId);
                        if (!s) return '';
                        return ` · ${listingType === 'books' ? localizeBookSubcategory(s, lang) : localizeSubcategoryLabel(s, lang)}`;
                      })()
                    : ''}
                {' · '}
                {localizeLocation(locations, locationId, customLocation, lang)}
              </p>
              <h2 className="text-lg font-bold text-mk-text">{title}</h2>
              <p className="text-xl font-bold text-mk-primary font-latin tabular-nums">
                {formatEtb(Number(priceEtb || 0), lang)}
                {negotiable && <span className="ml-2 text-xs font-normal text-mk-muted">· {t.negotiable}</span>}
              </p>
              <p className="text-sm text-mk-body whitespace-pre-line">{description}</p>
              <p className="text-[11px] text-mk-muted pt-2 border-t border-mk-border font-latin">
                {ui.idempotencyNote} {clientUuid.slice(0, 12)}… · {ui.zeroCommissionDirect}
              </p>
            </div>

            {submitError && (
              <p className="text-xs text-mk-warn-text bg-mk-warn-bg rounded-lg px-3 py-2">{submitError}</p>
            )}

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="min-h-[42px] px-4 rounded-lg border border-mk-border-strong text-sm font-medium text-mk-body cursor-pointer"
              >
                {t.prevStep}
              </button>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleSaveDraftLocal}
                  className="min-h-[42px] px-4 rounded-lg border border-mk-primary text-sm font-medium text-mk-primary cursor-pointer"
                >
                  {t.saveDraftOffline}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handlePublish}
                  className="min-h-[44px] px-6 rounded-lg bg-mk-accent text-mk-text font-semibold text-sm hover:bg-mk-accent-hover transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {isOffline ? t.saveDraftOffline : submitting ? ui.publishingLabel : t.publishNow}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
