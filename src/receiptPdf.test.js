import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildReceiptPdf,
  buildReceiptWhatsAppMessage,
  getReceiptDetails,
  normalizeWhatsAppNumber,
  receiptFileName,
} from './receiptPdf.js';

test('normalizes registered owner mobile numbers for WhatsApp', () => {
  assert.equal(normalizeWhatsAppNumber('+91 98765 43210'), '919876543210');
  assert.equal(normalizeWhatsAppNumber('09876543210'), '919876543210');
  assert.equal(normalizeWhatsAppNumber('123'), '');
});

test('builds a dynamic receipt WhatsApp message', () => {
  const payment = {
    id: 'OWN-1:Quarterly Maintenance:Q1',
    quarter: 'Q1',
    paymentDate: '2026-12-01',
    paymentAmount: 1500,
    status: 'Paid',
  };
  const owner = {
    name: 'Owner One',
    plotNumber: 'A-1',
    phase: 'Phase 1',
  };
  const message = buildReceiptWhatsAppMessage({ payment, owner });
  assert.match(message, /Hello Owner One/);
  assert.match(message, /Receipt Number: OWN-1:Quarterly Maintenance:Q1/);
  assert.match(message, /Plot Number: A-1/);
  assert.match(message, /Payment Amount: ₹1,500/);
  assert.match(message, /SSN Treasury Management/);
  assert.equal(getReceiptDetails(payment, owner).phase, 'Phase 1');
  assert.equal(receiptFileName(payment), 'receipt-OWN-1-Quarterly-Maintenance-Q1.pdf');
});

test('uses the evidence upload timestamp as payment date and formats it DD-MM-YYYY', () => {
  const details = getReceiptDetails(
    { id: 'REC-1', paymentDate: '2026-12-20', status: 'Paid' },
    { name: 'Owner One' },
    '2026-12-01T10:45:00.000Z',
  );
  assert.equal(details.paymentDate, '01-12-2026');
  assert.notEqual(details.paymentDate, '20-12-2026');
});

test('generates a valid PDF blob for download and WhatsApp sharing', async () => {
  const blob = buildReceiptPdf({
    payment: { id: 'REC-1', quarter: 'Q1', paymentAmount: 1500, status: 'Paid' },
    owner: { name: 'Owner One', plotNumber: 'A-1', phase: 'Phase 1' },
    evidenceUploadDate: '2026-12-01T10:45:00.000Z',
  });
  const text = await blob.text();

  assert.equal(blob.type, 'application/pdf');
  assert.match(text, /^%PDF-1\.4/);
  assert.match(text, /%%EOF$/);
  assert.match(text, /REC-1/);
  assert.match(text, /01-12-2026/);
});
