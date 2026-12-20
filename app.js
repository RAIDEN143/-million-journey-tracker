const STORAGE_KEY = 'million_journey_v1';
const GOAL_AMOUNT = 1_000_000;

const ROADMAP_PHASES = [
  {
    id: 'p1',
    title: 'Phase 1: Foundation & Core Skill',
    subtitle: 'Build real competence before chasing money or followers.',
    steps: [
      { id: 'p1s1', text: 'Pick 1 high-value skill (Trading, Content/Editing, Coding/AI, or Sales)' },
      { id: 'p1s2', text: 'Commit 1–2 hours daily to deliberate study & practice' },
      { id: 'p1s3', text: 'Log 50+ practice sessions or backtested trades in your journal' },
      { id: 'p1s4', text: 'Establish daily non-negotiable habits & risk discipline' },
    ],
  },
  {
    id: 'p2',
    title: 'Phase 2: Real Proof & First $1k–$10k',
    subtitle: 'Turn your skill into verifiable results and initial cash flow.',
    steps: [
      { id: 'p2s1', text: 'Generate real, verifiable results (client work, portfolio, or live/funded payout)' },
      { id: 'p2s2', text: 'Hit your first $1,000 in logged net worth / savings' },
      { id: 'p2s3', text: 'Reach $10,000 buffer without relying on risky leverage' },
    ],
  },
  {
    id: 'p3',
    title: 'Phase 3: Attention & Personal Brand',
    subtitle: 'Document your authentic journey to build an audience that trusts you.',
    steps: [
      { id: 'p3s1', text: 'Pick 1 long-form platform (YouTube) + 1 short-form (TikTok / Reels)' },
      { id: 'p3s2', text: 'Publish 30+ honest posts showing wins, losses, and lessons' },
      { id: 'p3s3', text: 'Grow to your first 1,000–10,000 engaged followers' },
    ],
  },
  {
    id: 'p4',
    title: 'Phase 4: Scale With High-Margin Offers ($10k → $100k+)',
    subtitle: 'Leverage attention into scalable, repeatable revenue streams.',
    steps: [
      { id: 'p4s1', text: 'Package your proven skill into a clear offer (Service, SaaS, or Community)' },
      { id: 'p4s2', text: 'Connect content → simple funnel → paid offer or vetted affiliate' },
      { id: 'p4s3', text: 'Reinvest profits into better tools, systems, or team (not flexing)' },
    ],
  },
  {
    id: 'p5',
    title: 'Phase 5: Compounding to $1,000,000',
    subtitle: 'Protect downside, compound winners, and diversify into long-term assets.',
    steps: [
      { id: 'p5s1', text: 'Scale profitable streams while keeping strict risk & quality control' },
      { id: 'p5s2', text: 'Move surplus cash into long-term assets (index funds, real estate, equity)' },
      { id: 'p5s3', text: 'Cross $1,000,000 net worth with a sustainable, reputable business' },
    ],
  },
];

const DEFAULT_STATE = {
  income: [],
  trades: [],
  content: [],
  lifeLogs: [],
  followers: { yt: 0, ig: 0 },
  roadmapDone: [],
  sessionPlan: { style: 'compounding', start: 100, target: 100000, rate: 26.57, days: 35, lotMode: 'auto', slPips: 50, rr: 1.5, wdEvery: 7, wdPct: 25 },
  sessionLogs: {}, // { [dayNumber]: { pnl: number, wd: number, followed: boolean } }
  sessionChecks: [], // ['r1', 'r2', 'r3']
  habits: [
    { id: 'h1', text: '1 hr Skill / Strategy Study' },
    { id: 'h2', text: 'Backtest & Journal Trades' },
    { id: 'h3', text: 'Create / Post 1 Piece of Content' },
    { id: 'h4', text: 'Follow Risk Management Rules' },
    { id: 'h5', text: 'Workout & Clear Mind' },
  ],
  habitLogs: {},
};

