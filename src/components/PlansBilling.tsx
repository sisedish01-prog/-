import { useState } from 'react';
import { Check, FileUp, ShieldCheck } from 'lucide-react';
import type { LanguageCode, PaymentMethod, PaymentProofItem, PlanOption } from '../types';
import { PLATFORM_PLANS } from '../data/seed';
import { UI_STRINGS, localizePaymentMethod, localizePlanName, localizeStatus } from '../i18n/uiStrings';
import { BUSINESS_STRINGS } from '../i18n/businessStrings';
import { formatEtb } from '../utils/format';
import { sha256Hex } from '../utils/indexedDb';

interface PlansBillingProps {
  lang: LanguageCode;
  plans?: PlanOption[];
  plansEnabled?: boolean;
  paymentProofs: PaymentProofItem[];
  onSubmitProof: (payload: {
    planName: string;
    amountEtb: number;
    paymentMethod: PaymentMethod;
    transactionReference: string;
    receiptHashSha256: string;
    receiptDataUrl?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
}

const ETHIOPIAN_METHODS: PaymentMethod[] = [
  'telebirr',
  'cbe',
  'awash',
  'dashen',
  'abyssinia',
  'oromia',
  'bank_transfer',
];

const MANUAL_INSTRUCTIONS: Record<PaymentMethod, { am: string; en: string }> = {
  telebirr: {
    am: 'ወደ ማራኪ ገበያ ኦፊሴላዊ የቴሌብር ቁጥር ያስተላልፉና የSMS ማረጋገጫ ቁጥሩን (Reference) ከታች ያስገቡ።',
    en: 'Transfer to the official Maraki Gebeya Telebirr number and paste the SMS reference below.',
  },
  cbe: {
    am: 'በኢትዮጵያ ንግድ ባንክ (CBE Mobile / ቅርንጫፍ) አስተላልፈው የ FT ማረጋገጫ ቁጥሩን ያስገቡ።',
    en: 'Transfer via CBE Mobile or branch and enter the FT transaction reference below.',
  },
  awash: {
    am: 'በአዋሽ ብር ወይም በቅርንጫፍ አስተላልፈው የግብይት መለያ ቁጥሩን ያስገቡ።',
    en: 'Transfer via AwashBirr or branch and submit the transaction reference below.',
  },
  dashen: {
    am: 'በአሞሌ ወይም በዳሽን ባንክ አስተላልፈው የደረሰኝ ቁጥሩን ያስገቡ።',
    en: 'Transfer via Amole or Dashen Bank and enter the receipt reference below.',
  },
  abyssinia: {
    am: 'በአፖሎ ወይም በአቢሲኒያ ሞባይል አስተላልፈው የማረጋገጫ ቁጥሩን ያስገቡ።',
    en: 'Transfer via Apollo or BoA Mobile and provide the transfer reference below.',
  },
  oromia: {
    am: 'በኦሮሚያ ባንክ አስተላልፈው የማረጋገጫ ቁጥሩን ያስገቡ።',
    en: 'Transfer via Oro-Cash or Bank of Oromia and submit the reference number below.',
  },
  bank_transfer: {
    am: 'በሌላ ባንክ (EthSwitch / RTGS) አስተላልፈው የማረጋገጫ ቁጥሩንና የደረሰኝ ፎቶውን ያስገቡ።',
    en: 'Transfer via another Ethiopian bank (EthSwitch / RTGS) and submit the reference and receipt photo.',
  },
};

export function PlansBilling({
  lang,
  plans,
  plansEnabled = true,
  paymentProofs,
  onSubmitProof,
}: PlansBillingProps) {
  const ui = UI_STRINGS[lang];
  const bs = BUSINESS_STRINGS[lang];
  const isAm = lang === 'am' || lang === 'ti';
  const activePlans = (plans && plans.length > 0 ? plans : PLATFORM_PLANS).filter((p) => p.active !== false);
  const defaultSelected = activePlans.find((p) => p.highlighted && p.priceEtb > 0) || activePlans.find((p) => p.priceEtb > 0) || activePlans[0] || PLATFORM_PLANS[1];
  const [selectedPlanId, setSelectedPlanId] = useState<string>(defaultSelected.id);
  const selectedPlan = activePlans.find((p) => p.id === selectedPlanId) || defaultSelected;
  const [method, setMethod] = useState<PaymentMethod>('telebirr');
  const [reference, setReference] = useState('');
  const [receiptHash, setReceiptHash] = useState('');
  const [receiptDataUrl, setReceiptDataUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!plansEnabled || activePlans.length === 0) {
    return (
      <div className="max-w-lg mx-auto my-12 bg-white rounded-2xl border border-mk-border p-8 text-center space-y-3">
        <h1 className="text-xl font-bold text-mk-text">
          {isAm ? 'እቅዶች ለጊዜው ተዘግተዋል' : 'Plans are Currently Inactive'}
        </h1>
        <p className="text-sm text-mk-muted leading-relaxed">
          {isAm
            ? 'የእቅዶች እና የክፍያ ፓኬጆች በአስተዳዳሪ ለጊዜው ዲአክቲቭ ተደርገዋል። ማስታወቂያዎችዎን በነፃ መለጠፍ ይችላሉ።'
            : 'Subscription plans are currently deactivated by the administrator. You can continue using Maraki Gebeya with 0% commission.'}
        </p>
      </div>
    );
  }

  function getPlanMeta(plan: PlanOption) {
    return {
      name: isAm ? (plan.nameAm || plan.nameEn) : plan.nameEn,
      limit: isAm ? (plan.listingLimitAm || plan.listingLimit) : plan.listingLimit,
      features: isAm
        ? (plan.featuresAm && plan.featuresAm.length > 0 ? plan.featuresAm : plan.features)
        : plan.features,
    };
  }

  async function handleReceiptFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setFeedback({
        ok: false,
        text: isAm
          ? 'JPEG, PNG ወይም WebP ምስል ብቻ ይፈቀዳል።'
          : 'Only JPEG, PNG, or WebP receipt images are allowed.',
      });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setFeedback({
        ok: false,
        text: isAm
          ? 'የደረሰኝ ምስል መጠን ከ2MB መብለጥ የለበትም።'
          : 'Receipt image must be 2MB or smaller.',
      });
      return;
    }
    setFileName(file.name);
    const buffer = await file.arrayBuffer();
    const hash = await sha256Hex(buffer);
    setReceiptHash(hash);

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setReceiptDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (reference.trim().length < 4) {
      setFeedback({ ok: false, text: ui.proofRefError });
      return;
    }
    setSubmitting(true);
    const finalHash = receiptHash || (await sha256Hex(`${method}:${reference.trim().toUpperCase()}`));
    const res = await onSubmitProof({
      planName: selectedPlan.nameEn,
      amountEtb: selectedPlan.priceEtb || 950,
      paymentMethod: method,
      transactionReference: reference.trim().toUpperCase(),
      receiptHashSha256: finalHash,
      ...(receiptDataUrl ? { receiptDataUrl } : {}),
    });
    setSubmitting(false);
    if (res.ok) {
      setFeedback({ ok: true, text: ui.proofSubmittedMsg });
      setReference('');
      setReceiptHash('');
      setReceiptDataUrl('');
      setFileName('');
    } else {
      setFeedback({ ok: false, text: res.error || ui.proofSubmitError });
    }
  }

