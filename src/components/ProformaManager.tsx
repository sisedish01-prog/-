import { useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  Printer,
  Send,
  Store,
  XCircle,
} from 'lucide-react';
import type { AuthUser, LanguageCode, ProformaRequest, ProformaStatus, ProformaTargetType } from '../types';
import { calculateProformaTotals, unitLabel } from '../utils/proforma';
import { ProformaDocumentModal } from './ProformaDocumentModal';

interface ProformaManagerProps {
  lang: LanguageCode;
  targetType: ProformaTargetType;
  proformas: ProformaRequest[];
  currentUser: AuthUser | null;
  isStaff: boolean;
  onQuoteProforma: (
    id: string,
    payload: {
      items: { id: string; unitPriceEtb: number; available: boolean; itemNote?: string }[];
      includeVat: boolean;
      discountEtb: number;
      deliveryFeeEtb: number;
      validUntil?: string;
      sellerTin?: string;
      quoteReference?: string;
      sellerNote?: string;
    }
  ) => Promise<ProformaRequest>;
  onRespondProforma: (id: string, status: 'accepted' | 'declined' | 'cancelled') => Promise<void>;
}

const fmtEtb = (n: number) => `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(n)} ETB`;

export function ProformaManager({
  lang,
  targetType,
  proformas,
  currentUser,
  isStaff,
  onQuoteProforma,
  onRespondProforma,
}: ProformaManagerProps) {
  const isAm = lang === 'am' || lang === 'ti';
  const isEnterprise = targetType === 'enterprise';

  const scopedList = useMemo(
    () =>
      proformas
        .filter((p) => p.targetType === targetType)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [proformas, targetType]
  );

  const [statusFilter, setStatusFilter] = useState<'all' | ProformaStatus>('all');
  const [quotingId, setQuotingId] = useState<string | null>(null);
  const [docView, setDocView] = useState<ProformaRequest | null>(null);

  // Quoting draft state
  const [priceDrafts, setPriceDrafts] = useState<Record<string, { price: string; available: boolean; note: string }>>({});
  const [includeVat, setIncludeVat] = useState(isEnterprise);
  const [discountEtb, setDiscountEtb] = useState('0');
  const [deliveryFeeEtb, setDeliveryFeeEtb] = useState('0');
  const [validUntil, setValidUntil] = useState('');
  const [sellerTin, setSellerTin] = useState('');
  const [quoteReference, setQuoteReference] = useState('');
  const [sellerNote, setSellerNote] = useState('');
  const [savingQuote, setSavingQuote] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  const filtered = useMemo(
    () => (statusFilter === 'all' ? scopedList : scopedList.filter((p) => p.status === statusFilter)),
    [scopedList, statusFilter]
  );

  const stats = useMemo(() => {
    const requested = scopedList.filter((p) => p.status === 'requested').length;
    const quoted = scopedList.filter((p) => p.status === 'quoted').length;
    const accepted = scopedList.filter((p) => p.status === 'accepted').length;
    const acceptedValue = scopedList
      .filter((p) => p.status === 'accepted')
      .reduce((acc, p) => acc + (p.totalEtb ?? 0), 0);
    return { requested, quoted, accepted, acceptedValue };
  }, [scopedList]);

  const activeQuoteTarget = scopedList.find((p) => p.id === quotingId) ?? null;

  const openQuoteEditor = (p: ProformaRequest) => {
    setQuotingId(p.id);
    setQuoteError(null);
    const nextDrafts: Record<string, { price: string; available: boolean; note: string }> = {};
    for (const item of p.items) {
      nextDrafts[item.id] = {
        price: typeof item.unitPriceEtb === 'number' ? String(item.unitPriceEtb) : '',
        available: item.available !== false,
        note: item.itemNote ?? '',
      };
    }
    setPriceDrafts(nextDrafts);
    setIncludeVat(typeof p.includeVat === 'boolean' ? p.includeVat : isEnterprise);
    setDiscountEtb(String(p.discountEtb ?? 0));
    setDeliveryFeeEtb(String(p.deliveryFeeEtb ?? 0));
    const defaultValid = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    setValidUntil(p.validUntil || defaultValid);
    setSellerTin(p.sellerTin || '');
    setQuoteReference(p.quoteReference || '');
    setSellerNote(p.sellerNote || '');
  };

  const liveTotals = useMemo(() => {
    if (!activeQuoteTarget) return null;
    const draftItems = activeQuoteTarget.items.map((item) => {
      const d = priceDrafts[item.id];
      const num = d?.price ? Number(d.price) : undefined;
      return {
        ...item,
        available: d?.available !== false,
        unitPriceEtb: Number.isFinite(num) ? num : undefined,
      };
    });
    return calculateProformaTotals(draftItems, {
      includeVat,
      discountEtb: Number(discountEtb || 0),
      deliveryFeeEtb: Number(deliveryFeeEtb || 0),
    });
  }, [activeQuoteTarget, priceDrafts, includeVat, discountEtb, deliveryFeeEtb]);

  async function handleSaveQuote(e: React.FormEvent) {
    e.preventDefault();
    if (!activeQuoteTarget) return;
    setQuoteError(null);
    const itemsPayload = activeQuoteTarget.items.map((item) => {
      const d = priceDrafts[item.id];
      const priceVal = Number(d?.price ?? 0);
      return {
        id: item.id,
        unitPriceEtb: Number.isFinite(priceVal) && priceVal >= 0 ? priceVal : 0,
        available: d?.available !== false,
        itemNote: d?.note.trim() || undefined,
      };
    });
    const anyAvailablePriced = itemsPayload.some((it) => it.available && it.unitPriceEtb > 0);
    if (!anyAvailablePriced) {
      setQuoteError(isAm ? 'ቢያንስ ለአንድ ያለ እቃ ዋጋ ያስገቡ።' : 'Please enter a price for at least one available item.');
      return;
    }

    setSavingQuote(true);
    try {
      const updated = await onQuoteProforma(activeQuoteTarget.id, {
        items: itemsPayload,
        includeVat,
        discountEtb: Number(discountEtb || 0),
        deliveryFeeEtb: Number(deliveryFeeEtb || 0),
        validUntil: validUntil || undefined,
        sellerTin: sellerTin.trim() || undefined,
        quoteReference: quoteReference.trim() || undefined,
        sellerNote: sellerNote.trim() || undefined,
      });
      setQuotingId(null);
      setDocView(updated);
    } catch (err) {
      setQuoteError(err instanceof Error ? err.message : isAm ? 'ዋጋውን መላክ አልተቻለም።' : 'Failed to send quote.');
    } finally {
      setSavingQuote(false);
    }
  }

  const canQuoteItem = (p: ProformaRequest) => {
    if (!currentUser) return false;
    if (isStaff) return true;
    return currentUser.id === p.sellerId;
  };

  const canRespondItem = (p: ProformaRequest) => {
    if (!currentUser) return false;
    if (isStaff) return true;
    return p.requesterId === currentUser.id;
  };

  const statusBadge = (status: ProformaStatus) => {
    const map: Record<ProformaStatus, { cls: string; am: string; en: string }> = {
      requested: { cls: 'bg-amber-100 text-amber-800', am: 'ዋጋ ይጠበቃል', en: 'Pending quote' },
      quoted: { cls: 'bg-blue-100 text-blue-800', am: 'ዋጋ ተሞልቶ ተልኳል', en: 'Quoted' },
      accepted: { cls: 'bg-emerald-100 text-emerald-800', am: 'ተቀባይነት አግኝቷል', en: 'Accepted' },
      declined: { cls: 'bg-red-100 text-red-700', am: 'አልተቀበለም', en: 'Declined' },
      cancelled: { cls: 'bg-gray-100 text-gray-600', am: 'ተሰርዟል', en: 'Cancelled' },
    };
    const m = map[status];
    return <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${m.cls}`}>{isAm ? m.am : m.en}</span>;
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div
        className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${
          isEnterprise ? 'bg-[#E9F5EE]/70 border-[#B7DFC7]' : 'bg-[#FFF1E8]/70 border-[#F5CEB8]'
        }`}
      >
        <div className="flex items-start gap-3">
          <div className={`h-11 w-11 rounded-xl flex items-center justify-center text-white shrink-0 ${isEnterprise ? 'bg-mk-secondary' : 'bg-mk-primary'}`}>
            {isEnterprise ? <Building2 className="h-5 w-5" /> : <Store className="h-5 w-5" />}
          </div>
          <div>
            <h2 className="text-lg font-bold text-mk-text">
              {isEnterprise
                ? isAm ? 'የድርጅት ፕሮፎርማ (B2B RFQ)' : 'Enterprise Proforma Requests (RFQ)'
                : isAm ? 'የመርቸንት ሱቅ ፕሮፎርማ' : 'Merchant Shop Proforma Quotes'}
            </h2>
            <p className="text-xs text-mk-body mt-0.5">
              {isEnterprise
                ? isAm
                  ? 'ከተቋማት እና ኩባንያዎች የመጡ 15% VAT፣ TIN እና የክፍያ ውል ያካተቱ የግዥ ጥያቄዎች።'
                  : 'Manage institutional B2B RFQs with 15% VAT calculation, TIN, payment terms, and printable invoices.'
                : isAm
                  ? 'ከደንበኞች የመጡ የእቃ ዝርዝሮችን በፍጥነት ዋጋ ሞልተው፣ ቅናሽና ማድረሻ ጨምረው ይላኩ።'
                  : 'Price incoming customer item lists with stock availability, discounts, and delivery fees.'}
            </p>
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-mk-border bg-white p-3.5">
          <p className="text-[11px] font-medium text-mk-muted flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-amber-600" />
            <span>{isAm ? 'ዋጋ የሚጠብቁ' : 'Pending'}</span>
          </p>
          <p className="text-2xl font-bold font-latin tabular-nums text-mk-text mt-1">{stats.requested}</p>
        </div>
        <div className="rounded-xl border border-mk-border bg-white p-3.5">
          <p className="text-[11px] font-medium text-mk-muted flex items-center gap-1.5">
            <Send className="h-3.5 w-3.5 text-blue-600" />
            <span>{isAm ? 'ዋጋ የተላከ' : 'Quoted'}</span>
          </p>
          <p className="text-2xl font-bold font-latin tabular-nums text-mk-text mt-1">{stats.quoted}</p>
        </div>
        <div className="rounded-xl border border-mk-border bg-white p-3.5">
          <p className="text-[11px] font-medium text-mk-muted flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            <span>{isAm ? 'የፀደቁ' : 'Accepted'}</span>
          </p>
          <p className="text-2xl font-bold font-latin tabular-nums text-mk-text mt-1">{stats.accepted}</p>
        </div>
        <div className="rounded-xl border border-mk-border bg-white p-3.5">
          <p className="text-[11px] font-medium text-mk-muted">
            {isAm ? 'የፀደቀ ጠቅላላ ዋጋ' : 'Accepted Value'}
          </p>
          <p className="text-lg font-bold font-latin tabular-nums text-mk-text mt-1">{fmtEtb(stats.acceptedValue)}</p>
        </div>
      </div>

      {/* Filter pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(['all', 'requested', 'quoted', 'accepted', 'declined'] as const).map((st) => {
          const active = statusFilter === st;
          const labels: Record<string, { am: string; en: string }> = {
            all: { am: 'ሁሉም', en: 'All' },
            requested: { am: 'ዋጋ ይጠበቃል', en: 'Pending' },
            quoted: { am: 'ዋጋ ተልኳል', en: 'Quoted' },
            accepted: { am: 'የፀደቀ', en: 'Accepted' },
            declined: { am: 'ያልተቀበለ', en: 'Declined' },
          };
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`min-h-[34px] px-3.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                active
                  ? isEnterprise ? 'bg-mk-secondary border-mk-secondary text-white' : 'bg-mk-primary border-mk-primary text-white'
                  : 'bg-white border-mk-border-strong text-mk-body hover:border-mk-primary'
              }`}
            >
              {isAm ? labels[st].am : labels[st].en}
            </button>
          );
        })}
      </div>

      {/* Inline Quote Pricing Drawer */}
      {activeQuoteTarget && liveTotals && (
        <form
          onSubmit={handleSaveQuote}
          className={`rounded-2xl border-2 bg-white p-5 space-y-4 shadow-md ${
            isEnterprise ? 'border-mk-secondary' : 'border-mk-primary'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-mk-border">
            <div>
              <h3 className="text-base font-bold text-mk-text">
                {isAm ? `ዋጋ መሙያ — ${activeQuoteTarget.referenceCode}` : `Price Quote — ${activeQuoteTarget.referenceCode}`}
              </h3>
              <p className="text-xs text-mk-muted">
                {activeQuoteTarget.requesterCompany || activeQuoteTarget.requesterName} · {activeQuoteTarget.title}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setQuotingId(null)}
              className="text-xs font-semibold text-mk-muted hover:text-mk-text cursor-pointer"
            >
              {isAm ? 'ዝጋ' : 'Cancel'}
            </button>
          </div>

          {quoteError && (
            <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700 font-medium">{quoteError}</p>
          )}

          <div className="space-y-2.5">
            {activeQuoteTarget.items.map((item, idx) => {
              const draft = priceDrafts[item.id] ?? { price: '', available: true, note: '' };
              const lineTotal =
                draft.available && draft.price && Number.isFinite(Number(draft.price))
                  ? item.quantity * Number(draft.price)
                  : 0;
              return (
                <div key={item.id} className="rounded-xl border border-mk-border bg-mk-bg/50 p-3 grid grid-cols-12 gap-2 items-center">
                  <div className="col-span-12 sm:col-span-4">
                    <p className="text-xs font-bold text-mk-text">{idx + 1}. {item.name}</p>
                    <p className="text-[11px] text-mk-muted">
                      {item.quantity} {unitLabel(item.unit, isAm)}{item.specification ? ` · ${item.specification}` : ''}
                    </p>
                  </div>
                  <div className="col-span-5 sm:col-span-2">
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.available}
                        onChange={(e) =>
                          setPriceDrafts((prev) => ({
                            ...prev,
                            [item.id]: { ...draft, available: e.target.checked },
                          }))
                        }
                        className="h-3.5 w-3.5 accent-mk-secondary"
                      />
                      <span>{draft.available ? (isAm ? 'አለ' : 'In stock') : isAm ? 'የለም' : 'Out'}</span>
                    </label>
                  </div>
                  <div className="col-span-7 sm:col-span-3">
                    <input
                      type="number"
                      min={0}
                      step="any"
                      disabled={!draft.available}
                      value={draft.price}
                      onChange={(e) =>
                        setPriceDrafts((prev) => ({
                          ...prev,
                          [item.id]: { ...draft, price: e.target.value },
                        }))
                      }
                      placeholder={isAm ? 'የአንዱ ዋጋ (ብር)' : 'Unit price (ETB)'}
                      className="w-full rounded-lg border border-mk-border-strong bg-white px-2.5 py-1.5 text-xs font-latin tabular-nums disabled:opacity-40"
                    />
                  </div>
                  <div className="col-span-12 sm:col-span-3 text-right">
                    <span className="text-xs font-bold font-latin tabular-nums text-mk-text">
                      {draft.available ? fmtEtb(lineTotal) : '—'}
                    </span>
                  </div>
                  <div className="col-span-12">
                    <input
                      type="text"
                      value={draft.note}
                      onChange={(e) =>
                        setPriceDrafts((prev) => ({
                          ...prev,
                          [item.id]: { ...draft, note: e.target.value },
                        }))
                      }
                      placeholder={isAm ? 'አማራጭ ማስታወሻ (ምሳሌ፡ ዋስትና ወይም አማራጭ ሞዴል)' : 'Optional line note (warranty / substitute)'}
                      className="w-full rounded-lg border border-mk-border bg-white px-2.5 py-1 text-[11px]"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block font-medium text-mk-body mb-1">{isAm ? 'ቅናሽ (ብር)' : 'Discount (ETB)'}</label>
              <input type="number" min={0} step="any" value={discountEtb} onChange={(e) => setDiscountEtb(e.target.value)} className="w-full rounded-lg border border-mk-border-strong px-2.5 py-1.5 font-latin tabular-nums" />
            </div>
            <div>
              <label className="block font-medium text-mk-body mb-1">{isAm ? 'ማድረሻ ክፍያ (ብር)' : 'Delivery Fee (ETB)'}</label>
              <input type="number" min={0} step="any" value={deliveryFeeEtb} onChange={(e) => setDeliveryFeeEtb(e.target.value)} className="w-full rounded-lg border border-mk-border-strong px-2.5 py-1.5 font-latin tabular-nums" />
            </div>
            <div>
              <label className="block font-medium text-mk-body mb-1">{isAm ? 'ተቀባይነት እስከ' : 'Valid Until'}</label>
              <input type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} className="w-full rounded-lg border border-mk-border-strong px-2.5 py-1.5 font-latin" />
            </div>
            <div>
              <label className="block font-medium text-mk-body mb-1">{isEnterprise ? 'TIN #' : isAm ? 'የሻጭ ማጣቀሻ #' : 'Quote Ref #'}</label>
              <input
                type="text"
                value={isEnterprise ? sellerTin : quoteReference}
                onChange={(e) => (isEnterprise ? setSellerTin(e.target.value) : setQuoteReference(e.target.value))}
                placeholder={isEnterprise ? '0012345678' : 'Q-2026-01'}
                className="w-full rounded-lg border border-mk-border-strong px-2.5 py-1.5 font-latin"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input type="checkbox" checked={includeVat} onChange={(e) => setIncludeVat(e.target.checked)} className="h-4 w-4 accent-mk-secondary" />
              <span>{isAm ? '15% VAT ጨምር' : 'Add 15% VAT'}</span>
            </label>
            <div className="text-right text-xs space-y-0.5">
              <p className="text-mk-muted font-latin tabular-nums">
                {isAm ? 'ንዑስ ድምር፡' : 'Subtotal:'} {fmtEtb(liveTotals.subtotalEtb)}
                {includeVat ? ` · VAT 15%: ${fmtEtb(liveTotals.vatAmountEtb)}` : ''}
              </p>
              <p className="text-base font-extrabold font-latin tabular-nums text-mk-text">
                {isAm ? 'ጠቅላላ፡' : 'Grand Total:'} {fmtEtb(liveTotals.totalEtb)}
              </p>
            </div>
          </div>

          <textarea
            rows={2}
            value={sellerNote}
            onChange={(e) => setSellerNote(e.target.value)}
            placeholder={isAm ? 'የዋስትና፣ የማስረከቢያ ጊዜ እና የክፍያ ማስታወሻ...' : 'Warranty, lead time, and payment note...'}
            className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-xs resize-none"
          />

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setQuotingId(null)} className="min-h-[38px] px-4 rounded-xl border border-mk-border-strong text-xs font-semibold cursor-pointer">
              {isAm ? 'ሰርዝ' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={savingQuote}
              className={`min-h-[38px] px-5 rounded-xl text-xs font-bold text-white cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50 ${
                isEnterprise ? 'bg-mk-secondary hover:opacity-95' : 'bg-mk-primary hover:bg-mk-primary-hover'
              }`}
            >
              <Send className="h-3.5 w-3.5" />
              <span>{savingQuote ? (isAm ? 'በመላክ ላይ...' : 'Sending...') : isAm ? 'ዋጋ ሞልተህ ላክ' : 'Send Priced Proforma'}</span>
            </button>
          </div>
        </form>
      )}

      {/* List of Proforma Requests */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-mk-border bg-white p-10 text-center space-y-2">
          <FileSpreadsheet className="h-8 w-8 mx-auto text-mk-muted" aria-hidden="true" />
          <p className="text-sm font-medium text-mk-muted">
            {isEnterprise
              ? isAm ? 'እስካሁን ምንም የድርጅት ፕሮፎርማ (RFQ) የለም።' : 'No enterprise RFQs yet.'
              : isAm ? 'እስካሁን ምንም የመርቸንት ሱቅ ፕሮፎርማ የለም።' : 'No merchant shop proformas yet.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((p) => (
            <article key={p.id} className="rounded-xl border border-mk-border bg-white p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-latin text-xs font-bold text-mk-text">{p.referenceCode}</span>
                    {statusBadge(p.status)}
                    {p.includeVat && (
                      <span className="px-2 py-0.5 rounded bg-mk-bg text-[10px] font-bold text-mk-body border border-mk-border">15% VAT</span>
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-mk-text">{p.title}</h3>
                  <p className="text-xs text-mk-muted">
                    {isAm ? 'ጠያቂ፡' : 'From:'} <span className="font-semibold text-mk-body">{p.requesterCompany || p.requesterName}</span>
                    {' · '}<span className="font-latin">{p.requesterPhone}</span>
                    {p.requesterTin ? ` · TIN: ${p.requesterTin}` : ''}
                    {' → '}<span className="font-semibold text-mk-body">{p.sellerName}</span>
                  </p>
                </div>

                <div className="text-left sm:text-right">
                  {typeof p.totalEtb === 'number' && p.totalEtb > 0 ? (
                    <p className="text-base font-extrabold font-latin tabular-nums text-mk-text">{fmtEtb(p.totalEtb)}</p>
                  ) : (
                    <p className="text-xs font-semibold text-amber-700">{isAm ? 'ዋጋ ይጠበቃል' : 'Awaiting price'}</p>
                  )}
                  <p className="text-[11px] text-mk-muted font-latin">{p.items.length} {isAm ? 'እቃዎች' : 'items'} · {p.createdAt.slice(0, 10)}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 text-[11px] text-mk-body">
                {p.items.slice(0, 4).map((it) => (
                  <span key={it.id} className="px-2 py-0.5 rounded-md bg-mk-bg border border-mk-border">
                    {it.name} × {it.quantity}
                  </span>
                ))}
                {p.items.length > 4 && (
                  <span className="px-2 py-0.5 rounded-md bg-mk-bg text-mk-muted">+{p.items.length - 4}</span>
                )}
              </div>

              <div className="pt-2 border-t border-mk-divider flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDocView(p)}
                  className="min-h-[34px] px-3 rounded-lg border border-mk-border-strong bg-white text-xs font-semibold text-mk-text inline-flex items-center gap-1.5 hover:border-mk-primary cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>{isAm ? 'ሰነድ እይ / አትም' : 'View / Print'}</span>
                </button>
                {canQuoteItem(p) && (p.status === 'requested' || p.status === 'quoted') && (
                  <button
                    type="button"
                    onClick={() => openQuoteEditor(p)}
                    className={`min-h-[34px] px-3.5 rounded-lg text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer ${
                      isEnterprise ? 'bg-mk-secondary hover:opacity-95' : 'bg-mk-primary hover:bg-mk-primary-hover'
                    }`}
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{p.status === 'quoted' ? (isAm ? 'ዋጋ አስተካክል' : 'Edit Quote') : isAm ? 'ዋጋ ሙላ' : 'Fill Prices'}</span>
                  </button>
                )}
                {canRespondItem(p) && p.status === 'quoted' && (
                  <>
                    <button
                      type="button"
                      onClick={() => onRespondProforma(p.id, 'accepted')}
                      className="min-h-[34px] px-3 rounded-lg bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{isAm ? 'ተቀበል' : 'Accept'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRespondProforma(p.id, 'declined')}
                      className="min-h-[34px] px-3 rounded-lg border border-red-200 bg-white text-red-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>{isAm ? 'አልቀበልም' : 'Decline'}</span>
                    </button>
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {docView && (
        <ProformaDocumentModal
          lang={lang}
          proforma={docView}
          canRespond={canRespondItem(docView)}
          onClose={() => setDocView(null)}
          onRespond={onRespondProforma}
        />
      )}
    </div>
  );
}