let state = loadState();
let sessionChartMode = 'equity';
let scheduleFilter = 'all';
let scheduleView = 'board';

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_STATE),
      ...parsed,
      followers: { ...DEFAULT_STATE.followers, ...(parsed.followers || {}) },
      sessionPlan: { ...DEFAULT_STATE.sessionPlan, ...(parsed.sessionPlan || {}) },
      sessionLogs: parsed.sessionLogs || {},
      sessionChecks: parsed.sessionChecks || [],
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function fmtMoney(n) {
  const sign = n < 0 ? '-' : '';
  return `${sign}$${Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function fmtCardMoney(n) {
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}$${(abs / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  return fmtMoney(n);
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Navigation
const navBtns = document.querySelectorAll('.nav-btn');
const panels = document.querySelectorAll('.tab-panel');
const pageTitle = document.getElementById('page-title');
const pageSubtitle = document.getElementById('page-subtitle');

const TAB_META = {
  session: ['Journey', 'Active session checklist, planned vs. actual curve, and day-by-day schedule.'],
  risk: ['Risk Management', 'Calculate exact lot size, protect capital, and plan your weekly road to $1M.'],
  roadmap: ['Process & Roadmap', 'Follow the journey phase by phase from skill to $1M.'],
  income: ['Income & Net Worth', 'Track every dollar from work, skills, courses, and payouts.'],
  trading: ['Trading Journal', 'Track win rate, profit factor, and discipline.'],
  content: ['Daily Life & Content', 'Log your daily routine, focus hours, habits, and content.'],
};

function switchTab(tab) {
  navBtns.forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  panels.forEach((p) => p.classList.toggle('active', p.id === `tab-${tab}`));
  const [title, sub] = TAB_META[tab] || TAB_META.risk;
  pageTitle.textContent = title;
  pageSubtitle.textContent = sub;
}

navBtns.forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

document.getElementById('quick-add-btn').addEventListener('click', () => {
  switchTab('session');
  document.getElementById('ses-actual-pnl').focus();
});

// Default dates
document.getElementById('inc-date').value = todayStr();
document.getElementById('tr-date').value = todayStr();
document.getElementById('cnt-date').value = todayStr();
document.getElementById('life-date').value = todayStr();

function getSessionTotalPnl() {
  return Object.values(state.sessionLogs || {}).reduce((sum, x) => sum + (x.pnl || 0), 0);
}

function getSessionTotalWd() {
  return Object.values(state.sessionLogs || {}).reduce((sum, x) => sum + (x.wd || 0), 0);
}

function getCurrentNetWorth() {
  const incomeSum = state.income.reduce((sum, x) => sum + x.amount, 0);
  const tradingSum = state.trades.reduce((sum, x) => sum + x.pnl, 0);
  return incomeSum + tradingSum + getSessionTotalPnl();
}

function renderSidebarProgress() {
  const netWorth = getCurrentNetWorth();
  const pct = Math.max(0, Math.min(100, (netWorth / GOAL_AMOUNT) * 100));
  document.getElementById('sidebar-pct').textContent = `${pct.toFixed(1)}%`;
  document.getElementById('sidebar-progress').style.width = `${pct}%`;
}

// ==========================================
// SESSION & GRAPH (RAIDEN-STYLE)
// ==========================================
const planStyleEl = document.getElementById('plan-style');
const planStartEl = document.getElementById('plan-start');
const planTargetEl = document.getElementById('plan-target');
const planRateEl = document.getElementById('plan-rate');
const planDaysEl = document.getElementById('plan-days');
const planLotModeEl = document.getElementById('plan-lot-mode');
const planSlEl = document.getElementById('plan-sl');
const planRrEl = document.getElementById('plan-rr');
const planWdEveryEl = document.getElementById('plan-wd-every');
const planWdPctEl = document.getElementById('plan-wd-pct');

function solveRateForTarget(start, target, days, wdEvery, wdPct) {
  if (target <= start || days <= 0) return 2;
  let lo = 0;
  let hi = 2.0; // up to 200%/day
  const wdR = wdPct / 100;
  for (let iter = 0; iter < 40; iter++) {
    const mid = (lo + hi) / 2;
    let bal = start;
    for (let d = 1; d <= days; d++) {
      bal = bal * (1 + mid);
      if (wdEvery > 0 && d % wdEvery === 0) {
        bal = bal * (1 - wdR);
      }
    }
    if (bal < target) lo = mid;
    else hi = mid;
  }
  return Number((((lo + hi) / 2) * 100).toFixed(2));
}

planStyleEl.value = state.sessionPlan.style || 'compounding';
planStartEl.value = state.sessionPlan.start;
planTargetEl.value = state.sessionPlan.target ?? 10000;
planRateEl.value = state.sessionPlan.rate;
planDaysEl.value = state.sessionPlan.days;
planLotModeEl.value = state.sessionPlan.lotMode ?? 'auto';
planSlEl.value = state.sessionPlan.slPips ?? 50;
planRrEl.value = state.sessionPlan.rr ?? 1.5;
planWdEveryEl.value = state.sessionPlan.wdEvery ?? 7;
planWdPctEl.value = state.sessionPlan.wdPct ?? 25;

planStyleEl.addEventListener('change', () => {
  const isNormal = planStyleEl.value === 'normal';
  state.sessionPlan.style = planStyleEl.value;
  if (isNormal) {
    planRateEl.value = '2';
    state.sessionPlan.rate = 2;
  } else {
    planDaysEl.value = '35';
    state.sessionPlan.days = 35;
    const solved = solveRateForTarget(
      state.sessionPlan.start,
      state.sessionPlan.target ?? 10000,
      35,
      state.sessionPlan.wdEvery ?? 7,
      state.sessionPlan.wdPct ?? 25
    );
    planRateEl.value = solved;
    state.sessionPlan.rate = solved;
  }
  saveState();
  renderSessionAndGraph();
});

[planStartEl, planTargetEl, planDaysEl, planLotModeEl, planSlEl, planRrEl, planWdEveryEl, planWdPctEl].forEach((el) => {
  const handler = () => {
    const start = Math.max(1, parseFloat(planStartEl.value) || 100);
    const target = Math.max(1, parseFloat(planTargetEl.value) || 100000);
    const days = Math.min(365, Math.max(1, parseInt(planDaysEl.value || '35', 10)));
    const lotMode = planLotModeEl.value || 'auto';
    const slPips = Math.max(1, parseFloat(planSlEl.value) || 50);
    const rr = Math.max(0.5, parseFloat(planRrEl.value || '1.5'));
    const wdEvery = Math.min(60, Math.max(0, parseInt(planWdEveryEl.value || '0', 10)));
    const wdPct = Math.min(90, Math.max(0, parseFloat(planWdPctEl.value || '0')));
    let rate = Math.max(0.1, parseFloat(planRateEl.value) || 6);

    if (planStyleEl.value === 'compounding' && el !== planRrEl && el !== planLotModeEl && el !== planSlEl) {
      rate = solveRateForTarget(start, target, days, wdEvery, wdPct);
      planRateEl.value = rate;
    }

    state.sessionPlan = { style: planStyleEl.value, start, target, rate, days, lotMode, slPips, rr, wdEvery, wdPct };
    saveState();
    renderSessionAndGraph();
  };
  el.addEventListener('input', handler);
  el.addEventListener('change', handler);
});

planRateEl.addEventListener('input', () => {
  state.sessionPlan.rate = Math.max(0.1, parseFloat(planRateEl.value) || 6);
  saveState();
  renderSessionAndGraph();
});

document.querySelectorAll('.chart-mode-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.chart-mode-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    sessionChartMode = btn.dataset.chart;
    renderSessionAndGraph();
  });
});

document.querySelectorAll('.filter-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    scheduleFilter = btn.dataset.filter;
    renderSessionAndGraph();
  });
});

document.querySelectorAll('.view-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.view-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    scheduleView = btn.dataset.view;
    renderSessionAndGraph();
  });
});

document.querySelectorAll('.ses-rule-cb').forEach((cb) => {
  cb.addEventListener('change', () => {
    const set = new Set(state.sessionChecks || []);
    if (cb.checked) set.add(cb.dataset.rule);
    else set.delete(cb.dataset.rule);
    state.sessionChecks = [...set];
    saveState();
    renderSessionChecklistCount();
  });
});

function renderSessionChecklistCount() {
  const checked = (state.sessionChecks || []).length;
  document.getElementById('ses-checklist-count').textContent = `${checked} / 3 checked`;
  document.querySelectorAll('.ses-rule-cb').forEach((cb) => {
    cb.checked = (state.sessionChecks || []).includes(cb.dataset.rule);
  });
}

function buildScheduleDays() {
  const { style = 'compounding', start, rate, days, slPips = 50, rr = 1.5, wdEvery = 7, wdPct = 25 } = state.sessionPlan;
  const r = rate / 100;
  const wdR = wdPct / 100;
  let bal = start;
  const list = [];
  for (let d = 1; d <= days; d++) {
    const profitGoal = style === 'normal' ? start * r : bal * r;
    const maxRisk = profitGoal / rr;
    const lotSize = maxRisk / (slPips * 10); // $10/pip/lot (Gold & Forex Standard)
    const preWdEnd = bal + profitGoal;
    const isCheckpoint = wdEvery > 0 && d % wdEvery === 0;
    const plannedWd = isCheckpoint ? preWdEnd * wdR : 0;
    const targetEnd = preWdEnd - plannedWd;
    list.push({
      day: d,
      startBal: bal,
      profitGoal,
      maxRisk,
      lotSize,
      isCheckpoint,
      plannedWd,
      targetEnd,
    });
    bal = targetEnd;
  }
  return list;
}

function getActiveDay(schedule) {
  for (const item of schedule) {
    if (!state.sessionLogs[item.day]) return item;
  }
  return schedule[schedule.length - 1];
}

function completeSessionDay(pnlValue) {
  const schedule = buildScheduleDays();
  const active = getActiveDay(schedule);
  const followed = document.getElementById('ses-followed-rules').checked;
  const wdInput = parseFloat(document.getElementById('ses-withdrawal').value || '0');
  const wd = Number.isNaN(wdInput) ? 0 : Math.max(0, wdInput);
  state.sessionLogs[active.day] = { pnl: pnlValue, wd, followed };
  state.sessionChecks = [];
  document.getElementById('ses-actual-pnl').value = '';
  document.getElementById('ses-withdrawal').value = '0';
  saveState();
  renderAll();
}

document.getElementById('ses-mark-done').addEventListener('click', () => {
  const val = parseFloat(document.getElementById('ses-actual-pnl').value);
  if (Number.isNaN(val)) return;
  completeSessionDay(val);
});

document.getElementById('ses-hit-goal').addEventListener('click', () => {
  const schedule = buildScheduleDays();
  const active = getActiveDay(schedule);
  completeSessionDay(Number(active.profitGoal.toFixed(2)));
});

document.getElementById('ses-hit-stop').addEventListener('click', () => {
  const schedule = buildScheduleDays();
  const active = getActiveDay(schedule);
  completeSessionDay(-Number(active.maxRisk.toFixed(2)));
});

function extendPlanDays(extra) {
  const next = Math.min(365, (state.sessionPlan.days || 35) + extra);
  state.sessionPlan.days = next;
  planDaysEl.value = next;
  saveState();
  renderAll();
}

function resetJourneyPlan() {
  if (!confirm('Reset Journey days and start over from Day 1? (Your Income & Trading Journal will stay saved.)')) return;
  state.sessionLogs = {};
  state.sessionChecks = [];
  saveState();
  renderAll();
}

document.getElementById('extend-days-btn').addEventListener('click', () => extendPlanDays(35));
document.getElementById('ses-extend-35').addEventListener('click', () => extendPlanDays(35));
document.getElementById('reset-plan-btn').addEventListener('click', resetJourneyPlan);
document.getElementById('ses-start-over').addEventListener('click', resetJourneyPlan);

function renderSessionAndGraph() {
  renderSessionChecklistCount();
  const schedule = buildScheduleDays();
  const active = getActiveDay(schedule);
  const logs = state.sessionLogs || {};
  const completedKeys = Object.keys(logs).map(Number).sort((a, b) => a - b);
  const sessionPnl = getSessionTotalPnl();
  const sessionWd = getSessionTotalWd();
  const liveSessionBal = state.sessionPlan.start + sessionPnl - sessionWd;
  const targetEnd = schedule.length ? schedule[schedule.length - 1].targetEnd : state.sessionPlan.start;
  const wins = completedKeys.filter((d) => logs[d].pnl > 0).length;
  const losses = completedKeys.filter((d) => logs[d].pnl < 0).length;
  const followedCount = completedKeys.filter((d) => logs[d].followed).length;
  const pctDone = schedule.length ? (completedKeys.length / schedule.length) * 100 : 0;

  // 6 KPI Cards
  document.getElementById('ses-init').textContent = fmtMoney(state.sessionPlan.start);
  document.getElementById('ses-live-sub').textContent = `Account: ${fmtMoney(liveSessionBal)}`;
  const nwEl = document.getElementById('ses-networth');
  nwEl.textContent = fmtMoney(getCurrentNetWorth());
  nwEl.className = `kpi-value ${getCurrentNetWorth() >= 0 ? 'pos' : 'neg'}`;
  document.getElementById('ses-pnl-sub').textContent = `Banked: ${fmtMoney(sessionWd)} · P&L: ${fmtMoney(sessionPnl)}`;
  document.getElementById('ses-target-end').textContent = fmtCardMoney(targetEnd);
  document.getElementById('ses-target-end').title = fmtMoney(targetEnd);
  document.getElementById('ses-days-done').textContent = `${completedKeys.length} / ${schedule.length}`;
  document.getElementById('ses-wl-sub').textContent = `${wins}W · ${losses}L`;
  document.getElementById('ses-progress-pct').textContent = `${pctDone.toFixed(1)}%`;
  document.getElementById('ses-progress-bar').style.width = `${pctDone}%`;
  document.getElementById('ses-discipline').textContent = completedKeys.length
    ? `${((followedCount / completedKeys.length) * 100).toFixed(0)}%`
    : '—';
  document.getElementById('ses-disc-sub').textContent = completedKeys.length
    ? `${followedCount}/${completedKeys.length} days on rules`
    : 'Awaiting Day 1';

  // Active Day Card
  const allDone = completedKeys.length >= schedule.length;
  document.getElementById('ses-extend-35').style.display = allDone ? 'inline-block' : 'none';
  document.getElementById('ses-start-over').style.display = allDone ? 'inline-block' : 'none';
  document.getElementById('ses-active-badge').textContent = allDone
    ? `All ${schedule.length} Days Complete!`
    : `Active Session · Day ${active.day}${active.isCheckpoint ? ' · Withdrawal Day' : ''}`;
  document.getElementById('ses-day-start').textContent = fmtMoney(active.startBal);
  document.getElementById('ses-day-end').textContent = fmtMoney(active.targetEnd);
  document.getElementById('ses-day-goal').textContent = `+${fmtMoney(active.profitGoal)}`;
  const isAutoLot = (state.sessionPlan.lotMode ?? 'auto') === 'auto';
  const slPips = state.sessionPlan.slPips ?? 50;
  const lotStatEl = document.getElementById('ses-lot-stat');
  const slWrapEl = document.getElementById('plan-sl-wrap');
  if (lotStatEl) lotStatEl.style.display = isAutoLot ? 'flex' : 'none';
  if (slWrapEl) slWrapEl.style.display = isAutoLot ? 'flex' : 'none';
  const lotLabelEl = document.getElementById('ses-lot-label');
  const dayLotEl = document.getElementById('ses-day-lot');
  if (lotLabelEl) lotLabelEl.textContent = `Lot Size (${slPips} pips)`;
  if (dayLotEl) dayLotEl.textContent = `${active.lotSize.toFixed(2)} lots`;
  document.getElementById('ses-risk-label').textContent = `Max Risk (1:${state.sessionPlan.rr ?? 1.5})`;
  document.getElementById('ses-day-risk').textContent = `-${fmtMoney(active.maxRisk)}`;
  document.getElementById('ses-hit-goal').textContent = `Hit Goal (+${fmtMoney(active.profitGoal)})`;
  document.getElementById('ses-hit-stop').textContent = `Hit Stop (-${fmtMoney(active.maxRisk)})`;
  if (active.isCheckpoint && document.getElementById('ses-withdrawal').value === '0') {
    document.getElementById('ses-withdrawal').value = active.plannedWd.toFixed(2);
  }

  renderSessionChart(schedule, logs);
  renderScheduleList(schedule, logs, active.day);
  renderWithdrawalCheckpoints(schedule, logs);
}

function renderSessionChart(schedule, logs) {
  const svg = document.getElementById('ses-chart');
  const W = 640;
  const H = 270;
  const padL = 62;
  const padR = 18;
  const padT = 18;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const plannedVals =
    sessionChartMode === 'equity'
      ? [state.sessionPlan.start, ...schedule.map((s) => s.targetEnd)]
      : [0, ...schedule.map((s) => s.profitGoal)];

  const actualVals = [];
  if (sessionChartMode === 'equity') {
    let run = state.sessionPlan.start;
    actualVals.push(run);
    for (const s of schedule) {
      if (logs[s.day]) {
        run += logs[s.day].pnl - (logs[s.day].wd || 0);
        actualVals.push(run);
      } else {
        break;
      }
    }
  } else {
    actualVals.push(0);
    for (const s of schedule) {
      if (logs[s.day]) {
        actualVals.push(logs[s.day].pnl);
      } else {
        break;
      }
    }
  }

  const allVals = [...plannedVals, ...actualVals];
  const minVal = Math.min(...allVals);
  const maxVal = Math.max(...allVals);
  const range = maxVal - minVal || 1;
  const totalSteps = Math.max(1, plannedVals.length - 1);

  const toCoord = (val, idx) => {
    const x = padL + (idx / totalSteps) * plotW;
    const y = padT + plotH - ((val - minVal) / range) * plotH;
    return { x, y };
  };

  // Horizontal gridlines & Y-axis labels (4 steps)
  const gridLines = [];
  for (let i = 0; i <= 4; i++) {
    const frac = i / 4;
    const val = minVal + range * frac;
    const y = padT + plotH - frac * plotH;
    gridLines.push(`
      <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="rgba(148,163,184,0.12)" stroke-width="1" />
      <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#64748b" font-size="10.5" font-family="Inter, sans-serif">${fmtCardMoney(val)}</text>
    `);
  }

  // X-axis labels
  const xTicks = [0, Math.floor(totalSteps * 0.25), Math.floor(totalSteps * 0.5), Math.floor(totalSteps * 0.75), totalSteps];
  const xLabels = [...new Set(xTicks)].map((idx) => {
    const x = padL + (idx / totalSteps) * plotW;
    return `<text x="${x.toFixed(1)}" y="${H - 6}" text-anchor="middle" fill="#64748b" font-size="10.5" font-family="Inter, sans-serif">${idx === 0 ? 'Start' : `D${idx}`}</text>`;
  });

  const plannedCoords = plannedVals.map((v, i) => toCoord(v, i));
  const plannedPath = plannedCoords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');
  const plannedArea = `${plannedPath} L ${plannedCoords[plannedCoords.length - 1].x.toFixed(1)} ${padT + plotH} L ${plannedCoords[0].x.toFixed(1)} ${padT + plotH} Z`;

  const actualCoords = actualVals.map((v, i) => toCoord(v, i));
  const actualPath = actualCoords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');
  const actualArea = actualCoords.length > 1
    ? `${actualPath} L ${actualCoords[actualCoords.length - 1].x.toFixed(1)} ${padT + plotH} L ${actualCoords[0].x.toFixed(1)} ${padT + plotH} Z`
    : '';

  // Gold checkpoint dots on planned curve
  const checkpointDots = schedule
    .filter((s) => s.isCheckpoint)
    .map((s) => {
      const c = plannedCoords[s.day];
      if (!c) return '';
      return `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="3.5" fill="#fbbf24" stroke="#07090f" stroke-width="1.2"><title>Day ${s.day} W/D Checkpoint: ${fmtMoney(s.targetEnd)}</title></circle>`;
    })
    .join('');

  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = `
    <defs>
      <linearGradient id="plannedGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.16" />
        <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.0" />
      </linearGradient>
      <linearGradient id="actualGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#10b981" stop-opacity="0.38" />
        <stop offset="100%" stop-color="#10b981" stop-opacity="0.0" />
      </linearGradient>
    </defs>
    ${gridLines.join('')}
    ${xLabels.join('')}
    <path d="${plannedArea}" fill="url(#plannedGrad)" />
    <path d="${plannedPath}" fill="none" stroke="#38bdf8" stroke-width="2" stroke-dasharray="5 5" opacity="0.85" />
    ${checkpointDots}
    ${actualArea ? `<path d="${actualArea}" fill="url(#actualGrad)" />` : ''}
    <path d="${actualPath}" fill="none" stroke="#10b981" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
    ${actualCoords
      .map((c, idx) => `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4.5" fill="#34d399" stroke="#07090f" stroke-width="1.5"><title>${idx === 0 ? 'Start' : `Day ${idx}`}: ${fmtMoney(actualVals[idx])}</title></circle>`)
      .join('')}
  `;
}

function renderScheduleList(schedule, logs, activeDayNum) {
  const container = document.getElementById('schedule-container');
  const filtered = schedule.filter((s) => {
    const isDone = Boolean(logs[s.day]);
    if (scheduleFilter === 'checkpoints') return s.isCheckpoint;
    if (scheduleFilter === 'remaining') return !isDone;
    if (scheduleFilter === 'done') return isDone;
    return true;
  });

  if (filtered.length === 0) {
    container.innerHTML = '<p class="muted">No days match this filter.</p>';
    return;
  }

  const isAutoLot = (state.sessionPlan.lotMode ?? 'auto') === 'auto';
  const slPips = state.sessionPlan.slPips ?? 50;

  if (scheduleView === 'board') {
    container.innerHTML = `<div class="board-grid">${filtered
      .map((s) => {
        const log = logs[s.day];
        const statusCls = log ? (log.pnl < 0 ? 'loss' : 'done') : s.day === activeDayNum ? 'current' : '';
        const cls = `${statusCls} ${s.isCheckpoint ? 'withdrawal' : ''}`.trim();
        return `
          <div class="day-card ${cls}">
            <div class="day-card-top">
              <strong class="${s.isCheckpoint ? 'wd-pill' : ''}">Day ${s.day}${s.isCheckpoint ? ' 💸' : ''}</strong>
              ${
                log
                  ? `<button class="del-btn" data-undo-day="${s.day}" title="Undo">&times;</button>`
                  : `<span class="muted">${s.isCheckpoint ? 'W/D Day' : s.day === activeDayNum ? 'Active' : 'Planned'}</span>`
              }
            </div>
            <div class="muted" style="font-size:12px;">Goal: <span class="pos" title="${fmtMoney(s.profitGoal)}">+${fmtCardMoney(s.profitGoal)}</span> · Risk: <span class="neg" title="${fmtMoney(s.maxRisk)}">-${fmtCardMoney(s.maxRisk)}</span></div>
            ${isAutoLot ? `<div class="muted" style="font-size:12px;">Lot (${slPips}p): <strong class="pos">${s.lotSize.toFixed(2)}</strong></div>` : ''}
            ${s.isCheckpoint ? `<div class="wd-gold" style="font-size:12px;">Plan W/D: <strong title="${fmtMoney(s.plannedWd)}">${fmtCardMoney(s.plannedWd)}</strong></div>` : ''}
            <div style="font-size:14px;">Target: <strong title="${fmtMoney(s.targetEnd)}">${fmtCardMoney(s.targetEnd)}</strong></div>
            ${
              log
                ? `<div class="${log.pnl >= 0 ? 'pos' : 'neg'}" style="font-size:13px;">Actual: ${fmtMoney(log.pnl)}${log.wd ? ` (W/D ${fmtMoney(log.wd)})` : ''}</div>`
                : `<button class="btn btn-sm btn-secondary" data-quick-day="${s.day}" style="margin-top:4px;">Complete (+${fmtMoney(s.profitGoal)})</button>`
            }
          </div>
        `;
      })
      .join('')}</div>`;
  } else {
    container.innerHTML = `
      <div class="table-wrap" style="max-height: 380px; overflow-y: auto;">
        <table>
          <thead>
            <tr>
              <th>Day</th>
              <th>Start</th>
              <th>Max Risk (1:${state.sessionPlan.rr ?? 1.5})</th>
              ${isAutoLot ? `<th>Lot (${slPips}p)</th>` : ''}
              <th>Profit Goal</th>
              <th>Plan W/D</th>
              <th>Target End</th>
              <th>Actual P&amp;L</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            ${filtered
              .map((s) => {
                const log = logs[s.day];
                return `
                  <tr class="${s.isCheckpoint ? 'withdrawal-row' : ''}">
                    <td><strong>Day ${s.day}</strong>${s.isCheckpoint ? ' 💸' : ''}</td>
                    <td>${fmtMoney(s.startBal)}</td>
                    <td class="neg">-${fmtMoney(s.maxRisk)}</td>
                    ${isAutoLot ? `<td class="pos"><strong>${s.lotSize.toFixed(2)}</strong></td>` : ''}
                    <td class="pos">+${fmtMoney(s.profitGoal)}</td>
                    <td class="${s.isCheckpoint ? 'wd-gold' : ''}">${s.isCheckpoint ? fmtMoney(s.plannedWd) : '—'}</td>
                    <td><strong>${fmtMoney(s.targetEnd)}</strong></td>
                    <td class="${log ? (log.pnl >= 0 ? 'pos' : 'neg') : 'muted'}">${log ? `${fmtMoney(log.pnl)}${log.wd ? ` (W/D ${fmtMoney(log.wd)})` : ''}` : 'Pending'}</td>
                    <td>${
                      log
                        ? `<button class="del-btn" data-undo-day="${s.day}" title="Undo">&times;</button>`
                        : `<button class="btn btn-sm btn-secondary" data-quick-day="${s.day}">Mark Goal</button>`
                    }</td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  container.querySelectorAll('[data-quick-day]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dayNum = Number(btn.dataset.quickDay);
      const item = schedule.find((x) => x.day === dayNum);
      if (!item) return;
      state.sessionLogs[dayNum] = {
        pnl: Number(item.profitGoal.toFixed(2)),
        wd: item.isCheckpoint ? Number(item.plannedWd.toFixed(2)) : 0,
        followed: true,
      };
      saveState();
      renderAll();
    });
  });

  container.querySelectorAll('[data-undo-day]').forEach((btn) => {
    btn.addEventListener('click', () => {
      delete state.sessionLogs[Number(btn.dataset.undoDay)];
      saveState();
      renderAll();
    });
  });
}

function renderWithdrawalCheckpoints(schedule, logs) {
  const checkpoints = schedule.filter((s) => s.isCheckpoint);
  const totalPlanned = checkpoints.reduce((s, c) => s + c.plannedWd, 0);
  const totalBanked = getSessionTotalWd();
  document.getElementById('wd-summary-total').innerHTML = `<span class="wd-gold">Planned: ${fmtMoney(totalPlanned)}</span> · Banked: ${fmtMoney(totalBanked)}`;

  const grid = document.getElementById('wd-checkpoints-grid');
  if (checkpoints.length === 0) {
    grid.innerHTML = '<p class="muted">Set "W/D Every" above 0 to schedule withdrawal days.</p>';
    return;
  }

  grid.innerHTML = checkpoints
    .map((c) => {
      const log = logs[c.day];
      const banked = log ? log.wd || 0 : 0;
      return `
        <div class="day-card withdrawal ${log ? 'done' : ''}">
          <div class="day-card-top">
            <strong class="wd-gold">Day ${c.day} Payout</strong>
            <span class="${log ? 'pos' : 'wd-gold'}">${log ? '✓ Done' : 'Scheduled'}</span>
          </div>
          <div class="wd-gold" style="font-size:12px;">Plan W/D: <strong>${fmtMoney(c.plannedWd)}</strong></div>
          <div class="${banked > 0 ? 'pos' : 'muted'}" style="font-size:13px;">Banked: ${fmtMoney(banked)}</div>
        </div>
      `;
    })
    .join('');
}

// ==========================================
// ROADMAP / PROCESS
// ==========================================
function renderRoadmap() {
  const doneSet = new Set(state.roadmapDone || []);
  const allSteps = ROADMAP_PHASES.flatMap((p) => p.steps);
  const doneCount = allSteps.filter((s) => doneSet.has(s.id)).length;
  const overallPct = allSteps.length ? (doneCount / allSteps.length) * 100 : 0;

  document.getElementById('roadmap-overall-pct').textContent = `${overallPct.toFixed(0)}% Complete (${doneCount}/${allSteps.length})`;
  document.getElementById('roadmap-progress').style.width = `${overallPct}%`;

  let foundCurrent = false;
  const container = document.getElementById('roadmap-phases');
  container.innerHTML = ROADMAP_PHASES.map((phase) => {
    const phaseDone = phase.steps.filter((s) => doneSet.has(s.id)).length;
    const isComplete = phaseDone === phase.steps.length;
    let statusLabel = 'Locked / Upcoming';
    let badgeClass = '';
    let isCurrent = false;

    if (isComplete) {
      statusLabel = '✓ Completed';
      badgeClass = 'done';
    } else if (!foundCurrent) {
      foundCurrent = true;
      isCurrent = true;
      statusLabel = `In Progress (${phaseDone}/${phase.steps.length})`;
      badgeClass = 'current';
    }

    return `
      <div class="phase-card ${isCurrent ? 'active-phase' : ''}">
        <div class="phase-head">
          <div>
            <h3>${escHtml(phase.title)}</h3>
            <p class="muted">${escHtml(phase.subtitle)}</p>
          </div>
          <span class="phase-badge ${badgeClass}">${statusLabel}</span>
        </div>
        <div class="phase-steps">
          ${phase.steps
            .map((step) => {
              const checked = doneSet.has(step.id);
              return `
                <label class="phase-step ${checked ? 'done' : ''}">
                  <input type="checkbox" data-roadmap-step="${step.id}" ${checked ? 'checked' : ''} />
                  <span>${escHtml(step.text)}</span>
                </label>
              `;
            })
            .join('')}
        </div>
      </div>
    `;
  }).join('');

  container.querySelectorAll('[data-roadmap-step]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const id = cb.dataset.roadmapStep;
      const set = new Set(state.roadmapDone || []);
      if (cb.checked) set.add(id);
      else set.delete(id);
      state.roadmapDone = [...set];
      saveState();
      renderRoadmap();
    });
  });
}

// ==========================================
// RISK CALCULATOR & WEEKLY COMPOUNDING
// ==========================================
const rkBalance = document.getElementById('rk-balance');
const rkMode = document.getElementById('rk-mode');
const rkPct = document.getElementById('rk-pct');
const rkFixedDollar = document.getElementById('rk-fixed-dollar');
const rkPctWrap = document.getElementById('rk-pct-wrap');
const rkDollarWrap = document.getElementById('rk-dollar-wrap');
const rkSl = document.getElementById('rk-sl');
const rkPreset = document.getElementById('rk-preset');
const rkPipval = document.getElementById('rk-pipval');
const rkDailyLimit = document.getElementById('rk-dailylimit');
const rkRr = document.getElementById('rk-rr');
const rkEntry = document.getElementById('rk-entry');
const rkDir = document.getElementById('rk-dir');
const rkSlPrice = document.getElementById('rk-sl-price');
const rkBuffer = document.getElementById('rk-buffer');
const mbGoal = document.getElementById('mb-goal');
const mbWinrate = document.getElementById('mb-winrate');
const mbRr = document.getElementById('mb-rr');
const rkPlanMode = document.getElementById('rk-plan-mode');
const rkPlanRules = document.getElementById('rk-plan-rules');

const RISK_PLANS = {
  safe: {
    pct: 1,
    daily: 3,
    weekly: 8,
    rules: [
      '1. Risk <strong>0.5% – 1%</strong> per trade to protect capital.',
      '2. Hard daily stop at <strong>3% loss</strong> (or 2 losses in a row).',
      '3. Only take setups with at least <strong>1:2 Risk-to-Reward</strong>.',
      '4. Never move your stop loss wider once in a trade.',
      '5. Never buy another prop challenge until 50+ journaled trades are profitable.',
    ],
  },
  balanced: {
    pct: 2,
    daily: 6,
    weekly: 12,
    rules: [
      '1. Risk <strong>2%</strong> per trade on A+ setups only.',
      '2. Hard daily stop at <strong>6% loss</strong> (max 3 losses/day).',
      '3. Target <strong>1:2 – 1:3 Risk-to-Reward</strong>.',
      '4. Move stop to breakeven once at +1R.',
      '5. Withdraw 25% of profits every checkpoint.',
    ],
  },
  high: {
    pct: 5,
    daily: 15,
    weekly: 20,
    rules: [
      '1. <strong>High Risk Flip Mode:</strong> Risk <strong>5% – 10%</strong> per trade (only use money you can afford to lose).',
      '2. Hard daily stop at <strong>15% loss</strong> (max 2–3 trades/day).',
      '3. Demand <strong>1:3+ Risk-to-Reward</strong> to justify the higher risk.',
      '4. Lock in profits fast—withdraw initial deposit as soon as you double.',
      '5. Switch back to 1% Prop Safe mode once your account reaches your target tier.',
    ],
  },
  dollar: {
    pct: 1,
    daily: 3,
    rules: [
      '1. <strong>Fixed Dollar Mode:</strong> Risk a set dollar amount (e.g., <strong>$100</strong> or <strong>$300</strong>) per trade.',
      '2. Use <strong>XAU/USD Gold</strong> with a <strong>50-pip max SL</strong> for consistent lot sizing.',
      '3. Target <strong>1:1.5 or 1:2 Risk-to-Reward</strong>.',
      '4. Never widen your stop loss once in a trade.',
      '5. Stop for the day once your daily target or loss limit hits.',
    ],
  },
};

rkPlanMode.addEventListener('change', () => {
  const modeVal = rkPlanMode.value;
  const plan = RISK_PLANS[modeVal] || RISK_PLANS.safe;
  if (modeVal === 'dollar') {
    rkMode.value = 'dollar';
    rkMode.dispatchEvent(new Event('change'));
  } else {
    rkMode.value = 'pct';
    rkMode.dispatchEvent(new Event('change'));
    rkPct.value = plan.pct;
  }
  rkDailyLimit.value = plan.daily;
  cmpRate.value = plan.weekly || 8;
  rkPlanRules.innerHTML = plan.rules.map((r) => `<div class="habit-row"><span>${r}</span></div>`).join('');
  renderRiskCalculator();
  renderCompounding();
});

rkPreset.addEventListener('change', () => {
  if (rkPreset.value !== 'custom') {
    rkPipval.value = rkPreset.value;
  }
  renderRiskCalculator();
});

rkPipval.addEventListener('input', () => {
  rkPreset.value = 'custom';
  rkPreset._syncCustomUI?.();
});

// Universal Sleek Custom Select Enhancer for ALL <select> elements on the site
const allCustomSelects = [];

function enhanceSelect(selectEl) {
  if (!selectEl || selectEl.dataset.enhanced) return;
  selectEl.dataset.enhanced = '1';

  const isCompact = selectEl.closest('.schedule-controls') || selectEl.id === 'rk-plan-mode';
  const wrapper = document.createElement('div');
  wrapper.className = `custom-select${isCompact ? ' compact' : ''}`;

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'custom-select-trigger';
  trigger.setAttribute('aria-expanded', 'false');
  trigger.innerHTML = `<span class="cs-label"></span><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>`;

  const menu = document.createElement('div');
  menu.className = 'custom-select-menu';

  function buildOptions() {
    let html = '';
    Array.from(selectEl.children).forEach((node) => {
      if (node.tagName === 'OPTGROUP') {
        html += `<div class="cs-group">${escHtml(node.label)}</div>`;
        Array.from(node.children).forEach((opt) => {
          html += `<button type="button" class="cs-option" data-opt-idx="${opt.index}"><span>${escHtml(opt.textContent)}</span><span class="cs-check"></span></button>`;
        });
      } else if (node.tagName === 'OPTION') {
        html += `<button type="button" class="cs-option" data-opt-idx="${node.index}"><span>${escHtml(node.textContent)}</span><span class="cs-check"></span></button>`;
      }
    });
    menu.innerHTML = html;

    menu.querySelectorAll('.cs-option').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        selectEl.selectedIndex = Number(btn.dataset.optIdx);
        selectEl.dispatchEvent(new Event('change', { bubbles: true }));
        selectEl.dispatchEvent(new Event('input', { bubbles: true }));
        syncUI();
        wrapper.classList.remove('open');
        trigger.setAttribute('aria-expanded', 'false');
      });
    });
  }

  function syncUI() {
    const idx = selectEl.selectedIndex;
    const opt = selectEl.options[idx];
    trigger.querySelector('.cs-label').textContent = opt ? opt.textContent : '';
    menu.querySelectorAll('.cs-option').forEach((btn) => {
      const isSel = Number(btn.dataset.optIdx) === idx;
      btn.classList.toggle('selected', isSel);
      btn.querySelector('.cs-check').textContent = isSel ? '✓' : '';
    });
  }

  trigger.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const wasOpen = wrapper.classList.contains('open');
    allCustomSelects.forEach((item) => {
      item.wrapper.classList.remove('open');
      item.trigger.setAttribute('aria-expanded', 'false');
    });
    if (!wasOpen) {
      wrapper.classList.add('open');
      trigger.setAttribute('aria-expanded', 'true');
    }
  });

  selectEl.addEventListener('change', syncUI);
  selectEl._syncCustomUI = syncUI;

  // Move select outside any parent <label> click hijacking by hiding it and inserting wrapper
  selectEl.hidden = true;
  selectEl.parentNode.insertBefore(wrapper, selectEl);
  wrapper.appendChild(trigger);
  wrapper.appendChild(menu);

  buildOptions();
  syncUI();
  allCustomSelects.push({ wrapper, trigger, syncUI });
}

document.addEventListener('click', () => {
  allCustomSelects.forEach((item) => {
    item.wrapper.classList.remove('open');
    item.trigger.setAttribute('aria-expanded', 'false');
  });
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    allCustomSelects.forEach((item) => {
      item.wrapper.classList.remove('open');
      item.trigger.setAttribute('aria-expanded', 'false');
    });
  }
});

document.querySelectorAll('select').forEach(enhanceSelect);

rkMode.addEventListener('change', () => {
  const isDollar = rkMode.value === 'dollar';
  rkPctWrap.style.display = isDollar ? 'none' : 'flex';
  rkDollarWrap.style.display = isDollar ? 'flex' : 'none';
  renderRiskCalculator();
});

[rkBalance, rkMode, rkPct, rkFixedDollar, rkSl, rkPipval, rkDailyLimit, rkRr, rkEntry, rkDir, rkSlPrice, rkBuffer, mbGoal, mbWinrate, mbRr].forEach((el) => {
  el.addEventListener('input', renderRiskCalculator);
  el.addEventListener('change', renderRiskCalculator);
});

function renderRiskCalculator() {
  const balance = Math.max(0, parseFloat(rkBalance.value) || 0);
  const isDollar = rkMode.value === 'dollar';
  const rawDollar = Math.max(0, parseFloat(rkFixedDollar.value) || 0);
  const rawPct = Math.max(0, parseFloat(rkPct.value) || 0);

  let dollarRisk = isDollar ? rawDollar : balance * (rawPct / 100);
  if (rkBuffer.checked) dollarRisk *= 0.5;
  const pct = balance > 0 ? (dollarRisk / balance) * 100 : rawPct;

  const slInput = Math.max(0.01, parseFloat(rkSl.value) || 0.01);
  const pipVal = Math.max(0.01, parseFloat(rkPipval.value) || 0.01);
  const dailyPct = Math.max(0, parseFloat(rkDailyLimit.value) || 0);
  const rr = Math.max(0.5, parseFloat(rkRr.value) || 2);

  const entry = parseFloat(rkEntry.value);
  const manualSlPrice = parseFloat(rkSlPrice.value);
  const tpEl = document.getElementById('rk-tp-price');
  const selectedOpt = rkPreset.options[rkPreset.selectedIndex];
  const pipSize = parseFloat(selectedOpt?.dataset?.pipsize || '0.0001');
  const dec = parseInt(selectedOpt?.dataset?.dec || '4', 10);

  let effectiveSl = slInput;
  if (!Number.isNaN(entry)) {
    const isLong = rkDir.value === 'long';
    const autoSlPrice = isLong ? entry - slInput * pipSize : entry + slInput * pipSize;
    rkSlPrice.placeholder = `Auto SL: ${autoSlPrice.toFixed(dec)}`;
    const hasManualSl = !Number.isNaN(manualSlPrice) && manualSlPrice !== entry;
    const slPrice = hasManualSl ? manualSlPrice : autoSlPrice;
    if (hasManualSl) {
      effectiveSl = Math.max(0.01, Math.abs(entry - manualSlPrice) / pipSize);
    }
    const dist = entry - slPrice;
    const tp = entry + dist * rr;
    const dirLabel = dist >= 0 ? 'Long' : 'Short';
    tpEl.textContent = `${dirLabel} SL @ ${slPrice.toFixed(dec)} · TP @ ${tp.toFixed(dec)}`;
  } else {
    rkSlPrice.placeholder = 'Auto from Entry & SL Pips';
    tpEl.textContent = 'Enter Entry price for SL & TP levels';
  }

  const lotSize = dollarRisk / (effectiveSl * pipVal);
  const dailyMax = balance * (dailyPct / 100);
  const maxLosses = dollarRisk > 0 ? Math.floor(dailyMax / dollarRisk) : 0;
  const targetProfit = dollarRisk * rr;

  document.getElementById('rk-dollar-risk').textContent = fmtMoney(dollarRisk);
  document.getElementById('rk-risk-pct-label').textContent = `${pct.toFixed(2)}% of ${fmtMoney(balance)}${rkBuffer.checked ? ' (50% buffer)' : ''}`;
  document.getElementById('rk-lot-size').textContent = `${lotSize.toFixed(2)} lots`;
  document.getElementById('rk-sl-label').textContent = `At ${Number(effectiveSl.toFixed(1))} pips/pts SL`;
  document.getElementById('rk-rr-label').textContent = `1:${rr} Target Profit`;
  document.getElementById('rk-rr-targets').textContent = fmtMoney(targetProfit);

  document.getElementById('rk-daily-max').textContent = fmtMoney(dailyMax);
  document.getElementById('rk-max-losses').textContent = `Stop after ${maxLosses} max loss${maxLosses === 1 ? '' : 'es'}/day`;

  // Monthly Target Breakdown ($100k/mo)
  const monthlyGoal = Math.max(100, parseFloat(mbGoal.value) || 100000);
  const winRate = Math.min(95, Math.max(1, parseFloat(mbWinrate.value) || 55)) / 100;
  const mRr = Math.max(0.5, parseFloat(mbRr.value) || 1.5);
  const breakevenWr = (1 / (1 + mRr)) * 100;
  const evPerDollarRisk = winRate * mRr - (1 - winRate);
  const evPerTrade = dollarRisk * evPerDollarRisk;
  const tradesNeeded = evPerTrade > 0 ? Math.ceil(monthlyGoal / evPerTrade) : Infinity;
  const neededRiskPerTrade = evPerDollarRisk > 0 ? monthlyGoal / (20 * evPerDollarRisk) : 0;
  const capNeeded = pct > 0 && neededRiskPerTrade > 0 ? neededRiskPerTrade / (pct / 100) : 0;

  // Compare 1:1.5 vs 1:2 side by side
  const ev15 = winRate * 1.5 - (1 - winRate);
  const ev20 = winRate * 2.0 - (1 - winRate);
  const cap15 = pct > 0 && ev15 > 0 ? (monthlyGoal / (20 * ev15)) / (pct / 100) : 0;
  const cap20 = pct > 0 && ev20 > 0 ? (monthlyGoal / (20 * ev20)) / (pct / 100) : 0;

  document.getElementById('mb-daily').textContent = fmtMoney(monthlyGoal / 20);
  document.getElementById('mb-weekly').textContent = `${fmtMoney(monthlyGoal / 4)} / week`;
  document.getElementById('mb-win-amt').textContent = fmtMoney(dollarRisk * mRr);
  document.getElementById('mb-breakeven').textContent = `Breakeven WR: ${breakevenWr.toFixed(1)}%`;
  const evEl = document.getElementById('mb-ev');
  evEl.textContent = fmtMoney(evPerTrade);
  evEl.className = `kpi-value ${evPerTrade > 0 ? 'pos' : 'neg'}`;
  document.getElementById('mb-trades-needed').textContent =
    tradesNeeded === Infinity ? 'Win rate below breakeven' : `~${tradesNeeded} trades/mo at ${fmtMoney(dollarRisk)} risk`;
  document.getElementById('mb-cap-needed').textContent = capNeeded > 0 ? fmtCardMoney(capNeeded) : '—';
  document.getElementById('mb-cap-needed').title = capNeeded > 0 ? fmtMoney(capNeeded) : '';
  document.getElementById('mb-cap-sub').textContent = `For ~20 trades/mo @ ${pct.toFixed(1)}% risk`;

  const explainEl = document.getElementById('mb-explain');
  if (evPerDollarRisk <= 0) {
    explainEl.innerHTML = `<strong class="neg">Negative Expectancy:</strong> At <strong>1:${mRr} R:R</strong>, you need at least <strong>${breakevenWr.toFixed(1)}% win rate</strong> just to break even. Raise your win rate or switch to <strong>1:2 R:R</strong> (33.3% breakeven).`;
  } else {
    explainEl.innerHTML = `
      <strong>Full Explanation (1:${mRr} R:R at ${(winRate * 100).toFixed(0)}% Win Rate):</strong><br/>
      • <strong>Daily / Weekly Pace:</strong> To make <strong>${fmtMoney(monthlyGoal)}</strong> in 20 trading days, you need <strong>${fmtMoney(monthlyGoal / 20)}/day</strong> (<strong>${fmtMoney(monthlyGoal / 4)}/week</strong>).<br/>
      • <strong>Edge Per Trade:</strong> Every <strong>$1</strong> risked makes <strong>${fmtMoney(evPerDollarRisk)}</strong> on average. With your current <strong>${fmtMoney(dollarRisk)}</strong> risk, a win pays <strong>${fmtMoney(dollarRisk * mRr)}</strong> and your average trade makes <strong>${fmtMoney(evPerTrade)}</strong>.<br/>
      • <strong>1:1.5 vs 1:2 Comparison (20 trades/mo @ ${pct.toFixed(1)}% risk):</strong> At <strong>1:1.5 R:R</strong> (40.0% breakeven), you need ~<strong>${fmtCardMoney(cap15)}</strong> capital. At <strong>1:2 R:R</strong> (33.3% breakeven), you need ~<strong>${fmtCardMoney(cap20)}</strong> capital—because 1:2 pays 33% more per win!
    `;
  }
}

const cmpStart = document.getElementById('cmp-start');
const cmpTarget = document.getElementById('cmp-target');
const cmpRate = document.getElementById('cmp-rate');

[cmpStart, cmpTarget, cmpRate].forEach((el) => {
  el.addEventListener('input', renderCompounding);
});

function renderCompounding() {
  const start = Math.max(1, parseFloat(cmpStart.value) || 1);
  const target = Math.max(start + 1, parseFloat(cmpTarget.value) || 1000000);
  const rate = Math.max(0, parseFloat(cmpRate.value) || 0) / 100;
  const netWorth = getCurrentNetWorth();

  const targetShort = fmtCardMoney(target);
  document.getElementById('cmp-card-title').textContent = `Weekly Road to ${targetShort}`;
  document.getElementById('cmp-table-title').textContent = `Weekly Roadmap to ${targetShort}`;
  document.getElementById('cmp-req-rate').textContent = `Every week until ${targetShort}`;
  document.getElementById('cmp-time-label').textContent = `Time to Reach ${targetShort}`;

  const timeEl = document.getElementById('cmp-time');
  const sumEl = document.getElementById('cmp-summary');
  const tbody = document.getElementById('cmp-tbody');

  let bal = start;
  let week = 0;
  const MAX_WEEKS = 520;
  const rows = [];

  while (bal < target && week < MAX_WEEKS && rate > 0) {
    week++;
    const gain = bal * rate;
    bal = bal + gain;
    const reached = netWorth >= bal;
    const isGoal = bal >= target;
    rows.push(`
      <tr>
        <td><strong>Week ${week}</strong>${isGoal ? ' 🎯' : ''}</td>
        <td class="pos">+${fmtCardMoney(gain)}</td>
        <td><strong>${fmtCardMoney(bal)}</strong></td>
        <td><span class="${reached ? 'pos' : 'muted'}">${reached ? '✓ On Track' : isGoal ? `${targetShort} Goal!` : 'Target'}</span></td>
      </tr>
    `);
  }

  if (bal >= target) {
    const yrs = (week / 52).toFixed(1);
    timeEl.textContent = `Week ${week} (${yrs} yrs)`;
    sumEl.textContent = `Pure compounding from ${fmtMoney(start)} to ${targetShort} at ${(rate * 100).toFixed(1)}%/wk.`;
  } else {
    timeEl.textContent = '> 10 yrs';
    sumEl.textContent = `Increase weekly % or starting balance to reach ${targetShort} within 10 years.`;
  }

  if (rows.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" class="muted">Enter a positive weekly growth % to build your roadmap.</td></tr>';
    return;
  }

  tbody.innerHTML = rows.join('');
}

// ==========================================
// INCOME, TRADING JOURNAL, DAILY LIFE & CONTENT
// ==========================================
document.getElementById('income-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const date = document.getElementById('inc-date').value;
  const source = document.getElementById('inc-source').value;
  const amount = parseFloat(document.getElementById('inc-amount').value);
  const note = document.getElementById('inc-note').value.trim();
  if (!date || Number.isNaN(amount)) return;
  state.income.push({ id: crypto.randomUUID(), date, source, amount, note });
  saveState();
  e.target.reset();
  document.getElementById('inc-date').value = todayStr();
  renderAll();
});

document.getElementById('trade-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const date = document.getElementById('tr-date').value;
  const pair = document.getElementById('tr-pair').value.trim().toUpperCase();
  const dir = document.getElementById('tr-dir').value;
  const result = document.getElementById('tr-result').value;
  const pnl = parseFloat(document.getElementById('tr-pnl').value);
  const notes = document.getElementById('tr-notes').value.trim();
  if (!date || !pair || Number.isNaN(pnl)) return;
  state.trades.push({ id: crypto.randomUUID(), date, pair, dir, result, pnl, notes });
  saveState();
  e.target.reset();
  document.getElementById('tr-date').value = todayStr();
  renderAll();
});

document.getElementById('life-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const date = document.getElementById('life-date').value;
  const hours = parseFloat(document.getElementById('life-hours').value || '0');
  const area = document.getElementById('life-area').value;
  const rating = document.getElementById('life-rating').value;
  const summary = document.getElementById('life-summary').value.trim();
  if (!date || !summary) return;
  state.lifeLogs = state.lifeLogs || [];
  state.lifeLogs.push({ id: crypto.randomUUID(), date, hours, area, rating, summary });
  saveState();
  e.target.reset();
  document.getElementById('life-date').value = todayStr();
  document.getElementById('life-hours').value = '4';
  renderAll();
});

document.getElementById('content-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const date = document.getElementById('cnt-date').value;
  const platform = document.getElementById('cnt-platform').value;
  const title = document.getElementById('cnt-title').value.trim();
  const views = parseInt(document.getElementById('cnt-views').value || '0', 10);
  if (!date || !title) return;
  state.content.push({ id: crypto.randomUUID(), date, platform, title, views });
  saveState();
  e.target.reset();
  document.getElementById('cnt-date').value = todayStr();
  document.getElementById('cnt-views').value = '0';
  renderAll();
});

document.getElementById('followers-form').addEventListener('submit', (e) => {
  e.preventDefault();
  state.followers.yt = parseInt(document.getElementById('fol-yt').value || '0', 10);
  state.followers.ig = parseInt(document.getElementById('fol-ig').value || '0', 10);
  saveState();
  renderAll();
});

document.getElementById('habit-add-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = document.getElementById('new-habit-input');
  const text = input.value.trim();
  if (!text) return;
  state.habits.push({ id: crypto.randomUUID(), text });
  saveState();
  input.value = '';
  renderAll();
});

document.getElementById('export-btn').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `1m-journey-backup-${todayStr()}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

document.getElementById('import-input').addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      state = { ...structuredClone(DEFAULT_STATE), ...parsed };
      saveState();
      renderAll();
    } catch {
      alert('Invalid JSON backup file.');
    }
  };
  reader.readAsText(file);
  e.target.value = '';
});

