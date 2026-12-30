// 主应用控制器：4 大底栏页面 + 沉浸式跟练播放器 + 28 天打卡曲线 + 本地持久化

import {
  PLAN_META,
  WORKOUT_STEPS,
  FOUR_WEEK_ROADMAP,
  RED_FLAGS,
  REFERENCE_VIDEOS,
  computeStepSeconds,
  formatSeconds,
} from './protocol.js';
import {
  loadState,
  saveState,
  getCurrentDayIndex,
  getCurrentWeek,
  getDateForDayIndex,
  countCompletedRounds,
  exportStateJSON,
  importStateJSON,
  exportMeasurementsCSV,
} from './storage.js';
import { audioManager } from './audio.js';
import { RehabWorkoutEngine } from './timer.js';

let state = loadState();
let activeTab = 'today';
let activeEngine = null;
let currentWorkoutSlot = 'am';

const $main = document.getElementById('main-view');
const $headerKicker = document.getElementById('header-kicker');
const $headerTitle = document.getElementById('header-title');
const $overlay = document.getElementById('workout-overlay');
const $modal = document.getElementById('modal-root');
const $toast = document.getElementById('toast');

function showToast(msg) {
  $toast.textContent = msg;
  $toast.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => $toast.classList.add('hidden'), 2400);
}

function persist() {
  saveState(state);
  audioManager.configure(state.settings);
}

function getDayAndWeek() {
  const day = getCurrentDayIndex(state.startDate);
  const week = getCurrentWeek(day);
  return { day, week };
}

function getActiveWorkoutSteps() {
  const isCompact = state.settings.paceMode === 'compact';
  return WORKOUT_STEPS.filter((s) => {
    if (s.id === '1A' && state.settings.skip1AWhenSwollen) return false;
    if (s.id === '2B' && !state.settings.include2B) return false;
    if (s.id === '5B' && !state.settings.include5B) return false;
    return true;
  }).map((s) => {
    const sets = s.id === '4A' ? (state.settings.sets4A || 10) : s.sets;
    const phases = s.phases.map((p) => ({
      ...p,
      duration: isCompact && p.compactDuration ? p.compactDuration : p.duration,
    }));
    let setsLabel = s.setsLabel;
    if (s.id === '2A') setsLabel = `5 组 × 50 秒静止 / 歇 ${phases[1].duration} 秒`;
    if (s.id === '3A') setsLabel = `12 次 × 绷紧 6 秒 / 放松 ${phases[1].duration} 秒`;
    if (s.id === '3B') setsLabel = `12 次 × 对抗 6 秒 / 放松 ${phases[1].duration} 秒`;
    if (s.id === '4A') setsLabel = `${sets} 组 × 补压15s→自扛7s→慢放5s / 歇${phases[3].duration}s`;
    if (s.id === '4B') setsLabel = `15 次 × 抠紧 ${phases[0].duration} 秒 / 放松 ${phases[1].duration} 秒`;
    if (s.id === '5A') setsLabel = `5 次 × 绷直 5 秒 / 歇 ${phases[1].duration} 秒`;
    return { ...s, sets, phases, setsLabel };
  });
}

function computeTotalMinutes(steps) {
  const totalSec = steps.reduce((acc, s) => acc + computeStepSeconds(s), 0);
  return Math.round(totalSec / 60);
}

function renderHeader() {
  const { day, week } = getDayAndWeek();
  $headerKicker.textContent = `第 ${week} 周 · 第 ${day} / ${PLAN_META.totalDays} 天`;
  const titles = {
    today: '今日康复跟练',
    tracker: '28 天打卡与曲线',
    plan: '四周方案与图解',
    settings: '安全守则与设置',
  };
  $headerTitle.textContent = titles[activeTab] || '中指康复';
}

function render() {
  renderHeader();
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === activeTab);
  });

  if (activeTab === 'today') renderTodayView();
  else if (activeTab === 'tracker') renderTrackerView();
  else if (activeTab === 'plan') renderPlanView();
  else if (activeTab === 'settings') renderSettingsView();
}

