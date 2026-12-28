/*
 * SupportDesk pure logic — no DOM, no dependencies.
 * Loaded in the browser as window.SupportDeskLogic and in Node via
 * module.exports so the exact code the page runs is what tests cover.
 */
(function (global) {
  'use strict';

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  // Plan x severity -> [first response, resolution target, escalation path]
  const slaMatrix = {
    Enterprise: {
      P1: ['15 mins', '2 hours', 'L1 + On-Call L2 + CSM'],
      P2: ['30 mins', '4 hours', 'L1 + L2 Queue'],
      P3: ['2 hours', '1 business day', 'L1 Support'],
    },
    Pro: {
      P1: ['30 mins', '4 hours', 'L1 + On-Call L2'],
      P2: ['2 hours', '8 hours', 'L1 + L2 Queue'],
      P3: ['4 hours', '2 business days', 'L1 Support'],
    },
    Starter: {
      P1: ['2 hours', '8 hours', 'L1 + L2 Queue'],
      P2: ['4 hours', '1 business day', 'L1 Support'],
      P3: ['1 business day', '3 business days', 'L1 Support'],
    },
  };

  function lookupSla(plan, severity) {
    const byPlan = slaMatrix[plan];
    if (!byPlan) throw new RangeError('Unknown plan: ' + plan);
    const row = byPlan[severity];
    if (!row) throw new RangeError('Unknown severity: ' + severity);
    return row.slice();
  }

  function filterTickets(tickets, filter, query) {
    const q = String(query || '').trim().toLowerCase();
    return tickets.filter((t) => {
      if (filter === 'unassigned' && t.owner !== 'Unassigned') return false;
      if (filter && filter !== 'all' && filter !== 'unassigned' && t.sev !== filter) return false;
      if (!q) return true;
      return [t.id, t.title, t.plan, t.owner, t.sev]
        .join(' ').toLowerCase().includes(q);
    });
  }

  // Milliseconds remaining -> human countdown label.
  function formatCountdown(remainingMs) {
    const totalSeconds = Math.floor(Math.abs(remainingMs) / 1000);
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    const pad = (n) => String(n).padStart(2, '0');
    const clock = h > 0 ? h + 'h ' + pad(m) + 'm' : m + 'm ' + pad(s) + 's';
    return remainingMs < 0 ? 'Breached ' + clock + ' ago' : clock + ' left';
  }

  // Colour/status bucket as breach approaches.
  function slaStatus(remainingMs) {
    if (remainingMs < 0) return 'breached';
    if (remainingMs <= 30 * 60000) return 'danger';
    if (remainingMs <= 2 * 3600000) return 'warn';
    return 'ok';
  }

  function computeStats(tickets, now) {
    const remaining = tickets
      .map((t) => (typeof t.deadline === 'number' ? t.deadline - now : t.slaMinutes * 60000))
      .filter((ms) => ms >= 0);
    return {
      open: tickets.length,
      p1: tickets.filter((t) => t.sev === 'P1').length,
      breached: tickets.filter((t) =>
        (typeof t.deadline === 'number' ? t.deadline - now : t.slaMinutes * 60000) < 0).length,
      unassigned: tickets.filter((t) => t.owner === 'Unassigned').length,
      avgSlaRemainingMinutes: remaining.length
        ? Math.round(remaining.reduce((a, b) => a + b, 0) / remaining.length / 60000)
        : null,
    };
  }

  function formatEscalation(fields) {
    const checks = fields.checks || [];
    return [
      '[ESCALATION SUMMARY]',
      'Severity: ' + fields.severity,
      'Account: ' + fields.account,
      'Environment: ' + fields.environment,
      'Error: ' + fields.error,
      'Steps to Reproduce:\n' + fields.repro,
      checks.length
        ? 'L1 Checks Completed:\n' + checks.map((c) => '- [x] ' + c).join('\n')
        : 'L1 Checks Completed: None selected',
    ].join('\n');
  }

  const api = {
    escapeHtml, slaMatrix, lookupSla, filterTickets,
    formatCountdown, slaStatus, computeStats, formatEscalation,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.SupportDeskLogic = api;
})(typeof window !== 'undefined' ? window : globalThis);
