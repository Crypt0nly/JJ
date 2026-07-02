/* ============ Russian daily challenges (A1 → A2) ============ */
'use strict';
window.Views = window.Views || {};

const Russian = (() => {
  const S = () => Store.state.russian;
  const DATA = () => window.RUSSIAN_CHALLENGES || [];
  let tab = 'today';
  let session = null;

  const ALPHABET = [
    ['А а', 'a — car'], ['Б б', 'b — bat'], ['В в', 'v — van'], ['Г г', 'g — go'],
    ['Д д', 'd — dog'], ['Е е', 'ye — yes'], ['Ё ё', 'yo — yolk'], ['Ж ж', 'zh — measure'],
    ['З з', 'z — zoo'], ['И и', 'ee — see'], ['Й й', 'y — boy'], ['К к', 'k — kit'],
    ['Л л', 'l — lamp'], ['М м', 'm — map'], ['Н н', 'n — not'], ['О о', 'o — more'],
    ['П п', 'p — pet'], ['Р р', 'r — rolled r'], ['С с', 's — sun'], ['Т т', 't — top'],
    ['У у', 'oo — boot'], ['Ф ф', 'f — fun'], ['Х х', 'kh — loch'], ['Ц ц', 'ts — cats'],
    ['Ч ч', 'ch — chat'], ['Ш ш', 'sh — shut'], ['Щ щ', 'shch — fresh cheese'], ['Ъ ъ', 'hard sign'],
    ['Ы ы', 'i — bit (deep)'], ['Ь ь', 'soft sign'], ['Э э', 'e — met'], ['Ю ю', 'yu — you'],
    ['Я я', 'ya — yard'],
  ];

  const FOCUS_BADGE = {
    alphabet: 'cyan', vocab: 'blue', grammar: 'purple', phrases: 'green',
    listening: 'amber', speaking: 'red', writing: 'amber', review: 'purple', culture: 'green',
  };

  function challengeByDay(day) { return DATA().find(c => c.day === day); }
  function current() { return challengeByDay(S().current); }
  function isDone(day) { return !!S().completed[day]; }
  function allDone() { return DATA().length > 0 && DATA().every(c => isDone(c.day)); }

  function complete(ch) {
    if (isDone(ch.day)) return;
    S().completed[ch.day] = todayISO();
    ch.items.forEach(it => LangCore.addWord(S(), 'ru:' + it.ru, it.ru, it.en, it.translit));
    LangCore.markPractice(S());
    if (S().current === ch.day) S().current = ch.day + 1;
    Store.save();
    toast('🇷🇺 Отлично! Challenge ' + ch.day + ' complete');
  }

  function summary() {
    const ch = current();
    return {
      streak: LangCore.streak(S()),
      practicedToday: LangCore.practicedToday(S()),
      due: LangCore.dueCards(S()).length,
      lessonLabel: allDone() ? 'All ' + DATA().length + ' challenges done — review mode' :
        ch ? 'Day ' + ch.day + ': ' + ch.title : 'Challenge data missing',
      words: LangCore.deckSize(S()),
    };
  }

  function todayTab() {
    const ch = current();
    if (!ch) {
      return '<div class="card">' +
        (allDone()
          ? '<div class="center" style="padding:20px 0"><div style="font-size:44px">🏆</div><h2 style="justify-content:center">Все задания выполнены!</h2>' +
            '<p class="muted">You finished all ' + DATA().length + ' challenges. Keep reviewing your ' + LangCore.deckSize(S()) + ' words.</p></div>'
          : '<div class="empty">Challenge data not loaded.</div>') + '</div>';
    }
    return '<div class="card"><div class="spread">' +
      '<h2>Day ' + ch.day + ' — ' + esc(ch.title) + '</h2>' +
      '<span class="badge ' + (FOCUS_BADGE[ch.focus] || 'blue') + '">' + esc(ch.focus) + '</span></div>' +
      '<div class="task-callout">🎯 ' + esc(ch.task) + '</div>' +
      '<div class="section-title">Today’s material</div>' +
      '<table class="vocab-table">' + ch.items.map(it =>
        '<tr><td class="w">' + esc(it.ru) + '</td><td>' + esc(it.en) + '</td><td class="p">' + esc(it.translit) + '</td></tr>').join('') +
      '</table>' +
      '<div class="grammar-box" style="margin-top:14px">💡 ' + esc(ch.tip) + '</div>' +
      '<div class="section-title">Quiz</div>' +
      '<div id="ru-quiz">' + LangCore.quizHTML(ch.quiz) + '</div>' +
      '<div class="row" style="margin-top:16px">' +
      '<button class="btn" id="ru-complete"' + (isDone(ch.day) ? ' disabled' : '') + '>' +
      (isDone(ch.day) ? '✔ Completed' : '✅ Challenge done') + '</button>' +
      '<span class="small faint">Do the 🎯 task for real — that’s the challenge part!</span></div>' +
      '</div>';
  }

  function reviewTab() {
    if (!session) session = LangCore.makeSession(S());
    return '<div class="card" id="ru-session">' + LangCore.sessionHTML(session) + '</div>';
  }

  function progressTab() {
    const acc = LangCore.accuracy(S());
    const doneCount = Object.keys(S().completed).length;
    return '<div class="card"><h2>Progress</h2>' +
      '<div class="chip-row" style="margin:0 0 14px">' +
      '<span class="chip">🔥 <b>' + LangCore.streak(S()) + '</b> day streak</span>' +
      '<span class="chip">🧩 <b>' + doneCount + '</b>/' + DATA().length + ' challenges</span>' +
      '<span class="chip">🗂 <b>' + LangCore.deckSize(S()) + '</b> words in deck</span>' +
      '<span class="chip">📆 <b>' + LangCore.dueCards(S()).length + '</b> due today</span>' +
      (acc != null ? '<span class="chip">🎯 <b>' + acc + '%</b> quiz accuracy</span>' : '') +
      '</div>' +
      LangCore.progressGrid(S(), DATA().length, isDone) +
      '<div class="section-title">Practice — last 4 weeks</div>' +
      LangCore.practiceStrip(S()) +
      '</div>' +
      '<div class="card"><h2>Jump to a challenge</h2>' +
      '<div class="row"><select id="ru-jump">' +
      DATA().map(c => '<option value="' + c.day + '"' + (c.day === S().current ? ' selected' : '') + '>Day ' + c.day + ' — ' + esc(c.title) + (isDone(c.day) ? ' ✔' : '') + '</option>').join('') +
      '</select><button class="btn secondary" id="ru-jump-go">Open</button></div></div>' +
      '<div class="card"><h2>Азбука — Cyrillic reference</h2><div class="alpha-grid">' +
      ALPHABET.map(([l, s]) => '<div class="alpha-cell"><div class="l">' + l + '</div><div class="s">' + s + '</div></div>').join('') +
      '</div></div>';
  }

  function render(root) {
    // rebuild the session on every full render — see the note in spanish.js
    if (tab === 'review') session = LangCore.makeSession(S());
    const sum = summary();
    root.innerHTML =
      '<div class="view-head"><div><h1>🇷🇺 Русский</h1>' +
      '<div class="sub">🔥 ' + plural(sum.streak, 'day') + ' streak · ' + sum.words + ' words' +
      (sum.practicedToday ? ' · practiced today ✔' : '') + '</div></div></div>' +
      '<div class="lang-tabs">' +
      [['today', '🧩 Today’s challenge'], ['review', '🃏 Review' + (sum.due ? ' (' + sum.due + ')' : '')], ['progress', '📊 Progress']]
        .map(([k, l]) => '<button class="lang-tab' + (tab === k ? ' active' : '') + '" data-tab="' + k + '">' + l + '</button>').join('') +
      '</div>' +
      '<div id="ru-body">' + (tab === 'today' ? todayTab() : tab === 'review' ? reviewTab() : progressTab()) + '</div>';

    $$('.lang-tab', root).forEach(b => b.onclick = () => {
      tab = b.getAttribute('data-tab');
      App.refresh(); // render() builds a fresh review session
    });

    if (tab === 'today') {
      const ch = current();
      if (ch) {
        LangCore.wireQuiz($('#ru-quiz', root), ch.quiz, S(), null);
        $('#ru-complete', root).onclick = () => { complete(ch); App.refresh(); };
      }
    } else if (tab === 'review') {
      const box = $('#ru-session', root);
      const rerender = () => { box.innerHTML = LangCore.sessionHTML(session); };
      LangCore.wireSession(box, session, S(), rerender);
    } else {
      $('#ru-jump-go', root).onclick = () => {
        S().current = Number($('#ru-jump', root).value);
        Store.save();
        tab = 'today';
        App.refresh();
      };
    }
  }

  return { render, summary };
})();

Views.russian = { icon: '🇷🇺', label: 'Русский', render: (root) => Russian.render(root) };
