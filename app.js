const { escapeHtml, slaMatrix, lookupSla, filterTickets, formatCountdown, slaStatus, computeStats, formatEscalation, moodBucket, deriveTimeline, formatHandover, shortcutForKey, moveSelection, slaAlerts } = window.SupportDeskLogic;


/* ---- v2: Hindi/English i18n ---- */
const I18N = {
  en: {
    subtitle: 'L1 ticket triage, SLA tracking and escalation notes — demo data.',
    tourBtn: 'Take the tour', tabQueue: 'Ticket Queue', tabGuide: 'Guide & Topics',
    tabReplies: 'Replies & SLA', tabEscalate: 'Escalate (L1 → L2)',
    queueTitle: 'L1 Ticket Queue',
    queueSub: 'Sample tickets for triage practice. Select one to open it in the escalation formatter.',
    unassigned: 'Unassigned', frustratedOnly: 'Frustrated customers',
    demoNote: 'Fictional demo data only — no customer information is used.',
    guideTitle: 'Before you ask: how your AI connection works',
    slaTitle: 'SLA Priority Calculator', repliesTitle: 'Canned Support Replies',
    escalateTitle: 'Pre-Escalation Checklist', copyEscalation: 'Copy Escalation Summary',
    printBtn: 'Print / Save PDF', handoverTitle: 'Shift handover note',
    handoverSub: 'Builds the note for the next shift from the current queue.',
    handoverBtn: 'Generate handover', copyHandover: 'Copy handover',
    openTickets: 'Open tickets', p1Priority: 'P1 priority', slaBreached: 'SLA breached',
    avgSla: 'Avg SLA remaining', breachedUnassigned: 'Breached / unassigned',
    noMatch: 'No tickets match this filter / search.',
    mood_happy: 'Happy', mood_neutral: 'Neutral', mood_frustrated: 'Frustrated',
    copied: 'Copied!', copyFailed: 'Copy failed — select text manually',
    timelineTitle: 'Ticket timeline', timelineHint: 'Select a ticket to see its timeline.',
    darkMode: 'Dark Mode', lightMode: 'Light Mode',
    searchPlaceholder: 'Search tickets',
    shortcutsBtn: 'Shortcuts', shortcutsTitle: 'Keyboard shortcuts',
    scMove: 'Move between tickets in the queue',
    scEscalate: 'Open the selected ticket in the escalation formatter',
    scSearch: 'Jump to ticket search', scHelp: 'Show this shortcuts panel',
    scClose: 'Close panel / tour, or clear search', closeBtn: 'Close',
    toastUnder15: 'SLA under 15m', toastBreached: 'SLA breached', dismiss: 'Dismiss',
  },
  hi: {
    subtitle: 'L1 टिकट ट्रायज, SLA ट्रैकिंग और एस्केलेशन नोट — डेमो डेटा।',
    tourBtn: 'टूर लें', tabQueue: 'टिकट कतार', tabGuide: 'गाइड और विषय',
    tabReplies: 'जवाब और SLA', tabEscalate: 'एस्केलेट (L1 → L2)',
    queueTitle: 'L1 टिकट कतार',
    queueSub: 'ट्रायज अभ्यास के लिए नमूना टिकट। किसी एक को चुनें, वह एस्केलेशन फॉर्मैटर में खुल जाएगा।',
    unassigned: 'बिना मालिक', frustratedOnly: 'नाराज़ ग्राहक',
    demoNote: 'सिर्फ़ काल्पनिक डेमो डेटा — कोई असली ग्राहक जानकारी नहीं है।',
    guideTitle: 'पूछने से पहले: आपका AI कनेक्शन कैसे काम करता है',
    slaTitle: 'SLA प्राथमिकता कैलकुलेटर', repliesTitle: 'तैयार सपोर्ट जवाब',
    escalateTitle: 'एस्केलेशन से पहले की चेकलिस्ट', copyEscalation: 'एस्केलेशन सारांश कॉपी करें',
    printBtn: 'प्रिंट / PDF सहेजें', handoverTitle: 'शिफ्ट हैंडओवर नोट',
    handoverSub: 'एक क्लिक में अगली शिफ्ट के लिए नोट तैयार — सबसे ज़रूरी टिकट पहले, मालिक और अगले कदम सहित।',
    handoverBtn: 'हैंडओवर बनाएँ', copyHandover: 'हैंडओवर कॉपी करें',
    openTickets: 'खुले टिकट', p1Priority: 'P1 प्राथमिकता', slaBreached: 'SLA टूटा',
    avgSla: 'औसत बचा SLA', breachedUnassigned: 'टूटा / बिना मालिक',
    noMatch: 'इस फ़िल्टर / खोज से कोई टिकट नहीं मिला।',
    mood_happy: 'खुश', mood_neutral: 'सामान्य', mood_frustrated: 'नाराज़',
    copied: 'कॉपी हो गया!', copyFailed: 'कॉपी नहीं हुआ — टेक्स्ट खुद चुनें',
    timelineTitle: 'टिकट की कहानी', timelineHint: 'कहानी देखने के लिए ऊपर से टिकट चुनें।',
    darkMode: 'डार्क मोड', lightMode: 'लाइट मोड',
    searchPlaceholder: 'टिकट खोजें',
    shortcutsBtn: 'शॉर्टकट', shortcutsTitle: 'कीबोर्ड शॉर्टकट',
    scMove: 'कतार में टिकटों के बीच चलें',
    scEscalate: 'चुने हुए टिकट को एस्केलेशन फॉर्मैटर में खोलें',
    scSearch: 'टिकट खोज पर जाएँ', scHelp: 'यह शॉर्टकट पैनल दिखाएँ',
    scClose: 'पैनल / टूर बंद करें, या खोज साफ़ करें', closeBtn: 'बंद करें',
    toastUnder15: 'SLA 15 मिनट से कम बचा', toastBreached: 'SLA टूट गया', dismiss: 'हटाएँ',
  },
};
let lang = 'en';
try { lang = localStorage.getItem('supportdesk-lang') === 'hi' ? 'hi' : 'en'; } catch (e) {}
function t(key) { return (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key; }
function applyLang() {
  document.documentElement.lang = lang === 'hi' ? 'hi' : 'en';
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  const search = document.getElementById('ticketSearch');
  if (search) search.placeholder = t('searchPlaceholder');
  const langBtn = document.getElementById('langBtn');
  if (langBtn) { langBtn.textContent = lang === 'hi' ? 'English' : 'हिंदी'; langBtn.setAttribute('aria-pressed', String(lang === 'hi')); }
  const tb = document.getElementById('themeBtn');
  if (tb) tb.textContent = document.documentElement.dataset.theme === 'dark' ? t('lightMode') : t('darkMode');
}

if (window.top !== window) {
  document.querySelector('.frame-notice').hidden = false;
}

const themeBtn = document.getElementById('themeBtn'); const savedTheme = (() => { try { return localStorage.getItem('supportdesk-theme'); } catch (e) { return null; } })(); const initialTheme = savedTheme || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); document.documentElement.dataset.theme = initialTheme; themeBtn.textContent = initialTheme === 'dark' ? t('lightMode') : t('darkMode'); themeBtn.setAttribute('aria-pressed', String(initialTheme === 'dark'));
themeBtn.addEventListener('click', () => {
  const root = document.documentElement;
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  root.dataset.theme = next;
  themeBtn.textContent = next === 'dark' ? t('lightMode') : t('darkMode'); themeBtn.setAttribute('aria-pressed', String(next === 'dark')); try { localStorage.setItem('supportdesk-theme', next); } catch (e) {}
});

