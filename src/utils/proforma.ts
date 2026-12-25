import type { ProformaLineItem, ProformaRequest, ProformaTargetType } from '../types.ts';

export const ETHIOPIA_VAT_RATE = 0.15;
export const MAX_PROFORMA_ITEMS = 30;
export const MAX_PROFORMA_QTY = 100000;
export const MAX_PROFORMA_UNIT_PRICE = 500_000_000;

export interface ProformaUnitOption {
  value: string;
  labelAm: string;
  labelEn: string;
}

export const PROFORMA_UNITS: ProformaUnitOption[] = [
  { value: 'pcs', labelAm: 'ቁጥር (Pcs)', labelEn: 'Pcs' },
  { value: 'set', labelAm: 'ሴት (Set)', labelEn: 'Set' },
  { value: 'box', labelAm: 'ካርቶን / ሳጥን', labelEn: 'Box' },
  { value: 'pack', labelAm: 'ፓኬት (Pack)', labelEn: 'Pack' },
  { value: 'kg', labelAm: 'ኪሎ ግራም (Kg)', labelEn: 'Kg' },
  { value: 'meter', labelAm: 'ሜትር (Meter)', labelEn: 'Meter' },
  { value: 'liter', labelAm: 'ሊትር (Liter)', labelEn: 'Liter' },
  { value: 'month', labelAm: 'ወር (Month)', labelEn: 'Month' },
  { value: 'lot', labelAm: 'ሎት / ጠቅላላ', labelEn: 'Lot' },
];

export const ENTERPRISE_PAYMENT_TERMS = [
  { value: 'bank_transfer', labelAm: 'የባንክ ዝውውር (ከርክክብ በኋላ)', labelEn: 'Bank transfer (on delivery)' },
  { value: 'advance_50', labelAm: '50% ቅድሚያ + 50% በርክክብ', labelEn: '50% advance, 50% on delivery' },
  { value: 'net_15', labelAm: 'Net 15 ቀናት (በዱቤ)', labelEn: 'Net 15 days' },
  { value: 'net_30', labelAm: 'Net 30 ቀናት (በዱቤ)', labelEn: 'Net 30 days' },
  { value: 'cpo', labelAm: 'CPO / በተረጋገጠ ቼክ', labelEn: 'CPO / Certified cheque' },
  { value: 'cash_on_delivery', labelAm: 'በርክክብ ጊዜ ጥሬ ገንዘብ / ቴሌብር', labelEn: 'Cash / Telebirr on delivery' },
];

export const ENTERPRISE_DELIVERY_TERMS = [
  { value: 'buyer_location', labelAm: 'በድርጅቱ አድራሻ ማድረስ', labelEn: 'Deliver to buyer site' },
  { value: 'branch_pickup', labelAm: 'ከቅርንጫፍ መውሰድ', labelEn: 'Pickup from branch' },
  { value: 'regional_freight', labelAm: 'ወደ ክልል ከተማ በጭነት', labelEn: 'Regional freight delivery' },
  { value: 'installation_included', labelAm: 'ማድረስ እና ተከላ ጨምሮ', labelEn: 'Delivery + installation included' },
];

export interface ProformaTotals {
  subtotalEtb: number;
  discountEtb: number;
  deliveryFeeEtb: number;
  taxableAmountEtb: number;
  vatAmountEtb: number;
  totalEtb: number;
  pricedCount: number;
  unavailableCount: number;
}

export function clampMoney(value: unknown, max = MAX_PROFORMA_UNIT_PRICE): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(Math.min(n, max) * 100) / 100;
}

export function clampQty(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 1;
  return Math.min(Math.round(n * 100) / 100, MAX_PROFORMA_QTY);
}

/**
 * Pure, server-authoritative totals calculator for both Merchant quotes and Enterprise VAT proformas.
 * Unavailable items (available === false) are excluded from the payable subtotal.
 */
