import { useState } from 'react';
import { Building2, CheckCircle2, FileSpreadsheet, Plus, Store, Trash2, X } from 'lucide-react';
import type { AuthUser, LanguageCode, ProformaLineItem, ProformaRequest, ProformaTargetType } from '../types';
import {
  ENTERPRISE_DELIVERY_TERMS,
  ENTERPRISE_PAYMENT_TERMS,
  MAX_PROFORMA_ITEMS,
  PROFORMA_UNITS,
} from '../utils/proforma';

export interface ProformaModalTarget {
  sellerId: string;
  sellerName: string;
  targetType: ProformaTargetType;
  initialItemName?: string;
}

interface ProformaModalProps {
  lang: LanguageCode;
  target: ProformaModalTarget;
  currentUser: AuthUser | null;
  onClose: () => void;
  onSubmit: (payload: {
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
  }) => Promise<ProformaRequest>;
}

interface DraftItem {
  key: string;
  name: string;
  specification: string;
  quantity: string;
  unit: string;
}

export function ProformaModal({ lang, target, currentUser, onClose, onSubmit }: ProformaModalProps) {
  const isAm = lang === 'am' || lang === 'ti';
  const isEnterprise = target.targetType === 'enterprise';

  const [title, setTitle] = useState(
    target.initialItemName
      ? isAm
        ? `${target.initialItemName} — ፕሮፎርማ`
        : `${target.initialItemName} — Proforma`
      : ''
  );
  const [requesterName, setRequesterName] = useState(currentUser?.name ?? '');
  const [requesterPhone, setRequesterPhone] = useState(currentUser?.phone ?? '');
  const [requesterEmail, setRequesterEmail] = useState(currentUser?.email ?? '');
  const [requesterCompany, setRequesterCompany] = useState('');
  const [requesterTin, setRequesterTin] = useState('');
  const [deliveryLocation, setDeliveryLocation] = useState('');
  const [neededByDate, setNeededByDate] = useState('');
  const [paymentTerms, setPaymentTerms] = useState('bank_transfer');
  const [deliveryTerms, setDeliveryTerms] = useState('buyer_location');
  const [includeVat, setIncludeVat] = useState(isEnterprise);
  const [notes, setNotes] = useState('');

  const [items, setItems] = useState<DraftItem[]>([
    {
      key: `row-${Date.now()}`,
      name: target.initialItemName ?? '',
      specification: '',
      quantity: '1',
      unit: isEnterprise ? 'set' : 'pcs',
    },
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<ProformaRequest | null>(null);

  const addItem = () => {
    if (items.length >= MAX_PROFORMA_ITEMS) return;
    setItems((prev) => [
      ...prev,
      {
        key: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: '',
        specification: '',
        quantity: '1',
        unit: 'pcs',
      },
    ]);
  };

  const updateItem = (key: string, patch: Partial<DraftItem>) => {
    setItems((prev) => prev.map((it) => (it.key === key ? { ...it, ...patch } : it)));
  };

  const removeItem = (key: string) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((it) => it.key !== key));
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const cleanedItems = items
      .map((it) => ({
        name: it.name.trim(),
        specification: it.specification.trim() || undefined,
        quantity: Number(it.quantity),
        unit: it.unit || 'pcs',
      }))
      .filter((it) => it.name.length > 0);

    if (requesterName.trim().length < 2) {
      setError(isAm ? 'እባክዎ ስምዎን በትክክል ያስገቡ።' : 'Please enter your full name.');
      return;
    }
    if (requesterPhone.trim().length < 7) {
      setError(isAm ? 'እባክዎ ትክክለኛ ስልክ ቁጥር ያስገቡ።' : 'Please enter a valid phone number.');
      return;
    }
    if (isEnterprise && requesterCompany.trim().length < 2) {
      setError(isAm ? 'ለድርጅት ፕሮፎርማ (RFQ) የድርጅትዎን ወይም የተቋምዎን ስም ያስገቡ።' : 'Please enter your organization/company name for an enterprise RFQ.');
      return;
    }
    if (cleanedItems.length === 0) {
      setError(isAm ? 'ቢያንስ አንድ የሚፈልጉትን እቃ ያስገቡ።' : 'Please add at least one item you need.');
      return;
    }
    for (const it of cleanedItems) {
      if (!Number.isFinite(it.quantity) || it.quantity <= 0) {
        setError(isAm ? `ለ“${it.name}” ትክክለኛ ብዛት ያስገቡ።` : `Enter a valid quantity for "${it.name}".`);
        return;
      }
    }

    setSubmitting(true);
    try {
      const created = await onSubmit({
        targetType: target.targetType,
        sellerId: target.sellerId,
        sellerName: target.sellerName,
        requesterName: requesterName.trim(),
        requesterPhone: requesterPhone.trim(),
        requesterEmail: requesterEmail.trim() || undefined,
        requesterCompany: isEnterprise ? requesterCompany.trim() : requesterCompany.trim() || undefined,
        requesterTin: requesterTin.trim() || undefined,
        title: title.trim() || cleanedItems[0].name,
        notes: notes.trim() || undefined,
        deliveryLocation: deliveryLocation.trim() || undefined,
        neededByDate: neededByDate || undefined,
        paymentTerms: isEnterprise ? paymentTerms : undefined,
        deliveryTerms: isEnterprise ? deliveryTerms : undefined,
        includeVat,
        items: cleanedItems,
      });
      setSubmitted(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : isAm ? 'ፕሮፎርማውን መላክ አልተቻለም።' : 'Could not send proforma request.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="proforma-modal-title"
    >
      <div className="w-full max-w-3xl bg-white rounded-2xl border border-mk-border shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Distinct header for Merchant vs Enterprise */}
        <div
          className={`px-5 py-4 flex items-start justify-between gap-3 border-b ${
            isEnterprise
              ? 'bg-[#E9F5EE] border-[#B7DFC7]'
              : 'bg-[#FFF1E8] border-[#F5CEB8]'
          }`}
        >
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`h-11 w-11 rounded-xl shrink-0 flex items-center justify-center ${
                isEnterprise ? 'bg-mk-secondary text-white' : 'bg-mk-primary text-white'
              }`}
            >
              {isEnterprise ? <Building2 className="h-5 w-5" aria-hidden="true" /> : <Store className="h-5 w-5" aria-hidden="true" />}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="proforma-modal-title" className="text-base sm:text-lg font-bold text-mk-text">
                  {isEnterprise
                    ? isAm
                      ? 'የድርጅት ፕሮፎርማ (RFQ) መጠየቂያ'
                      : 'Enterprise Proforma (RFQ) Request'
                    : isAm
                      ? 'የመርቸንት ሱቅ ፕሮፎርማ መጠየቂያ'
                      : 'Merchant Shop Proforma Request'}
                </h2>
                <span
                  className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${
                    isEnterprise ? 'bg-mk-secondary/15 text-mk-secondary' : 'bg-mk-primary/15 text-mk-primary'
                  }`}
                >
                  {isEnterprise ? (isAm ? 'B2B / ድርጅት' : 'B2B RFQ') : (isAm ? 'ሱቅ / ችርቻሮ' : 'Shop Quote')}
                </span>
              </div>
              <p className="text-xs text-mk-body mt-0.5 truncate">
                {isAm ? 'ወደ፡ ' : 'To: '}
                <span className="font-semibold text-mk-text">{target.sellerName}</span>
                {isEnterprise
                  ? isAm
                    ? ' — 15% VAT፣ TIN እና የክፍያ/ማስረከቢያ ውል ጋር'
                    : ' — with 15% VAT, TIN & payment/delivery terms'
                  : isAm
                    ? ' — የሚፈልጓቸውን እቃዎች ይፃፉ፣ ዋጋውን ሞልቶ ይመልስልዎታል'
                    : ' — list the items you need and receive a priced quote'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isAm ? 'ዝጋ' : 'Close'}
            className="h-9 w-9 rounded-lg border border-black/10 bg-white/80 hover:bg-white flex items-center justify-center text-mk-body cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {submitted ? (
          <div className="p-6 sm:p-8 text-center space-y-4 overflow-y-auto">
            <div className={`mx-auto h-14 w-14 rounded-2xl flex items-center justify-center ${isEnterprise ? 'bg-[#E9F5EE] text-mk-secondary' : 'bg-[#FFF1E8] text-mk-primary'}`}>
              <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-mk-text">
                {isAm ? 'የፕሮፎርማ ጥያቄዎ በተሳካ ሁኔታ ተልኳል!' : 'Proforma request sent!'}
              </h3>
              <p className="text-sm text-mk-muted">
                {isAm
                  ? `${target.sellerName} የተጠየቁትን ${submitted.items.length} እቃዎች ዋጋ ሞልቶ ይልክልዎታል።`
                  : `${target.sellerName} will review your ${submitted.items.length} item(s) and respond with pricing.`}
              </p>
            </div>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-mk-bg border border-mk-border font-latin tabular-nums text-sm font-bold text-mk-text">
              <FileSpreadsheet className="h-4 w-4 text-mk-primary" aria-hidden="true" />
              <span>{submitted.referenceCode}</span>
            </div>
            <p className="text-xs text-mk-muted max-w-md mx-auto">
              {currentUser
                ? isAm
                  ? `መልሱን በዳሽቦርድዎ “${isEnterprise ? 'የድርጅት ፕሮፎርማ (RFQ)' : 'የሱቅ ፕሮፎርማ'}” ክፍል መከታተል እና ማተም ይችላሉ።`
                  : `Track the response and print your quote in Dashboard → ${isEnterprise ? 'Enterprise RFQ' : 'Shop Proforma'}.`
                : isAm
                  ? 'ሻጩ/ድርጅቱ በስልክ ቁጥርዎ ያገኝዎታል። ለቀጣይ መከታተያ የማጣቀሻ ቁጥሩን ያስቀምጡ።'
                  : 'The seller will contact you via your phone number. Keep this reference code for follow-up.'}
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={onClose}
                className={`min-h-[42px] px-6 rounded-xl text-sm font-bold text-white cursor-pointer ${
                  isEnterprise ? 'bg-mk-secondary hover:opacity-95' : 'bg-mk-primary hover:bg-mk-primary-hover'
                }`}
              >
                {isAm ? 'እሺ፣ ዝጋ' : 'Done'}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-5 overflow-y-auto flex-1">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700" role="alert">
                {error}
              </div>
            )}

            {/* Requester details */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wide text-mk-muted">
                {isEnterprise ? (isAm ? '1. የድርጅት / ጠያቂ መረጃ' : '1. Organization / Buyer Info') : isAm ? '1. የጠያቂ መረጃ' : '1. Your Contact Info'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-medium text-mk-body mb-1">
                    {isAm ? 'ሙሉ ስም *' : 'Full Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={requesterName}
                    onChange={(e) => setRequesterName(e.target.value)}
                    placeholder={isAm ? 'ምሳሌ፡ አበበ ከበደ' : 'e.g. Abebe Kebede'}
                    className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm text-mk-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mk-primary"
                  />
                </div>
                <div>
                  <label className="block font-medium text-mk-body mb-1">
                    {isAm ? 'ስልክ ቁጥር *' : 'Phone Number *'}
                  </label>
                  <input
                    type="tel"
                    required
                    value={requesterPhone}
                    onChange={(e) => setRequesterPhone(e.target.value)}
                    placeholder="+251 911 000 000"
                    className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm font-latin text-mk-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mk-primary"
                  />
                </div>

                {isEnterprise && (
                  <>
                    <div>
                      <label className="block font-medium text-mk-body mb-1">
                        {isAm ? 'የድርጅት / ተቋም ስም *' : 'Company / Organization Name *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={requesterCompany}
                        onChange={(e) => setRequesterCompany(e.target.value)}
                        placeholder={isAm ? 'ምሳሌ፡ ኢትዮ ዴቨሎፕመንት ኃ/የተ/የግ/ማ' : 'e.g. Ethio Development PLC'}
                        className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm text-mk-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mk-secondary"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-mk-body mb-1">
                        {isAm ? 'TIN ቁጥር (ለሕጋዊ ፕሮፎርማ)' : 'TIN Number (optional)'}
                      </label>
                      <input
                        type="text"
                        value={requesterTin}
                        onChange={(e) => setRequesterTin(e.target.value)}
                        placeholder="0012345678"
                        className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm font-latin text-mk-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mk-secondary"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-medium text-mk-body mb-1">
                        {isAm ? 'ኢሜይል (አማራጭ)' : 'Official Email (optional)'}
                      </label>
                      <input
                        type="email"
                        value={requesterEmail}
                        onChange={(e) => setRequesterEmail(e.target.value)}
                        placeholder="procurement@company.com"
                        className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm font-latin text-mk-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mk-secondary"
                      />
                    </div>
                  </>
                )}

                <div className="sm:col-span-2">
                  <label className="block font-medium text-mk-body mb-1">
                    {isAm ? 'የጥያቄው ርዕስ' : 'Request Subject'}
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={
                      isEnterprise
                        ? isAm
                          ? 'ምሳሌ፡ የቢሮ ኮምፒውተር እና ፕሪንተር ግዥ (Q1 RFQ)'
                          : 'e.g. Office Laptops & Printers Procurement (Q1 RFQ)'
                        : isAm
                          ? 'ምሳሌ፡ የቤት ዕቃዎች / ስልክ እና መለዋወጫዎች ዋጋ መጠየቂያ'
                          : 'e.g. Electronics & Accessories Price Quote'
                    }
                    className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm text-mk-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mk-primary"
                  />
                </div>
              </div>
            </div>

            {/* Line Items */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wide text-mk-muted">
                  {isAm ? `2. የሚፈልጓቸው እቃዎች (${items.length}/${MAX_PROFORMA_ITEMS})` : `2. Requested Items (${items.length}/${MAX_PROFORMA_ITEMS})`}
                </h3>
                <button
                  type="button"
                  onClick={addItem}
                  disabled={items.length >= MAX_PROFORMA_ITEMS}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50 ${
                    isEnterprise
                      ? 'bg-[#E9F5EE] text-mk-secondary hover:bg-[#d8efe2]'
                      : 'bg-[#FFF1E8] text-mk-primary hover:bg-[#ffe4d2]'
                  }`}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isAm ? 'እቃ ጨምር' : 'Add item'}</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {items.map((it, idx) => (
                  <div
                    key={it.key}
                    className="rounded-xl border border-mk-border bg-mk-bg/50 p-3 grid grid-cols-12 gap-2 items-start"
                  >
                    <div className="col-span-12 sm:col-span-4">
                      <label className="block text-[10px] font-semibold text-mk-muted mb-1">
                        {isAm ? `እቃ #${idx + 1} *` : `Item #${idx + 1} *`}
                      </label>
                      <input
                        type="text"
                        required
                        value={it.name}
                        onChange={(e) => updateItem(it.key, { name: e.target.value })}
                        placeholder={isAm ? 'የእቃው ስም (ምሳሌ፡ ላፕቶፕ HP i7)' : 'Item name (e.g. HP i7 Laptop)'}
                        className="w-full rounded-lg border border-mk-border-strong bg-white px-2.5 py-1.5 text-xs sm:text-sm text-mk-text"
                      />
                    </div>
                    <div className="col-span-12 sm:col-span-3">
                      <label className="block text-[10px] font-semibold text-mk-muted mb-1">
                        {isEnterprise ? (isAm ? 'ስፔስፊኬሽን / ብራንድ' : 'Spec / Model') : isAm ? 'ዝርዝር (ቀለም/መጠን)' : 'Size / Color'}
                      </label>
                      <input
                        type="text"
                        value={it.specification}
                        onChange={(e) => updateItem(it.key, { specification: e.target.value })}
                        placeholder={isEnterprise ? '16GB RAM / 512GB' : isAm ? 'ጥቁር / Original' : 'Black / Original'}
                        className="w-full rounded-lg border border-mk-border-strong bg-white px-2.5 py-1.5 text-xs sm:text-sm text-mk-text"
                      />
                    </div>
                    <div className="col-span-5 sm:col-span-2">
                      <label className="block text-[10px] font-semibold text-mk-muted mb-1">
                        {isAm ? 'ብዛት *' : 'Qty *'}
                      </label>
                      <input
                        type="number"
                        min={1}
                        step="any"
                        required
                        value={it.quantity}
                        onChange={(e) => updateItem(it.key, { quantity: e.target.value })}
                        className="w-full rounded-lg border border-mk-border-strong bg-white px-2.5 py-1.5 text-xs sm:text-sm font-latin tabular-nums text-mk-text"
                      />
                    </div>
                    <div className="col-span-5 sm:col-span-2">
                      <label className="block text-[10px] font-semibold text-mk-muted mb-1">
                        {isAm ? 'መለኪያ' : 'Unit'}
                      </label>
                      <select
                        value={it.unit}
                        onChange={(e) => updateItem(it.key, { unit: e.target.value })}
                        className="w-full rounded-lg border border-mk-border-strong bg-white px-2 py-1.5 text-xs text-mk-text"
                      >
                        {PROFORMA_UNITS.map((u) => (
                          <option key={u.value} value={u.value}>
                            {isAm ? u.labelAm : u.labelEn}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-2 sm:col-span-1 flex items-end justify-end pt-5">
                      <button
                        type="button"
                        onClick={() => removeItem(it.key)}
                        disabled={items.length <= 1}
                        aria-label={isAm ? 'አስወግድ' : 'Remove'}
                        className="h-8 w-8 rounded-lg border border-mk-border bg-white text-mk-muted hover:text-red-600 hover:border-red-200 flex items-center justify-center cursor-pointer disabled:opacity-30"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Terms & Delivery */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wide text-mk-muted">
                {isAm ? '3. ማስረከቢያ እና ውል' : '3. Delivery & Terms'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-medium text-mk-body mb-1">
                    {isAm ? 'የሚደርስበት ቦታ' : 'Delivery Location'}
                  </label>
                  <input
                    type="text"
                    value={deliveryLocation}
                    onChange={(e) => setDeliveryLocation(e.target.value)}
                    placeholder={isAm ? 'ምሳሌ፡ አዲስ አበባ · ቦሌ' : 'e.g. Addis Ababa · Bole'}
                    className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm text-mk-text"
                  />
                </div>
                <div>
                  <label className="block font-medium text-mk-body mb-1">
                    {isAm ? 'የሚፈለግበት ቀን' : 'Needed By Date'}
                  </label>
                  <input
                    type="date"
                    value={neededByDate}
                    onChange={(e) => setNeededByDate(e.target.value)}
                    className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm font-latin text-mk-text"
                  />
                </div>

                {isEnterprise && (
                  <>
                    <div>
                      <label className="block font-medium text-mk-body mb-1">
                        {isAm ? 'የክፍያ ውል' : 'Payment Terms'}
                      </label>
                      <select
                        value={paymentTerms}
                        onChange={(e) => setPaymentTerms(e.target.value)}
                        className="w-full rounded-lg border border-mk-border-strong bg-white px-3 py-2 text-sm text-mk-text"
                      >
                        {ENTERPRISE_PAYMENT_TERMS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {isAm ? opt.labelAm : opt.labelEn}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium text-mk-body mb-1">
                        {isAm ? 'የማስረከቢያ ሁኔታ' : 'Delivery Terms'}
                      </label>
                      <select
                        value={deliveryTerms}
                        onChange={(e) => setDeliveryTerms(e.target.value)}
                        className="w-full rounded-lg border border-mk-border-strong bg-white px-3 py-2 text-sm text-mk-text"
                      >
                        {ENTERPRISE_DELIVERY_TERMS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {isAm ? opt.labelAm : opt.labelEn}
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-mk-body cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={includeVat}
                  onChange={(e) => setIncludeVat(e.target.checked)}
                  className="h-4 w-4 accent-mk-secondary"
                />
                <span>
                  {isAm
                    ? '15% ተጨማሪ እሴት ታክስ (VAT) የጨመረ ፕሮፎርማ እፈልጋለሁ'
                    : 'Request 15% VAT-inclusive official proforma'}
                </span>
              </label>

              <div>
                <label className="block text-xs font-medium text-mk-body mb-1">
                  {isAm ? 'ተጨማሪ ማስታወሻ (አማራጭ)' : 'Additional Notes (optional)'}
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={
                    isEnterprise
                      ? isAm
                        ? 'ስለ ዋስትና፣ ተከላ፣ ናሙና ወይም የማስረከቢያ ቅድመ ሁኔታዎች...'
                        : 'Warranty, installation, sample, or tender conditions...'
                      : isAm
                        ? 'ማንኛውም ተጨማሪ መረጃ ለሱቁ...'
                        : 'Any extra note for the shop...'
                  }
                  className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm text-mk-text resize-none"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-mk-border flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] px-4 rounded-xl border border-mk-border-strong bg-white text-sm font-medium text-mk-body hover:bg-mk-bg cursor-pointer"
              >
                {isAm ? 'ሰርዝ' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={`min-h-[42px] px-6 rounded-xl text-sm font-bold text-white cursor-pointer disabled:opacity-60 inline-flex items-center gap-2 ${
                  isEnterprise ? 'bg-mk-secondary hover:opacity-95' : 'bg-mk-primary hover:bg-mk-primary-hover'
                }`}
              >
                <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                <span>
                  {submitting
                    ? isAm ? 'በመላክ ላይ...' : 'Sending...'
                    : isEnterprise
                      ? isAm ? 'የድርጅት ፕሮፎርማ (RFQ) ላክ' : 'Send Enterprise RFQ'
                      : isAm ? 'የፕሮፎርማ ጥያቄ ላክ' : 'Send Proforma Request'}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
