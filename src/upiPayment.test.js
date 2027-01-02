import assert from 'node:assert/strict';
import test from 'node:test';
import { buildUpiPaymentUrl } from './upiPayment.js';

test('builds a dynamic UPI payment intent from the outstanding amount and payment details', () => {
  const url = buildUpiPaymentUrl({
    outstandingAmount: 1500,
    plotNumber: '190',
    phase: 'Phase 1',
    quarter: 'Q2',
  });
  const params = new URL(url.replace('upi://', 'https://upi.local/')).searchParams;

  assert.equal(params.get('pa'), '7806997022@upi');
  assert.equal(params.get('pn'), 'SSN Treasury Management');
  assert.equal(params.get('am'), '1500.00');
  assert.equal(params.get('cu'), 'INR');
  assert.equal(params.get('tn'), 'Plot 190 | Phase 1 | Quarter Q2');
  assert.match(url, /pn=SSN%20Treasury%20Management/);
  assert.match(url, /tn=Plot%20190%20%7C%20Phase%201%20%7C%20Quarter%20Q2/);
});

test('rejects an unavailable or invalid outstanding amount', () => {
  assert.throws(() => buildUpiPaymentUrl({ outstandingAmount: 0 }), /outstanding maintenance amount/);
  assert.throws(() => buildUpiPaymentUrl({ outstandingAmount: 'invalid' }), /outstanding maintenance amount/);
});
