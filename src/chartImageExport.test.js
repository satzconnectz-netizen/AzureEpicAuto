import assert from 'node:assert/strict';
import test from 'node:test';
import { buildMaintenanceChartSvg, buildPendingOwnersSvg } from './chartImageExport.js';

test('builds a chart image SVG from current quarter and phase values', () => {
  const svg = buildMaintenanceChartSvg({
    quarters: [{
      quarter: 'Q1',
      range: 'April – June',
      collectedAmount: 3000,
      phases: [
        { phase: 'Phase 1', collectedAmount: 1000 },
        { phase: 'Phase 2', collectedAmount: 2000 },
        { phase: 'Phase 3', collectedAmount: 0 },
      ],
    }],
    financialYear: '2026-27',
    totalCollectedAmount: 3000,
    formatAmount: (value) => `₹${value}`,
  });

  test('builds a pending owners image SVG with phase tables and counts', () => {
    const svg = buildPendingOwnersSvg({
      quarter: {
        quarter: 'Q1',
        range: 'April – June',
        pendingOwners: [{ owner: { name: 'Owner One', plotNumber: 'A-1' } }],
        phases: [
          { phase: 'Phase 1', pendingOwners: [{ owner: { name: 'Owner One', plotNumber: 'A-1' } }] },
          { phase: 'Phase 2', pendingOwners: [] },
          { phase: 'Phase 3', pendingOwners: [] },
        ],
      },
      financialYear: '2026-27',
    });

    assert.match(svg, /Quarterly Pending Maintenance Payment Owners Dashboard/);
    assert.match(svg, /Q1 · April – June · FY 2026-27/);
    assert.match(svg, /Owner One/);
    assert.match(svg, /A-1/);
    assert.match(svg, /No Pending Payment Owners/);
  });

  assert.match(svg, /Maintenance collected by quarter and phase/);
  assert.match(svg, /FY 2026-27/);
  assert.match(svg, /Q1/);
  assert.match(svg, /₹3000/);
  assert.match(svg, /Phase 1: ₹1000/);
});