/* =========================================================
   TAB 1: 今日跟练
========================================================= */
function renderTodayView() {
  const { day, week } = getDayAndWeek();
  const todayRec = state.checkins[String(day)] || { am: false, pm: false };
  const completedRounds = countCompletedRounds(state.checkins);
  const steps = getActiveWorkoutSteps();
  const totalMin = computeTotalMinutes(steps);
  const weekInfo = FOUR_WEEK_ROADMAP[week - 1];
  const isMeasureDay = day % 3 === 0 || day === 1 || day === 14 || day === 28;
  const isPreExamTaper = day >= 26;

  const nextSlotLabel = !todayRec.am ? '开始早间第 1 轮' : !todayRec.pm ? '开始晚间第 2 轮' : '加练一轮（今日早晚已完成）';

  $main.innerHTML = `
    <section class="card hero-card">
      <div class="hero-top">
        <span class="hero-badge">第 ${week} 周 · ${weekInfo.title}</span>
        <span class="hero-badge">总进度 ${completedRounds}/${PLAN_META.totalRoundsGoal} 轮</span>
      </div>
      <div class="hero-progress-num">约 ${totalMin} 分钟 · ${steps.length} 步</div>
      <p class="hero-desc">${weekInfo.focus}</p>

      <div class="hero-slots">
        <button class="slot-pill ${todayRec.am ? 'done' : ''}" data-toggle-slot="am" type="button">
          <span>☀️ 早间 1 轮</span>
          <span>${todayRec.am ? '已完成 ✓' : '未打卡'}</span>
        </button>
        <button class="slot-pill ${todayRec.pm ? 'done' : ''}" data-toggle-slot="pm" type="button">
          <span>🌙 晚间 1 轮</span>
          <span>${todayRec.pm ? '已完成 ✓' : '未打卡'}</span>
        </button>
      </div>

      <div class="hero-cta-row">
        <button id="btn-start-workout" class="btn-primary-hero" type="button">
          ▶ ${nextSlotLabel}
        </button>
      </div>
    </section>

    ${!state.preChecks.xrayConfirmed ? `
      <div class="notice-banner amber">
        <span>🦴</span>
        <div style="flex:1">
          <strong>安全前提提醒：</strong>全面上量及第 3 周大握力前，请就近拍最新<strong>左手中指正侧位 X 光片</strong>确认骨性愈合。
          <div style="margin-top:6px">
            <button id="btn-confirm-xray" class="btn-secondary" style="height:32px;font-size:12px;background:#FFF;" type="button">我已拍片确认愈合 ✓</button>
          </div>
        </div>
      </div>
    ` : ''}

    ${isPreExamTaper ? `
      <div class="notice-banner coral">
        <span>🎖️</span>
        <div><strong>体检前 3 天减量期：</strong>建议关闭 2B 软绷带并降低 4B 抓握负荷，保住外观消肿、伸直利落！</div>
      </div>
    ` : ''}

    ${isMeasureDay ? `
      <div class="notice-banner teal">
        <span>📏</span>
        <div style="flex:1">
          <strong>今天（第 ${day} 天）是毫米数测量节点：</strong>晚间消肿后记得测一次全力满拳「中指指尖距远端掌横纹」毫米数。
          <div style="margin-top:6px">
            <button id="btn-goto-measure" class="btn-secondary" style="height:32px;font-size:12px;background:#FFF;" type="button">去记录毫米数 →</button>
          </div>
        </div>
      </div>
    ` : ''}

    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">本轮选配开关</h2>
          <p class="card-sub">根据今天手指状态灵活微调（无需重排）</p>
        </div>
      </div>

      <div class="toggle-row">
        <div class="toggle-info">
          <div class="toggle-label">今天手指红肿发烫（跳过 1A 温水热敷）</div>
          <div class="toggle-desc">红肿发烫时严禁热敷，开启后自动从 1B 向心推抚开始</div>
        </div>
        <button class="switch ${state.settings.skip1AWhenSwollen ? 'on' : ''}" data-setting="skip1AWhenSwollen" type="button" aria-label="跳过1A热敷"></button>
      </div>

      <div class="toggle-row">
        <div class="toggle-info">
          <div class="toggle-label">加入 2B 软绷带安全兜弯（+9 分钟）</div>
          <div class="toggle-desc">每日选 1–2 轮加入；全程露指甲，每 3 分钟提示检查血色</div>
        </div>
        <button class="switch ${state.settings.include2B ? 'on' : ''}" data-setting="include2B" type="button" aria-label="加入2B软绷带"></button>
      </div>

      <div class="toggle-row">
        <div class="toggle-info">
          <div class="toggle-label">加入 5B 抬高手腕冰敷（+10 分钟）</div>
          <div class="toggle-desc">练后发胀/发红/发烫时按需开启，隔薄毛巾冰敷</div>
        </div>
        <button class="switch ${state.settings.include5B ? 'on' : ''}" data-setting="include5B" type="button" aria-label="加入5B冰敷"></button>
      </div>
    </section>

    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">本轮跟练动作清单（五步循环）</h2>
          <p class="card-sub">点任意一步可直接从该步摆好姿势开始</p>
        </div>
        <span style="font-size:12px;font-weight:700;color:var(--teal);">${totalMin} 分钟</span>
      </div>

      <div class="step-preview-list">
        ${steps.map((s, idx) => `
          <button class="step-preview-item" data-start-idx="${idx}" type="button">
            <div class="step-code ${s.optional ? 'optional' : ''}">${s.id}</div>
            <div class="step-preview-body">
              <div class="step-preview-name">${s.name}</div>
              <div class="step-preview-meta">${s.setsLabel}</div>
            </div>
            <div class="step-preview-dur">${Math.ceil(computeStepSeconds(s) / 60)}分</div>
          </button>
        `).join('')}
      </div>
    </section>
  `;

  document.getElementById('btn-start-workout').addEventListener('click', () => {
    const slot = !todayRec.am ? 'am' : 'pm';
    startWorkout(0, slot);
  });

  $main.querySelectorAll('[data-toggle-slot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const slot = btn.dataset.toggleSlot;
      toggleCheckin(day, slot);
      render();
    });
  });

  $main.querySelectorAll('[data-setting]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.setting;
      state.settings[key] = !state.settings[key];
      persist();
      render();
    });
  });

  $main.querySelectorAll('[data-start-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.startIdx);
      const slot = !todayRec.am ? 'am' : 'pm';
      startWorkout(idx, slot);
    });
  });

  const btnXray = document.getElementById('btn-confirm-xray');
  if (btnXray) {
    btnXray.addEventListener('click', () => {
      state.preChecks.xrayConfirmed = true;
      persist();
      showToast('已标记完成 X 光片骨性愈合确认');
      render();
    });
  }

  const btnMeasure = document.getElementById('btn-goto-measure');
  if (btnMeasure) {
    btnMeasure.addEventListener('click', () => {
      activeTab = 'tracker';
      render();
    });
  }
}

/* =========================================================
   TAB 2: 28 天打卡与指尖距离趋势曲线
========================================================= */
function toggleCheckin(dayIndex, slot) {
  const key = String(dayIndex);
  if (!state.checkins[key]) {
    state.checkins[key] = { am: false, pm: false, pain: null };
  }
  state.checkins[key][slot] = !state.checkins[key][slot];
  persist();
  const label = slot === 'am' ? '早间' : '晚间';
  showToast(`第 ${dayIndex} 天${label}${state.checkins[key][slot] ? '已打卡 ✓' : '已取消'}`);
}