const tabBtns = document.querySelectorAll('.tab-btn');
const tabPanes = document.querySelectorAll('.tab-pane'); document.querySelectorAll('.chip-btn').forEach((b) => b.setAttribute('aria-pressed', String(b.classList.contains('active')))); document.querySelector('.tabs').addEventListener('keydown', (e) => { const tabs = Array.from(tabBtns); const i = tabs.indexOf(document.activeElement); if (i < 0) return; let j = null; if (e.key === 'ArrowRight') j = (i + 1) % tabs.length; else if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length; else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = tabs.length - 1; if (j !== null) { e.preventDefault(); tabs[j].focus(); tabs[j].click(); } });
tabBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    tabBtns.forEach((b) => { b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); });
    tabPanes.forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('tab-' + btn.dataset.tab).classList.add('active'); btn.setAttribute('aria-selected', 'true');
  });
});

function bindCopy(btnId, getText, defaultLabel) {
  const btn = document.getElementById(btnId);
  const label = () => (typeof defaultLabel === 'function' ? defaultLabel() : defaultLabel);
  btn.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(getText()); } catch (e) { btn.textContent = t('copyFailed'); setTimeout(() => { btn.textContent = label(); }, 1800); return; }
    btn.textContent = t('copied');
    setTimeout(() => { btn.textContent = label(); }, 1800);
  });
}

