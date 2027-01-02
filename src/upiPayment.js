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
  const params = {
    pa: UPI_ID,
    pn: UPI_RECEIVER_NAME,
    am: amount.toFixed(2),
    cu: 'INR',
    tn: description,
  };
  const query = Object.entries(params)
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join('&');
  return `upi://pay?${query}`;
}
