/* ============ focus sessions (pomodoro) ============ */
'use strict';
window.Views = window.Views || {};

const Focus = (() => {
  const S = () => Store.state;
  const RING_R = 100;
  const RING_C = 2 * Math.PI * RING_R;

  function timer() { return S().focusTimer; }

  function freshTimer(mode) {
    const mins = mode === 'work' ? S().settings.focusMin : S().settings.breakMin;
    return {
      mode, running: false, endTs: 0,
      totalSec: mins * 60, remainSec: mins * 60,
      label: timer() ? timer().label : '',
    };
  }

  function ensureTimer() {
    if (!timer()) { S().focusTimer = freshTimer('work'); Store.save(); }
    return timer();
  }

  function remainingSec() {
    const t = ensureTimer();
    if (t.running) return Math.max(0, Math.ceil((t.endTs - Date.now()) / 1000));
    return t.remainSec;
  }

  function start() {
    const t = ensureTimer();
    if (t.running) return;
    t.endTs = Date.now() + t.remainSec * 1000;
    t.running = true;
    Store.save();
    updateDisplay();
  }

  function pause() {
    const t = ensureTimer();
    if (!t.running) return;
    t.remainSec = remainingSec();
    t.running = false;
    Store.save();
    updateDisplay();
  }

  function reset(mode) {
    const label = ensureTimer().label;
    S().focusTimer = freshTimer(mode || ensureTimer().mode);
    S().focusTimer.label = label;
    Store.save();
    updateDisplay();
  }

  function setPreset(workMin, breakMin) {
    S().settings.focusMin = workMin;
    S().settings.breakMin = breakMin;
    reset('work');
    toast(workMin + ' min focus / ' + breakMin + ' min break');
  }

  function logSession(minutes, label, endedTs) {
    if (minutes < 1) return;
    const ended = endedTs ? new Date(endedTs) : new Date();
    S().focusSessions.push({
      id: uid(), date: toISO(ended), minutes: Math.round(minutes),
      label: (label || '').trim(), ts: ended.toISOString(),
    });
    Store.save();
  }

  function complete() {
    const t = ensureTimer();
    const wasWork = t.mode === 'work';
    if (wasWork) {
      logSession(t.totalSec / 60, t.label);
      notify('✅ Focus session done!', Math.round(t.totalSec / 60) + ' min logged. Time for a break.');
    } else {
      notify('☕ Break over', 'Ready for the next focus round?');
    }
    beep();
    S().focusTimer = freshTimer(wasWork ? 'break' : 'work');
    S().focusTimer.label = t.label;
    if (wasWork) { // auto-start the break
      S().focusTimer.endTs = Date.now() + S().focusTimer.remainSec * 1000;
      S().focusTimer.running = true;
    }
    Store.save();
    if (App.current === 'focus') App.refresh(); else updateDisplay();
  }

  /* called on app boot: recover a timer that ran out while the tab was closed */
  function init() {
    const t = timer();
    if (t && typeof t.remainSec !== 'number') { // malformed (e.g. odd imported backup)
      S().focusTimer = null;
      Store.save();
      return;
    }
    if (t && t.running && t.endTs <= Date.now()) {
      if (t.mode === 'work') logSession(t.totalSec / 60, t.label, t.endTs); // log under the day it actually finished
      S().focusTimer = freshTimer(t.mode === 'work' ? 'break' : 'work');
      S().focusTimer.label = t.label;
      Store.save();
    }
  }

  /* app tick (every second) */
  function tick() {
    const t = timer();
    if (!t || !t.running) return;
    if (t.endTs <= Date.now()) complete();
    else updateDisplay();
  }

  function fmtClock(sec) {
    return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
  }

  /* light-weight DOM update so we don't rebuild the view every second */
  function updateDisplay() {
    const t = ensureTimer();
    const remain = remainingSec();
    // tab title counts down even when another view is open
    document.title = t.running ? fmtClock(remain) + ' · LifeOS' : 'LifeOS — Personal Tracker';
    const timeEl = $('#timer-time');
    if (!timeEl) return;
    timeEl.textContent = fmtClock(remain);
    const fg = $('#ring-fg');
    if (fg) fg.style.strokeDashoffset = String(RING_C * (1 - remain / t.totalSec));
    const btn = $('#timer-toggle');
    if (btn) btn.textContent = t.running ? '⏸ Pause' : (remain === t.totalSec ? '▶ Start' : '▶ Resume');
    const modeEl = $('#timer-mode');
    if (modeEl) modeEl.textContent = t.mode === 'work' ? 'Focus' : 'Break';
  }

  function minutesOn(iso) {
    return S().focusSessions.filter(s => s.date === iso).reduce((a, s) => a + s.minutes, 0);
  }

  function render(root) {
    const t = ensureTimer();
    const remain = remainingSec();
    const todaySessions = S().focusSessions.filter(s => s.date === todayISO()).slice().reverse();
    const week = lastNDays(7).map(iso => ({ iso, min: minutesOn(iso) }));
    const maxMin = Math.max(30, ...week.map(w => w.min));

    root.innerHTML =
      '<div class="view-head"><div><h1>🎯 Focus</h1>' +
      '<div class="sub">' + minutesOn(todayISO()) + ' min focused today · ' + plural(todaySessions.length, 'session') + '</div></div></div>' +
      '<div class="grid-2">' +
      '<div class="card"><div class="timer-wrap">' +
      '<div class="timer-ring"><svg width="230" height="230" viewBox="0 0 230 230">' +
      '<defs><linearGradient id="ring-grad" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#6c8cff"/><stop offset="100%" stop-color="#9a6cff"/></linearGradient></defs>' +
      '<circle class="ring-bg" cx="115" cy="115" r="' + RING_R + '" fill="none" stroke-width="12"/>' +
      '<circle id="ring-fg" class="ring-fg" cx="115" cy="115" r="' + RING_R + '" fill="none" stroke-width="12" ' +
      'stroke-dasharray="' + RING_C + '" stroke-dashoffset="' + (RING_C * (1 - remain / t.totalSec)) + '"/></svg>' +
      '<div class="timer-center"><span class="timer-mode" id="timer-mode">' + (t.mode === 'work' ? 'Focus' : 'Break') + '</span>' +
      '<span class="timer-time" id="timer-time">' + fmtClock(remain) + '</span></div></div>' +
      '<input id="timer-label" placeholder="What are you working on?" maxlength="80" value="' + esc(t.label) + '" style="width:100%;max-width:300px;text-align:center">' +
      '<div class="row">' +
      '<button class="btn" id="timer-toggle">' + (t.running ? '⏸ Pause' : (remain === t.totalSec ? '▶ Start' : '▶ Resume')) + '</button>' +
      '<button class="ghost-btn" id="timer-reset">↺ Reset</button>' +
      '<button class="ghost-btn" id="timer-skip">' + (t.mode === 'work' ? '☕ Break' : '🎯 Focus') + '</button></div>' +
      '<div class="row">' +
      '<button class="ghost-btn preset" data-w="25" data-b="5">25 / 5</button>' +
      '<button class="ghost-btn preset" data-w="45" data-b="10">45 / 10</button>' +
      '<button class="ghost-btn preset" data-w="50" data-b="10">50 / 10</button>' +
      '<button class="ghost-btn preset" data-w="90" data-b="20">90 / 20</button></div>' +
      '</div></div>' +
      '<div class="dash-col">' +
      '<div class="card"><h2>This week</h2><div class="bars">' +
      week.map(w => '<div class="bar"><i style="height:' + Math.max(2, Math.round((w.min / maxMin) * 90)) + 'px" title="' + w.min + ' min"></i>' +
        '<span>' + DOW[(fromISO(w.iso).getDay() + 6) % 7] + '</span></div>').join('') +
      '</div><div class="center small muted" style="margin-top:8px">' + week.reduce((a, w) => a + w.min, 0) + ' min total</div></div>' +
      '<div class="card"><h2>Today’s sessions <span class="count">' + todaySessions.length + '</span></h2>' +
      (todaySessions.length
        ? todaySessions.map(s => '<div class="task-item"><span>🎯</span><div class="t-title">' + (s.label ? esc(s.label) : '<span class="faint">Focus session</span>') + '</div>' +
          '<span class="badge blue">' + s.minutes + ' min</span></div>').join('')
        : '<div class="empty">No sessions yet today. Hit start!</div>') +
      '</div></div></div>';

    $('#timer-toggle', root).onclick = () => { ensureTimer().running ? pause() : start(); };
    $('#timer-reset', root).onclick = () => reset();
    $('#timer-skip', root).onclick = () => { reset(ensureTimer().mode === 'work' ? 'break' : 'work'); App.refresh(); };
    $('#timer-label', root).addEventListener('change', (e) => {
      ensureTimer().label = e.target.value; Store.save();
    });
    $$('.preset', root).forEach(b => b.onclick = () => {
      setPreset(Number(b.getAttribute('data-w')), Number(b.getAttribute('data-b')));
      App.refresh();
    });
  }

  return { render, init, tick, minutesOn, start, pause };
})();

Views.focus = { icon: '🎯', label: 'Focus', render: (root) => Focus.render(root) };