  const selectedMeta = getPlanMeta(selectedPlan);

  return (
    <div className="space-y-8">
      <div className="max-w-2xl space-y-2">
        <h1 className="text-2xl font-bold text-mk-text">{ui.plansTitle}</h1>
        <p className="text-sm text-mk-muted leading-relaxed">{ui.plansSubtitle}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
        {activePlans.map((plan) => {
          const isSelected = selectedPlan.id === plan.id;
          const meta = getPlanMeta(plan);
          return (
            <div
              key={plan.id}
              className={`flex flex-col bg-white rounded-xl border p-5 ${
                plan.highlighted ? 'border-mk-primary ring-1 ring-mk-primary/20' : 'border-mk-border'
              }`}
            >
              <div className="space-y-1">
                <p className="text-xs font-semibold text-mk-primary">
                  {plan.highlighted ? ui.mostPopular : meta.limit}
                </p>
                <h2 className="text-lg font-bold text-mk-text">{meta.name}</h2>
                <p className="text-2xl font-bold text-mk-text font-latin tabular-nums pt-1">
                  {plan.priceEtb === 0 ? ui.freeLabel : formatEtb(plan.priceEtb, lang)}
                  {plan.priceEtb > 0 && <span className="text-xs font-normal text-mk-muted"> {ui.perMonth}</span>}
                </p>
                {plan.boostCredits > 0 && (
                  <p className="text-[11px] font-medium text-mk-secondary font-latin tabular-nums">
                    {plan.boostCredits} {bs.boostCreditsSuffix}
                  </p>
                )}
              </div>

              <ul className="mt-5 space-y-2.5 text-sm text-mk-body flex-1">
                {meta.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2">
                    <Check className="h-4 w-4 text-mk-primary shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => setSelectedPlanId(plan.id)}
                disabled={plan.priceEtb === 0}
                className={`mt-6 w-full min-h-[42px] rounded-lg text-sm font-semibold transition-colors cursor-pointer disabled:cursor-default ${
                  plan.priceEtb === 0
                    ? 'border border-mk-border text-mk-muted bg-mk-bg'
                    : isSelected
                      ? 'bg-mk-primary text-white hover:bg-mk-primary-hover'
                      : 'bg-mk-accent text-mk-text hover:bg-mk-accent-hover'
                }`}
              >
                {plan.priceEtb === 0 ? ui.includedByDefault : isSelected ? ui.selectedBelow : ui.selectPlan}
              </button>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white rounded-xl border border-mk-border p-6 space-y-4"
        >
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-mk-text">{ui.manualProofTitle}</h2>
            <p className="text-xs text-mk-muted">{ui.manualProofNote}</p>
            <p className="text-[11px] text-mk-warn-text bg-mk-warn-bg rounded-lg px-3 py-2 leading-relaxed">
              {isAm
                ? 'ክፍያው 100% በማንዋል ብቻ የሚረጋገጥ ነው። ኦንላይን/ራስ-ሰር ክፍያ የለም። በመረጡት ባንክ ወይም ቴሌብር ከላኩ በኋላ የማረጋገጫ ቁጥሩንና የደረሰኝ ፎቶውን ያቅርቡ — አስተዳዳሪ ካጸደቀ በኋላ ብቻ ፓኬጁ ይነቃል።'
                : 'Payments are 100% manual only — there are no automated online or API payments. Transfer via your chosen Ethiopian bank or Telebirr, submit the reference and receipt screenshot, and your plan activates only after admin approval.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pay-plan" className="block text-xs font-medium text-mk-muted mb-1">{ui.selectedPlanLabel}</label>
              <input
                id="pay-plan"
                type="text"
                readOnly
                value={`${selectedMeta.name} (${formatEtb(selectedPlan.priceEtb || 950, lang)})`}
                className="w-full rounded-lg border border-mk-border bg-mk-bg px-3 py-2 text-sm text-mk-text font-latin tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="pay-method" className="block text-xs font-medium text-mk-muted mb-1">{ui.paymentMethodLabel}</label>
              <select
                id="pay-method"
                value={method}
                onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                className="w-full rounded-lg border border-mk-border-strong bg-white px-3 py-2 text-sm text-mk-text"
              >
                {ETHIOPIAN_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {localizePaymentMethod(m, ui)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <p className="text-xs text-mk-body bg-mk-bg border border-mk-border rounded-lg px-3 py-2 leading-relaxed">
            {isAm ? MANUAL_INSTRUCTIONS[method].am : MANUAL_INSTRUCTIONS[method].en}
          </p>

          <div>
            <label htmlFor="pay-ref" className="block text-xs font-medium text-mk-muted mb-1">
              {ui.txRefLabel}
            </label>
            <input
              id="pay-ref"
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder={ui.txRefPlaceholder}
              className="w-full rounded-lg border border-mk-border-strong px-3 py-2 text-sm text-mk-text font-latin uppercase placeholder:normal-case focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mk-primary"
            />
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-mk-muted">{ui.receiptOptionalLabel} (JPEG / PNG / WebP ≤ 2MB)</p>
            <label className="inline-flex items-center gap-2 rounded-lg border border-mk-border-strong px-3.5 py-2 text-xs text-mk-body hover:border-mk-primary cursor-pointer">
              <FileUp className="h-4 w-4 text-mk-primary" aria-hidden="true" />
              <span>{fileName || ui.attachReceiptLabel}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleReceiptFile}
              />
            </label>
            {receiptHash && (
              <p className="text-[11px] text-mk-muted font-mono break-all">
                SHA-256: {receiptHash.slice(0, 32)}…
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] px-6 rounded-lg bg-mk-primary text-white text-sm font-semibold hover:bg-mk-primary-hover transition-colors cursor-pointer disabled:opacity-60"
          >
            {submitting ? ui.submittingLabel : ui.submitProofBtn}
          </button>

          {feedback && (
            <p
              className={`text-xs rounded-lg px-3 py-2 ${
                feedback.ok ? 'bg-mk-primary-soft text-mk-primary' : 'bg-mk-warn-bg text-mk-warn-text'
              }`}
            >
              {feedback.text}
            </p>
          )}
        </form>

        <aside className="lg:col-span-5 bg-white rounded-xl border border-mk-border p-6 space-y-4">
          <h3 className="text-sm font-semibold text-mk-text flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-mk-secondary" aria-hidden="true" />
            <span>{ui.recentProofsTitle}</span>
          </h3>
          {paymentProofs.length === 0 ? (
            <p className="text-xs text-mk-muted">
              {isAm
                ? 'የራስዎን የክፍያ ታሪክ ለማየት ይግቡ።'
                : 'Sign in to view your submitted payment proofs and verification history.'}
            </p>
          ) : (
            <div className="divide-y divide-mk-divider">
              {paymentProofs.slice(0, 6).map((proof) => (
                <div key={proof.id} className="py-3 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-mk-text font-latin">{proof.transactionReference}</span>
                    <span
                      className={`font-medium ${
                        proof.status === 'approved'
                          ? 'text-mk-secondary'
                          : proof.status === 'rejected' || proof.status === 'refunded'
                            ? 'text-mk-warn-text'
                            : 'text-mk-muted'
                      }`}
                    >
                      {localizeStatus(proof.status, ui)}
                    </span>
                  </div>
                  <p className="text-mk-muted">
                    {localizePlanName(proof.planName, ui)} · {localizePaymentMethod(proof.paymentMethod, ui)} · {formatEtb(proof.amountEtb, lang)}
                  </p>
                  {(proof.duplicateRefFlag || proof.duplicateHashFlag) && (
                    <p className="text-mk-warn-text font-medium">{ui.duplicateFlaggedShort}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
