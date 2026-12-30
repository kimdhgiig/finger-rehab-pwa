// 纯手机本地存储（localStorage），无需账号与服务器

const STORAGE_KEY = 'finger_rehab_sprint_v1';

function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getDefaultState() {
  return {
    version: 1,
    startDate: todayISO(),
    settings: {
      soundEnabled: true,
      voiceEnabled: true,
      wakeLockEnabled: true,
      include2B: false,
      include5B: false,
      skip1AWhenSwollen: false,
      sets4A: 10,
      paceMode: 'steady', // 'steady'(稳健康复·充分休息) | 'compact'(原版紧凑)
    },
    preChecks: {
      xrayConfirmed: false,
      nailsTrimmed: false,
    },
    // checkins: { "1": { am: true, pm: false, pain: 3, nextDayOk: true, note: "" }, ... }
    checkins: {},
    // measurements: [{ id, dayIndex, date, mm, note }]
    measurements: [],
    // history: [{ date, dayIndex, slot: 'am'|'pm', durationSec, pain, completedAt }]
    history: [],
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw);
    const def = getDefaultState();
    return {
      ...def,
      ...parsed,
      settings: { ...def.settings, ...(parsed.settings || {}) },
      preChecks: { ...def.preChecks, ...(parsed.preChecks || {}) },
      checkins: parsed.checkins || {},
      measurements: Array.isArray(parsed.measurements) ? parsed.measurements : [],
      history: Array.isArray(parsed.history) ? parsed.history : [],
    };
  } catch (e) {
    console.warn('Failed to parse local rehab data:', e);
    return getDefaultState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (e) {
    console.error('Failed to save local rehab data:', e);
    return false;
  }
}

export function getCurrentDayIndex(startDateStr) {
  const start = new Date(`${startDateStr}T00:00:00`);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.floor((today - start) / (1000 * 60 * 60 * 24)) + 1;
  return Math.max(1, Math.min(28, diffDays));
}

export function getCurrentWeek(dayIndex) {
  return Math.max(1, Math.min(4, Math.ceil(dayIndex / 7)));
}

export function getDateForDayIndex(startDateStr, dayIndex) {
  const d = new Date(`${startDateStr}T00:00:00`);
  d.setDate(d.getDate() + (dayIndex - 1));
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${m}/${day}`;
}

export function countCompletedRounds(checkins) {
  let total = 0;
  for (let d = 1; d <= 28; d++) {
    const rec = checkins[String(d)];
    if (!rec) continue;
    if (rec.am) total++;
    if (rec.pm) total++;
  }
  return total;
}

export function exportStateJSON(state) {
  const payload = {
    exportedAt: new Date().toISOString(),
    app: '左手中指28天康复冲刺',
    data: state,
  };
  return JSON.stringify(payload, null, 2);
}

export function importStateJSON(jsonText) {
  const parsed = JSON.parse(jsonText);
  const candidate = parsed.data || parsed;
  if (!candidate || typeof candidate !== 'object' || !candidate.startDate) {
    throw new Error('备份文件格式不正确');
  }
  const def = getDefaultState();
  const merged = {
    ...def,
    ...candidate,
    settings: { ...def.settings, ...(candidate.settings || {}) },
    preChecks: { ...def.preChecks, ...(candidate.preChecks || {}) },
    checkins: candidate.checkins || {},
    measurements: Array.isArray(candidate.measurements) ? candidate.measurements : [],
    history: Array.isArray(candidate.history) ? candidate.history : [],
  };
  saveState(merged);
  return merged;
}

export function exportMeasurementsCSV(state) {
  const rows = [['天数', '日期', '指尖距远端掌横纹(mm)', '备注']];
  const sorted = [...state.measurements].sort((a, b) => a.dayIndex - b.dayIndex);
  for (const m of sorted) {
    rows.push([`第${m.dayIndex}天`, m.date || '', String(m.mm), (m.note || '').replace(/,/g, '，')]);
  }
  return '\uFEFF' + rows.map((r) => r.join(',')).join('\n');
}
