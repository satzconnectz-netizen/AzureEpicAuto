export const UPI_ID = '7806997022@upi';
export const UPI_RECEIVER_NAME = 'SSN Treasury Management';

export function buildUpiPaymentUrl({
  outstandingAmount,
  plotNumber,
  phase,
  quarter,
}) {
  const amount = Number(outstandingAmount);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('The outstanding maintenance amount is unavailable.');
  }
  const description = [
    `Plot ${String(plotNumber || '—').trim()}`,
    `Phase ${String(phase || '—').replace(/^Phase\s*/i, '').trim() || '—'}`,
    `Quarter ${String(quarter || '—').trim()}`,
  ].join(' | ');
  const params = new URLSearchParams({
    pa: UPI_ID,
    pn: UPI_RECEIVER_NAME,
    am: amount.toFixed(2),
    cu: 'INR',
    tn: description,
  });
  return `upi://pay?${params.toString()}`;
}

export function openUpiPayment(url) {
  if (!String(url || '').startsWith('upi://pay?')) {
    throw new Error('A valid UPI payment link could not be generated.');
  }
  window.location.assign(url);
}
