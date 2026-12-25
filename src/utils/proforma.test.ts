import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateProformaTotals,
  clampMoney,
  clampQty,
  generateProformaReference,
} from './proforma.ts';

test('calculateProformaTotals computes Merchant subtotal, discount, and delivery without VAT', () => {
  const totals = calculateProformaTotals(
    [
      { id: '1', name: 'MacBook', quantity: 2, unit: 'pcs', unitPriceEtb: 145000, available: true },
      { id: '2', name: 'Adapter', quantity: 2, unit: 'pcs', unitPriceEtb: 3800, available: true },
      { id: '3', name: 'Sleeve', quantity: 2, unit: 'pcs', unitPriceEtb: 2000, available: false },
    ],
    { includeVat: false, discountEtb: 2500, deliveryFeeEtb: 500 }
  );
  assert.equal(totals.subtotalEtb, 297600);
  assert.equal(totals.discountEtb, 2500);
  assert.equal(totals.vatAmountEtb, 0);
  assert.equal(totals.deliveryFeeEtb, 500);
  assert.equal(totals.totalEtb, 295600);
  assert.equal(totals.pricedCount, 2);
  assert.equal(totals.unavailableCount, 1);
});

test('calculateProformaTotals computes Enterprise 15% VAT on taxable subtotal after discount', () => {
  const totals = calculateProformaTotals(
    [{ id: '1', name: 'Laptop', quantity: 10, unit: 'pcs', unitPriceEtb: 10000, available: true }],
    { includeVat: true, discountEtb: 10000, deliveryFeeEtb: 2000 }
  );
  assert.equal(totals.subtotalEtb, 100000);
  assert.equal(totals.taxableAmountEtb, 90000);
  assert.equal(totals.vatAmountEtb, 13500);
  assert.equal(totals.totalEtb, 105500);
});

test('calculateProformaTotals clamps excessive discount and invalid numeric values', () => {
  const totals = calculateProformaTotals(
    [{ id: '1', name: 'Item', quantity: 1, unit: 'pcs', unitPriceEtb: 500, available: true }],
    { includeVat: true, discountEtb: 99999, deliveryFeeEtb: -100 }
  );
  assert.equal(totals.discountEtb, 500);
  assert.equal(totals.taxableAmountEtb, 0);
  assert.equal(totals.vatAmountEtb, 0);
  assert.equal(totals.deliveryFeeEtb, 0);
  assert.equal(totals.totalEtb, 0);
  assert.equal(clampMoney('bad'), 0);
  assert.equal(clampQty(-5), 1);
});

test('generateProformaReference separates Merchant (PRF-M) and Enterprise (PRF-E) codes', () => {
  assert.equal(generateProformaReference('merchant', 1001), 'PRF-M-1001');
  assert.equal(generateProformaReference('enterprise', 2001), 'PRF-E-2001');
});
