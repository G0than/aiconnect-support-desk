const test = require('node:test');
const assert = require('node:assert/strict');
const {
  escapeHtml, lookupSla, filterTickets, formatCountdown,
  slaStatus, computeStats, formatEscalation,
} = require('../logic.js');

const tickets = [
  { id: 'SUP-1042', title: 'Onboarding CSV import fails', plan: 'Enterprise', sev: 'P1', owner: 'Unassigned', slaMinutes: 18 },
  { id: 'SUP-1039', title: 'SSO login loop after enable', plan: 'Pro / Growth', sev: 'P2', owner: 'L1 Queue', slaMinutes: 70 },
  { id: 'SUP-1035', title: 'Sync toggle disabled', plan: 'Starter / Free', sev: 'P3', owner: 'L1 Support', slaMinutes: 220 },
  { id: 'SUP-1031', title: 'SLA breach risk', plan: 'Enterprise', sev: 'P1', owner: 'Unassigned', slaMinutes: -12 },
];

test('escapeHtml escapes all five dangerous characters', () => {
  assert.equal(escapeHtml('<a href="x">\'&\'</a>'),
    '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
  assert.equal(escapeHtml(42), '42');
});

test('lookupSla returns matrix rows and rejects unknowns', () => {
  assert.deepEqual(lookupSla('Enterprise', 'P1'), ['15 mins', '2 hours', 'L1 + On-Call L2 + CSM']);
  assert.deepEqual(lookupSla('Starter', 'P3'), ['1 business day', '3 business days', 'L1 Support']);
  assert.throws(() => lookupSla('Gold', 'P1'), RangeError);
  assert.throws(() => lookupSla('Pro', 'P9'), RangeError);
});

test('filterTickets filters by severity, unassigned and search text', () => {
  assert.equal(filterTickets(tickets, 'all', '').length, 4);
  assert.deepEqual(filterTickets(tickets, 'P1', '').map((t) => t.id), ['SUP-1042', 'SUP-1031']);
  assert.equal(filterTickets(tickets, 'unassigned', '').length, 2);
  assert.deepEqual(filterTickets(tickets, 'all', 'sso').map((t) => t.id), ['SUP-1039']);
  assert.deepEqual(filterTickets(tickets, 'P1', 'csv').map((t) => t.id), ['SUP-1042']);
  assert.equal(filterTickets(tickets, 'all', 'no-such-thing').length, 0);
});

test('formatCountdown formats remaining and breached time', () => {
  assert.equal(formatCountdown(18 * 60000), '18m 00s left');
  assert.equal(formatCountdown(70 * 60000), '1h 10m left');
  assert.equal(formatCountdown(-12 * 60000), 'Breached 12m 00s ago');
  assert.equal(formatCountdown(0), '0m 00s left');
});

test('slaStatus buckets shift as breach approaches', () => {
  assert.equal(slaStatus(-1), 'breached');
  assert.equal(slaStatus(18 * 60000), 'danger');
  assert.equal(slaStatus(70 * 60000), 'warn');
  assert.equal(slaStatus(220 * 60000), 'ok');
});

test('computeStats counts queue and averages non-breached SLA', () => {
  const s = computeStats(tickets, Date.now());
  assert.equal(s.open, 4);
  assert.equal(s.p1, 2);
  assert.equal(s.breached, 1);
  assert.equal(s.unassigned, 2);
  assert.equal(s.avgSlaRemainingMinutes, Math.round((18 + 70 + 220) / 3));
  assert.equal(computeStats([], Date.now()).avgSlaRemainingMinutes, null);
});

test('formatEscalation includes fields and checklist state', () => {
  const out = formatEscalation({
    severity: 'P1 - Critical (Outage / SLA Risk)', account: 'ACCT-4821',
    environment: 'macOS / Chrome 131', error: '409 Duplicate email',
    repro: '1. Upload CSV', checks: ['Reproduced in clean/incognito browser'],
  });
  assert.match(out, /\[ESCALATION SUMMARY\]/);
  assert.match(out, /Account: ACCT-4821/);
  assert.match(out, /- \[x\] Reproduced in clean\/incognito browser/);
  const none = formatEscalation({ severity: 'P2', account: 'N/A', environment: 'N/A', error: 'N/A', repro: '1. ...', checks: [] });
  assert.match(none, /L1 Checks Completed: None selected/);
});