function buildTrendChartSVG(measurements) {
  if (!measurements || measurements.length === 0) {
    return `<div style="padding:24px 12px;text-align:center;font-size:13px;color:var(--ink-3);">
      还没有毫米数记录，今晚消肿后测一次全力满拳时「中指指尖距远端掌横纹」毫米数并录入，这里会自动绘制恢复趋势曲线（越低越接近满拳 0mm）。
    </div>`;
  }

  const sorted = [...measurements].sort((a, b) => a.dayIndex - b.dayIndex);
  const W = 340;
  const H = 175;
  const padL = 34;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;

  const maxVal = Math.max(25, ...sorted.map((m) => m.mm)) + 3;
  const minVal = 0;

  const xForDay = (d) => padL + ((d - 1) / 27) * chartW;
  const yForMm = (mm) => padT + (1 - (mm - minVal) / (maxVal - minVal)) * chartH;

  const baseline = sorted[0].mm;
  const target14 = Math.max(0, baseline - 6);

  const pts = sorted.map((m) => `${xForDay(m.dayIndex).toFixed(1)},${yForMm(m.mm).toFixed(1)}`).join(' ');
  const areaPts = sorted.length > 1
    ? `${xForDay(sorted[0].dayIndex).toFixed(1)},${(padT + chartH).toFixed(1)} ${pts} ${xForDay(sorted[sorted.length - 1].dayIndex).toFixed(1)},${(padT + chartH).toFixed(1)}`
    : '';

  const gridYs = [0, Math.round(maxVal / 2), Math.round(maxVal)];

  return `
    <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;">
      <defs>
        <linearGradient id="mmAreaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0F766E" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="#0F766E" stop-opacity="0.01"/>
        </linearGradient>
      </defs>

      ${gridYs.map((v) => `
        <line x1="${padL}" y1="${yForMm(v)}" x2="${W - padR}" y2="${yForMm(v)}" stroke="#E2E8F0" stroke-width="1"/>
        <text x="${padL - 6}" y="${yForMm(v) + 4}" text-anchor="end" font-size="10" fill="#64748B">${v}</text>
      `).join('')}

      <!-- 14 天参考线 -->
      <line x1="${xForDay(14)}" y1="${padT}" x2="${xForDay(14)}" y2="${padT + chartH}" stroke="#D97706" stroke-width="1" stroke-dasharray="3 3"/>
      <text x="${xForDay(14)}" y="${padT - 5}" text-anchor="middle" font-size="9.5" fill="#B45309" font-weight="700">14天检验</text>

      <!-- 目标改善参考虚线 -->
      <line x1="${padL}" y1="${yForMm(target14)}" x2="${W - padR}" y2="${yForMm(target14)}" stroke="#14B8A6" stroke-width="1" stroke-dasharray="4 3"/>

      ${areaPts ? `<polygon points="${areaPts}" fill="url(#mmAreaGrad)"/>` : ''}
      ${sorted.length > 1 ? `<polyline points="${pts}" fill="none" stroke="#0F766E" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` : ''}

      ${sorted.map((m) => `
        <circle cx="${xForDay(m.dayIndex)}" cy="${yForMm(m.mm)}" r="4.5" fill="#FFFFFF" stroke="#0F766E" stroke-width="2.5"/>
        <text x="${xForDay(m.dayIndex)}" y="${yForMm(m.mm) - 8}" text-anchor="middle" font-size="10" font-weight="700" fill="#0F172A">${m.mm}mm</text>
      `).join('')}

      ${[1, 7, 14, 21, 28].map((d) => `
        <text x="${xForDay(d)}" y="${H - 8}" text-anchor="middle" font-size="10" fill="#64748B">D${d}</text>
      `).join('')}
    </svg>
  `;
}

function renderTrackerView() {
  const { day } = getDayAndWeek();
  const completedRounds = countCompletedRounds(state.checkins);
  const sortedMm = [...state.measurements].sort((a, b) => a.dayIndex - b.dayIndex);
  const latestMm = sortedMm.length ? sortedMm[sortedMm.length - 1].mm : null;
  const firstMm = sortedMm.length ? sortedMm[0].mm : null;
  const gainMm = latestMm !== null && firstMm !== null ? Number((firstMm - latestMm).toFixed(1)) : null;
  const hasDay14Entry = sortedMm.some((m) => m.dayIndex >= 14) && sortedMm.length >= 2;

  let milestoneBannerHTML = '';
  if (hasDay14Entry && gainMm !== null) {
    if (gainMm >= PLAN_META.targetDay14GainMm) {
      milestoneBannerHTML = `
        <div class="notice-banner teal">
          <span>🎉</span>
          <div><strong>14 天硬检验达标：</strong>指尖距远端掌横纹已缩小 <strong>${gainMm} mm</strong>（目标 5–8mm），继续稳步推进力量整合！</div>
        </div>
      `;
    } else if (gainMm < 2) {
      milestoneBannerHTML = `
        <div class="notice-banner coral">
          <span>🩺</span>
          <div><strong>14 天节点提醒：</strong>当前较基线改善不足 2mm（${gainMm} mm）。若已规范练满 14 天，建议按方案挂三甲/积水潭康复科评估超声波 + 定制静态渐进支具。</div>
        </div>
      `;
    }
  }

  let weekBlocksHTML = '';
  for (let w = 0; w < 4; w++) {
    const startD = w * 7 + 1;
    const endD = startD + 6;
    let cells = '';
    for (let d = startD; d <= endD; d++) {
      const rec = state.checkins[String(d)] || { am: false, pm: false };
      const isToday = d === day;
      const isMilestone = d === 14 || d === 28;
      cells += `
        <div class="day-cell ${isToday ? 'today' : ''} ${isMilestone ? 'milestone' : ''}">
          <span class="day-num">D${d}</span>
          <div class="day-slots">
            <button class="mini-slot ${rec.am ? 'done' : ''}" data-day="${d}" data-slot="am" type="button">早</button>
            <button class="mini-slot ${rec.pm ? 'done' : ''}" data-day="${d}" data-slot="pm" type="button">晚</button>
          </div>
        </div>
      `;
    }
    weekBlocksHTML += `
      <div class="checkin-week-block">
        <div class="checkin-week-title">
          <span>第 ${w + 1} 周（第 ${startD}–${endD} 天）</span>
          <span>${getDateForDayIndex(state.startDate, startD)} – ${getDateForDayIndex(state.startDate, endD)}</span>
        </div>
        <div class="day-grid">${cells}</div>
      </div>
    `;
  }

  $main.innerHTML = `
    <section class="kpi-grid">
      <div class="kpi-box">
        <div class="kpi-val">${completedRounds}<span style="font-size:13px;color:var(--ink-3)">/56</span></div>
        <div class="kpi-lbl">已完成轮次</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-val">${latestMm !== null ? `${latestMm}mm` : '--'}</div>
        <div class="kpi-lbl">最新指尖距掌纹</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-val" style="color:${gainMm !== null && gainMm > 0 ? 'var(--green)' : 'var(--teal)'}">${gainMm !== null ? (gainMm >= 0 ? `-${gainMm}mm` : `+${Math.abs(gainMm)}mm`) : '--'}</div>
        <div class="kpi-lbl">较基线改善</div>
      </div>
    </section>

    ${milestoneBannerHTML}

    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">指尖距远端掌横纹（mm）趋势</h2>
          <p class="card-sub">每 3 天晚间消肿后测量；14 天目标缩小 5–8mm</p>
        </div>
      </div>

      <form id="mm-form" class="mm-form">
        <select id="mm-day" class="input-box" aria-label="选择第几天">
          ${Array.from({ length: 28 }, (_, i) => i + 1).map((d) => `<option value="${d}" ${d === day ? 'selected' : ''}>第${d}天</option>`).join('')}
        </select>
        <input id="mm-val" class="input-box" type="number" inputmode="decimal" step="0.5" min="0" max="100" placeholder="输入毫米数(如 18)" required />
        <button class="btn-primary" style="height:44px;font-size:14px;" type="submit">记录</button>
      </form>

      <div class="chart-container">
        ${buildTrendChartSVG(state.measurements)}
      </div>

      ${sortedMm.length > 0 ? `
        <div class="mm-history-list">
          ${[...sortedMm].reverse().map((m) => `
            <div class="mm-row">
              <div>
                <strong>第 ${m.dayIndex} 天</strong>
                <span style="color:var(--ink-3);font-size:12px;margin-left:6px;">${m.date || ''}</span>
              </div>
              <div style="display:flex;align-items:center;gap:10px;">
                <strong style="color:var(--teal);">${m.mm} mm</strong>
                <button data-del-mm="${m.id}" style="color:var(--ink-3);font-size:12px;" type="button">删除</button>
              </div>
            </div>
          `).join('')}
        </div>
      ` : ''}
    </section>

    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">28 天早/晚 56 轮打卡矩阵</h2>
          <p class="card-sub">轻点任意一天的「早 / 晚」即可手动打卡或补卡</p>
        </div>
      </div>
      ${weekBlocksHTML}
    </section>
  `;

  $main.querySelectorAll('.mini-slot').forEach((btn) => {
    btn.addEventListener('click', () => {
      toggleCheckin(Number(btn.dataset.day), btn.dataset.slot);
      render();
    });
  });

  document.getElementById('mm-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const d = Number(document.getElementById('mm-day').value);
    const val = parseFloat(document.getElementById('mm-val').value);
    if (Number.isNaN(val) || val < 0) return;

    // 同一天覆盖更新
    state.measurements = state.measurements.filter((m) => m.dayIndex !== d);
    state.measurements.push({
      id: `${Date.now()}`,
      dayIndex: d,
      date: getDateForDayIndex(state.startDate, d),
      mm: val,
      note: '',
    });
    persist();
    showToast(`已记录第 ${d} 天：${val} mm`);
    render();
  });

  $main.querySelectorAll('[data-del-mm]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.delMm;
      state.measurements = state.measurements.filter((m) => m.id !== id);
      persist();
      render();
    });
  });
}

