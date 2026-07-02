/* ============ calendar ============ */
'use strict';
window.Views = window.Views || {};

const Cal = (() => {
  const S = () => Store.state;
  let viewYear, viewMonth; // month being displayed

  function eventsOn(iso) {
    return S().events.filter(e => e.date === iso)
      .sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
  }
  function tasksOn(iso) {
    return S().tasks.filter(t => t.due === iso && !t.done);
  }

  function addEvent(data) {
    S().events.push(Object.assign({ id: uid(), date: todayISO(), time: '', title: '', notes: '', color: 'blue' }, data));
    Store.save();
  }
  function removeEvent(id) {
    S().events = S().events.filter(e => e.id !== id);
    Store.save();
  }

  function openDay(iso) {
    const evs = eventsOn(iso);
    const tks = tasksOn(iso);
    const m = openModal(
      '<h2>📅 ' + fmtDate(iso, true) + '</h2>' +
      (evs.length || tks.length ?
        evs.map(e =>
          '<div class="task-item" data-eid="' + e.id + '"><span>🗓</span>' +
          '<div class="t-title">' + esc(e.title) +
          (e.notes ? '<div class="small faint">' + esc(e.notes) + '</div>' : '') + '</div>' +
          '<div class="t-meta">' + (e.time ? '<span class="badge blue">' + esc(e.time) + '</span>' : '') +
          '<button class="icon-btn" data-act="del-ev" title="Delete">🗑</button></div></div>').join('') +
        tks.map(t =>
          '<div class="task-item"><span>✅</span><div class="t-title">' + esc(t.title) + '</div>' +
          '<span class="badge amber">task</span></div>').join('')
        : '<div class="empty">Nothing planned.</div>') +
      '<div class="section-title" style="margin-top:16px">Add event</div>' +
      '<div class="form-grid">' +
      '<label class="field full">Title<input id="ev-title" maxlength="100" placeholder="e.g. Film video, Meet Alex"></label>' +
      '<label class="field">Time<input type="time" id="ev-time"></label>' +
      '<label class="field">Notes<input id="ev-notes" maxlength="200"></label></div>' +
      '<div class="modal-actions"><button class="ghost-btn" id="ev-close">Close</button>' +
      '<button class="btn" id="ev-add">Add event</button></div>'
    );
    $('#ev-close', m).onclick = closeModal;
    $('#ev-add', m).onclick = () => {
      const title = $('#ev-title', m).value.trim();
      if (!title) { toast('Give the event a title'); return; }
      addEvent({ date: iso, title, time: $('#ev-time', m).value, notes: $('#ev-notes', m).value.trim() });
      closeModal(); App.refresh(); toast('Event added');
    };
    m.addEventListener('click', (e) => {
      if (e.target.getAttribute('data-act') === 'del-ev') {
        const row = e.target.closest('[data-eid]');
        removeEvent(row.getAttribute('data-eid'));
        closeModal(); App.refresh();
      }
    });
    $('#ev-title', m).focus();
  }

  function upcoming(n) {
    const today = todayISO();
    return S().events.filter(e => e.date >= today)
      .sort((a, b) => a.date === b.date ? (a.time || '99').localeCompare(b.time || '99') : a.date.localeCompare(b.date))
      .slice(0, n);
  }

  function render(root) {
    const now = new Date();
    if (viewYear == null) { viewYear = now.getFullYear(); viewMonth = now.getMonth(); }
    const first = new Date(viewYear, viewMonth, 1);
    const startShift = (first.getDay() + 6) % 7; // Monday-based
    const gridStart = new Date(viewYear, viewMonth, 1 - startShift);
    const cells = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
      cells.push(d);
    }
    const todayIso = todayISO();

    root.innerHTML =
      '<div class="view-head"><div><h1>📅 Calendar</h1>' +
      '<div class="sub">' + MONTHS[viewMonth] + ' ' + viewYear + '</div></div>' +
      '<div class="row">' +
      '<button class="ghost-btn" id="cal-prev">←</button>' +
      '<button class="ghost-btn" id="cal-today">Today</button>' +
      '<button class="ghost-btn" id="cal-next">→</button></div></div>' +
      '<div class="card"><div class="cal-grid">' +
      DOW.map(d => '<div class="cal-dow">' + d + '</div>').join('') +
      cells.map(d => {
        const iso = toISO(d);
        const inMonth = d.getMonth() === viewMonth;
        const evs = eventsOn(iso);
        const tks = tasksOn(iso);
        const shown = evs.slice(0, 2);
        const extra = evs.length - shown.length;
        return '<div class="cal-cell' + (inMonth ? '' : ' other') + (iso === todayIso ? ' today' : '') + '" data-date="' + iso + '">' +
          '<span class="d">' + d.getDate() + '</span>' +
          shown.map(e => '<span class="cal-ev">' + (e.time ? esc(e.time) + ' ' : '') + esc(e.title) + '</span>').join('') +
          (tks.length ? '<span class="cal-ev task">' + plural(tks.length, 'task') + '</span>' : '') +
          (extra > 0 ? '<span class="cal-more">+' + extra + ' more</span>' : '') +
          '</div>';
      }).join('') +
      '</div></div>' +
      '<div class="card"><h2>Upcoming</h2>' +
      (upcoming(6).length
        ? upcoming(6).map(e => '<div class="task-item"><span>🗓</span><div class="t-title">' + esc(e.title) + '</div>' +
          '<div class="t-meta"><span class="badge purple">' + esc(relDay(e.date)) + (e.time ? ' · ' + esc(e.time) : '') + '</span></div></div>').join('')
        : '<div class="empty">No upcoming events — click any day to add one.</div>') +
      '</div>';

    $('#cal-prev', root).onclick = () => { viewMonth--; if (viewMonth < 0) { viewMonth = 11; viewYear--; } App.refresh(); };
    $('#cal-next', root).onclick = () => { viewMonth++; if (viewMonth > 11) { viewMonth = 0; viewYear++; } App.refresh(); };
    $('#cal-today', root).onclick = () => { viewYear = now.getFullYear(); viewMonth = now.getMonth(); App.refresh(); };
    $$('.cal-cell', root).forEach(c => c.onclick = () => openDay(c.getAttribute('data-date')));
  }

  return { render, openDay, upcoming, addEvent };
})();

Views.calendar = { icon: '📅', label: 'Calendar', render: (root) => Cal.render(root) };
