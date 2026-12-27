const PHASE_COLORS = ['#4c9a70', '#78ad8b', '#b4bd78'];

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildMaintenanceChartSvg({
  quarters = [],
  financialYear,
  totalCollectedAmount,
  formatAmount = (value) => String(value),
}) {
  const width = 1400;
  const height = 900;
  const chartTop = 290;
  const chartBottom = 680;
  const chartHeight = chartBottom - chartTop;
  const maxCollected = Math.max(1, ...quarters.map((quarter) => Number(quarter.collectedAmount) || 0));
  const phaseNames = ['Phase 1', 'Phase 2', 'Phase 3'];
  const legend = phaseNames.map((phase, index) =>
    `<g transform="translate(${42 + index * 150},220)"><rect width="14" height="14" rx="3" fill="${PHASE_COLORS[index]}" /><text x="22" y="12" fill="#536158" font-size="18">${escapeXml(phase)}</text></g>`
  ).join('');
  const grid = [0, .25, .5, .75, 1].map((ratio) => {
    const y = chartBottom - chartHeight * ratio;
    return `<line x1="90" y1="${y}" x2="1340" y2="${y}" stroke="#e8eee8" stroke-width="1"/><text x="75" y="${y + 6}" text-anchor="end" fill="#89938c" font-size="15">${Math.round(ratio * 100)}%</text>`;
  }).join('');
  const columns = quarters.map((quarter, index) => {
    const columnX = 140 + index * 300;
    let cumulativeHeight = 0;
    const segments = quarter.phases.map((phase, phaseIndex) => {
      const amount = Number(phase.collectedAmount) || 0;
      const segmentHeight = amount / maxCollected * chartHeight;
      const y = chartBottom - cumulativeHeight - segmentHeight;
      cumulativeHeight += segmentHeight;
      return `<rect x="${columnX}" y="${y}" width="90" height="${segmentHeight}" fill="${PHASE_COLORS[phaseIndex]}" />`;
    }).join('');
    const breakdown = quarter.phases.map((phase, phaseIndex) =>
      `<text x="${columnX + 45}" y="${770 + phaseIndex * 24}" text-anchor="middle" fill="#536158" font-size="16">${escapeXml(phase.phase)}: ${escapeXml(formatAmount(phase.collectedAmount))}</text>`
    ).join('');
    return `<g>
      <text x="${columnX + 45}" y="${chartTop - 20}" text-anchor="middle" fill="#35483b" font-size="18" font-weight="600">${escapeXml(formatAmount(quarter.collectedAmount))}</text>
      ${segments}
      <text x="${columnX + 45}" y="${chartBottom + 40}" text-anchor="middle" fill="#36493b" font-size="20" font-weight="700">${escapeXml(quarter.quarter)}</text>
      <text x="${columnX + 45}" y="${chartBottom + 64}" text-anchor="middle" fill="#89938c" font-size="15">${escapeXml(quarter.range)}</text>
      ${breakdown}
    </g>`;
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="${width}" height="${height}" fill="#ffffff"/>
    <text x="42" y="66" fill="#28372f" font-family="Arial, sans-serif" font-size="34" font-weight="700">Maintenance collected by quarter and phase</text>
    <text x="42" y="104" fill="#859088" font-family="Arial, sans-serif" font-size="20">Approved, confirmed, or paid amounts for FY ${escapeXml(financialYear)}</text>
    <text x="42" y="166" fill="#78847b" font-family="Arial, sans-serif" font-size="18">Overall collected</text>
    <text x="42" y="202" fill="#347b58" font-family="Arial, sans-serif" font-size="28" font-weight="700">${escapeXml(formatAmount(totalCollectedAmount))}</text>
    ${legend}
    ${grid}
    ${columns}
  </svg>`;
}

export function buildPendingOwnersSvg({
  quarter,
  financialYear,
}) {
  const width = 1400;
  const maxRows = Math.max(1, ...quarter.phases.map((phase) => phase.pendingOwners.length));
  const height = Math.max(900, 360 + maxRows * 42);
  const phaseColors = ['#315f83', '#3f7247', '#654990'];
  const columns = quarter.phases.map((phase, index) => {
    const x = 40 + index * 440;
    const rows = phase.pendingOwners.map(({ owner }, rowIndex) => {
      const y = 360 + rowIndex * 42;
      return `<g>
        <rect x="${x}" y="${y}" width="420" height="42" fill="${rowIndex % 2 ? '#f8faf7' : '#ffffff'}"/>
        <line x1="${x}" y1="${y + 42}" x2="${x + 420}" y2="${y + 42}" stroke="#edf0eb"/>
        <text x="${x + 28}" y="${y + 27}" text-anchor="middle" fill="#58665d" font-size="18">${rowIndex + 1}</text>
        <text x="${x + 58}" y="${y + 27}" fill="#58665d" font-size="18">${escapeXml(owner.name)}</text>
        <text x="${x + 390}" y="${y + 27}" text-anchor="end" fill="#58665d" font-size="18">${escapeXml(owner.plotNumber)}</text>
      </g>`;
    }).join('');
    const empty = phase.pendingOwners.length === 0
      ? `<text x="${x + 210}" y="390" text-anchor="middle" fill="#879189" font-size="18">No Pending Payment Owners</text>`
      : '';
    return `<g>
      <rect x="${x}" y="250" width="420" height="78" rx="8" fill="${phaseColors[index]}"/>
      <text x="${x + 20}" y="284" fill="#ffffff" font-size="22" font-weight="700">${escapeXml(phase.phase)}</text>
      <text x="${x + 20}" y="310" fill="#ffffff" opacity=".85" font-size="16">${phase.pendingOwners.length} pending owner${phase.pendingOwners.length === 1 ? '' : 's'}</text>
      <rect x="${x}" y="328" width="420" height="32" fill="#fafbf9"/>
      <text x="${x + 28}" y="350" text-anchor="middle" fill="#879189" font-size="16" font-weight="700">#</text>
      <text x="${x + 58}" y="350" fill="#879189" font-size="16" font-weight="700">Owner Name</text>
      <text x="${x + 390}" y="350" text-anchor="end" fill="#879189" font-size="16" font-weight="700">Plot Number</text>
      ${rows}
      ${empty}
    </g>`;
  }).join('');

  const noOwners = quarter.pendingOwners.length === 0
    ? `<text x="700" y="390" text-anchor="middle" fill="#879189" font-size="24">No Pending Payment Owners</text>`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="${width}" height="${height}" fill="#ffffff"/>
    <text x="40" y="66" fill="#28372f" font-family="Arial, sans-serif" font-size="34" font-weight="700">Quarterly Pending Maintenance Payment Owners Dashboard</text>
    <text x="40" y="108" fill="#859088" font-family="Arial, sans-serif" font-size="20">${escapeXml(quarter.quarter)} · ${escapeXml(quarter.range)} · FY ${escapeXml(financialYear)}</text>
    <text x="1360" y="108" text-anchor="end" fill="#a94d41" font-family="Arial, sans-serif" font-size="20" font-weight="700">${quarter.pendingOwners.length} pending owner${quarter.pendingOwners.length === 1 ? '' : 's'}</text>
    ${quarter.pendingOwners.length === 0 ? noOwners : columns}
  </svg>`;
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('The chart image could not be rendered.'));
    image.src = url;
  });
}

function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('The chart PNG could not be created.'));
    }, 'image/png');
  });
}

async function downloadSvgAsPng(svg, fileName) {
  const svgUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
  let pngUrl = '';

  try {
    const image = await loadImage(svgUrl);
    const canvas = document.createElement('canvas');
    canvas.width = Number(image.width) || 1400;
    canvas.height = Number(image.height) || 900;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Your browser does not support chart image export.');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await canvasToBlob(canvas);
    pngUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    URL.revokeObjectURL(svgUrl);
    if (pngUrl) URL.revokeObjectURL(pngUrl);
  }
}

export async function downloadMaintenanceChartImage({
  quarters,
  financialYear,
  totalCollectedAmount,
  formatAmount,
  fileName = 'maintenance-collected-chart.png',
}) {
  const svg = buildMaintenanceChartSvg({ quarters, financialYear, totalCollectedAmount, formatAmount });
  await downloadSvgAsPng(svg, fileName);
}

export async function downloadPendingOwnersImage({
  quarter,
  financialYear,
  fileName = 'pending-maintenance-payment-owners.png',
}) {
  const svg = buildPendingOwnersSvg({ quarter, financialYear });
  await downloadSvgAsPng(svg, fileName);
}
