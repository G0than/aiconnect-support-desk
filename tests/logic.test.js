const test = require('node:test');
const assert = require('node:assert/strict');
const {
  escapeHtml, lookupSla, filterTickets, formatCountdown,
  slaStatus, computeStats, formatEscalation,
  moodBucket, deriveTimeline, formatHandover,
  shortcutForKey, moveSelection, slaAlerts,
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

const moodTickets = [
  { id: 'SUP-1042', title: 'CSV import', plan: 'Enterprise', sev: 'P1', owner: 'Unassigned', slaMinutes: 18, mood: 'frustrated', csat: 1, ageMinutes: 90 },
  { id: 'SUP-1039', title: 'SSO loop', plan: 'Pro / Growth', sev: 'P2', owner: 'L1 Queue', slaMinutes: 70, mood: 'neutral', csat: 3, ageMinutes: 150 },
  { id: 'SUP-1035', title: 'Sync toggle', plan: 'Starter / Free', sev: 'P3', owner: 'L1 Support', slaMinutes: 220, mood: 'happy', csat: 5, ageMinutes: 240 },
  { id: 'SUP-1031', title: 'Breach risk', plan: 'Enterprise', sev: 'P1', owner: 'Unassigned', slaMinutes: -12, csat: 2, ageMinutes: 300 },
];

test('moodBucket reads labels, CSAT scores and defaults honestly', () => {
  assert.equal(moodBucket({ mood: 'Frustrated' }).key, 'frustrated');
  assert.equal(moodBucket({ csat: 5 }).label, 'Happy');
  assert.equal(moodBucket({ csat: 3 }).key, 'neutral');
  assert.equal(moodBucket({ csat: 1 }).key, 'frustrated');
  assert.equal(moodBucket({}).key, 'neutral');
  assert.equal(moodBucket({ mood: 'angry' }).key, 'neutral');
});

test('filterTickets can filter frustrated customers and search mood', () => {
  assert.deepEqual(filterTickets(moodTickets, 'frustrated', '').map((t) => t.id),
    ['SUP-1042', 'SUP-1031']);
  assert.deepEqual(filterTickets(moodTickets, 'all', 'happy').map((t) => t.id), ['SUP-1035']);
});

test('deriveTimeline is deterministic, ordered and marks SLA state', () => {
  const now = 1700000000000;
  const t = { ...moodTickets[0], deadline: now + 18 * 60000 };
  const a = deriveTimeline(t, now);
  const b = deriveTimeline(t, now);
  assert.deepEqual(a, b);
  assert.deepEqual(a.map((e) => e.key),
    ['created', 'first-response', 'customer-reply', 'assigned', 'sla-deadline']);
  assert.equal(a[0].at, now - 90 * 60000);
  assert.equal(a.at(-1).state, 'upcoming');
  assert.equal(a.find((e) => e.key === 'assigned').state, 'pending');
  const breached = deriveTimeline({ ...moodTickets[3], deadline: now - 12 * 60000 }, now);
  assert.equal(breached.find((e) => e.key === 'sla-deadline').state, 'overdue');
  assert.match(breached.find((e) => e.key === 'sla-deadline').label, /breached/);
  const assigned = deriveTimeline({ ...moodTickets[1], deadline: now + 70 * 60000 }, now);
  assert.match(assigned.find((e) => e.key === 'assigned').label, /L1 Queue/);
});

test('formatHandover summarises urgency, owners and next actions', () => {
  const now = 1700000000000;
  const withDeadlines = moodTickets.map((t) => ({ ...t, deadline: now + t.slaMinutes * 60000 }));
  const out = formatHandover(withDeadlines, now);
  assert.match(out, /\[SHIFT HANDOVER/);
  assert.match(out, /Open: 4 · P1: 2 · SLA breached: 1 · Unassigned: 2 · Frustrated customers: 2/);
  assert.ok(out.indexOf('SUP-1031') < out.indexOf('SUP-1042'), 'most urgent (breached) first');
  assert.match(out, /Unassigned: SUP-1042, SUP-1031/);
  assert.match(out, /Assign SUP-1042, SUP-1031/);
  assert.match(out, /frustrated customers \(SUP-1042, SUP-1031\)/);
  assert.match(formatHandover([], now), /Queue is clear/);
});

test('queue rendering does not shadow the i18n t() helper (regression: empty table)', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  // Render target exists and renderQueue runs on init.
  assert.match(html, /id="ticketQueue"/);
  assert.match(app, /getElementById\('ticketQueue'\)/);
  assert.match(app, /renderOps\(\);\s*\nrenderQueue\(\);/);
  // The ticket map parameter must not be named `t`: inside the row template
  // t('mood_…') / t('unassigned') call the i18n helper, and a ticket object
  // named `t` shadows it, throwing "t is not a function" so no rows render.
  assert.doesNotMatch(app, /list\.map\(\(t\) =>/);
  assert.match(app, /list\.map\(\(ticket\) =>/);
});

test('shortcutForKey maps keys and respects typing/modifiers', () => {
  assert.equal(shortcutForKey({ key: '/' }), 'search');
  assert.equal(shortcutForKey({ key: '?' }), 'help');
  assert.equal(shortcutForKey({ key: 'j' }), 'next');
  assert.equal(shortcutForKey({ key: 'k' }), 'prev');
  assert.equal(shortcutForKey({ key: 'e' }), 'escalate');
  assert.equal(shortcutForKey({ key: 'Enter' }), 'escalate');
  assert.equal(shortcutForKey({ key: 'Escape' }), 'close');
  assert.equal(shortcutForKey({ key: 'x' }), null);
  // While typing, letters/symbols are text, not shortcuts — Esc still closes.
  assert.equal(shortcutForKey({ key: 'j', typing: true }), null);
  assert.equal(shortcutForKey({ key: '/', typing: true }), null);
  assert.equal(shortcutForKey({ key: 'Escape', typing: true }), 'close');
  // Browser/OS chords are never claimed.
  assert.equal(shortcutForKey({ key: 'k', modifier: true }), null);
  assert.equal(shortcutForKey({}), null);
});

test('moveSelection walks visible rows and clamps at the ends', () => {
  const ids = ['SUP-1042', 'SUP-1039', 'SUP-1035'];
  assert.equal(moveSelection(ids, null, 1), 'SUP-1042');
  assert.equal(moveSelection(ids, null, -1), 'SUP-1035');
  assert.equal(moveSelection(ids, 'SUP-1042', 1), 'SUP-1039');
  assert.equal(moveSelection(ids, 'SUP-1039', -1), 'SUP-1042');
  assert.equal(moveSelection(ids, 'SUP-1035', 1), 'SUP-1035');
  assert.equal(moveSelection(ids, 'SUP-1042', -1), 'SUP-1042');
  assert.equal(moveSelection(ids, 'SUP-9999', 1), 'SUP-1042');
  assert.equal(moveSelection([], null, 1), null);
});

test('slaAlerts fires only on real crossings during the session', () => {
  const now = 1700000000000;
  const mk = (id, mins) => ({ id, deadline: now + mins * 60000 });
  // Crossing under 15m warns once.
  assert.deepEqual(
    slaAlerts([mk('SUP-1042', 14)], { 'SUP-1042': 16 * 60000 }, now)
      .map((a) => [a.id, a.kind, a.message]),
    [['SUP-1042', 'warning', 'SUP-1042 SLA under 15m']]);
  // Already under 15m on the previous tick: no repeat.
  assert.equal(slaAlerts([mk('SUP-1042', 14)], { 'SUP-1042': 14.5 * 60000 }, now).length, 0);
  // Crossing zero breaches (and does not also warn).
  assert.deepEqual(
    slaAlerts([mk('SUP-1042', -1)], { 'SUP-1042': 1 * 60000 }, now).map((a) => a.kind),
    ['breached']);
  // Jump from above 15m straight past zero: breached only.
  assert.deepEqual(
    slaAlerts([mk('SUP-1042', -1)], { 'SUP-1042': 20 * 60000 }, now).map((a) => a.kind),
    ['breached']);
  // Already breached at load (no previous value) never fakes an alert.
  assert.equal(slaAlerts([mk('SUP-1031', -12)], {}, now).length, 0);
  assert.equal(slaAlerts([mk('SUP-1031', -13)], { 'SUP-1031': -12 * 60000 }, now).length, 0);
  // Healthy ticket, no crossing.
  assert.equal(slaAlerts([mk('SUP-1035', 200)], { 'SUP-1035': 201 * 60000 }, now).length, 0);
});
