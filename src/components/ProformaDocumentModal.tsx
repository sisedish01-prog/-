import { useState } from 'react';
import { Building2, Check, CheckCircle2, Copy, Printer, Store, X, XCircle } from 'lucide-react';
import type { LanguageCode, ProformaRequest } from '../types';
import {
  ENTERPRISE_DELIVERY_TERMS,
  ENTERPRISE_PAYMENT_TERMS,
  formatProformaSummaryText,
  unitLabel,
} from '../utils/proforma';

interface ProformaDocumentModalProps {
  lang: LanguageCode;
  proforma: ProformaRequest;
  canRespond?: boolean;
  onClose: () => void;
  onRespond?: (id: string, status: 'accepted' | 'declined' | 'cancelled') => Promise<void>;
}

const fmtEtb = (n: number) => `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(n)} ETB`;

export function ProformaDocumentModal({
  lang,
  proforma,
  canRespond = false,
  onClose,
  onRespond,
}: ProformaDocumentModalProps) {
  const isAm = lang === 'am' || lang === 'ti';
  const isEnterprise = proforma.targetType === 'enterprise';
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  const payTermLabel = ENTERPRISE_PAYMENT_TERMS.find((p) => p.value === proforma.paymentTerms);
  const delTermLabel = ENTERPRISE_DELIVERY_TERMS.find((d) => d.value === proforma.deliveryTerms);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatProformaSummaryText(proforma, isAm));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors in restricted frames
    }
  };

  const handleRespond = async (status: 'accepted' | 'declined') => {
    if (!onRespond) return;
    setBusy(true);
    try {
      await onRespond(proforma.id, status);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 overflow-y-auto print:static print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-4xl bg-white rounded-2xl border border-mk-border shadow-2xl overflow-hidden my-auto max-h-[94vh] flex flex-col print:max-h-none print:shadow-none print:border-0 print:rounded-none">
        {/* Toolbar (hidden when printing) */}
        <div className="px-5 py-3 bg-mk-bg border-b border-mk-border flex flex-wrap items-center justify-between gap-2 print:hidden">
          <div className="flex items-center gap-2 text-xs font-semibold text-mk-body">
            {isEnterprise ? <Building2 className="h-4 w-4 text-mk-secondary" /> : <Store className="h-4 w-4 text-mk-primary" />}
            <span>{proforma.referenceCode}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[34px] px-3 rounded-lg border border-mk-border-strong bg-white text-xs font-medium text-mk-text inline-flex items-center gap-1.5 hover:border-mk-primary cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-mk-secondary" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? (isAm ? 'ተቀድቷል' : 'Copied') : isAm ? 'ዝርዝር ቅዳ' : 'Copy'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer ${
                isEnterprise ? 'bg-mk-secondary hover:opacity-95' : 'bg-mk-primary hover:bg-mk-primary-hover'
              }`}
            >
              <Printer className="h-3.5 w-3.5" />
              <span>{isAm ? 'አትም / PDF' : 'Print / PDF'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={isAm ? 'ዝጋ' : 'Close'}
              className="h-[34px] w-[34px] rounded-lg border border-mk-border-strong bg-white flex items-center justify-center text-mk-body cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="p-6 sm:p-8 space-y-6 overflow-y-auto flex-1 text-mk-text">
          {/* Document Letterhead */}
          <div className={`flex flex-wrap items-start justify-between gap-4 pb-5 border-b-2 ${isEnterprise ? 'border-mk-secondary' : 'border-mk-primary'}`}>
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <img
                  src="/assets/maraki-logo.png"
                  alt="Maraki Gebeya"
                  className="h-9 w-9 rounded-lg object-cover border border-mk-border"
                />
                <div>
                  <p className="text-xs font-semibold text-mk-muted uppercase tracking-wider">Maraki Gebeya · ማራኪ ገበያ</p>
                  <h2 className="text-xl font-extrabold text-mk-text">
                    {isEnterprise
                      ? isAm ? 'ሕጋዊ የድርጅት ፕሮፎርማ ኢንቮይስ' : 'OFFICIAL PROFORMA INVOICE'
                      : isAm ? 'የሱቅ ዋጋ ዝርዝር (ፕሮፎርማ)' : 'SHOP PROFORMA QUOTE'}
                  </h2>
                </div>
              </div>
              <p className="text-sm font-bold text-mk-text pt-1">{proforma.sellerName}</p>
              {proforma.sellerTin && (
                <p className="text-xs text-mk-muted font-latin">TIN: {proforma.sellerTin}</p>
              )}
              {proforma.quoteReference && (
                <p className="text-xs text-mk-muted font-latin">
                  {isAm ? 'የሻጭ መለያ ቁጥር፡' : 'Seller Ref:'} {proforma.quoteReference}
                </p>
              )}
            </div>

            <div className="text-left sm:text-right space-y-1 text-xs">
              <p className="font-latin font-bold text-sm text-mk-text">{proforma.referenceCode}</p>
              <p className="text-mk-muted font-latin">
                {isAm ? 'ቀን፡' : 'Date:'} {proforma.quotedAt ? proforma.quotedAt.slice(0, 10) : proforma.createdAt.slice(0, 10)}
              </p>
              {proforma.validUntil && (
                <p className="text-mk-muted font-latin">
                  {isAm ? 'ተቀባይነት እስከ፡' : 'Valid until:'} <span className="font-semibold text-mk-text">{proforma.validUntil}</span>
                </p>
              )}
              <span
                className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  proforma.status === 'accepted'
                    ? 'bg-emerald-100 text-emerald-800'
                    : proforma.status === 'quoted'
                      ? 'bg-blue-100 text-blue-800'
                      : proforma.status === 'declined' || proforma.status === 'cancelled'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-amber-100 text-amber-800'
                }`}
              >
                {proforma.status === 'accepted'
                  ? isAm ? 'ተቀባይነት አግኝቷል' : 'Accepted'
                  : proforma.status === 'quoted'
                    ? isAm ? 'ዋጋ ተሞልቷል' : 'Quoted'
                    : proforma.status === 'declined'
                      ? isAm ? 'አልተቀበለም' : 'Declined'
                      : proforma.status === 'cancelled'
                        ? isAm ? 'ተሰርዟል' : 'Cancelled'
                        : isAm ? 'ዋጋ ይጠበቃል' : 'Pending Quote'}
              </span>
            </div>
          </div>

          {/* Buyer / Subject metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-mk-bg/60 rounded-xl border border-mk-border p-4">
            <div className="space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-wide text-mk-muted">
                {isAm ? 'ለ (ጠያቂ / ደንበኛ)' : 'Prepared For'}
              </p>
              <p className="text-sm font-bold text-mk-text">
                {proforma.requesterCompany || proforma.requesterName}
              </p>
              {proforma.requesterCompany && <p className="text-mk-body">{proforma.requesterName}</p>}
              <p className="font-latin text-mk-body">{proforma.requesterPhone}</p>
              {proforma.requesterEmail && <p className="font-latin text-mk-muted">{proforma.requesterEmail}</p>}
              {proforma.requesterTin && <p className="font-latin text-mk-body">TIN: {proforma.requesterTin}</p>}
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-wide text-mk-muted">
                {isAm ? 'የጥያቄ ዝርዝር' : 'Request Details'}
              </p>
              <p className="text-sm font-semibold text-mk-text">{proforma.title}</p>
              {proforma.deliveryLocation && (
                <p className="text-mk-body">{isAm ? 'ቦታ፡' : 'Delivery:'} {proforma.deliveryLocation}</p>
              )}
              {proforma.neededByDate && (
                <p className="font-latin text-mk-body">{isAm ? 'የሚፈለግበት ቀን፡' : 'Needed by:'} {proforma.neededByDate}</p>
              )}
              {payTermLabel && (
                <p className="text-mk-body">{isAm ? 'የክፍያ ውል፡' : 'Payment:'} {isAm ? payTermLabel.labelAm : payTermLabel.labelEn}</p>
              )}
              {delTermLabel && (
                <p className="text-mk-body">{isAm ? 'ማስረከቢያ፡' : 'Terms:'} {isAm ? delTermLabel.labelAm : delTermLabel.labelEn}</p>
              )}
            </div>
          </div>

          {/* Itemized table */}
          <div className="overflow-x-auto rounded-xl border border-mk-border">
            <table className="w-full text-left text-xs border-collapse">
              <thead className={`${isEnterprise ? 'bg-[#E9F5EE] text-[#12452B]' : 'bg-[#FFF1E8] text-[#7A2D0C]'}`}>
                <tr>
                  <th className="py-2.5 px-3 font-bold">#</th>
                  <th className="py-2.5 px-3 font-bold">{isAm ? 'እቃ / አገልግሎት' : 'Item / Description'}</th>
                  <th className="py-2.5 px-3 font-bold text-right">{isAm ? 'ብዛት' : 'Qty'}</th>
                  <th className="py-2.5 px-3 font-bold">{isAm ? 'መለኪያ' : 'Unit'}</th>
                  <th className="py-2.5 px-3 font-bold text-right">{isAm ? 'የአንዱ ዋጋ' : 'Unit Price'}</th>
                  <th className="py-2.5 px-3 font-bold text-right">{isAm ? 'ጠቅላላ ዋጋ' : 'Line Total'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-mk-divider">
                {proforma.items.map((item, idx) => {
                  const unavailable = item.available === false;
                  const hasPrice = typeof item.unitPriceEtb === 'number';
                  const lineTotal = !unavailable && hasPrice ? item.quantity * item.unitPriceEtb! : null;
                  return (
                    <tr key={item.id} className={unavailable ? 'bg-red-50/40 text-mk-muted' : ''}>
                      <td className="py-2.5 px-3 font-latin tabular-nums">{idx + 1}</td>
                      <td className="py-2.5 px-3">
                        <p className={`font-semibold ${unavailable ? 'line-through' : 'text-mk-text'}`}>{item.name}</p>
                        {item.specification && <p className="text-[11px] text-mk-muted">{item.specification}</p>}
                        {item.itemNote && <p className="text-[11px] text-mk-primary italic mt-0.5">{item.itemNote}</p>}
                        {unavailable && (
                          <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-red-100 text-red-700 text-[10px] font-semibold">
                            {isAm ? 'አሁን የለም' : 'Out of stock'}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right font-latin tabular-nums">{item.quantity}</td>
                      <td className="py-2.5 px-3">{unitLabel(item.unit, isAm)}</td>
                      <td className="py-2.5 px-3 text-right font-latin tabular-nums">
                        {unavailable ? '—' : hasPrice ? fmtEtb(item.unitPriceEtb!) : isAm ? 'ይጠበቃል' : 'Pending'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-latin tabular-nums font-semibold">
                        {unavailable ? '—' : lineTotal !== null ? fmtEtb(lineTotal) : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Totals + Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
            <div className="sm:col-span-7 space-y-2 text-xs">
              {proforma.notes && (
                <div className="rounded-lg border border-mk-border p-3 bg-white">
                  <p className="font-bold text-mk-muted mb-0.5">{isAm ? 'የጠያቂ ማስታወሻ' : 'Buyer Notes'}</p>
                  <p className="text-mk-body leading-relaxed">{proforma.notes}</p>
                </div>
              )}
              {proforma.sellerNote && (
                <div className={`rounded-lg border p-3 ${isEnterprise ? 'border-[#B7DFC7] bg-[#F5FBF7]' : 'border-[#F5CEB8] bg-[#FFF8F3]'}`}>
                  <p className="font-bold text-mk-text mb-0.5">
                    {isEnterprise ? (isAm ? 'የድርጅቱ ውል እና ማስታወሻ' : 'Seller Terms & Notes') : isAm ? 'የሱቁ ማስታወሻ' : 'Shop Note'}
                  </p>
                  <p className="text-mk-body leading-relaxed">{proforma.sellerNote}</p>
                </div>
              )}
            </div>

            <div className="sm:col-span-5 rounded-xl border border-mk-border bg-mk-bg/60 p-4 space-y-2 text-xs">
              <div className="flex justify-between gap-3">
                <span className="text-mk-muted">{isAm ? 'ንዑስ ድምር' : 'Subtotal'}</span>
                <span className="font-latin tabular-nums font-semibold">{fmtEtb(proforma.subtotalEtb ?? 0)}</span>
              </div>
              {Boolean(proforma.discountEtb) && (
                <div className="flex justify-between gap-3 text-emerald-700">
                  <span>{isAm ? 'ቅናሽ' : 'Discount'}</span>
                  <span className="font-latin tabular-nums font-semibold">-{fmtEtb(proforma.discountEtb ?? 0)}</span>
                </div>
              )}
              {proforma.includeVat && (
                <div className="flex justify-between gap-3">
                  <span className="text-mk-muted">{isAm ? 'ተ.እ.ታ (15% VAT)' : 'VAT (15%)'}</span>
                  <span className="font-latin tabular-nums font-semibold">{fmtEtb(proforma.vatAmountEtb ?? 0)}</span>
                </div>
              )}
              {Boolean(proforma.deliveryFeeEtb) && (
                <div className="flex justify-between gap-3">
                  <span className="text-mk-muted">{isAm ? 'ማድረሻ ክፍያ' : 'Delivery Fee'}</span>
                  <span className="font-latin tabular-nums font-semibold">{fmtEtb(proforma.deliveryFeeEtb ?? 0)}</span>
                </div>
              )}
              <div className="pt-2 border-t border-mk-border-strong flex justify-between gap-3 text-sm font-extrabold text-mk-text">
                <span>{isAm ? 'ጠቅላላ ድምር' : 'Grand Total'}</span>
                <span className="font-latin tabular-nums">{fmtEtb(proforma.totalEtb ?? 0)}</span>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-mk-muted pt-3 border-t border-mk-divider">
            {isAm
              ? 'ማሳሰቢያ፡ ማራኪ ገበያ በገዥ እና ሻጭ መካከል የሚደረግን ክፍያ አያስተናግድም። 0% ኮሚሽን — ይህ ፕሮፎርማ የዋጋ መረጃ ሰነድ ነው።'
              : 'Note: Maraki Gebeya does not handle buyer-seller payments (0% commission). This proforma serves as a price quotation.'}
          </p>
        </div>

        {/* Accept / Decline action bar for requester */}
        {canRespond && proforma.status === 'quoted' && onRespond && (
          <div className="px-5 py-3 bg-mk-bg border-t border-mk-border flex flex-wrap items-center justify-end gap-2 print:hidden">
            <button
              type="button"
              disabled={busy}
              onClick={() => handleRespond('declined')}
              className="min-h-[38px] px-4 rounded-xl border border-red-200 bg-white text-red-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-red-50 disabled:opacity-50"
            >
              <XCircle className="h-4 w-4" />
              <span>{isAm ? 'አልቀበልም' : 'Decline'}</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleRespond('accepted')}
              className="min-h-[38px] px-5 rounded-xl bg-mk-secondary text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:opacity-95 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{isAm ? 'ዋጋውን ተቀብያለሁ' : 'Accept Quote'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
