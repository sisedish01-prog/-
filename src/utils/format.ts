import type { ListingType, PaymentProofItem, VerificationTier } from '../types.ts';

export function formatEtb(amount: number, lang: string = 'am'): string {
  const rounded = Math.round(Number.isFinite(amount) ? amount : 0);
  const formatted = new Intl.NumberFormat('en-US').format(rounded);
  return lang === 'am' || lang === 'ti' ? `${formatted} ብር` : `ETB ${formatted}`;
}

export function formatEthiopianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  let local = digits;
  if (digits.startsWith('251')) {
    local = digits.slice(3);
  } else if (digits.startsWith('0')) {
    local = digits.slice(1);
  }
  if (local.length === 9) {
    return `+251 ${local.slice(0, 2)} ${local.slice(2, 5)} ${local.slice(5)}`;
  }
  return raw;
}

export function maskPhoneNumber(raw: string): string {
  const formatted = formatEthiopianPhone(raw);
  if (formatted.length < 10) return '+251 •• ••• ••••';
  return `${formatted.slice(0, 8)} ••• ••${formatted.slice(-2)}`;
}

export function isValidEthiopianPhone(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  return /^(09\d{8}|07\d{8}|2519\d{8}|2517\d{8}|9\d{8}|7\d{8})$/.test(digits);
}

export function isHigherVerification(tier: VerificationTier): boolean {
  return tier === 'identity' || tier === 'business_tin';
}

export function validateComposerInput(
  data: {
    title: string;
    description: string;
    priceEtb: number;
    listingType: ListingType;
    locationId: string;
  },
  messages?: {
    titleMin?: string;
    descMin?: string;
    priceInvalid?: string;
    locationReq?: string;
  }
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!data.title || data.title.trim().length < 4) {
    errors.title = messages?.titleMin ?? 'Title must be at least 4 characters.';
  }
  if (!data.description || data.description.trim().length < 12) {
    errors.description = messages?.descMin ?? 'Description must be at least 12 characters.';
  }
  if (data.listingType !== 'jobs' && (!Number.isFinite(data.priceEtb) || data.priceEtb <= 0)) {
    errors.priceEtb = messages?.priceInvalid ?? 'Enter a valid price in ETB.';
  }
  if (!data.locationId) {
    errors.locationId = messages?.locationReq ?? 'Select a location.';
  }
  return errors;
}

export function checkPaymentProofDuplicates(
  candidate: { paymentMethod: string; transactionReference: string; receiptHashSha256: string },
  existing: Pick<PaymentProofItem, 'paymentMethod' | 'transactionReference' | 'receiptHashSha256'>[]
): { duplicateRefFlag: boolean; duplicateHashFlag: boolean } {
  const refNorm = candidate.transactionReference.trim().toUpperCase();
  const duplicateRefFlag = existing.some(
    (p) =>
      p.paymentMethod === candidate.paymentMethod &&
      p.transactionReference.trim().toUpperCase() === refNorm
  );
  const duplicateHashFlag = Boolean(
    candidate.receiptHashSha256 &&
      existing.some((p) => p.receiptHashSha256 && p.receiptHashSha256 === candidate.receiptHashSha256)
  );
  return { duplicateRefFlag, duplicateHashFlag };
}

export function csvEscape(value: string | number | boolean | null | undefined): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function maskIdentifierForExport(value: string): string {
  if (!value || value.length <= 4) return '****';
  return `${value.slice(0, 2)}***${value.slice(-2)}`;
}
