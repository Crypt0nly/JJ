/* ============ Spanish daily coach ============ */
'use strict';
window.Views = window.Views || {};

const Spanish = (() => {
  const S = () => Store.state.spanish;
  const DATA = () => window.SPANISH_LESSONS || [];
  let tab = 'today';
  let session = null;

  function lessonByDay(day) { return DATA().find(l => l.day === day); }
  function currentLesson() { return lessonByDay(S().current); }
  function isDone(day) { return !!S().completed[day]; }
  function allDone() { return DATA().length > 0 && DATA().every(l => isDone(l.day)); }

  function completeLesson(lesson) {
    if (isDone(lesson.day)) return;
    S().completed[lesson.day] = todayISO();
    lesson.vocab.forEach(v => LangCore.addWord(S(), 'es:' + v.es, v.es, v.en, v.pron));
    LangCore.markPractice(S());
    if (S().current === lesson.day) S().current = lesson.day + 1;
    Store.save();
    toast('🇪🇸 ¡Muy bien! Lesson ' + lesson.day + ' complete — ' + lesson.vocab.length + ' words added to your deck');
  }

  /* ---- summary for dashboard ---- */
  function summary() {
    const lesson = currentLesson();
    return {
      streak: LangCore.streak(S()),
      practicedToday: LangCore.practicedToday(S()),
      due: LangCore.dueCards(S()).length,
      lessonLabel: allDone() ? 'All ' + DATA().length + ' lessons done — review mode' :
        lesson ? 'Day ' + lesson.day + ': ' + lesson.theme : 'Lesson data missing',
      words: LangCore.deckSize(S()),
    };
  }

  /* ---- views ---- */
  function todayTab() {
    const lesson = currentLesson();
    if (!lesson) {
      return '<div class="card">' +
        (allDone()
          ? '<div class="center" style="padding:20px 0"><div style="font-size:44px">🏆</div><h2 style="justify-content:center">Curso completado</h2>' +
            '<p class="muted">You finished all ' + DATA().length + ' lessons! Keep your ' + LangCore.deckSize(S()) + ' words alive in the Review tab.</p></div>'
          : '<div class="empty">Lesson data not loaded.</div>') + '</div>';
    }
    return '<div class="card"><div class="spread">' +
      '<h2>Day ' + lesson.day + ' — ' + esc(lesson.theme) + '</h2>' +
      '<span class="badge purple">' + esc(lesson.level) + '</span></div>' +
      '<div class="section-title">Vocabulary</div>' +
      '<table class="vocab-table">' + lesson.vocab.map(v =>
        '<tr><td class="w">' + esc(v.es) + '</td><td>' + esc(v.en) + '</td><td class="p">' + esc(v.pron) + '</td></tr>').join('') +
      '</table>' +
      '<div class="section-title">Phrases</div>' +
      lesson.phrases.map(p => '<div class="phrase"><div class="l1">' + esc(p.es) + '</div><div class="l2">' + esc(p.en) + '</div></div>').join('') +
      '<div class="section-title">Grammar — ' + esc(lesson.grammar.title) + '</div>' +
      '<div class="grammar-box"><p style="margin:0 0 8px">' + esc(lesson.grammar.explanation) + '</p>' +
      lesson.grammar.examples.map(ex => '<div class="small"><b>' + esc(ex.es) + '</b> — <span class="muted">' + esc(ex.en) + '</span></div>').join('') +
      '</div>' +
      '<div class="section-title">Quiz</div>' +
      '<div id="es-quiz">' + LangCore.quizHTML(lesson.quiz) + '</div>' +
      '<div class="row" style="margin-top:16px">' +
      '<button class="btn" id="es-complete"' + (isDone(lesson.day) ? ' disabled' : '') + '>' +
      (isDone(lesson.day) ? '✔ Completed' : '✅ Mark lesson complete') + '</button>' +
      '<span class="small faint">Completing adds the vocab to your flashcard deck.</span></div>' +
      '</div>';
  }

  function reviewTab() {
    if (!session) session = LangCore.makeSession(S());
    return '<div class="card" id="es-session">' + LangCore.sessionHTML(session) + '</div>';
  }

  function progressTab() {
    const acc = LangCore.accuracy(S());
    const doneCount = Object.keys(S().completed).length;
    return '<div class="card"><h2>Progress</h2>' +
      '<div class="chip-row" style="margin:0 0 14px">' +
      '<span class="chip">🔥 <b>' + LangCore.streak(S()) + '</b> day streak</span>' +
      '<span class="chip">📚 <b>' + doneCount + '</b>/' + DATA().length + ' lessons</span>' +
      '<span class="chip">🗂 <b>' + LangCore.deckSize(S()) + '</b> words in deck</span>' +
      '<span class="chip">📆 <b>' + LangCore.dueCards(S()).length + '</b> due today</span>' +
      (acc != null ? '<span class="chip">🎯 <b>' + acc + '%</b> quiz accuracy</span>' : '') +
      '</div>' +
      LangCore.progressGrid(S(), DATA().length, isDone) +
      '<div class="section-title">Practice — last 4 weeks</div>' +
      LangCore.practiceStrip(S()) +
      '</div>' +
      '<div class="card"><h2>Jump to a lesson</h2><div class="small muted" style="margin-bottom:10px">Redo any completed lesson, or skip ahead if it’s too easy.</div>' +
      '<div class="row"><select id="es-jump">' +
      DATA().map(l => '<option value="' + l.day + '"' + (l.day === S().current ? ' selected' : '') + '>Day ' + l.day + ' — ' + esc(l.theme) + (isDone(l.day) ? ' ✔' : '') + '</option>').join('') +
      '</select><button class="btn secondary" id="es-jump-go">Open</button></div></div>';
  }

  function render(root) {
    // rebuild the session on every full render: grading re-draws locally without
    // passing here, while navigation/import/reset/midnight must not show stale cards
    if (tab === 'review') session = LangCore.makeSession(S());
    const sum = summary();
    root.innerHTML =
      '<div class="view-head"><div><h1>🇪🇸 Español</h1>' +
      '<div class="sub">🔥 ' + plural(sum.streak, 'day') + ' streak · ' + sum.words + ' words learned' +
      (sum.practicedToday ? ' · practiced today ✔' : '') + '</div></div></div>' +
      '<div class="lang-tabs">' +
      [['today', '📖 Today’s lesson'], ['review', '🃏 Review' + (sum.due ? ' (' + sum.due + ')' : '')], ['progress', '📊 Progress']]
        .map(([k, l]) => '<button class="lang-tab' + (tab === k ? ' active' : '') + '" data-tab="' + k + '">' + l + '</button>').join('') +
      '</div>' +
      '<div id="es-body">' + (tab === 'today' ? todayTab() : tab === 'review' ? reviewTab() : progressTab()) + '</div>';

    $$('.lang-tab', root).forEach(b => b.onclick = () => {
      tab = b.getAttribute('data-tab');
      App.refresh(); // render() builds a fresh review session
    });

    if (tab === 'today') {
      const lesson = currentLesson();
      if (lesson) {
        LangCore.wireQuiz($('#es-quiz', root), lesson.quiz, S(), null);
        $('#es-complete', root).onclick = () => { completeLesson(lesson); App.refresh(); };
      }
    } else if (tab === 'review') {
      const box = $('#es-session', root);
      const rerender = () => { box.innerHTML = LangCore.sessionHTML(session); };
      LangCore.wireSession(box, session, S(), rerender);
    } else {
      $('#es-jump-go', root).onclick = () => {
        S().current = Number($('#es-jump', root).value);
        Store.save();
        tab = 'today';
        App.refresh();
      };
    }
  }

  return { render, summary };
})();

Views.spanish = { icon: '🇪🇸', label: 'Español', render: (root) => Spanish.render(root) };
