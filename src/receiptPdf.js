const PROJECT_NAME = 'SSN Treasury';

function formatEvidenceDate(value) {
  if (!value) return 'Not available';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not available';
  const day = String(date.getUTCDate()).padStart(2, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${day}-${month}-${date.getUTCFullYear()}`;
}

function formatGeneratedDate(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not available';
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const period = hours >= 12 ? 'PM' : 'AM';
  hours %= 12;
  if (!hours) hours = 12;
  return `${day}-${month}-${year} ${hours}:${minutes} ${period}`;
}

function pdfText(value) {
  return String(value ?? '')
    .replace(/[^\x20-\x7E]/g, (character) => character === '₹' ? 'Rs.' : '?')
    .replace(/([\\()])/g, '\\$1');
}

function pdfColor(hex) {
  const value = hex.replace('#', '');
  return [0, 2, 4].map((index) => parseInt(value.slice(index, index + 2), 16) / 255).join(' ');
}

function pdfRect(x, y, width, height, color) {
  return `q ${pdfColor(color)} rg ${x} ${y} ${width} ${height} re f Q`;
}

function pdfTextCommand(x, y, size, color, value, bold = false) {
  return `q ${pdfColor(color)} rg BT /${bold ? 'F2' : 'F1'} ${size} Tf ${x} ${y} Td (${pdfText(value)}) Tj ET Q`;
}

function pdfLine(x1, y1, x2, y2, color, width = 1) {
  return `q ${pdfColor(color)} RG ${width} w ${x1} ${y1} m ${x2} ${y2} l S Q`;
}

function pdfCurve(x1, y1, x2, y2, x3, y3, x4, y4, color, width = 2) {
  return `q ${pdfColor(color)} RG ${width} w ${x1} ${y1} m ${x2} ${y2} ${x3} ${y3} ${x4} ${y4} c S Q`;
}

function createPdf(commands) {
  const stream = commands.join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => {
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return pdf;
}

export function getReceiptDetails(payment, owner, evidenceUploadDate) {
  return {
    projectName: PROJECT_NAME,
    receiptNumber: String(payment?.id || payment?.title || 'Receipt'),
    ownerName: String(owner?.name || payment?.ownerName || payment?.owner || 'Owner'),
    plotNumber: String(owner?.plotNumber || payment?.plotNumber || '—'),
    phase: String(owner?.phase || payment?.phase || payment?.phaseNumber || '—'),
    quarter: String(payment?.quarter || '—'),
    paymentDate: formatEvidenceDate(evidenceUploadDate),
    paymentAmount: Number(payment?.paidAmount ?? payment?.paymentAmount ?? payment?.amount ?? 0),
    paymentStatus: String(payment?.status || 'Paid'),
  };
}

export function buildReceiptPdf({ payment, owner, evidenceUploadDate, generatedAt = new Date() }) {
  const details = getReceiptDetails(payment, owner, evidenceUploadDate);
  const amount = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(details.paymentAmount);
  const navy = '#143a59';
  const gold = '#d7a629';
  const paleBlue = '#dcecf7';
  const green = '#2f965a';
  const commands = [
    pdfRect(0, 0, 595, 842, '#ffffff'),
    pdfRect(0, 742, 595, 100, navy),
    pdfCurve(0, 742, 120, 710, 455, 785, 595, 742, gold, 7),
    pdfCurve(0, 745, 130, 710, 460, 770, 595, 745, '#ffffff', 5),
    pdfRect(35, 780, 34, 26, '#ffffff'),
    pdfLine(35, 780, 52, 800, green, 3),
    pdfLine(52, 800, 69, 780, green, 3),
    pdfLine(40, 786, 40, 806, green, 2),
    pdfLine(64, 786, 64, 806, green, 2),
    pdfTextCommand(78, 798, 18, '#ffffff', 'SSN Treasury', true),
    pdfTextCommand(78, 780, 11, '#ffffff', 'Management'),
    pdfRect(38, 678, 519, 50, navy),
    pdfTextCommand(57, 694, 23, '#ffffff', 'Payment Receipt', true),
    pdfRect(38, 615, 519, 49, paleBlue),
    pdfTextCommand(55, 642, 11, navy, 'Receipt Number:', true),
    pdfTextCommand(55, 625, 13, navy, details.receiptNumber, true),
  ];

  const fields = [
    ['Owner Name', details.ownerName],
    ['Plot Number', details.plotNumber],
    ['Phase', details.phase],
    ['Quarter', details.quarter],
    ['Payment Date', details.paymentDate],
    ['Payment Amount', amount],
    ['Payment Status', details.paymentStatus],
  ];
  const rowHeight = 42;
  fields.forEach(([label, value], index) => {
    const y = 574 - index * rowHeight;
    commands.push(pdfRect(38, y, 155, rowHeight, navy));
    commands.push(pdfRect(193, y, 364, rowHeight, '#ffffff'));
    commands.push(pdfLine(38, y, 557, y, '#c8d5dc', 1));
    commands.push(pdfLine(193, y, 193, y + rowHeight, '#c8d5dc', 1));
    commands.push(pdfTextCommand(50, y + 14, 11, '#ffffff', label, true));
    if (label === 'Payment Status') {
      commands.push(pdfRect(208, y + 9, 86, 24, green));
      commands.push(pdfTextCommand(225, y + 16, 12, '#ffffff', value, true));
    } else {
      commands.push(pdfTextCommand(208, y + 14, 12, '#1c3040', value, label === 'Payment Amount'));
    }
  });
  commands.push(
    pdfTextCommand(298, 270, 12, navy, 'Thank you for your timely payment.', true),
    pdfTextCommand(298, 252, 11, navy, 'Together, we build a better community.'),
    pdfTextCommand(298, 211, 13, navy, 'SSN Treasury Management', true),
    pdfTextCommand(38, 176, 10, '#61717c', `Receipt Generated On: ${formatGeneratedDate(generatedAt)}`),
    pdfLine(370, 142, 545, 142, '#667b89', 1),
    pdfTextCommand(405, 126, 10, '#61717c', 'Authorized Signature'),
    pdfRect(0, 0, 595, 78, navy),
    pdfCurve(0, 78, 120, 50, 450, 106, 595, 78, gold, 7),
    pdfCurve(0, 80, 130, 52, 460, 90, 595, 80, '#ffffff', 5),
    pdfTextCommand(298, 29, 10, '#ffffff', 'This is a computer-generated receipt.', false),
  );
  return new Blob([createPdf(commands)], { type: 'application/pdf' });
}

export function normalizeWhatsAppNumber(value) {
  let digits = String(value || '').replace(/\D/g, '');
  if (digits.length === 10) digits = `91${digits}`;
  else if (digits.length === 11 && digits.startsWith('0')) digits = `91${digits.slice(1)}`;
  return /^[1-9]\d{7,14}$/.test(digits) ? digits : '';
}

export function buildReceiptWhatsAppMessage({ payment, owner, evidenceUploadDate }) {
  const details = getReceiptDetails(payment, owner, evidenceUploadDate);
  const amount = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(details.paymentAmount);
  return `Hello ${details.ownerName},

Your payment receipt from ${details.projectName} is ready.

Receipt Details:

- Receipt Number: ${details.receiptNumber}
- Owner Name: ${details.ownerName}
- Plot Number: ${details.plotNumber}
- Phase: ${details.phase}
- Quarter: ${details.quarter}
- Payment Date: ${details.paymentDate}
- Payment Amount: ${amount}
- Payment Status: ${details.paymentStatus}

Please find your payment receipt PDF attached.

Thank you,
${details.projectName} Management.`;
}

export function receiptFileName(payment) {
  const receipt = String(payment?.id || payment?.title || 'receipt')
    .replace(/[^a-z0-9_-]+/gi, '-')
    .replace(/^-+|-+$/g, '') || 'receipt';
  return `receipt-${receipt}.pdf`;
}

function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function downloadReceiptPdf({ payment, owner, evidenceUploadDate }) {
  downloadBlob(buildReceiptPdf({ payment, owner, evidenceUploadDate }), receiptFileName(payment));
}

export async function shareReceiptViaWhatsApp({ payment, owner, evidenceUploadDate }) {
  const phone = normalizeWhatsAppNumber(owner?.mobileNumber || owner?.phone);
  if (!phone) throw new Error('A valid owner mobile number with country code is unavailable.');

  const message = buildReceiptWhatsAppMessage({ payment, owner, evidenceUploadDate });
  const blob = buildReceiptPdf({ payment, owner, evidenceUploadDate });
  const file = new File([blob], receiptFileName(payment), { type: 'application/pdf' });
  const shareData = { files: [file], text: message, title: 'Payment receipt' };
  const canShareFiles = typeof navigator.canShare === 'function' && navigator.canShare(shareData);

  if (canShareFiles && typeof navigator.share === 'function') {
    try {
      await navigator.share(shareData);
      return;
    } catch (error) {
      if (error?.name === 'AbortError') return;
    }
  }

  downloadBlob(blob, receiptFileName(payment));
  const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
  throw new Error('Direct file sharing is unavailable. The PDF was downloaded; attach it in WhatsApp and send the prepared message.');
}
