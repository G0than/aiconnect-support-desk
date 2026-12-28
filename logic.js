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
      if (filter === 'frustrated' && moodBucket(t).key !== 'frustrated') return false;
      if (filter && filter !== 'all' && filter !== 'unassigned' && filter !== 'frustrated' && t.sev !== filter) return false;
      if (!q) return true;
      return [t.id, t.title, t.plan, t.owner, t.sev, moodBucket(t).label]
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
    // Breached labels drop the seconds ("Breached 12m ago", not
    // "Breached 12m 30s ago") so the SLA cell stays short enough to
    // never crowd the assignee column; ticking seconds add no signal
    // once a ticket is already past deadline.
    if (remainingMs < 0) {
      return 'Breached ' + (h > 0 ? clock : m + 'm') + ' ago';
    }
    return clock + ' left';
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

  // Customer mood from a label ('happy'|'neutral'|'frustrated') or a
  // 1-5 CSAT score. Unknown/missing data is honestly 'neutral'.
  function moodBucket(ticket) {
    const t = ticket || {};
    const raw = String(t.mood || '').trim().toLowerCase();
    let key = ['happy', 'neutral', 'frustrated'].includes(raw) ? raw : null;
    if (!key && typeof t.csat === 'number') {
      key = t.csat >= 4 ? 'happy' : t.csat <= 2 ? 'frustrated' : 'neutral';
    }
    if (!key) key = 'neutral';
    const labels = { happy: 'Happy', neutral: 'Neutral', frustrated: 'Frustrated' };
    return { key, label: labels[key], csat: typeof t.csat === 'number' ? t.csat : null };
  }

  function remainingMs(ticket, now) {
    return typeof ticket.deadline === 'number'
      ? ticket.deadline - now
      : (ticket.slaMinutes || 0) * 60000;
  }

  // Deterministic sample timeline derived from ticket fields. Explicit
  // minute offsets win; otherwise values derive from the ticket number
  // so the same ticket always tells the same story.
  function deriveTimeline(ticket, now) {
    const num = parseInt(String(ticket.id || '').replace(/\D/g, ''), 10) || 1000;
    const age = ticket.ageMinutes != null ? ticket.ageMinutes : 60 + (num % 180);
    const firstResponseAfter = ticket.firstResponseMinutes != null
      ? ticket.firstResponseMinutes : 5 + (num % 20);
    const assignedAgo = ticket.owner === 'Unassigned' ? null
      : (ticket.assignedMinutesAgo != null ? ticket.assignedMinutesAgo : Math.max(1, age - firstResponseAfter - 10));
    const replyAgo = ticket.customerReplyMinutesAgo != null
      ? ticket.customerReplyMinutesAgo : Math.max(2, Math.floor(age / 3));
    const deadline = typeof ticket.deadline === 'number'
      ? ticket.deadline : now + (ticket.slaMinutes || 0) * 60000;
    const mood = moodBucket(ticket);
    const events = [
      { key: 'created', label: 'Ticket created', at: now - age * 60000,
        detail: ticket.plan + ' · ' + ticket.sev + ' · ' + ticket.title },
      { key: 'first-response', label: 'First response sent', at: now - (age - firstResponseAfter) * 60000,
        detail: 'L1 acknowledged and started triage (' + firstResponseAfter + 'm after creation)' },
      assignedAgo === null
        ? { key: 'assigned', label: 'Awaiting assignment', at: now,
            detail: 'Still unassigned — needs an owner' }
        : { key: 'assigned', label: 'Assigned to ' + ticket.owner, at: now - assignedAgo * 60000,
            detail: 'Owner is working the ticket' },
      { key: 'customer-reply', label: 'Latest customer reply', at: now - replyAgo * 60000,
        detail: 'Customer mood: ' + mood.label + (mood.csat ? ' (CSAT ' + mood.csat + '/5)' : '') },
      { key: 'sla-deadline', label: deadline < now ? 'SLA deadline breached' : 'SLA deadline',
        at: deadline, detail: formatCountdown(deadline - now) },
    ];
    return events
      .map((e) => ({ ...e, state: e.key === 'sla-deadline'
        ? (deadline < now ? 'overdue' : 'upcoming')
        : (e.key === 'assigned' && assignedAgo === null ? 'pending' : 'done') }))
      .sort((a, b) => a.at - b.at);
  }

  // Copy-ready shift handover from the queue as it stands right now.
  function formatHandover(tickets, now) {
    const s = computeStats(tickets, now);
    const byUrgency = tickets.slice().sort((a, b) => remainingMs(a, now) - remainingMs(b, now));
    const urgent = byUrgency.slice(0, 3);
    const unassigned = tickets.filter((t) => t.owner === 'Unassigned');
    const frustrated = tickets.filter((t) => moodBucket(t).key === 'frustrated');
    const lines = [
      '[SHIFT HANDOVER — SupportDesk]',
      'Open: ' + s.open + ' · P1: ' + s.p1 + ' · SLA breached: ' + s.breached +
        ' · Unassigned: ' + s.unassigned + ' · Frustrated customers: ' + frustrated.length,
      '',
      'Most urgent first:',
    ];
    if (urgent.length) {
      urgent.forEach((t, i) => {
        lines.push((i + 1) + '. ' + t.id + ' (' + t.sev + ', ' + t.plan + ') ' + t.title +
          ' — ' + formatCountdown(remainingMs(t, now)) +
          ', owner: ' + t.owner + ', mood: ' + moodBucket(t).label);
      });
    } else {
      lines.push('- Queue is clear.');
    }
    lines.push('', 'Unassigned: ' + (unassigned.length
      ? unassigned.map((t) => t.id).join(', ') : 'none'));
    lines.push('', 'Suggested next actions:');
    const actions = [];
    if (s.breached) actions.push('- Update customers on breached tickets first, then escalate to L2 with the formatter.');
    if (unassigned.length) actions.push('- Assign ' + unassigned.map((t) => t.id).join(', ') + ' before starting new work.');
    if (frustrated.length) actions.push('- Personally reply to frustrated customers (' +
      frustrated.map((t) => t.id).join(', ') + ') — calm, specific, with a next-update time.');
    if (s.p1) actions.push('- Keep P1 SLA clocks in view; warn L2 early if breach looks likely.');
    if (!actions.length) actions.push('- Queue is healthy; work oldest first and watch SLA clocks.');
    return lines.concat(actions).join('\n');
  }

  // ---- Keyboard shortcuts (pure decision, DOM wiring lives in app.js) ----
  // Input: { key, typing, modifier } where typing means focus is in an
  // input/textarea/select/contentEditable and modifier means Ctrl/Meta/Alt
  // is held. Returns an action name or null. Escape always works so panels
  // and search can be dismissed from anywhere.
  function shortcutForKey(input) {
    const e = input || {};
    if (e.key === 'Escape') return 'close';
    if (e.typing || e.modifier) return null;
    // '?' is Shift+/ on most layouts; some browsers/automation report
    // key '/' with shiftKey instead of '?', so accept both. Uppercase
    // J/K/E (Caps Lock or Shift) mean the same as lowercase.
    if (e.key === '?' || (e.key === '/' && e.shift)) return 'help';
    switch (e.key) {
      case '/': return 'search';
      case 'j': case 'J': return 'next';
      case 'k': case 'K': return 'prev';
      case 'e': case 'E': return 'escalate';
      case 'Enter': return 'escalate';
      default: return null;
    }
  }

  // Move a selection through the visible ticket ids. With no current
  // selection, j lands on the first row and k on the last. Movement clamps
  // at the ends instead of wrapping, like a real inbox list.
  function moveSelection(ids, selectedId, delta) {
    if (!ids || !ids.length) return null;
    const i = ids.indexOf(selectedId);
    if (i < 0) return delta < 0 ? ids[ids.length - 1] : ids[0];
    const j = Math.max(0, Math.min(ids.length - 1, i + delta));
    return ids[j];
  }

  // ---- SLA toast thresholds ----
  // Alerts fire only on an actual crossing observed during the session:
  // remaining time passing 15 minutes (warning) or zero (breached).
  // prevRemainingById holds the previous tick's remaining ms per ticket;
  // a ticket with no previous value (first tick, already breached at load)
  // never alerts, so nothing is faked on page load.
  const SLA_WARN_MS = 15 * 60000;
  function slaAlerts(tickets, prevRemainingById, now) {
    const prev = prevRemainingById || {};
    const alerts = [];
    (tickets || []).forEach((ticket) => {
      const before = prev[ticket.id];
      if (typeof before !== 'number') return;
      const remaining = remainingMs(ticket, now);
      if (before > 0 && remaining <= 0) {
        alerts.push({ id: ticket.id, kind: 'breached', remainingMs: remaining,
          message: ticket.id + ' SLA breached' });
      } else if (before > SLA_WARN_MS && remaining <= SLA_WARN_MS && remaining > 0) {
        alerts.push({ id: ticket.id, kind: 'warning', remainingMs: remaining,
          message: ticket.id + ' SLA under 15m' });
      }
    });
    return alerts;
  }

  const api = {
    escapeHtml, slaMatrix, lookupSla, filterTickets,
    formatCountdown, slaStatus, computeStats, formatEscalation,
    moodBucket, deriveTimeline, formatHandover,
    shortcutForKey, moveSelection, slaAlerts, SLA_WARN_MS,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.SupportDeskLogic = api;
})(typeof window !== 'undefined' ? window : globalThis);