/* =========================================================
   TAB 3: 四周方案与动作图解
========================================================= */
function renderPlanView() {
  const { day, week } = getDayAndWeek();
  const isCompact = state.settings.paceMode === 'compact';
  const todayRec = state.checkins[String(day)] || { am: false, pm: false };

  const planSteps = WORKOUT_STEPS.map((s) => {
    const sets = s.id === '4A' ? (state.settings.sets4A || 10) : s.sets;
    const phases = s.phases.map((p) => ({
      ...p,
      duration: isCompact && p.compactDuration ? p.compactDuration : p.duration,
    }));
    let setsLabel = s.setsLabel;
    if (s.id === '2A') setsLabel = `5 组 × 50 秒静止 / 歇 ${phases[1].duration} 秒`;
    if (s.id === '3A') setsLabel = `12 次 × 绷紧 6 秒 / 放松 ${phases[1].duration} 秒`;
    if (s.id === '3B') setsLabel = `12 次 × 对抗 6 秒 / 放松 ${phases[1].duration} 秒`;
    if (s.id === '4A') setsLabel = `${sets} 组 × 补压15s→自扛7s→慢放5s / 歇${phases[3].duration}s`;
    if (s.id === '4B') setsLabel = `15 次 × 抠紧 ${phases[0].duration} 秒 / 放松 ${phases[1].duration} 秒`;
    if (s.id === '5A') setsLabel = `5 次 × 绷直 5 秒 / 歇 ${phases[1].duration} 秒`;
    return { ...s, setsLabel };
  });

  $main.innerHTML = `
    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">开练前必查项</h2>
          <p class="card-sub">安全底线与体检冲刺细节</p>
        </div>
      </div>
      <div class="toggle-row">
        <div class="toggle-info">
          <div class="toggle-label">最新正侧位 X 光片已确认骨性愈合</div>
          <div class="toggle-desc">全面上量与第 3 周大握力前务必核验</div>
        </div>
        <button class="switch ${state.preChecks.xrayConfirmed ? 'on' : ''}" data-pre="xrayConfirmed" type="button"></button>
      </div>
      <div class="toggle-row">
        <div class="toggle-info">
          <div class="toggle-label">左手中指指甲已提前修短</div>
          <div class="toggle-desc">避免全力满拳或放置—保持时指甲硌痛掌心</div>
        </div>
        <button class="switch ${state.preChecks.nailsTrimmed ? 'on' : ''}" data-pre="nailsTrimmed" type="button"></button>
      </div>
    </section>

    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">四周冲刺进阶路线</h2>
          <p class="card-sub">当前高亮为第 ${week} 周</p>
        </div>
      </div>
      ${FOUR_WEEK_ROADMAP.map((w) => `
        <div class="week-card ${w.week === week ? 'current' : ''}">
          <div class="week-card-head">
            <strong>第 ${w.week} 周 · ${w.title}（${w.days}）</strong>
            <span class="week-pill">${w.week === week ? '当前周' : w.badge}</span>
          </div>
          <ul class="player-tips-list">
            ${w.bullets.map((b) => `<li>${b}</li>`).join('')}
          </ul>
        </div>
      `).join('')}
    </section>

    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">动作标准手势图解库</h2>
          <p class="card-sub">左手为康复侧，右手为辅助侧（点图可放大）</p>
        </div>
      </div>
      ${planSteps.map((s) => `
        <article class="ref-step-card">
          <img class="ref-step-img" src="${s.image}" alt="${s.name}" data-zoom-img="${s.image}" data-zoom-cap="${s.name}：${s.imageCaption}" loading="lazy" />
          <div class="ref-step-body">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
              <strong style="font-size:15px;">${s.id} · ${s.name}</strong>
              <span style="font-size:11px;font-weight:700;color:var(--teal);background:var(--teal-bg);padding:3px 8px;border-radius:999px;">${s.badge}</span>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
              <span style="font-size:12px;color:var(--ink-3);">${s.setsLabel}</span>
              <button class="btn-secondary" style="height:30px;padding:0 10px;font-size:12px;color:var(--teal);border-color:#99F6E4;background:var(--teal-bg);" data-practice-id="${s.id}" type="button">▶ 练这步</button>
            </div>
            <ul class="player-tips-list">
              ${s.tips.map((t) => `<li>${t}</li>`).join('')}
            </ul>
          </div>
        </article>
      `).join('')}
    </section>

    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">真人治疗师视频关键片段</h2>
          <p class="card-sub">外部 YouTube 参考（按时间戳直达动作示范）</p>
        </div>
      </div>
      ${REFERENCE_VIDEOS.map((v) => `
        <a class="video-link-card" href="${v.url}" target="_blank" rel="noopener noreferrer">
          <div>
            <div style="font-size:14px;font-weight:700;color:var(--ink);">${v.title}</div>
            <div style="font-size:12px;color:var(--ink-3);margin-top:2px;">${v.channel} · ${v.timestamps}</div>
          </div>
          <span style="color:var(--teal);font-weight:800;font-size:13px;">打开 ↗</span>
        </a>
      `).join('')}
    </section>
  `;

  $main.querySelectorAll('[data-pre]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.pre;
      state.preChecks[k] = !state.preChecks[k];
      persist();
      render();
    });
  });

  $main.querySelectorAll('[data-zoom-img]').forEach((img) => {
    img.addEventListener('click', () => {
      openZoomModal(img.dataset.zoomImg, img.dataset.zoomCap);
    });
  });

  $main.querySelectorAll('[data-practice-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.practiceId;
      // 若点击的是选做步（2B / 5B）或被跳过的 1A，自动临时确保包含在本次训练队列中
      if (targetId === '2B' && !state.settings.include2B) state.settings.include2B = true;
      if (targetId === '5B' && !state.settings.include5B) state.settings.include5B = true;
      if (targetId === '1A' && state.settings.skip1AWhenSwollen) state.settings.skip1AWhenSwollen = false;
      persist();
      const activeList = getActiveWorkoutSteps();
      const idx = Math.max(0, activeList.findIndex((x) => x.id === targetId));
      const slot = !todayRec.am ? 'am' : 'pm';
      startWorkout(idx, slot);
    });
  });
}

