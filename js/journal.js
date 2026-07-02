/* ============ daily journal ============ */
'use strict';
window.Views = window.Views || {};

const Journal = (() => {
  const S = () => Store.state;
  const MOODS = ['😞', '😕', '😐', '🙂', '😄'];

  function entry(iso) { return S().journal[iso]; }
  function hasEntry(iso) { return !!entry(iso); }
  function streak() { return calcStreak(hasEntry); }

  function saveToday(data) {
    const iso = todayISO();
    S().journal[iso] = Object.assign(S().journal[iso] || { mood: 0 }, data, { ts: new Date().toISOString() });
    Store.save();
  }

  function moodBar() {
    const days = lastNDays(14);
    return '<div class="bars" style="height:70px">' +
      days.map(iso => {
        const e = entry(iso);
        const mood = e ? e.mood : 0;
        return '<div class="bar"><i style="height:' + (mood ? mood * 12 : 2) + 'px;' +
          (mood ? '' : 'background:var(--card-2);') + '" title="' + iso + (e ? ' — ' + MOODS[mood - 1] : '') + '"></i>' +
          '<span>' + fromISO(iso).getDate() + '</span></div>';
      }).join('') + '</div>';
  }

  function render(root) {
    const iso = todayISO();
    const e = entry(iso) || { mood: 0, gratitude: '', win: '', notes: '' };
    const past = Object.keys(S().journal).sort().reverse().filter(d => d !== iso).slice(0, 14);

    root.innerHTML =
      '<div class="view-head"><div><h1>📓 Journal</h1>' +
      '<div class="sub">🔥 ' + plural(streak(), 'day') + ' streak</div></div></div>' +

      '<div class="card"><h2>' + fmtDate(iso, true) + (hasEntry(iso) ? ' <span class="badge green">saved</span>' : '') + '</h2>' +
      '<div class="stack">' +
      '<div><div class="small muted" style="margin-bottom:6px;font-weight:700">How was today?</div>' +
      '<div class="mood-row">' + MOODS.map((m, i) =>
        '<button class="mood-btn' + (e.mood === i + 1 ? ' sel' : '') + '" data-mood="' + (i + 1) + '">' + m + '</button>').join('') +
      '</div></div>' +
      '<label class="field">🙏 One thing I’m grateful for' +
      '<input id="jn-gratitude" maxlength="200" value="' + esc(e.gratitude || '') + '" placeholder="Small things count"></label>' +
      '<label class="field">🏆 Win of the day' +
      '<input id="jn-win" maxlength="200" value="' + esc(e.win || '') + '" placeholder="What did you do well?"></label>' +
      '<label class="field">💭 Thoughts<textarea id="jn-notes" maxlength="3000" placeholder="Anything on your mind…">' + esc(e.notes || '') + '</textarea></label>' +
      '<div class="row"><button class="btn" id="jn-save">Save entry</button></div>' +
      '</div></div>' +

      '<div class="card"><h2>Mood — last 14 days</h2>' + moodBar() + '</div>' +

      (past.length ? '<div class="card"><h2>Past entries</h2>' +
        past.map(d => {
          const p = S().journal[d];
          return '<div class="journal-entry"><div class="spread"><b>' + fmtDate(d, true) + '</b>' +
            '<span style="font-size:20px">' + (p.mood ? MOODS[p.mood - 1] : '') + '</span></div>' +
            (p.win ? '<div class="small">🏆 ' + esc(p.win) + '</div>' : '') +
            (p.gratitude ? '<div class="small">🙏 ' + esc(p.gratitude) + '</div>' : '') +
            (p.notes ? '<div class="small muted" style="margin-top:4px;white-space:pre-wrap">' + esc(p.notes) + '</div>' : '') +
            '</div>';
        }).join('') + '</div>' : '');

    let mood = e.mood;
    $$('.mood-btn', root).forEach(b => b.onclick = () => {
      mood = Number(b.getAttribute('data-mood'));
      $$('.mood-btn', root).forEach(x => x.classList.remove('sel'));
      b.classList.add('sel');
    });
    $('#jn-save', root).onclick = () => {
      if (!mood) { toast('Pick a mood first 🙂'); return; }
      saveToday({
        mood,
        gratitude: $('#jn-gratitude', root).value.trim(),
        win: $('#jn-win', root).value.trim(),
        notes: $('#jn-notes', root).value.trim(),
      });
      toast('📓 Entry saved — see you tomorrow');
      App.refresh();
    };
  }

  return { render, streak, hasEntry };
})();

Views.journal = { icon: '📓', label: 'Journal', render: (root) => Journal.render(root) };
