/* ============ dashboard: today at a glance ============ */
'use strict';
window.Views = window.Views || {};

const Dashboard = (() => {
  const S = () => Store.state;

  function greeting() {
    const h = new Date().getHours();
    const name = S().settings.name;
    const base = h < 5 ? 'Late night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
    return base + (name ? ', ' + esc(name.split(' ')[0]) : '') + (h < 5 ? ' 🌙' : ' 👋');
  }

  function render(root) {
    const today = todayISO();
    const es = Spanish.summary();
    const ru = Russian.summary();
    const habitScore = Habits.dayScore(today);
    const openToday = S().tasks.filter(t => !t.done && t.due && t.due <= today)
      .sort((a, b) => (a.due + (a.time || '99')).localeCompare(b.due + (b.time || '99')));
    const focusMin = Focus.minutesOn(today);
    const journalDone = Journal.hasEntry(today);
    const week = Plan.week(startOfWeekISO(today));
    const prios = week.priorities.filter(p => p.text);
    const events = Cal.upcoming(3);
    const habits = S().habits.filter(h => !h.archived);
    const xp = Xplainery.summary();

    root.innerHTML =
      '<div class="hero"><h1>' + greeting() + '</h1>' +
      '<div class="sub">' + fmtDate(today, true) + ' — make it count.</div>' +
      '<div class="chip-row">' +
      (habitScore ? '<span class="chip">🌱 <b>' + habitScore.done + '/' + habitScore.total + '</b> habits</span>' : '') +
      '<span class="chip">🎯 <b>' + focusMin + '</b> min focus</span>' +
      '<span class="chip">🇪🇸 <b>' + es.streak + '</b>🔥</span>' +
      '<span class="chip">🇷🇺 <b>' + ru.streak + '</b>🔥</span>' +
      '<span class="chip">📓 <b>' + Journal.streak() + '</b>🔥</span>' +
      '</div></div>' +

      '<div class="dash-grid"><div class="dash-col">' +

      // language coach ctas
      '<div class="card"><h2>🗣 Daily language practice</h2>' +
      '<div class="lang-cta"><span class="flag">🇪🇸</span><div class="info"><b>' + esc(es.lessonLabel) + '</b>' +
      '<span>' + (es.practicedToday ? '✔ practiced today' : es.due ? es.due + ' flashcards due' : 'not practiced yet') + '</span></div>' +
      '<button class="btn' + (es.practicedToday ? ' secondary' : '') + '" data-nav="spanish">' + (es.practicedToday ? 'Review' : 'Start') + '</button></div>' +
      '<div class="lang-cta"><span class="flag">🇷🇺</span><div class="info"><b>' + esc(ru.lessonLabel) + '</b>' +
      '<span>' + (ru.practicedToday ? '✔ practiced today' : ru.due ? ru.due + ' flashcards due' : 'not practiced yet') + '</span></div>' +
      '<button class="btn' + (ru.practicedToday ? ' secondary' : '') + '" data-nav="russian">' + (ru.practicedToday ? 'Review' : 'Start') + '</button></div>' +
      '</div>' +

      // tasks
      '<div class="card"><h2>✅ Today’s tasks <span class="count">' + openToday.length + '</span></h2>' +
      (openToday.length ? openToday.slice(0, 8).map(t =>
        '<div class="task-item" data-tid="' + t.id + '">' +
        '<input type="checkbox" data-act="dash-toggle">' +
        '<span class="prio-dot prio-' + esc(t.priority) + '"></span>' +
        '<div class="t-title">' + esc(t.title) + '</div>' +
        (t.due < today ? '<span class="badge red">' + esc(relDay(t.due)) + '</span>'
          : t.time ? '<span class="badge blue">' + esc(t.time) + '</span>' : '') +
        '</div>').join('')
        : '<div class="empty">Nothing due today 🎉</div>') +
      '<div class="row" style="margin-top:10px"><input id="dash-quick" placeholder="Quick add a task for today…" style="flex:1" maxlength="140">' +
      '<button class="btn secondary" id="dash-quick-add">Add</button></div></div>' +

      // habits
      (habits.length ? '<div class="card"><h2>🌱 Habits today</h2><div class="row" style="gap:8px">' +
        habits.map(h =>
          '<button class="chip" data-habit="' + h.id + '" style="cursor:pointer;' +
          (Habits.isDone(h.id, today) ? 'border-color:var(--green);color:var(--green)' : '') + '">' +
          (Habits.isDone(h.id, today) ? '✓ ' : '') + esc(h.emoji) + ' ' + esc(h.name) + '</button>').join('') +
        '</div></div>' : '') +
      '</div><div class="dash-col">' +

      // xplainery business snapshot
      '<div class="card"><h2>🚀 Xplainery</h2>' +
      (!xp.onboarded
        ? '<div class="muted small" style="margin-bottom:10px">Your business HQ is ready — tell it about Xplainery to unlock your coach.</div>' +
          '<button class="btn" data-nav="xplainery">Set up HQ</button>'
        : '<div class="task-item"><span>🧠</span><div class="t-title small">' + esc(xp.topAdvice || 'All clear — keep the momentum.') + '</div></div>' +
          '<div class="chip-row" style="margin-top:8px">' +
          (xp.followupsDue ? '<span class="chip">📨 <b>' + xp.followupsDue + '</b> follow-up' + (xp.followupsDue === 1 ? '' : 's') + ' due</span>' : '') +
          '<span class="chip">🎯 <b>' + xp.activeLeads + '</b> in pipeline</span>' +
          '<span class="chip">📞 <b>' + xp.outreachToday + '</b> outreach today</span></div>' +
          '<button class="btn secondary" data-nav="xplainery" style="margin-top:10px">Open HQ</button>') +
      '</div>' +

      // weekly priorities
      '<div class="card"><h2>🧭 This week’s top 3</h2>' +
      (prios.length ? prios.map(p =>
        '<div class="task-item"><span>' + (p.done ? '✅' : '◻️') + '</span>' +
        '<div class="t-title' + (p.done ? '" style="text-decoration:line-through;color:var(--text-faint)' : '') + '">' + esc(p.text) + '</div></div>').join('')
        : '<div class="empty">Set your top 3 in <b>Plan</b> — clarity beats hustle.</div>') +
      (week.intention ? '<div class="small muted" style="margin-top:8px">✨ ' + esc(week.intention) + '</div>' : '') +
      '</div>' +

      // journal nudge
      '<div class="card"><h2>📓 Journal</h2>' +
      (journalDone
        ? '<div class="row"><span style="font-size:26px">' + ['😞', '😕', '😐', '🙂', '😄'][(S().journal[today].mood || 1) - 1] + '</span>' +
          '<span class="muted">Entry saved for today. 🔥 ' + Journal.streak() + '-day streak.</span></div>'
        : '<div class="muted small" style="margin-bottom:10px">2 minutes of reflection keeps you honest.</div>' +
          '<button class="btn secondary" data-nav="journal">Write today’s entry</button>') +
      '</div>' +

      // upcoming events
      '<div class="card"><h2>📅 Coming up</h2>' +
      (events.length ? events.map(e =>
        '<div class="task-item"><span>🗓</span><div class="t-title">' + esc(e.title) + '</div>' +
        '<span class="badge purple">' + esc(relDay(e.date)) + (e.time ? ' · ' + esc(e.time) : '') + '</span></div>').join('')
        : '<div class="empty">No upcoming events.</div>') +
      '</div>' +

      // focus quick start
      '<div class="card"><h2>🎯 Focus</h2>' +
      '<div class="row"><span class="muted small" style="flex:1">' +
      (focusMin ? focusMin + ' min today — keep going!' : 'No sessions yet today.') + '</span>' +
      '<button class="btn" data-nav="focus">Start a session</button></div></div>' +

      '</div></div>';

    // wiring
    $$('[data-nav]', root).forEach(b => b.onclick = () => App.go(b.getAttribute('data-nav')));
    const quick = $('#dash-quick', root);
    const quickAdd = () => {
      if (!quick.value.trim()) return;
      Tasks.add({ title: quick.value.trim(), due: today });
      App.refresh(); toast('Task added');
    };
    $('#dash-quick-add', root).onclick = quickAdd;
    quick.addEventListener('keydown', e => { if (e.key === 'Enter') quickAdd(); });
    root.addEventListener('click', (e) => {
      if (e.target.getAttribute('data-act') === 'dash-toggle') {
        const row = e.target.closest('[data-tid]');
        Tasks.toggle(row.getAttribute('data-tid'));
        setTimeout(() => App.refresh(), 150);
      }
      const hb = e.target.closest('[data-habit]');
      if (hb) { Habits.toggle(hb.getAttribute('data-habit')); App.refresh(); }
    });
  }

  return { render };
})();

Views.today = { icon: '☀️', label: 'Today', render: (root) => Dashboard.render(root) };