const topicBtns = document.querySelectorAll('#topicChips .chip-btn');
const promptTextEl = document.getElementById('promptText');
function setTopic(btn) {
  topicBtns.forEach((b) => { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
  btn.classList.add('active');
  btn.setAttribute('aria-pressed', 'true'); promptTextEl.textContent = btn.dataset.prompt;
}
topicBtns.forEach((btn) => btn.addEventListener('click', () => setTopic(btn)));
setTopic(topicBtns[0]);
bindCopy('copyPromptBtn', () => promptTextEl.textContent, 'Copy');


function updateSla() {
  const plan = document.getElementById('planTier').value;
  const sev = document.getElementById('slaSeverity').value;
  const [frt, res, owner] = lookupSla(plan, sev);
  document.getElementById('slaFrt').textContent = frt;
  document.getElementById('slaRes').textContent = res;
  document.getElementById('slaOwner').textContent = owner;
}
document.getElementById('planTier').addEventListener('change', updateSla);
document.getElementById('slaSeverity').addEventListener('change', updateSla);
updateSla();

const replyBtns = document.querySelectorAll('#replyChips .chip-btn');
const replyPreview = document.getElementById('replyPreview');
let activeTpl = 'onboarding';

const templates = {
  onboarding: (name, ticket) =>
    `Hi ${name},\n\nThanks for reaching out on ticket ${ticket}. I reviewed your onboarding setup and noticed a small formatting mismatch in the import file. Here is how to fix it in two quick steps:\n1. Export the sheet as UTF-8 CSV.\n2. Confirm no duplicate email rows remain, then re-upload.\n\nLet me know once you try that—I'll keep this ticket open until it goes through.`,
  config: (name, ticket) =>
    `Hi ${name},\n\nI checked your workspace for ticket ${ticket}. Good news—everything on the backend is healthy; the sync toggle under Settings > Integrations was simply turned off after the last update.\n\nPlease switch it back on and click "Test Connection." If anything still looks off, reply with a screenshot and I'll jump right in.`,
  sla: (name, ticket) =>
    `Hi ${name},\n\nQuick update on ${ticket}: our engineering team is actively investigating the root cause using the reproduction steps we captured. While they work on the permanent fix, you can continue using the CSV export workaround so your team isn't blocked.\n\nI'll send you our next update within 2 hours.`,
};

function updateReply() {
  const name = document.getElementById('custName').value.trim() || 'there';
  const ticket = document.getElementById('ticketNum').value.trim() || '#0000';
  replyPreview.textContent = templates[activeTpl](name, ticket);
}

replyBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    replyBtns.forEach((b) => { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
    btn.classList.add('active');
    btn.setAttribute('aria-pressed', 'true'); activeTpl = btn.dataset.tpl;
    updateReply();
  });
});
document.getElementById('custName').addEventListener('input', updateReply);
document.getElementById('ticketNum').addEventListener('input', updateReply);
updateReply();
bindCopy('copyReplyBtn', () => replyPreview.textContent, 'Copy');

const ticketFields = ['acctId', 'env', 'severity', 'errCode', 'repro'];
const previewEl = document.getElementById('ticketPreview');

function updateTicketPreview() {
  const acct = document.getElementById('acctId').value.trim() || 'N/A';
  const env = document.getElementById('env').value.trim() || 'N/A';
  const sev = document.getElementById('severity').value;
  const err = document.getElementById('errCode').value.trim() || 'N/A';
  const repro = document.getElementById('repro').value.trim() || '1. ...\n2. ...';
  
  previewEl.textContent = formatEscalation({ severity: sev, account: acct, environment: env, error: err, repro, checks: Array.from(document.querySelectorAll('.chk:checked')).map((c) => c.value) });
}

ticketFields.forEach((id) => document.getElementById(id).addEventListener('input', updateTicketPreview));
document.querySelectorAll('.chk').forEach((chk) => chk.addEventListener('change', updateTicketPreview));
updateTicketPreview();
bindCopy('copyTicketBtn', () => previewEl.textContent, () => t('copyEscalation'));