/* =========================================================
   TAB 4: 安全守则、设置与纯本地数据备份
========================================================= */
function renderSettingsView() {
  $main.innerHTML = `
    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">红旗止损与客观检验</h2>
          <p class="card-sub">强度铁律：牵伸痛感 3–4/10 分，发力 70%–80% 平稳不猛抖</p>
        </div>
      </div>
      ${RED_FLAGS.map((f) => `
        <div class="flag-item ${f.level}">
          <div class="flag-title">${f.title}</div>
          <div class="flag-detail">${f.detail}</div>
        </div>
      `).join('')}
    </section>

    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">跟练计时与语音设置</h2>
          <p class="card-sub">所有配置仅保存在你的手机本地</p>
        </div>
      </div>

      <div class="toggle-row">
        <div class="toggle-info">
          <div class="toggle-label">阶段切换提示音</div>
          <div class="toggle-desc">发力、保持、慢放、休息各有不同提示音</div>
        </div>
        <button class="switch ${state.settings.soundEnabled ? 'on' : ''}" data-s="soundEnabled" type="button"></button>
      </div>

      <div class="toggle-row">
        <div class="toggle-info">
          <div class="toggle-label">中文语音口令播报</div>
          <div class="toggle-desc">解放双眼，听口令完成「补压→自扛→慢放」</div>
        </div>
        <button class="switch ${state.settings.voiceEnabled ? 'on' : ''}" data-s="voiceEnabled" type="button"></button>
      </div>

      <div class="toggle-row">
        <div class="toggle-info">
          <div class="toggle-label">跟练期间屏幕常亮（防熄屏）</div>
          <div class="toggle-desc">支持 iOS 16.4+ Safari 自动保持亮屏</div>
        </div>
        <button class="switch ${state.settings.wakeLockEnabled ? 'on' : ''}" data-s="wakeLockEnabled" type="button"></button>
      </div>

      <div class="toggle-row">
        <div class="toggle-info">
          <div class="toggle-label">动作间歇节奏</div>
          <div class="toggle-desc">稳健康复（3A/3B/4B 放松 8 秒，充分伸直防乏力）</div>
        </div>
        <select id="sel-pace" class="input-box" style="width:128px;height:36px;font-size:13px;">
          <option value="steady" ${state.settings.paceMode !== 'compact' ? 'selected' : ''}>稳健康复(推荐)</option>
          <option value="compact" ${state.settings.paceMode === 'compact' ? 'selected' : ''}>原版紧凑(4秒)</option>
        </select>
      </div>

      <div class="toggle-row">
        <div class="toggle-info">
          <div class="toggle-label">4A 放置—保持组数</div>
          <div class="toggle-desc">方案范围 10–12 组</div>
        </div>
        <select id="sel-sets4a" class="input-box" style="width:92px;height:36px;">
          <option value="10" ${state.settings.sets4A === 10 ? 'selected' : ''}>10 组</option>
          <option value="11" ${state.settings.sets4A === 11 ? 'selected' : ''}>11 组</option>
          <option value="12" ${state.settings.sets4A === 12 ? 'selected' : ''}>12 组</option>
        </select>
      </div>

      <div class="toggle-row">
        <div class="toggle-info">
          <div class="toggle-label">28 天冲刺起始日期</div>
          <div class="toggle-desc">用于自动计算当前第几天与第几周</div>
        </div>
        <input id="inp-start-date" class="input-box" type="date" value="${state.startDate}" style="width:148px;height:36px;" />
      </div>
    </section>

    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">iPhone 桌面安装与本地数据备份</h2>
          <p class="card-sub">数据 100% 存手机本地，不上传任何服务器</p>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:8px;">
        <button id="btn-ios-guide" class="btn-secondary" type="button">📱 如何添加到 iPhone 桌面（免装签）</button>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <button id="btn-export-json" class="btn-secondary" type="button">导出本地备份 JSON</button>
          <button id="btn-import-json" class="btn-secondary" type="button">恢复备份 JSON</button>
        </div>
        <button id="btn-export-csv" class="btn-secondary" type="button">导出毫米数记录（CSV）</button>
        <input id="file-import" type="file" accept=".json,application/json" class="hidden" />
      </div>
    </section>
  `;

  $main.querySelectorAll('[data-s]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.s;
      state.settings[k] = !state.settings[k];
      persist();
      render();
    });
  });

  document.getElementById('sel-pace').addEventListener('change', (e) => {
    state.settings.paceMode = e.target.value;
    persist();
    showToast(e.target.value === 'steady' ? '已切换为稳健康复节奏（充分放松）' : '已切换为原版紧凑节奏');
  });

  document.getElementById('sel-sets4a').addEventListener('change', (e) => {
    state.settings.sets4A = Number(e.target.value);
    persist();
    showToast(`4A 已调整为 ${state.settings.sets4A} 组`);
  });

  document.getElementById('inp-start-date').addEventListener('change', (e) => {
    if (e.target.value) {
      state.startDate = e.target.value;
      persist();
      showToast('已更新起始日期');
      renderHeader();
    }
  });

  document.getElementById('btn-ios-guide').addEventListener('click', openIOSInstallModal);

  document.getElementById('btn-export-json').addEventListener('click', () => {
    downloadTextFile(exportStateJSON(state), `finger-rehab-backup-${state.startDate}.json`, 'application/json');
    showToast('已导出本地备份文件');
  });

  document.getElementById('btn-export-csv').addEventListener('click', () => {
    downloadTextFile(exportMeasurementsCSV(state), `finger-rehab-rom-mm.csv`, 'text/csv;charset=utf-8');
    showToast('已导出毫米数 CSV');
  });

  const $file = document.getElementById('file-import');
  document.getElementById('btn-import-json').addEventListener('click', () => $file.click());
  $file.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      state = importStateJSON(text);
      showToast('备份已成功恢复 ✓');
      render();
    } catch (err) {
      showToast(`恢复失败：${err.message}`);
    }
  });
}