export function calculateProformaTotals(
  items: ProformaLineItem[],
  options: {
    includeVat?: boolean;
    discountEtb?: number;
    deliveryFeeEtb?: number;
  } = {}
): ProformaTotals {
  let subtotalEtb = 0;
  let pricedCount = 0;
  let unavailableCount = 0;

  for (const item of items) {
    if (item.available === false) {
      unavailableCount += 1;
      continue;
    }
    if (typeof item.unitPriceEtb === 'number' && Number.isFinite(item.unitPriceEtb) && item.unitPriceEtb >= 0) {
      pricedCount += 1;
      subtotalEtb += clampQty(item.quantity) * clampMoney(item.unitPriceEtb);
    }
  }

  subtotalEtb = Math.round(subtotalEtb * 100) / 100;
  const rawDiscount = clampMoney(options.discountEtb ?? 0);
  const discountEtb = Math.min(rawDiscount, subtotalEtb);
  const deliveryFeeEtb = clampMoney(options.deliveryFeeEtb ?? 0, 50_000_000);
  const taxableAmountEtb = Math.max(0, Math.round((subtotalEtb - discountEtb) * 100) / 100);
  const vatAmountEtb = options.includeVat
    ? Math.round(taxableAmountEtb * ETHIOPIA_VAT_RATE * 100) / 100
    : 0;
  const totalEtb = Math.round((taxableAmountEtb + vatAmountEtb + deliveryFeeEtb) * 100) / 100;

  return {
    subtotalEtb,
    discountEtb,
    deliveryFeeEtb,
    taxableAmountEtb,
    vatAmountEtb,
    totalEtb,
    pricedCount,
    unavailableCount,
  };
}

export function generateProformaReference(targetType: ProformaTargetType, sequence: number): string {
  const prefix = targetType === 'enterprise' ? 'PRF-E' : 'PRF-M';
  return `${prefix}-${String(sequence).padStart(4, '0')}`;
}

export function formatProformaSummaryText(proforma: ProformaRequest, isAm: boolean): string {
  const header = isAm
    ? proforma.targetType === 'enterprise'
      ? `የድርጅት ፕሮፎርማ (RFQ) — ${proforma.referenceCode}`
      : `የመርቸንት ሱቅ ፕሮፎርማ — ${proforma.referenceCode}`
    : proforma.targetType === 'enterprise'
      ? `Enterprise Proforma Invoice (RFQ) — ${proforma.referenceCode}`
      : `Merchant Shop Proforma — ${proforma.referenceCode}`;

  const lines: string[] = [
    header,
    `${isAm ? 'ሻጭ/ድርጅት' : 'Seller'}: ${proforma.sellerName}${proforma.sellerTin ? ` (TIN: ${proforma.sellerTin})` : ''}`,
    `${isAm ? 'ጠያቂ' : 'Requester'}: ${proforma.requesterName}${proforma.requesterCompany ? ` · ${proforma.requesterCompany}` : ''} (${proforma.requesterPhone})`,
    `${isAm ? 'ርዕስ' : 'Subject'}: ${proforma.title}`,
    '',
  ];

  proforma.items.forEach((item, idx) => {
    const qtyText = `${item.quantity} ${item.unit}`;
    const priceText =
      item.available === false
        ? isAm ? '[አልተገኘም]' : '[Out of stock]'
        : typeof item.unitPriceEtb === 'number'
          ? `${(item.quantity * item.unitPriceEtb).toLocaleString('en-US')} ETB (${item.unitPriceEtb.toLocaleString('en-US')}/${item.unit})`
          : isAm ? '[ዋጋ ይጠበቃል]' : '[Pending price]';
    lines.push(`${idx + 1}. ${item.name}${item.specification ? ` — ${item.specification}` : ''} | ${qtyText} | ${priceText}`);
  });

  if (typeof proforma.totalEtb === 'number') {
    lines.push('');
    lines.push(`${isAm ? 'ንዑስ ድምር' : 'Subtotal'}: ${(proforma.subtotalEtb ?? 0).toLocaleString('en-US')} ETB`);
    if (proforma.discountEtb) lines.push(`${isAm ? 'ቅናሽ' : 'Discount'}: -${proforma.discountEtb.toLocaleString('en-US')} ETB`);
    if (proforma.includeVat) lines.push(`${isAm ? 'ተጨማሪ እሴት ታክስ (15% VAT)' : 'VAT (15%)'}: ${(proforma.vatAmountEtb ?? 0).toLocaleString('en-US')} ETB`);
    if (proforma.deliveryFeeEtb) lines.push(`${isAm ? 'ማድረሻ ክፍያ' : 'Delivery'}: ${proforma.deliveryFeeEtb.toLocaleString('en-US')} ETB`);
    lines.push(`${isAm ? 'ጠቅላላ ድምር' : 'Grand Total'}: ${proforma.totalEtb.toLocaleString('en-US')} ETB`);
  }

  return lines.join('\n');
}

export function unitLabel(unit: string, isAm: boolean): string {
  const found = PROFORMA_UNITS.find((u) => u.value === unit);
  if (!found) return unit;
  return isAm ? found.labelAm : found.labelEn;
}