// L1 ticket queue: sample data with filters and a hand-off into the
// escalation formatter so the whole triage flow is demonstrable.
const sampleTickets = [
  { id: 'SUP-1042', title: 'Onboarding CSV import fails', plan: 'Enterprise', sev: 'P1', sla: '18m left', slaMinutes: 18, owner: 'Unassigned', mood: 'frustrated', csat: 1, ageMinutes: 95, acct: 'ACCT-4821', env: 'macOS / Chrome 131', err: '409 Duplicate email on /api/import', repro: '1. Open Settings > Import\n2. Upload customers.csv\n3. Observe 409 duplicate error' },
  { id: 'SUP-1039', title: 'SSO login loop after enable', plan: 'Pro / Growth', sev: 'P2', sla: '1h 10m left', slaMinutes: 70, owner: 'L1 Queue', mood: 'neutral', csat: 3, ageMinutes: 160, acct: 'ACCT-7710', env: 'Windows / Edge 130', err: 'SAML assertion rejected', repro: '1. Enable SSO\n2. Sign in with company email\n3. Redirect loops to /login' },
  { id: 'SUP-1035', title: 'Sync toggle disabled after update', plan: 'Starter / Free', sev: 'P3', sla: '3h 40m left', slaMinutes: 220, owner: 'L1 Support', mood: 'happy', csat: 5, ageMinutes: 260, acct: 'ACCT-2298', env: 'iOS / Safari 18', err: 'Config toggle off', repro: '1. Open Settings > Integrations\n2. See Sync CRM disabled\n3. No sync events fired' },
  { id: 'SUP-1031', title: 'SLA breach risk — pending L2', plan: 'Enterprise', sev: 'P1', sla: 'Breached 12m', slaMinutes: -12, owner: 'Unassigned', mood: 'frustrated', csat: 2, ageMinutes: 320, acct: 'ACCT-5504', env: 'macOS / Chrome 131', err: '504 on /api/sync after 30s', repro: '1. Trigger manual sync\n2. Wait 30 seconds\n3. Observe 504 gateway timeout' },
  { id: 'SUP-1028', title: 'Feature reported broken (toggle off)', plan: 'Pro / Growth', sev: 'P2', sla: '2h 05m left', slaMinutes: 125, owner: 'L1 Queue', mood: 'neutral', csat: 3, ageMinutes: 140, acct: 'ACCT-9133', env: 'Android / Chrome 130', err: 'Workspace toggle off', repro: '1. Open workspace settings\n2. Confirm toggle disabled\n3. Feature unavailable' },
];

const loadedAt = Date.now();
sampleTickets.forEach((t) => { t.deadline = loadedAt + t.slaMinutes * 60000; });
let queueFilter = 'all';
let selectedTicketId = null;
let queueQuery = '';
let visibleTicketIds = [];
const queueEl = document.getElementById('ticketQueue');
const opsEl = document.getElementById('opsStrip');

function renderOps() {
  const s = computeStats(sampleTickets, Date.now());
  const avg = s.avgSlaRemainingMinutes === null ? '—' : formatCountdown(s.avgSlaRemainingMinutes * 60000).replace(' left', '');
  document.getElementById('statsStrip').innerHTML = [
    [s.open, t('openTickets'), ''],
    [s.p1, t('p1Priority'), s.p1 ? 'danger' : ''],
    [s.breached, t('slaBreached'), s.breached ? 'danger' : ''],
    [avg, t('avgSla'), ''],
  ].map(([n, l, cls]) => `<div class="stat-card ${cls}"><span>${escapeHtml(l)}</span><strong>${escapeHtml(n)}</strong></div>`).join('');
  opsEl.innerHTML = '';
  const counts = {
    all: sampleTickets.length,
    P1: sampleTickets.filter((x) => x.sev === 'P1').length,
    P2: sampleTickets.filter((x) => x.sev === 'P2').length,
    P3: sampleTickets.filter((x) => x.sev === 'P3').length,
    unassigned: s.unassigned,
    frustrated: sampleTickets.filter((x) => moodBucket(x).key === 'frustrated').length,
  };
  document.querySelectorAll('[data-count]').forEach((el) => {
    el.textContent = counts[el.dataset.count] ?? '';
  });
  const navCount = document.getElementById('navQueueCount');
  if (navCount) navCount.textContent = s.open;
  const ctx = document.getElementById('topbarContext');
  if (ctx) ctx.textContent = s.open + ' open · ' + s.breached + ' breached · demo data';
}