function downloadTextFile(content, filename, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* =========================================================
   全屏沉浸式跟练播放器
========================================================= */
function startWorkout(startStepIndex = 0, slot = 'am') {
  audioManager.configure(state.settings);
  audioManager.unlock(); // 同步解锁 iOS Safari 音频

  currentWorkoutSlot = slot;
  const steps = getActiveWorkoutSteps();
  if (steps.length === 0) {
    showToast('当前没有启用的步骤');
    return;
  }

  if (activeEngine) {
    activeEngine.stop();
  }

  activeEngine = new RehabWorkoutEngine(
    steps,
    (snap) => renderPlayer(snap),
    (summary) => onWorkoutComplete(summary)
  );

  if (startStepIndex > 0) {
    activeEngine.jumpToStep(startStepIndex);
  }

  $overlay.dataset.stepId = '';
  $overlay.dataset.phaseIdx = '';
  $overlay.dataset.status = '';
  $overlay.classList.remove('hidden');
  // 停在「待开始」状态，不抢跑，等用户摆好手势后再手动点击开始
  renderPlayer(activeEngine.getSnapshot());
}

function closeWorkout() {
  if (activeEngine) {
    activeEngine.stop();
    activeEngine = null;
  }
  $overlay.dataset.stepId = '';
  $overlay.dataset.phaseIdx = '';
  $overlay.dataset.status = '';
  $overlay.classList.add('hidden');
  render();
}

function renderPlayer(snap) {
  const { step, phase } = snap;
  if (!step || !phase) return;

  const { week } = getDayAndWeek();
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - snap.phaseProgress);

  const ringColorMap = {
    work: '#0F766E',
    hold: '#D97706',
    eccentric: '#4F46E5',
    rest: '#64748B',
    prep: '#0284C7',
    caution: '#E11D48',
  };
  const ringColor = ringColorMap[phase.type] || '#0F766E';
  const weekSpecificTip = step.weekTips ? step.weekTips[week] : null;

  // 若容器内尚未建立稳定骨架或切换了步骤，则整体刷新；否则仅更新高频倒计时 DOM，避免图片闪烁
  const needsFullRender = $overlay.dataset.stepId !== step.id || $overlay.dataset.phaseIdx !== String(snap.phaseIdx) || $overlay.dataset.status !== snap.status;

  if (!needsFullRender) {
    const $time = document.getElementById('pl-time');
    const $ring = document.getElementById('pl-ring-fg');
    const $set = document.getElementById('pl-set');
    const $prog = document.getElementById('pl-overall');
    if ($time) $time.textContent = formatSeconds(snap.phaseRemaining);
    if ($ring) $ring.style.strokeDashoffset = String(dashOffset);
    if ($set) $set.textContent = step.sets > 1 ? `第 ${snap.setIdx + 1}/${step.sets} 组` : `单组`;
    if ($prog) $prog.style.width = `${Math.round(snap.overallProgress * 100)}%`;
    return;
  }

  $overlay.dataset.stepId = step.id;
  $overlay.dataset.phaseIdx = String(snap.phaseIdx);
  $overlay.dataset.status = snap.status;

  const subphaseStripHTML = step.phases.length > 1 ? `
    <div class="subphase-strip" style="grid-template-columns: repeat(${step.phases.length}, 1fr);">
      ${step.phases.map((p, idx) => `
        <div class="subphase-pill ${idx === snap.phaseIdx ? `active ${p.type}` : ''}">
          ${p.label.slice(0, 6)} · ${p.duration}s
        </div>
      `).join('')}
    </div>
  ` : '';

  $overlay.innerHTML = `
    <div class="player-topbar">
      <button id="pl-exit" class="player-close-btn" type="button">✕ 结束</button>
      <button id="pl-step-picker" class="player-step-pill" type="button">
        ${step.id} · 步骤 ${snap.stepIdx + 1}/${snap.totalSteps} ▾
      </button>
      <button id="pl-sound-toggle" class="player-close-btn" type="button">
        ${state.settings.voiceEnabled ? '🔊 语音' : state.settings.soundEnabled ? '🔔 音效' : '🔇 静音'}
      </button>
    </div>

    <div class="player-progress-track">
      <div id="pl-overall" class="player-progress-fill" style="width:${Math.round(snap.overallProgress * 100)}%"></div>
    </div>

    <div class="player-body">
      ${step.safetyNote ? `<div class="player-safety-strip">${step.safetyNote}</div>` : ''}

      <div class="player-illust-card">
        <div class="player-illust-img-wrap" id="pl-zoom-trigger">
          <img class="player-illust-img" src="${step.image}" alt="${step.name}" />
          <span class="player-zoom-tag">点击放大</span>
        </div>
        <div class="player-illust-caption">${step.imageCaption}</div>
      </div>

      <div class="timer-card">
        <div class="ring-wrap">
          <svg class="ring-svg" viewBox="0 0 112 112">
            <circle class="ring-bg" cx="56" cy="56" r="${radius}" />
            <circle id="pl-ring-fg" class="ring-fg" cx="56" cy="56" r="${radius}"
              style="stroke:${ringColor};stroke-dasharray:${circumference};stroke-dashoffset:${dashOffset};" />
          </svg>
          <div class="ring-center">
            <div id="pl-time" class="ring-time">${formatSeconds(snap.phaseRemaining)}</div>
            <div id="pl-set" class="ring-set">${step.sets > 1 ? `第 ${snap.setIdx + 1}/${step.sets} 组` : '单组'}</div>
          </div>
        </div>

        <div class="timer-meta">
          <span class="phase-badge ${snap.status === 'ready' ? 'prep' : phase.type}">
            ${snap.status === 'ready' ? '待开始 · 先摆好手势' : phase.label}
          </span>
          <h2 class="timer-step-title">${step.name}</h2>
          <p class="timer-phase-hint">
            ${snap.status === 'ready'
              ? (step.id === '3A' ? '紧接步骤 2，掌心贴桌压稳第一节后即可点下方开始' : '核对上方图解与要领，左手摆好位置后再点下方开始计时')
              : phase.hint}
          </p>
        </div>
      </div>

      ${subphaseStripHTML}

      ${weekSpecificTip ? `
        <div class="notice-banner teal" style="padding:9px 12px;font-size:12.5px;">
          <span>🎯</span>
          <div><strong>第 ${week} 周重点：</strong>${weekSpecificTip}</div>
        </div>
      ` : ''}

      <div class="player-tips-card">
        <div class="player-tips-title">核心动作要领（痛感控在 3–4 分）</div>
        <ul class="player-tips-list">
          ${step.tips.map((t) => `<li>${t}</li>`).join('')}
        </ul>
      </div>
    </div>

    <div class="player-controls">
      <div class="player-next-preview">
        <span>${snap.nextStep ? `下一步：${snap.nextStep.id} ${snap.nextStep.name}` : '本步完成后即结束整轮'}</span>
        <span>已练 ${formatSeconds(snap.elapsedSec)}</span>
      </div>

      <div class="player-btn-grid">
        <button id="pl-prev" class="ctrl-btn" type="button">
          <span>⏮</span>
          <span>上一步</span>
        </button>
        <button id="pl-plus10" class="ctrl-btn" type="button">
          <span>+10s</span>
          <span>延长时间</span>
        </button>
        <button id="pl-toggle" class="ctrl-btn-main ${snap.status === 'paused' ? 'paused' : ''}" type="button">
          ${snap.status === 'running' ? '⏸ 暂停' : snap.status === 'ready' ? '▶ 开始本步' : '▶ 继续跟练'}
        </button>
        <button id="pl-next" class="ctrl-btn" type="button">
          <span>⏭</span>
          <span>跳过</span>
        </button>
      </div>
    </div>
  `;

  document.getElementById('pl-exit').addEventListener('click', () => {
    if (confirm('确定提前结束本轮跟练吗？')) {
      closeWorkout();
    }
  });

  document.getElementById('pl-toggle').addEventListener('click', () => {
    if (activeEngine) activeEngine.togglePause();
  });

  document.getElementById('pl-prev').addEventListener('click', () => {
    if (activeEngine) activeEngine.prevStep();
  });

  document.getElementById('pl-next').addEventListener('click', () => {
    if (activeEngine) activeEngine.skipStep();
  });

  document.getElementById('pl-plus10').addEventListener('click', () => {
    if (activeEngine) {
      activeEngine.addSeconds(10);
      showToast('当前阶段已延长 10 秒');
    }
  });

  document.getElementById('pl-zoom-trigger').addEventListener('click', () => {
    openZoomModal(step.image, `${step.name}：${step.imageCaption}`);
  });

  document.getElementById('pl-sound-toggle').addEventListener('click', () => {
    if (state.settings.voiceEnabled) {
      state.settings.voiceEnabled = false;
      state.settings.soundEnabled = true;
    } else if (state.settings.soundEnabled) {
      state.settings.soundEnabled = false;
    } else {
      state.settings.soundEnabled = true;
      state.settings.voiceEnabled = true;
    }
    persist();
    $overlay.dataset.status = '';
    if (activeEngine) renderPlayer(activeEngine.getSnapshot());
  });

  document.getElementById('pl-step-picker').addEventListener('click', () => {
    openStepJumpModal();
  });
}

