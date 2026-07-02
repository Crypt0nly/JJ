/* ============ goals & weekly plan ============ */
'use strict';
window.Views = window.Views || {};

const Plan = (() => {
  const S = () => Store.state;
  const AREAS = [
    ['health', '💪 Health'], ['career', '💼 Career / Work'], ['learning', '📚 Learning'],
    ['content', '🎬 Content'], ['finance', '💰 Finance'], ['relationships', '❤️ Relationships'],
    ['mind', '🧘 Mind'],
  ];
  const areaLabel = (k) => (AREAS.find(a => a[0] === k) || ['', k])[1];

  /* ---- weekly plan ---- */
  function week(weekIso) {
    const w = S().weekly[weekIso] = S().weekly[weekIso] || {
      priorities: [{ text: '', done: false }, { text: '', done: false }, { text: '', done: false }],
      intention: '', wentWell: '', improve: '',
    };
    return w;
  }

  /* ---- goals ---- */
  function addGoal(data) {
    S().goals.push(Object.assign({
      id: uid(), area: 'health', title: '', why: '', deadline: '',
      milestones: [], status: 'active', createdAt: todayISO(),
    }, data));
    Store.save();
  }
  function goalProgress(g) {
    if (!g.milestones.length) return g.status === 'done' ? 100 : 0;
    return pct(g.milestones.filter(m => m.done).length, g.milestones.length);
  }

  function openGoalModal(id) {
    const g = id ? S().goals.find(x => x.id === id) : null;
    const m = openModal(
      '<h2>' + (g ? 'Edit goal' : 'New goal') + '</h2>' +
      '<div class="form-grid">' +
      '<label class="field full">Goal<input id="gf-title" maxlength="120" value="' + esc(g ? g.title : '') + '" placeholder="e.g. Run a half marathon"></label>' +
      '<label class="field">Life area<select id="gf-area">' +
      AREAS.map(a => '<option value="' + a[0] + '"' + (g && g.area === a[0] ? ' selected' : '') + '>' + a[1] + '</option>').join('') +
      '</select></label>' +
      '<label class="field">Target date<input type="date" id="gf-deadline" value="' + esc(g ? g.deadline : '') + '"></label>' +
      '<label class="field full">Why does this matter?<textarea id="gf-why" maxlength="300">' + esc(g ? g.why : '') + '</textarea></label>' +
      '<label class="field full">Milestones (one per line)<textarea id="gf-miles" maxlength="1000" placeholder="Sign up for the race\nRun 5k without stopping\nRun 10k">' +
      esc(g ? g.milestones.map(x => x.text).join('\n') : '') + '</textarea></label>' +
      '</div><div class="modal-actions">' +
      (g ? '<button class="btn danger" id="gf-del">Delete</button>' : '') +
      '<button class="ghost-btn" id="gf-cancel">Cancel</button>' +
      '<button class="btn" id="gf-save">Save</button></div>'
    );
    $('#gf-cancel', m).onclick = closeModal;
    if (g) $('#gf-del', m).onclick = () => {
      if (confirm('Delete this goal?')) {
        S().goals = S().goals.filter(x => x.id !== g.id);
        Store.save(); closeModal(); App.refresh();
      }
    };
    $('#gf-save', m).onclick = () => {
      const title = $('#gf-title', m).value.trim();
      if (!title) { toast('Give the goal a title'); return; }
      const lines = $('#gf-miles', m).value.split('\n').map(s => s.trim()).filter(Boolean);
      const milestones = lines.map(text => {
        const old = g && g.milestones.find(x => x.text === text);
        return { text, done: old ? old.done : false };
      });
      const data = {
        title, area: $('#gf-area', m).value, deadline: $('#gf-deadline', m).value,
        why: $('#gf-why', m).value.trim(), milestones,
      };
      if (g) { Object.assign(g, data); Store.save(); }
      else addGoal(data);
      closeModal(); App.refresh();
    };
    $('#gf-title', m).focus();
  }

  function goalCard(g) {
    const prog = goalProgress(g);
    const dl = g.deadline ? daysBetween(todayISO(), g.deadline) : null;
    return '<div class="card" data-gid="' + g.id + '">' +
      '<div class="spread"><div>' +
      '<span class="badge purple">' + esc(areaLabel(g.area)) + '</span> ' +
      (g.status === 'done' ? '<span class="badge green">✔ achieved</span>' : '') +
      '<h2 style="margin:8px 0 2px">' + esc(g.title) + '</h2>' +
      (g.why ? '<div class="small muted">' + esc(g.why) + '</div>' : '') +
      '</div><div class="row">' +
      (dl != null ? '<span class="chip small" title="' + esc(g.deadline) + '">' + (dl >= 0 ? dl + 'd left' : Math.abs(dl) + 'd past') + '</span>' : '') +
      '<button class="icon-btn" data-act="edit-goal" title="Edit">✏️</button></div></div>' +
      '<div class="row" style="margin:10px 0 6px"><div class="progress" style="flex:1"><div style="width:' + prog + '%"></div></div>' +
      '<b class="small">' + prog + '%</b></div>' +
      g.milestones.map((ms, i) =>
        '<div class="milestone' + (ms.done ? ' done' : '') + '">' +
        '<input type="checkbox" data-act="ms" data-i="' + i + '"' + (ms.done ? ' checked' : '') + '>' +
        '<span>' + esc(ms.text) + '</span></div>').join('') +
      (g.milestones.length === 0 ? '<div class="small faint">No milestones — edit the goal to add steps.</div>' : '') +
      '</div>';
  }

  function render(root) {
    const wk = startOfWeekISO(todayISO());
    const w = week(wk);
    const active = S().goals.filter(g => g.status !== 'done');
    const done = S().goals.filter(g => g.status === 'done');

    root.innerHTML =
      '<div class="view-head"><div><h1>🧭 Plan</h1>' +
      '<div class="sub">Design the weeks that build your best self</div></div>' +
      '<button class="btn" id="goal-new">＋ New goal</button></div>' +

      '<div class="card"><h2>This week’s top 3 <span class="count">' + fmtDateShort(wk) + ' – ' + fmtDateShort(addDaysISO(wk, 6)) + '</span></h2>' +
      w.priorities.map((p, i) =>
        '<div class="task-item">' +
        '<input type="checkbox" data-act="prio-done" data-i="' + i + '"' + (p.done ? ' checked' : '') + (p.text ? '' : ' disabled') + '>' +
        '<input data-act="prio-text" data-i="' + i + '" value="' + esc(p.text) + '" placeholder="Priority ' + (i + 1) + ' — what would make this week a win?" ' +
        'style="flex:1;border:none;background:none;padding:4px 0;font-weight:600;' + (p.done ? 'text-decoration:line-through;color:var(--text-faint)' : '') + '" maxlength="120">' +
        '</div>').join('') +
      '<label class="field" style="margin-top:10px">Intention for the week' +
      '<input id="wk-intention" value="' + esc(w.intention) + '" placeholder="e.g. Consistency over intensity" maxlength="140"></label>' +
      '</div>' +

      '<div class="card"><h2>Weekly review</h2><div class="grid-2">' +
      '<label class="field">What went well?<textarea id="wk-well" maxlength="600">' + esc(w.wentWell) + '</textarea></label>' +
      '<label class="field">What to improve?<textarea id="wk-improve" maxlength="600">' + esc(w.improve) + '</textarea></label>' +
      '</div><div class="small faint" style="margin-top:6px">Fill this in on Sunday — honest reviews are how you level up.</div></div>' +

      '<div class="section-title">Active goals <span class="faint">' + active.length + '</span></div>' +
      (active.length ? '<div class="stack">' + active.map(goalCard).join('') + '</div>'
        : '<div class="card"><div class="empty">No goals yet. Set one clear goal per life area you care about.</div></div>') +
      (done.length ? '<div class="section-title">Achieved 🏆</div><div class="stack">' + done.map(goalCard).join('') + '</div>' : '');

    $('#goal-new', root).onclick = () => openGoalModal(null);
    $('#wk-intention', root).addEventListener('change', e => { w.intention = e.target.value; Store.save(); });
    $('#wk-well', root).addEventListener('change', e => { w.wentWell = e.target.value; Store.save(); });
    $('#wk-improve', root).addEventListener('change', e => { w.improve = e.target.value; Store.save(); });

    root.addEventListener('change', (e) => {
      const act = e.target.getAttribute('data-act');
      if (act === 'prio-text') {
        w.priorities[Number(e.target.getAttribute('data-i'))].text = e.target.value.trim();
        Store.save(); App.refresh();
      } else if (act === 'prio-done') {
        w.priorities[Number(e.target.getAttribute('data-i'))].done = e.target.checked;
        Store.save(); App.refresh();
      } else if (act === 'ms') {
        const card = e.target.closest('[data-gid]');
        const g = S().goals.find(x => x.id === card.getAttribute('data-gid'));
        if (!g) return;
        g.milestones[Number(e.target.getAttribute('data-i'))].done = e.target.checked;
        if (g.milestones.length && g.milestones.every(ms => ms.done)) {
          g.status = 'done';
          toast('🏆 Goal achieved: ' + g.title);
        } else {
          g.status = 'active';
        }
        Store.save(); App.refresh();
      }
    });
    root.addEventListener('click', (e) => {
      if (e.target.getAttribute('data-act') === 'edit-goal') {
        const card = e.target.closest('[data-gid]');
        openGoalModal(card.getAttribute('data-gid'));
      }
    });
  }

  return { render, week, openGoalModal };
})();

Views.plan = { icon: '🧭', label: 'Plan', render: (root) => Plan.render(root) };