function initials(name) {
  return name.split(/[^A-Za-z0-9]+/).filter(Boolean).slice(0, 2)
    .map((w) => w[0].toUpperCase()).join('') || '?';
}
function waitingLabel(ticket) {
  const mins = ticket.ageMinutes + Math.floor((Date.now() - loadedAt) / 60000);
  const h = Math.floor(mins / 60); const m = mins % 60;
  return 'waiting ' + (h ? h + 'h ' : '') + m + 'm';
}
function renderQueue() {
  const list = filterTickets(sampleTickets, queueFilter, queueQuery);
  visibleTicketIds = list.map((x) => x.id);
  // NOTE: the map parameter must not be named `t` — that would shadow the
  // i18n helper t(key) used below for mood/unassigned labels and throw
  // "t is not a function", leaving the queue table empty.
  queueEl.innerHTML = list.length ? list.map((ticket) => {
    const mood = moodBucket(ticket);
    const unassigned = ticket.owner === 'Unassigned';
    return `
    <button type="button" class="ticket-row${ticket.id === selectedTicketId ? ' selected' : ''}" data-id="${escapeHtml(ticket.id)}" aria-label="${escapeHtml(ticket.id + ' ' + ticket.title)}"${ticket.id === selectedTicketId ? ' aria-current="true"' : ''}>
      <span class="t-id">${escapeHtml(ticket.id)}</span>
      <span class="t-subject"><span class="t-title">${escapeHtml(ticket.title)}</span><span class="t-meta">${escapeHtml(waitingLabel(ticket))} · ${escapeHtml(ticket.plan)}</span></span>
      <span class="t-customer"><span class="mini-avatar" aria-hidden="true">${escapeHtml(initials(ticket.acct))}</span>${escapeHtml(ticket.acct)}</span>
      <span class="t-prio-cell"><span class="prio ${ticket.sev.toLowerCase()}">${escapeHtml(ticket.sev)}</span></span>
      <span class="t-mood-cell"><span class="mood mood-${mood.key}">${escapeHtml(t('mood_' + mood.key))}</span></span>
      <span class="t-sla-cell"><span class="sla-clock" data-deadline="${ticket.deadline}"></span></span>
      <span class="t-owner${unassigned ? ' unassigned' : ''}">${unassigned ? '<span class="t-owner-name">' + escapeHtml(t('unassigned')) + '</span>' : '<span class="mini-avatar" aria-hidden="true">' + escapeHtml(initials(ticket.owner)) + '</span><span class="t-owner-name">' + escapeHtml(ticket.owner) + '</span>'}</span>
    </button>`;
  }).join('')
    : '<p class="empty-state">' + escapeHtml(t('noMatch')) + ' <button type="button" class="btn" id="clearFiltersBtn">Clear search and filters</button></p>';
  queueEl.querySelectorAll('.ticket-row').forEach((btn) =>
    btn.addEventListener('click', () => openTicket(btn.dataset.id))
  );
  const clearBtn = document.getElementById('clearFiltersBtn');
  if (clearBtn) clearBtn.addEventListener('click', () => setQueueFilter('all', true));
  tickSlaClocks();
}

function tickSlaClocks() {
  const now = Date.now();
  document.querySelectorAll('.sla-clock').forEach((el) => {
    const remaining = Number(el.dataset.deadline) - now;
    el.textContent = formatCountdown(remaining);
    el.className = 'sla-clock ' + slaStatus(remaining);
  });
}
/* SLA toasts: only on a real threshold crossing during this session.
   The previous-tick map is seeded at load, so a ticket already breached
   on arrival never toasts; SUP-1042 crossing under 15m does. */
const prevRemainingById = {};
sampleTickets.forEach((x) => { prevRemainingById[x.id] = x.deadline - Date.now(); });
function showToast(kind, ticketId) {
  const region = document.getElementById('toastRegion');
  if (!region) return;
  const toast = document.createElement('div');
  toast.className = 'toast toast-' + kind;
  toast.setAttribute('role', 'status');
  const text = document.createElement('span');
  text.className = 'toast-text';
  text.textContent = ticketId + ' ' + t(kind === 'breached' ? 'toastBreached' : 'toastUnder15');
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'toast-close';
  close.textContent = '×';
  close.setAttribute('aria-label', t('dismiss'));
  const timer = setTimeout(() => toast.remove(), 8000);
  close.addEventListener('click', () => { clearTimeout(timer); toast.remove(); });
  toast.append(text, close);
  region.appendChild(toast);
  while (region.children.length > 3) region.firstElementChild.remove();
}
function checkSlaAlerts() {
  const now = Date.now();
  slaAlerts(sampleTickets, prevRemainingById, now)
    .forEach((a) => showToast(a.kind, a.id));
  sampleTickets.forEach((x) => { prevRemainingById[x.id] = x.deadline - now; });
}
setInterval(() => { tickSlaClocks(); renderOps(); checkSlaAlerts(); }, 1000);

function selectTicket(id, focusRow) {
  const ticket = sampleTickets.find((x) => x.id === id);
  if (!ticket) return;
  selectedTicketId = id;
  renderQueue();
  renderTimeline(ticket);
  if (focusRow) {
    const row = queueEl.querySelector('.ticket-row[data-id="' + id + '"]');
    if (row) {
      row.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
      row.focus({ preventScroll: true });
    }
  }
}

function openTicket(id) {
  const t = sampleTickets.find((x) => x.id === id);
  if (!t) return;
  selectedTicketId = id;
  renderQueue();
  renderTimeline(t);
  document.getElementById('acctId').value = t.acct;
  document.getElementById('env').value = t.env;
  const sevMap = {
    P1: 'P1 - Critical (Outage / SLA Risk)',
    P2: 'P2 - High (Workflow Blocked)',
    P3: 'P3 - Normal (Workaround Available)',
  };
  document.getElementById('severity').value = sevMap[t.sev] || document.getElementById('severity').value;
  document.getElementById('errCode').value = t.err;
  document.getElementById('repro').value = t.repro;
  updateTicketPreview();
  document.querySelectorAll('.chk').forEach((chk) => { chk.checked = false; }); updateTicketPreview(); const planMap = { Enterprise: 'Enterprise', 'Pro / Growth': 'Pro', Pro: 'Pro / Growth', 'Starter / Free': 'Starter', Starter: 'Starter / Free' }; document.getElementById('planTier').value = planMap[t.plan] || t.plan; document.getElementById('slaSeverity').value = t.sev; updateSla(); document.getElementById('ticketNum').value = t.id; updateReply(); document.querySelector('.tab-btn[data-tab="escalate"]').click(); document.getElementById('escalateHeading').focus();
}