function onWorkoutComplete({ elapsedSec }) {
  $overlay.dataset.stepId = '';
  $overlay.dataset.phaseIdx = '';
  $overlay.dataset.status = '';
  $overlay.classList.add('hidden');
  const { day } = getDayAndWeek();
  let selectedPain = 3;

  $modal.innerHTML = `
    <div class="modal-sheet">
      <div style="text-align:center;margin-bottom:12px;">
        <div style="font-size:38px;">🎉</div>
        <h2 style="margin:6px 0 4px;font-size:20px;">本轮康复跟练完成！</h2>
        <p style="margin:0;font-size:13px;color:var(--ink-3);">第 ${day} 天 · ${currentWorkoutSlot === 'am' ? '早间轮' : '晚间轮'} · 用时 ${Math.max(1, Math.round(elapsedSec / 60))} 分钟</p>
      </div>

      <div style="margin-top:12px;">
        <div style="font-size:13px;font-weight:700;">记录本次牵伸最大痛感（推荐 3–4 分）</div>
        <div class="pain-scale">
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => `
            <button class="pain-btn ${n === 3 ? 'selected' : ''} ${n >= 6 ? 'high' : ''}" data-pain="${n}" type="button">${n}分</button>
          `).join('')}
        </div>
      </div>

      <div class="notice-banner teal" style="margin:10px 0 14px;font-size:12.5px;">
        <span>⏱️</span>
        <div><strong>30 分钟客观检验：</strong>留意练完 30 分钟内酸痛是否基本消退；若发胀发烫请抬高手腕隔毛巾冰敷 10 分钟。</div>
      </div>

      <button id="btn-save-finish" class="btn-primary" type="button">保存本次打卡 ✓</button>
    </div>
  `;
  $modal.classList.remove('hidden');

  $modal.querySelectorAll('[data-pain]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedPain = Number(btn.dataset.pain);
      $modal.querySelectorAll('[data-pain]').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
    });
  });

  document.getElementById('btn-save-finish').addEventListener('click', () => {
    const key = String(day);
    if (!state.checkins[key]) state.checkins[key] = { am: false, pm: false, pain: selectedPain };
    state.checkins[key][currentWorkoutSlot] = true;
    state.checkins[key].pain = selectedPain;
    state.history.push({
      dayIndex: day,
      slot: currentWorkoutSlot,
      durationSec: elapsedSec,
      pain: selectedPain,
      completedAt: new Date().toISOString(),
    });
    persist();
    closeModal();
    showToast(`第 ${day} 天${currentWorkoutSlot === 'am' ? '早间' : '晚间'}已打卡 ✓`);
    render();
  });
}

