const { escapeHtml, slaMatrix, lookupSla, filterTickets, formatCountdown, slaStatus, computeStats, formatEscalation } = window.SupportDeskLogic;

if (window.top !== window) {
  document.querySelector('.frame-notice').hidden = false;
}

const themeBtn = document.getElementById('themeBtn'); const savedTheme = (() => { try { return localStorage.getItem('supportdesk-theme'); } catch (e) { return null; } })(); const initialTheme = savedTheme || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); document.documentElement.dataset.theme = initialTheme; themeBtn.textContent = initialTheme === 'dark' ? 'Light Mode' : 'Dark Mode'; themeBtn.setAttribute('aria-pressed', String(initialTheme === 'dark'));
themeBtn.addEventListener('click', () => {
  const root = document.documentElement;
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  root.dataset.theme = next;
  themeBtn.textContent = next === 'dark' ? 'Light Mode' : 'Dark Mode'; themeBtn.setAttribute('aria-pressed', String(next === 'dark')); try { localStorage.setItem('supportdesk-theme', next); } catch (e) {}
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
  btn.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(getText()); } catch (e) { btn.textContent = 'Copy failed — select text manually'; setTimeout(() => { btn.textContent = defaultLabel; }, 1800); return; }
    btn.textContent = 'Copied!';
    setTimeout(() => {
      btn.textContent = defaultLabel;
    }, 1800);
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
bindCopy('copyTicketBtn', () => previewEl.textContent, 'Copy Escalation Summary');

// L1 ticket queue: sample data with filters and a hand-off into the
// escalation formatter so the whole triage flow is demonstrable.
const sampleTickets = [
  { id: 'SUP-1042', title: 'Onboarding CSV import fails', plan: 'Enterprise', sev: 'P1', sla: '18m left', slaMinutes: 18, owner: 'Unassigned', acct: 'ACCT-4821', env: 'macOS / Chrome 131', err: '409 Duplicate email on /api/import', repro: '1. Open Settings > Import\n2. Upload customers.csv\n3. Observe 409 duplicate error' },
  { id: 'SUP-1039', title: 'SSO login loop after enable', plan: 'Pro / Growth', sev: 'P2', sla: '1h 10m left', slaMinutes: 70, owner: 'L1 Queue', acct: 'ACCT-7710', env: 'Windows / Edge 130', err: 'SAML assertion rejected', repro: '1. Enable SSO\n2. Sign in with company email\n3. Redirect loops to /login' },
  { id: 'SUP-1035', title: 'Sync toggle disabled after update', plan: 'Starter / Free', sev: 'P3', sla: '3h 40m left', slaMinutes: 220, owner: 'L1 Support', acct: 'ACCT-2298', env: 'iOS / Safari 18', err: 'Config toggle off', repro: '1. Open Settings > Integrations\n2. See Sync CRM disabled\n3. No sync events fired' },
  { id: 'SUP-1031', title: 'SLA breach risk — pending L2', plan: 'Enterprise', sev: 'P1', sla: 'Breached 12m', slaMinutes: -12, owner: 'Unassigned', acct: 'ACCT-5504', env: 'macOS / Chrome 131', err: '504 on /api/sync after 30s', repro: '1. Trigger manual sync\n2. Wait 30 seconds\n3. Observe 504 gateway timeout' },
  { id: 'SUP-1028', title: 'Feature reported broken (toggle off)', plan: 'Pro / Growth', sev: 'P2', sla: '2h 05m left', slaMinutes: 125, owner: 'L1 Queue', acct: 'ACCT-9133', env: 'Android / Chrome 130', err: 'Workspace toggle off', repro: '1. Open workspace settings\n2. Confirm toggle disabled\n3. Feature unavailable' },
];

const loadedAt = Date.now();
sampleTickets.forEach((t) => { t.deadline = loadedAt + t.slaMinutes * 60000; });
let queueFilter = 'all';
let queueQuery = '';
const queueEl = document.getElementById('ticketQueue');
const opsEl = document.getElementById('opsStrip');

function renderOps() {
  const s = computeStats(sampleTickets, Date.now());
  const avg = s.avgSlaRemainingMinutes === null ? '—' : formatCountdown(s.avgSlaRemainingMinutes * 60000).replace(' left', '');
  document.getElementById('statsStrip').innerHTML = [
    [s.open, 'Open tickets', ''],
    [s.p1, 'P1 priority', s.p1 ? 'danger' : ''],
    [s.breached, 'SLA breached', s.breached ? 'danger' : ''],
    [avg, 'Avg SLA remaining', ''],
  ].map(([n, l, cls]) => `<div class="stat-card ${cls}"><strong>${escapeHtml(n)}</strong><span>${escapeHtml(l)}</span></div>`).join('');
  opsEl.innerHTML = [
    [s.open, 'Open tickets'],
    [s.p1, 'P1 priority'],
    [`${s.breached} / ${s.unassigned}`, 'Breached / unassigned'],
  ].map(([n, l]) => `<div class="op-stat"><strong>${escapeHtml(n)}</strong><span>${escapeHtml(l)}</span></div>`).join('');
}

function renderQueue() {
  const list = filterTickets(sampleTickets, queueFilter, queueQuery);
  queueEl.innerHTML = list.length ? list.map((t) => `
    <button type="button" class="ticket-card" data-id="${escapeHtml(t.id)}">
      <span><span class="t-title">${escapeHtml(t.id)} · ${escapeHtml(t.title)}</span><span class="t-meta">${escapeHtml(t.plan)} · ${escapeHtml(t.owner)} · <span class="sla-clock" data-deadline="${t.deadline}"></span></span></span>
      <span class="prio ${t.sev.toLowerCase()}">${escapeHtml(t.sev)}</span>
    </button>`).join('')
    : '<p class="t-note">No tickets match this filter / search.</p>';
  queueEl.querySelectorAll('.ticket-card').forEach((btn) =>
    btn.addEventListener('click', () => openTicket(btn.dataset.id))
  );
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
setInterval(() => { tickSlaClocks(); renderOps(); }, 1000);

function openTicket(id) {
  const t = sampleTickets.find((x) => x.id === id);
  if (!t) return;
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

document.getElementById('queueFilters').addEventListener('click', (e) => {
  const btn = e.target.closest('.chip-btn');
  if (!btn) return;
  queueFilter = btn.dataset.filter;
  document.querySelectorAll('#queueFilters .chip-btn').forEach((b) => { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); }); btn.setAttribute('aria-pressed', 'true');
  btn.classList.add('active');
  renderQueue();
});

const searchInput = document.getElementById('ticketSearch');
searchInput.addEventListener('input', () => { queueQuery = searchInput.value; renderQueue(); });
document.addEventListener('keydown', (e) => {
  const tag = (document.activeElement || {}).tagName;
  if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(tag || '')) {
    e.preventDefault();
    document.querySelector('.tab-btn[data-tab="queue"]').click();
    searchInput.focus();
  }
  if (e.key === 'Escape' && document.activeElement === searchInput) {
    searchInput.value = ''; queueQuery = ''; renderQueue(); searchInput.blur();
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

renderOps();
renderQueue();
