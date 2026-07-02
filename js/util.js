/* ============ shared helpers ============ */
'use strict';

function $(sel, root) { return (root || document).querySelector(sel); }
function $$(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function uid() {
  return (window.crypto && crypto.randomUUID)
    ? crypto.randomUUID()
    : 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
}

/* ---- dates (all local-time; ISO = "YYYY-MM-DD") ---- */
function toISO(d) {
  const y = d.getFullYear(), m = d.getMonth() + 1, day = d.getDate();
  return y + '-' + String(m).padStart(2, '0') + '-' + String(day).padStart(2, '0');
}
function todayISO() { return toISO(new Date()); }
function fromISO(iso) {
  const p = iso.split('-').map(Number);
  return new Date(p[0], p[1] - 1, p[2]);
}
function addDaysISO(iso, n) {
  const d = fromISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
}
function addMonthsISO(iso, n) {
  const d = fromISO(iso);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, last));
  return toISO(d);
}
function daysBetween(isoA, isoB) {
  return Math.round((fromISO(isoB) - fromISO(isoA)) / 86400000);
}
const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function fmtDate(iso, withYear) {
  const d = fromISO(iso);
  const s = DOW[(d.getDay() + 6) % 7] + ', ' + MONTHS[d.getMonth()].slice(0, 3) + ' ' + d.getDate();
  return withYear ? s + ' ' + d.getFullYear() : s;
}
function fmtDateShort(iso) {
  const d = fromISO(iso);
  return MONTHS[d.getMonth()].slice(0, 3) + ' ' + d.getDate();
}
function relDay(iso) {
  const diff = daysBetween(todayISO(), iso);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  if (diff < 0) return Math.abs(diff) + 'd overdue';
  if (diff < 7) return fmtDate(iso).split(',')[0];
  return fmtDateShort(iso);
}
/* Monday-based start of week */
function startOfWeekISO(iso) {
  const d = fromISO(iso);
  const shift = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - shift);
  return toISO(d);
}
function weekKey(iso) { return startOfWeekISO(iso); }
function lastNDays(n) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) out.push(addDaysISO(todayISO(), -i));
  return out;
}

/* streak = consecutive days (ending today or yesterday) with markFn(iso) truthy */
function calcStreak(markFn) {
  let streak = 0;
  let day = todayISO();
  if (!markFn(day)) day = addDaysISO(day, -1); // today not done yet doesn't break the streak
  while (markFn(day)) { streak++; day = addDaysISO(day, -1); }
  return streak;
}

/* ---- toast ---- */
function toast(msg, ms) {
  const root = $('#toast-root');
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  root.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; }, (ms || 2600) - 300);
  setTimeout(() => t.remove(), ms || 2600);
}

/* ---- modal ---- */
function openModal(html) {
  const root = $('#modal-root');
  root.innerHTML = '<div class="modal-overlay"><div class="modal">' + html + '</div></div>';
  const overlay = $('.modal-overlay', root);
  overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) closeModal(); });
  const esch = (e) => { if (e.key === 'Escape') { closeModal(); } };
  document.addEventListener('keydown', esch);
  root._esch = esch;
  return $('.modal', root);
}
function closeModal() {
  const root = $('#modal-root');
  if (root._esch) { document.removeEventListener('keydown', root._esch); root._esch = null; }
  root.innerHTML = '';
}

/* ---- notifications & sound ---- */
function notify(title, body) {
  try {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, { body: body || '', icon: 'icon.svg' });
    }
  } catch (e) { /* some platforms require a service worker; toast covers it */ }
  toast(title + (body ? ' — ' + body : ''));
}
function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const notes = [660, 880];
    notes.forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      o.connect(g); g.connect(ctx.destination);
      const t0 = ctx.currentTime + i * 0.18;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
      o.start(t0); o.stop(t0 + 0.2);
    });
  } catch (e) { /* audio not available */ }
}

/* ---- misc ---- */
function pct(part, whole) { return whole ? Math.round((part / whole) * 100) : 0; }
function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function downloadFile(name, text) {
  const blob = new Blob([text], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