/* =========================================================
   辅助弹窗：红旗守则 / 跳步选择 / 大图查看 / iOS 安装引导
========================================================= */
function closeModal() {
  $modal.classList.add('hidden');
  $modal.innerHTML = '';
}

function openStepJumpModal() {
  if (!activeEngine) return;
  const steps = activeEngine.steps;
  const curIdx = activeEngine.stepIdx;
  $modal.innerHTML = `
    <div class="modal-sheet">
      <div class="card-header">
        <h3 class="card-title">步骤切换与重练</h3>
        <button id="m-close" class="btn-secondary" style="height:34px;padding:0 12px;" type="button">关闭</button>
      </div>
      <button id="m-restart-cur" class="btn-secondary" style="width:100%;margin-bottom:10px;color:var(--teal);border-color:#99F6E4;background:var(--teal-bg);" type="button">↺ 从第 1 组重练当前步骤（${steps[curIdx].id}）</button>
      <div class="step-preview-list">
        ${steps.map((s, i) => `
          <button class="step-preview-item" data-jump="${i}" style="${i === curIdx ? 'border-color:var(--teal);background:var(--teal-bg);' : ''}" type="button">
            <div class="step-code">${s.id}</div>
            <div class="step-preview-body">
              <div class="step-preview-name">${s.name}</div>
              <div class="step-preview-meta">${s.setsLabel}</div>
            </div>
            <span style="font-size:12px;color:var(--teal);font-weight:700;">${i === curIdx ? '当前' : '跳转'}</span>
          </button>
        `).join('')}
      </div>
    </div>
  `;
  $modal.classList.remove('hidden');
  document.getElementById('m-close').addEventListener('click', closeModal);
  document.getElementById('m-restart-cur').addEventListener('click', () => {
    activeEngine.restartStep();
    closeModal();
    showToast('已重置到本步第 1 组（待开始）');
  });
  $modal.querySelectorAll('[data-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeEngine.jumpToStep(Number(btn.dataset.jump));
      closeModal();
    });
  });
}

function openRedFlagModal() {
  $modal.innerHTML = `
    <div class="modal-sheet">
      <div class="card-header">
        <h3 class="card-title">🚨 红旗止损与安全铁律</h3>
        <button id="m-close" class="btn-secondary" style="height:34px;padding:0 12px;" type="button">知道了</button>
      </div>
      ${RED_FLAGS.map((f) => `
        <div class="flag-item ${f.level}">
          <div class="flag-title">${f.title}</div>
          <div class="flag-detail">${f.detail}</div>
        </div>
      `).join('')}
    </div>
  `;
  $modal.classList.remove('hidden');
  document.getElementById('m-close').addEventListener('click', closeModal);
}

function openZoomModal(src, caption) {
  $modal.innerHTML = `
    <div class="modal-sheet">
      <div class="card-header">
        <h3 class="card-title">动作手势放大图</h3>
        <button id="m-close" class="btn-secondary" style="height:34px;padding:0 12px;" type="button">关闭</button>
      </div>
      <img src="${src}" alt="${caption}" style="width:100%;border-radius:14px;background:#F8FAFC;display:block;" />
      <p style="margin:10px 0 0;font-size:13px;color:var(--ink-2);line-height:1.5;">${caption}</p>
    </div>
  `;
  $modal.classList.remove('hidden');
  document.getElementById('m-close').addEventListener('click', closeModal);
}

function openIOSInstallModal() {
  $modal.innerHTML = `
    <div class="modal-sheet">
      <div class="card-header">
        <h3 class="card-title">📱 添加到 iPhone 桌面（免装签）</h3>
        <button id="m-close" class="btn-secondary" style="height:34px;padding:0 12px;" type="button">关闭</button>
      </div>
      <ol style="padding-left:18px;font-size:14px;line-height:1.75;color:var(--ink-2);margin:6px 0 12px;">
        <li>使用 iPhone 自带的 <strong>Safari 浏览器</strong>打开本应用网址（不要用微信内置浏览器）。</li>
        <li>点击底部工具栏正中间的 <strong>分享图标（方框带向上箭头）</strong>。</li>
        <li>向上滑动菜单，点击 <strong>「添加到主屏幕」</strong> → 右上角点 <strong>「添加」</strong>。</li>
        <li>回到桌面即可看到独立「中指康复」图标，全屏运行、离线可用、永不掉签。</li>
      </ol>
      <div class="notice-banner teal" style="font-size:12.5px;">
        <span>💡</span>
        <div>数据全部保存在本机 Safari 沙盒中；建议每周点一次「导出本地备份 JSON」存到 iPhone「文件」App，换手机也能一键恢复。</div>
      </div>
    </div>
  `;
  $modal.classList.remove('hidden');
  document.getElementById('m-close').addEventListener('click', closeModal);
}

/* =========================================================
   全局事件绑定与 Service Worker 注册
========================================================= */
document.querySelectorAll('.nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    activeTab = btn.dataset.tab;
    render();
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
});

document.getElementById('btn-safety-quick').addEventListener('click', openRedFlagModal);

$modal.addEventListener('click', (e) => {
  if (e.target === $modal) closeModal();
});

// 页面回到前台时自动重申请 WakeLock（iOS 切后台会释放）
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && activeEngine && activeEngine.status === 'running') {
    audioManager.requestWakeLock();
  }
});

// 注册离线 Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      console.warn('SW registration skipped:', err);
    });
  });
}

// 初始渲染
audioManager.configure(state.settings);
render();
