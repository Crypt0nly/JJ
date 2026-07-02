/* ============ tasks & reminders ============ */
'use strict';
window.Views = window.Views || {};

const Tasks = (() => {
  const S = () => Store.state;

  function add(data) {
    const t = Object.assign({
      id: uid(), title: '', notes: '', due: '', time: '', priority: 'med',
      repeat: 'none', tag: '', done: false, anchorDay: 0,
      createdAt: new Date().toISOString(), completedAt: null, notifiedAt: null,
    }, data);
    if (!t.title.trim()) return null;
    if (t.repeat === 'monthly' && t.due && !t.anchorDay) t.anchorDay = fromISO(t.due).getDate();
    S().tasks.push(t);
    Store.save();
    return t;
  }

  function update(id, data) {
    const t = S().tasks.find(x => x.id === id);
    if (!t) return;
    const dueChanged = (data.due !== undefined && data.due !== t.due) || (data.time !== undefined && data.time !== t.time);
    Object.assign(t, data);
    if (dueChanged) t.notifiedAt = null;
    if (t.repeat === 'monthly' && t.due && (dueChanged || !t.anchorDay)) t.anchorDay = fromISO(t.due).getDate();
    Store.save();
  }

  function remove(id) {
    S().tasks = S().tasks.filter(x => x.id !== id);
    Store.save();
  }

  /* anchorDay keeps monthly tasks pinned to their original day-of-month
     (a task on the 31st clamps to Feb 28 but returns to the 31st in March) */
  function nextDue(due, repeat, anchorDay) {
    const today = todayISO();
    let next = due || today;
    do {
      if (repeat === 'daily') next = addDaysISO(next, 1);
      else if (repeat === 'weekly') next = addDaysISO(next, 7);
      else if (repeat === 'monthly') {
        const d = fromISO(next);
        const target = anchorDay || fromISO(due || today).getDate();
        d.setDate(1);
        d.setMonth(d.getMonth() + 1);
        const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
        d.setDate(Math.min(target, last));
        next = toISO(d);
      }
      else return null;
    } while (next <= today);
    return next;
  }

  /* the spawned next occurrence of a recurring task, if it's still open and untouched */
  function findSpawned(t) {
    const nd = nextDue(t.due, t.repeat, t.anchorDay);
    return S().tasks.find(x =>
      !x.done && x.id !== t.id && x.title === t.title && x.repeat === t.repeat &&
      x.due === nd && x.time === t.time);
  }

  function toggle(id) {
    const t = S().tasks.find(x => x.id === id);
    if (!t) return;
    t.done = !t.done;
    t.completedAt = t.done ? new Date().toISOString() : null;
    if (t.repeat && t.repeat !== 'none') {
      if (t.done) {
        if (!findSpawned(t)) { // re-completing after an undo must not duplicate
          add({
            title: t.title, notes: t.notes, due: nextDue(t.due, t.repeat, t.anchorDay), time: t.time,
            priority: t.priority, repeat: t.repeat, tag: t.tag, anchorDay: t.anchorDay,
          });
          toast('🔁 Next "' + t.title + '" scheduled');
        }
      } else {
        const spawned = findSpawned(t); // undo: retract the occurrence we just spawned
        if (spawned) S().tasks = S().tasks.filter(x => x.id !== spawned.id);
      }
    }
    Store.save();
  }

  /* called every tick from app.js */
  function checkReminders() {
    const now = new Date();
    const nowISO = todayISO();
    const nowHM = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    let changed = false;
    for (const t of S().tasks) {
      if (t.done || !t.due || !t.time || t.notifiedAt) continue;
      if (t.due < nowISO || (t.due === nowISO && t.time <= nowHM)) {
        t.notifiedAt = now.toISOString();
        notify('⏰ ' + t.title, 'Due ' + (t.due === nowISO ? 'now' : fmtDate(t.due)) + ' at ' + t.time);
        beep();
        changed = true;
      }
    }
    if (changed) Store.save();
  }

  /* ---------- rendering ---------- */
  const PRIO_LABEL = { high: 'High', med: 'Medium', low: 'Low' };

  function taskRow(t) {
    const meta = [];
    if (t.due) {
      const overdue = !t.done && t.due < todayISO();
      meta.push('<span class="badge ' + (overdue ? 'red' : t.due === todayISO() ? 'blue' : 'purple') + '">' +
        esc(relDay(t.due)) + (t.time ? ' · ' + esc(t.time) : '') + '</span>');
    }
    if (t.repeat && t.repeat !== 'none') meta.push('<span class="badge cyan">🔁 ' + esc(t.repeat) + '</span>');
    if (t.tag) meta.push('<span class="badge amber">#' + esc(t.tag) + '</span>');
    return '<div class="task-item' + (t.done ? ' done' : '') + '" data-id="' + t.id + '">' +
      '<input type="checkbox" data-act="toggle" ' + (t.done ? 'checked' : '') + '>' +
      '<span class="prio-dot prio-' + esc(t.priority) + '" title="' + (PRIO_LABEL[t.priority] || '') + ' priority"></span>' +
      '<div class="t-title">' + esc(t.title) +
      (t.notes ? '<div class="small faint">' + esc(t.notes) + '</div>' : '') + '</div>' +
      '<div class="t-meta">' + meta.join('') +
      '<button class="icon-btn" data-act="edit" title="Edit">✏️</button>' +
      '<button class="icon-btn" data-act="del" title="Delete">🗑</button></div></div>';
  }

  function grouped() {
    const today = todayISO(), tomorrow = addDaysISO(today, 1), weekEnd = addDaysISO(today, 7);
    const open = S().tasks.filter(t => !t.done);
    const cmp = (a, b) =>
      (a.due || '9999') < (b.due || '9999') ? -1 : (a.due || '9999') > (b.due || '9999') ? 1 :
      (a.time || '99') < (b.time || '99') ? -1 : (a.time || '99') > (b.time || '99') ? 1 :
      ({ high: 0, med: 1, low: 2 }[a.priority] - { high: 0, med: 1, low: 2 }[b.priority]);
    open.sort(cmp);
    return [
      ['🔥 Overdue', open.filter(t => t.due && t.due < today)],
      ['Today', open.filter(t => t.due === today)],
      ['Tomorrow', open.filter(t => t.due === tomorrow)],
      ['Next 7 days', open.filter(t => t.due && t.due > tomorrow && t.due <= weekEnd)],
      ['Later', open.filter(t => t.due && t.due > weekEnd)],
      ['Someday', open.filter(t => !t.due)],
    ];
  }

  function openEdit(id) {
    const t = id ? S().tasks.find(x => x.id === id) : null;
    const m = openModal(
      '<h2>' + (t ? 'Edit task' : 'New task') + '</h2>' +
      '<div class="form-grid">' +
      '<label class="field full">Title<input id="tf-title" maxlength="140" value="' + esc(t ? t.title : '') + '" placeholder="What needs to be done?"></label>' +
      '<label class="field">Due date<input type="date" id="tf-due" value="' + esc(t ? t.due : todayISO()) + '"></label>' +
      '<label class="field">Time (for reminder)<input type="time" id="tf-time" value="' + esc(t ? t.time : '') + '"></label>' +
      '<label class="field">Priority<select id="tf-prio">' +
        ['high', 'med', 'low'].map(p => '<option value="' + p + '"' + (t && t.priority === p ? ' selected' : (!t && p === 'med' ? ' selected' : '')) + '>' + PRIO_LABEL[p] + '</option>').join('') +
      '</select></label>' +
      '<label class="field">Repeat<select id="tf-repeat">' +
        ['none', 'daily', 'weekly', 'monthly'].map(r => '<option value="' + r + '"' + (t && t.repeat === r ? ' selected' : '') + '>' + r[0].toUpperCase() + r.slice(1) + '</option>').join('') +
      '</select></label>' +
      '<label class="field">Tag<input id="tf-tag" maxlength="20" value="' + esc(t ? t.tag : '') + '" placeholder="e.g. gym, content"></label>' +
      '<label class="field full">Notes<textarea id="tf-notes" maxlength="500">' + esc(t ? t.notes : '') + '</textarea></label>' +
      '</div>' +
      '<div class="modal-actions">' +
      '<button class="ghost-btn" id="tf-cancel">Cancel</button>' +
      '<button class="btn" id="tf-save">' + (t ? 'Save' : 'Add task') + '</button></div>'
    );
    $('#tf-cancel', m).onclick = closeModal;
    $('#tf-save', m).onclick = () => {
      const data = {
        title: $('#tf-title', m).value.trim(),
        due: $('#tf-due', m).value,
        time: $('#tf-time', m).value,
        priority: $('#tf-prio', m).value,
        repeat: $('#tf-repeat', m).value,
        tag: $('#tf-tag', m).value.trim().replace(/^#/, ''),
        notes: $('#tf-notes', m).value.trim(),
      };
      if (!data.title) { toast('Give the task a title'); return; }
      if (t) update(t.id, data); else add(data);
      closeModal();
      App.refresh();
    };
    $('#tf-title', m).focus();
  }

  function render(root) {
    const groups = grouped();
    const doneTasks = S().tasks.filter(t => t.done)
      .sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || '')).slice(0, 15);
    const openCount = S().tasks.filter(t => !t.done).length;

    root.innerHTML =
      '<div class="view-head"><div><h1>✅ Tasks</h1><div class="sub">' + plural(openCount, 'open task') + '</div></div>' +
      '<button class="btn" id="task-new">＋ New task</button></div>' +
      '<div class="card"><div class="row" style="width:100%">' +
      '<input id="task-quick" placeholder="Quick add — press Enter (e.g. Call dentist)" style="flex:1;min-width:200px" maxlength="140">' +
      '<input type="date" id="task-quick-date" value="' + todayISO() + '">' +
      '<button class="btn secondary" id="task-quick-add">Add</button></div></div>' +
      '<div class="card" id="task-list">' +
      groups.map(([label, list]) => list.length
        ? '<div class="section-title">' + label + ' <span class="faint">' + list.length + '</span></div>' + list.map(taskRow).join('')
        : '').join('') +
      (openCount === 0 ? '<div class="empty">All clear! Add a task above. 🎉</div>' : '') +
      '</div>' +
      (doneTasks.length ?
        '<div class="card"><h2>Completed <span class="count">' + S().tasks.filter(t => t.done).length + '</span>' +
        '<span style="flex:1"></span><button class="ghost-btn" id="task-clear-done">Clear</button></h2>' +
        doneTasks.map(taskRow).join('') + '</div>' : '');

    $('#task-new', root).onclick = () => openEdit(null);
    const quick = $('#task-quick', root);
    const quickAdd = () => {
      const v = quick.value.trim();
      if (!v) return;
      add({ title: v, due: $('#task-quick-date', root).value });
      App.refresh();
      toast('Task added');
    };
    quick.addEventListener('keydown', e => { if (e.key === 'Enter') quickAdd(); });
    $('#task-quick-add', root).onclick = quickAdd;
    const clearBtn = $('#task-clear-done', root);
    if (clearBtn) clearBtn.onclick = () => {
      if (confirm('Remove all completed tasks?')) {
        S().tasks = S().tasks.filter(t => !t.done);
        Store.save(); App.refresh();
      }
    };
    root.addEventListener('click', (e) => {
      const act = e.target.getAttribute('data-act');
      if (!act) return;
      const row = e.target.closest('.task-item');
      if (!row) return;
      const id = row.getAttribute('data-id');
      if (act === 'toggle') { toggle(id); App.refresh(); }
      else if (act === 'edit') openEdit(id);
      else if (act === 'del') { if (confirm('Delete this task?')) { remove(id); App.refresh(); } }
    });
  }

  return { render, add, update, remove, toggle, openEdit, checkReminders };
})();

Views.tasks = { icon: '✅', label: 'Tasks', render: (root) => Tasks.render(root) };