function setQueueFilter(filter, clearSearch) {
  queueFilter = filter;
  if (clearSearch) {
    queueQuery = '';
    const si = document.getElementById('ticketSearch');
    if (si) si.value = '';
  }
  document.querySelectorAll('#queueFilters .chip-btn, .view-btn').forEach((b) => {
    const on = b.dataset.filter === filter;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
  });
  renderQueue();
}
document.getElementById('queueFilters').addEventListener('click', (e) => {
  const btn = e.target.closest('.chip-btn');
  if (btn) setQueueFilter(btn.dataset.filter);
});
document.querySelectorAll('.view-btn').forEach((btn) =>
  btn.addEventListener('click', () => {
    document.querySelector('.tab-btn[data-tab="queue"]').click();
    setQueueFilter(btn.dataset.filter);
  })
);

const searchInput = document.getElementById('ticketSearch');
searchInput.addEventListener('input', () => { queueQuery = searchInput.value; renderQueue(); });
/* Shortcuts help panel */
const helpOverlay = document.getElementById('helpOverlay');
let helpReturnFocus = null;
function openHelp() {
  helpReturnFocus = document.activeElement;
  helpOverlay.hidden = false;
  document.getElementById('helpCloseBtn').focus();
}
function closeHelp() {
  helpOverlay.hidden = true;
  if (helpReturnFocus && helpReturnFocus.focus) helpReturnFocus.focus();
}
document.getElementById('shortcutsBtn').addEventListener('click', openHelp);
document.getElementById('helpCloseBtn').addEventListener('click', closeHelp);
helpOverlay.addEventListener('click', (e) => { if (e.target === helpOverlay) closeHelp(); });
helpOverlay.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') {
    e.preventDefault();
    document.getElementById('helpCloseBtn').focus();
  }
});

document.addEventListener('keydown', (e) => {
  const el = document.activeElement || {};
  const typing = /INPUT|TEXTAREA|SELECT/.test(el.tagName || '') || el.isContentEditable;
  const action = shortcutForKey({
    key: e.key, typing, shift: e.shiftKey,
    modifier: e.ctrlKey || e.metaKey || e.altKey,
  });
  if (!action) return;
  if (action === 'close') {
    if (!helpOverlay.hidden) { e.preventDefault(); closeHelp(); }
    else if (!tourOverlay.hidden) { e.preventDefault(); endTour(); }
    else if (document.activeElement === searchInput) {
      searchInput.value = ''; queueQuery = ''; renderQueue(); searchInput.blur();
    }
    return;
  }
  if (!helpOverlay.hidden || !tourOverlay.hidden) return;
  if (action === 'search') {
    e.preventDefault();
    document.querySelector('.tab-btn[data-tab="queue"]').click();
    searchInput.focus();
  } else if (action === 'help') {
    e.preventDefault();
    openHelp();
  } else if (action === 'next' || action === 'prev') {
    e.preventDefault();
    document.querySelector('.tab-btn[data-tab="queue"]').click();
    const id = moveSelection(visibleTicketIds, selectedTicketId, action === 'next' ? 1 : -1);
    if (id) selectTicket(id, true);
  } else if (action === 'escalate') {
    // Enter on a button/link keeps its native behaviour (a focused row
    // already opens on Enter via click); only claim it elsewhere.
    if (e.key === 'Enter' && el.closest && el.closest('button, a')) return;
    e.preventDefault();
    if (selectedTicketId) openTicket(selectedTicketId);
    else if (visibleTicketIds.length) {
      document.querySelector('.tab-btn[data-tab="queue"]').click();
      selectTicket(visibleTicketIds[0], true);
    }
  }
});

// Chat fallback: if the web component never registers, say so plainly.
setTimeout(() => {
  if (!window.customElements || !customElements.get('aiconnect-chat')) {
    document.getElementById('chatFallback').hidden = false;
  }
}, 6000);
if (window.customElements && customElements.whenDefined) {
  customElements.whenDefined('aiconnect-chat').then(() => {
    document.getElementById('chatFallback').hidden = true;
  });
}
document.getElementById('chatRetryBtn').addEventListener('click', () => location.reload());