document.getElementById('reset-btn').addEventListener('click', () => {
  if (!confirm('Clear all logged data?')) return;
  state = structuredClone(DEFAULT_STATE);
  saveState();
  renderAll();
});

function renderIncome() {
  const tbody = document.getElementById('income-tbody');
  const sorted = [...state.income].sort((a, b) => b.date.localeCompare(a.date));
  const total = sorted.reduce((s, x) => s + x.amount, 0);
  document.getElementById('inc-total-label').textContent = `Total: ${fmtMoney(total)}`;
  if (sorted.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="muted">No income entries yet.</td></tr>';
    return;
  }
  tbody.innerHTML = sorted
    .map(
      (item) => `
      <tr>
        <td>${escHtml(item.date)}</td>
        <td>${escHtml(item.source)}</td>
        <td>${escHtml(item.note || '—')}</td>
        <td class="${item.amount >= 0 ? 'pos' : 'neg'}">${fmtMoney(item.amount)}</td>
        <td><button class="del-btn" data-del-income="${item.id}" title="Delete">&times;</button></td>
      </tr>
    `
    )
    .join('');
  tbody.querySelectorAll('[data-del-income]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.income = state.income.filter((x) => x.id !== btn.dataset.delIncome);
      saveState();
      renderAll();
    });
  });
}

