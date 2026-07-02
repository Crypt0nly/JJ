/* ============ habit tracker ============ */
'use strict';
window.Views = window.Views || {};

const Habits = (() => {
  const S = () => Store.state;

  function add(name, emoji, target) {
    if (!name.trim()) return;
    S().habits.push({
      id: uid(), name: name.trim(), emoji: emoji || '✨',
      target: Math.min(7, Math.max(1, Number(target) || 7)),
      createdAt: todayISO(), archived: false,
    });
    Store.save();
  }

  function remove(id) {
    S().habits = S().habits.filter(h => h.id !== id);
    delete S().habitLog[id];
    Store.save();
  }

  function isDone(id, iso) {
    return !!(S().habitLog[id] && S().habitLog[id][iso]);
  }

  function toggle(id, iso) {
    iso = iso || todayISO();
    if (iso > todayISO()) return; // can't check the future
    const log = S().habitLog[id] = S().habitLog[id] || {};
    if (log[iso]) delete log[iso]; else log[iso] = 1;
    Store.save();
  }

  function streak(id) { return calcStreak(iso => isDone(id, iso)); }

  function bestStreak(id) {
    const log = S().habitLog[id] || {};
    const days = Object.keys(log).sort();
    let best = 0, run = 0, prev = null;
    for (const d of days) {
      run = (prev && daysBetween(prev, d) === 1) ? run + 1 : 1;
      best = Math.max(best, run);
      prev = d;
    }
    return best;
  }

  function weekCount(id) {
    const start = startOfWeekISO(todayISO());
    let n = 0;
    for (let i = 0; i < 7; i++) if (isDone(id, addDaysISO(start, i))) n++;
    return n;
  }

  /* share of active habits done on a given day (for dashboard) */
  function dayScore(iso) {
    const hs = S().habits.filter(h => !h.archived);
    if (!hs.length) return null;
    const done = hs.filter(h => isDone(h.id, iso)).length;
    return { done, total: hs.length };
  }

  function habitCard(h) {
    const days = lastNDays(7);
    const wk = weekCount(h.id);
    const strip = lastNDays(28).map(iso =>
      '<i class="' + (isDone(h.id, iso) ? 'on' : '') + '" title="' + iso + '"></i>').join('');
    return '<div class="card habit-card" data-id="' + h.id + '">' +
      '<div class="spread"><div class="row"><span style="font-size:22px">' + esc(h.emoji) + '</span>' +
      '<b>' + esc(h.name) + '</b></div>' +
      '<div class="row"><span class="chip">🔥 <b>' + streak(h.id) + '</b></span>' +
      '<span class="chip small" title="Best streak">🏆 ' + bestStreak(h.id) + '</span>' +
      '<button class="icon-btn" data-act="del" title="Delete habit">🗑</button></div></div>' +
      '<div class="habit-days">' +
      days.map(iso => {
        const d = fromISO(iso);
        return '<button class="day-dot' + (isDone(h.id, iso) ? ' on' : '') + (iso === todayISO() ? ' today' : '') + '" ' +
          'data-act="toggle" data-date="' + iso + '" title="' + fmtDate(iso) + '">' + DOW[(d.getDay() + 6) % 7][0] + '</button>';
      }).join('') + '</div>' +
      '<div class="row" style="margin-top:12px"><div class="progress" style="flex:1"><div style="width:' + pct(wk, h.target) + '%"></div></div>' +
      '<span class="small muted">' + wk + '/' + h.target + ' this week</span></div>' +
      '<div class="strip" title="Last 4 weeks">' + strip + '</div>' +
      '</div>';
  }

  function render(root) {
    const habits = S().habits.filter(h => !h.archived);
    const today = dayScore(todayISO());
    root.innerHTML =
      '<div class="view-head"><div><h1>🌱 Habits</h1>' +
      '<div class="sub">' + (today ? today.done + ' of ' + today.total + ' done today' : 'Build your daily system') + '</div></div></div>' +
      '<div class="card"><h2>Add a habit</h2><div class="row">' +
      '<input id="hb-emoji" placeholder="✨" maxlength="4" style="width:64px;text-align:center">' +
      '<input id="hb-name" placeholder="e.g. Gym, Read 20 min, No sugar" style="flex:1;min-width:180px" maxlength="60">' +
      '<label class="field" style="width:120px">days / week<select id="hb-target">' +
      [7, 6, 5, 4, 3, 2, 1].map(n => '<option' + (n === 7 ? ' selected' : '') + '>' + n + '</option>').join('') +
      '</select></label>' +
      '<button class="btn" id="hb-add">Add</button></div></div>' +
      (habits.length
        ? '<div class="stack" id="hb-list">' + habits.map(habitCard).join('') + '</div>'
        : '<div class="card"><div class="empty">No habits yet. Start with one keystone habit — e.g. 🏋️ Gym or 📖 Read 20 min.</div></div>');

    $('#hb-add', root).onclick = () => {
      const name = $('#hb-name', root).value;
      if (!name.trim()) { toast('Give the habit a name'); return; }
      add(name, $('#hb-emoji', root).value.trim(), $('#hb-target', root).value);
      App.refresh();
      toast('Habit added — check it off daily 💪');
    };
    $('#hb-name', root).addEventListener('keydown', e => { if (e.key === 'Enter') $('#hb-add', root).click(); });

    root.addEventListener('click', (e) => {
      const act = e.target.getAttribute('data-act');
      if (!act) return;
      const card = e.target.closest('.habit-card');
      if (!card) return;
      const id = card.getAttribute('data-id');
      if (act === 'toggle') { toggle(id, e.target.getAttribute('data-date')); App.refresh(); }
      else if (act === 'del') {
        const h = S().habits.find(x => x.id === id);
        if (confirm('Delete habit "' + (h ? h.name : '') + '" and its history?')) { remove(id); App.refresh(); }
      }
    });
  }

  return { render, add, remove, toggle, isDone, streak, dayScore };
})();

Views.habits = { icon: '🌱', label: 'Habits', render: (root) => Habits.render(root) };