/* ---- v2: timeline, handover, print, language, tour ---- */
function fmtTime(ms) {
  return new Date(ms).toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-IN',
    { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}
function timelineHtml(ticket) {
  const mood = moodBucket(ticket);
  const events = deriveTimeline(ticket, Date.now());
  return '<h3>' + escapeHtml(t('timelineTitle')) + ' — ' + escapeHtml(ticket.id) +
    ' <span class="mood mood-' + mood.key + '">' + escapeHtml(t('mood_' + mood.key)) +
    (mood.csat ? ' · CSAT ' + mood.csat + '/5' : '') + '</span></h3>' +
    '<ol class="timeline">' + events.map((e) =>
      '<li class="tl-' + e.state + '"><span class="tl-dot" aria-hidden="true"></span>' +
      '<div><strong>' + escapeHtml(e.label) + '</strong> ' +
      '<time datetime="' + new Date(e.at).toISOString() + '">' + escapeHtml(fmtTime(e.at)) + '</time>' +
      '<span class="tl-detail">' + escapeHtml(e.detail) + '</span></div></li>').join('') + '</ol>';
}
function renderTimeline(ticket) {
  const html = timelineHtml(ticket);
  document.getElementById('ticketTimelineQueue').innerHTML = html;
  document.getElementById('ticketTimelineEscalate').innerHTML = html;
}
function renderTimelineHint() {
  const html = '<h3>' + escapeHtml(t('timelineTitle')) + '</h3><p class="sub">' +
    escapeHtml(t('timelineHint')) + '</p>';
  document.getElementById('ticketTimelineQueue').innerHTML = html;
  document.getElementById('ticketTimelineEscalate').innerHTML = html;
}
renderTimelineHint();

const handoverOut = document.getElementById('handoverOut');
function refreshHandover() { handoverOut.textContent = formatHandover(sampleTickets, Date.now()); }
document.getElementById('handoverBtn').addEventListener('click', refreshHandover);
bindCopy('copyHandoverBtn', () => handoverOut.textContent, () => t('copyHandover'));
refreshHandover();

document.getElementById('printTicketBtn').addEventListener('click', () => {
  const ticket = sampleTickets.find((x) => x.id === selectedTicketId);
  document.getElementById('printSheet').innerHTML =
    '<h1>SupportDesk — Escalation Summary</h1>' +
    (ticket ? '<p><strong>' + escapeHtml(ticket.id) + '</strong> · ' + escapeHtml(ticket.title) +
      ' · ' + escapeHtml(ticket.plan) + ' · ' + escapeHtml(ticket.sev) + '</p>' : '') +
    '<pre>' + escapeHtml(previewEl.textContent) + '</pre>' +
    (ticket ? timelineHtml(ticket) : '') +
    '<p class="print-foot">Printed from SupportDesk by Gautam Bhardwaj · fictional demo data</p>';
  window.print();
});

document.getElementById('langBtn').addEventListener('click', () => {
  lang = lang === 'hi' ? 'en' : 'hi';
  try { localStorage.setItem('supportdesk-lang', lang); } catch (e) {}
  applyLang(); renderOps(); renderQueue();
  const ticket = sampleTickets.find((x) => x.id === selectedTicketId);
  if (ticket) renderTimeline(ticket); else renderTimelineHint();
});

/* Guided tour — no library, keyboard + focus managed. */
const TOUR = [
  { sel: '#statsStrip', tab: null,
    en: ['The queue at a glance', 'Open tickets, P1s, breached SLAs and average time left — computed live from the queue, refreshed every second.'],
    hi: ['एक नज़र में कतार', 'खुले टिकट, P1, टूटे SLA और औसत बचा समय — कतार से लाइव, हर सेकंड अपडेट।'] },
  { sel: '#ticketQueue', tab: 'queue',
    en: ['Ticket queue with live SLA clocks', 'Every ticket counts down in real time and turns amber, then red, as breach approaches. The mood pill shows how the customer feels (CSAT), so frustrated customers get attention first.'],
    hi: ['लाइव SLA घड़ियों वाली टिकट कतार', 'हर टिकट की घड़ी चलती रहती है — समय कम होते ही रंग बदलता है। मूड वाला बैज बताता है ग्राहक कैसा महसूस कर रहा है।'] },
  { sel: '.search-row', tab: 'queue',
    en: ['Search in one keystroke', 'Press / anywhere to jump here and search by ID, title, plan or owner. Filters above narrow by priority, unassigned, or frustrated customers.'],
    hi: ['एक कुंजी में खोज', 'कहीं भी / दबाएँ और ID, शीर्षक, प्लान या मालिक से खोजें। ऊपर के फ़िल्टर प्राथमिकता या नाराज़ ग्राहक छाँटते हैं।'] },
  { sel: '#ticketTimelineQueue', tab: 'queue',
    en: ['Timeline + shift handover', 'Click any ticket to see its full story — created, first response, owner, customer reply, SLA deadline. Below it, one click builds the handover note for the next shift.'],
    hi: ['कहानी + शिफ्ट हैंडओवर', 'किसी टिकट पर क्लिक करें — पूरी कहानी दिखेगी। नीचे एक क्लिक में अगली शिफ्ट का हैंडओवर नोट तैयार होता है।'] },
  { sel: '#tab-escalate', tab: 'escalate',
    en: ['Escalation formatter (L1 → L2)', 'The ticket you clicked is already loaded here with an honest checklist — nothing pre-ticked. Copy the summary, or Print / Save PDF for the record.'],
    hi: ['एस्केलेशन फॉर्मैटर (L1 → L2)', 'चुना हुआ टिकट यहाँ तैयार मिलता है, ईमानदार चेकलिस्ट के साथ। सारांश कॉपी करें या PDF सहेजें।'] },
  { sel: '#tab-replies', tab: 'replies',
    en: ['SLA calculator + reply macros', 'Plan × severity gives first-response and resolution targets. Reply templates fill in the customer name and ticket number live — one click to copy.'],
    hi: ['SLA कैलकुलेटर + तैयार जवाब', 'प्लान × गंभीरता से जवाब और समाधान का समय मिलता है। तैयार जवाबों में नाम और टिकट नंबर खुद भर जाते हैं।'] },
  { sel: '.chat-card', tab: null,
    en: ['AI assistant, privacy-first', 'The embedded SupportDesk Assistant runs on your own AI account (BYOK) — no shared server key. If it cannot load, the page says so plainly instead of showing a blank box. That is the tour!'],
    hi: ['AI सहायक, गोपनीयता पहले', 'यह सहायक आपके अपने AI खाते पर चलता है — कोई साझा कुंजी नहीं। लोड न हो तो पेज साफ़ बता देता है। टूर ख़त्म!'] },
];
let tourIndex = -1;
let tourReturnFocus = null;
const tourOverlay = document.getElementById('tourOverlay');
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function clearTourHighlight() {
  document.querySelectorAll('.tour-highlight').forEach((el) => el.classList.remove('tour-highlight'));
}
function showTourStep(i) {
  tourIndex = Math.max(0, Math.min(i, TOUR.length - 1));
  const step = TOUR[tourIndex];
  if (step.tab) document.querySelector('.tab-btn[data-tab="' + step.tab + '"]').click();
  clearTourHighlight();
  const target = document.querySelector(step.sel);
  if (target) {
    target.classList.add('tour-highlight');
    target.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
  }
  const [title, text] = step[lang] || step.en;
  document.getElementById('tourTitle').textContent = title;
  document.getElementById('tourText').textContent = text;
  document.getElementById('tourStepLabel').textContent =
    (lang === 'hi' ? 'कदम ' : 'Step ') + (tourIndex + 1) + ' / ' + TOUR.length;
  document.getElementById('tourDots').innerHTML = TOUR.map((_, d) =>
    '<span class="tour-dot' + (d === tourIndex ? ' active' : '') + '"></span>').join('');
  document.getElementById('tourBackBtn').disabled = tourIndex === 0;
  document.getElementById('tourNextBtn').textContent = tourIndex === TOUR.length - 1
    ? (lang === 'hi' ? 'ख़त्म' : 'Finish') : (lang === 'hi' ? 'अगला' : 'Next');
  document.getElementById('tourBackBtn').textContent = lang === 'hi' ? 'पीछे' : 'Back';
  document.getElementById('tourSkipBtn').textContent = lang === 'hi' ? 'टूर छोड़ें' : 'Skip tour';
  document.getElementById('tourNextBtn').focus();
}
function endTour() {
  tourOverlay.hidden = true;
  clearTourHighlight();
  tourIndex = -1;
  if (tourReturnFocus) tourReturnFocus.focus();
}
document.getElementById('tourBtn').addEventListener('click', (e) => {
  tourReturnFocus = e.currentTarget;
  tourOverlay.hidden = false;
  showTourStep(0);
});
document.getElementById('tourNextBtn').addEventListener('click', () => {
  if (tourIndex >= TOUR.length - 1) endTour(); else showTourStep(tourIndex + 1);
});
document.getElementById('tourBackBtn').addEventListener('click', () => showTourStep(tourIndex - 1));
document.getElementById('tourSkipBtn').addEventListener('click', endTour);
tourOverlay.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { e.preventDefault(); endTour(); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); document.getElementById('tourNextBtn').click(); }
  else if (e.key === 'ArrowLeft' && tourIndex > 0) { e.preventDefault(); showTourStep(tourIndex - 1); }
  else if (e.key === 'Tab') {
    const focusables = Array.from(tourOverlay.querySelectorAll('button:not(:disabled)'));
    const first = focusables[0]; const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});

applyLang();

renderOps();
renderQueue();