function renderTrading() {
  const total = state.trades.length;
  const wins = state.trades.filter((t) => t.result === 'Win').length;
  const winRate = total ? (wins / total) * 100 : 0;
  const netPnl = state.trades.reduce((s, t) => s + t.pnl, 0);
  const grossWin = state.trades.filter((t) => t.pnl > 0).reduce((s, t) => s + t.pnl, 0);
  const grossLoss = Math.abs(state.trades.filter((t) => t.pnl < 0).reduce((s, t) => s + t.pnl, 0));
  const pf = grossLoss > 0 ? grossWin / grossLoss : grossWin > 0 ? Infinity : 0;

  document.getElementById('tr-total').textContent = total;
  document.getElementById('tr-winrate').textContent = `${winRate.toFixed(1)}%`;
  const pnlEl = document.getElementById('tr-netpnl');
  pnlEl.textContent = fmtMoney(netPnl);
  pnlEl.className = `kpi-value ${netPnl >= 0 ? 'pos' : 'neg'}`;
  document.getElementById('tr-pf').textContent = pf === Infinity ? '∞' : pf.toFixed(2);

  const tbody = document.getElementById('trade-tbody');
  const sorted = [...state.trades].sort((a, b) => b.date.localeCompare(a.date));
  if (sorted.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="muted">No trades logged yet.</td></tr>';
    return;
  }
  tbody.innerHTML = sorted
    .map(
      (t) => `
      <tr>
        <td>${escHtml(t.date)}</td>
        <td><strong>${escHtml(t.pair)}</strong></td>
        <td>${escHtml(t.dir)}</td>
        <td>${escHtml(t.result)}</td>
        <td class="${t.pnl >= 0 ? 'pos' : 'neg'}">${fmtMoney(t.pnl)}</td>
        <td>${escHtml(t.notes || '—')}</td>
        <td><button class="del-btn" data-del-trade="${t.id}" title="Delete">&times;</button></td>
      </tr>
    `
    )
    .join('');
  tbody.querySelectorAll('[data-del-trade]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.trades = state.trades.filter((t) => t.id !== btn.dataset.delTrade);
      saveState();
      renderAll();
    });
  });
}

function renderContentAndHabits() {
  const today = todayStr();
  document.getElementById('habit-date-label').textContent = today;
  const doneSet = new Set(state.habitLogs[today] || []);

  const list = document.getElementById('habits-list');
  list.innerHTML = state.habits
    .map((h) => {
      const checked = doneSet.has(h.id);
      return `
        <div class="habit-row">
          <label class="habit-left ${checked ? 'done' : ''}">
            <input type="checkbox" data-habit-toggle="${h.id}" ${checked ? 'checked' : ''} />
            <span>${escHtml(h.text)}</span>
          </label>
          <button class="del-btn" data-del-habit="${h.id}" title="Remove">&times;</button>
        </div>
      `;
    })
    .join('');

  list.querySelectorAll('[data-habit-toggle]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const id = cb.dataset.habitToggle;
      const current = new Set(state.habitLogs[today] || []);
      if (cb.checked) current.add(id);
      else current.delete(id);
      state.habitLogs[today] = [...current];
      saveState();
      renderAll();
    });
  });

  list.querySelectorAll('[data-del-habit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.habits = state.habits.filter((h) => h.id !== btn.dataset.delHabit);
      saveState();
      renderAll();
    });
  });

  document.getElementById('fol-yt').value = state.followers.yt || 0;
  document.getElementById('fol-ig').value = state.followers.ig || 0;

  const lifeBody = document.getElementById('life-tbody');
  const lifeSorted = [...(state.lifeLogs || [])].sort((a, b) => b.date.localeCompare(a.date));
  document.getElementById('life-total-label').textContent = `${lifeSorted.length} day${lifeSorted.length === 1 ? '' : 's'} logged`;
  if (lifeSorted.length === 0) {
    lifeBody.innerHTML = '<tr><td colspan="6" class="muted">No daily logs yet. Record what you did today!</td></tr>';
  } else {
    lifeBody.innerHTML = lifeSorted
      .map(
        (l) => `
        <tr>
          <td>${escHtml(l.date)}</td>
          <td>${escHtml(l.area)}</td>
          <td>${l.hours}h</td>
          <td>${escHtml(l.rating)}/5</td>
          <td>${escHtml(l.summary)}</td>
          <td><button class="del-btn" data-del-life="${l.id}" title="Delete">&times;</button></td>
        </tr>
      `
      )
      .join('');
    lifeBody.querySelectorAll('[data-del-life]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.lifeLogs = state.lifeLogs.filter((l) => l.id !== btn.dataset.delLife);
        saveState();
        renderAll();
      });
    });
  }

  const tbody = document.getElementById('content-tbody');
  const sorted = [...state.content].sort((a, b) => b.date.localeCompare(a.date));
  document.getElementById('cnt-total-label').textContent = `${sorted.length} posts`;
  if (sorted.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="muted">No content logged yet.</td></tr>';
    return;
  }
  tbody.innerHTML = sorted
    .map(
      (c) => `
      <tr>
        <td>${escHtml(c.date)}</td>
        <td>${escHtml(c.platform)}</td>
        <td>${escHtml(c.title)}</td>
        <td>${Number(c.views).toLocaleString()}</td>
        <td><button class="del-btn" data-del-content="${c.id}" title="Delete">&times;</button></td>
      </tr>
    `
    )
    .join('');
  tbody.querySelectorAll('[data-del-content]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.content = state.content.filter((c) => c.id !== btn.dataset.delContent);
      saveState();
      renderAll();
    });
  });
}

function renderAll() {
  renderSidebarProgress();
  renderRiskCalculator();
  renderCompounding();
  renderSessionAndGraph();
  renderRoadmap();
  renderIncome();
  renderTrading();
  renderContentAndHabits();
}

renderAll();
switchTab('session');
