/* ============ shared language-learning engine (SRS + quiz + streaks) ============ */
'use strict';

const LangCore = (() => {
  // Leitner boxes: days until next review per box (1-indexed)
  const INTERVALS = { 1: 1, 2: 2, 3: 4, 4: 7, 5: 15, 6: 30 };
  const MAX_BOX = 6;

  /* ---- SRS deck ---- */
  function addWord(langState, key, front, back, sub) {
    if (langState.srs[key]) return;
    langState.srs[key] = { front, back, sub: sub || '', box: 1, due: addDaysISO(todayISO(), 1), added: todayISO() };
  }

  function grade(langState, key, result) { // 'again' | 'good' | 'easy'
    const c = langState.srs[key];
    if (!c) return;
    if (result === 'again') c.box = 1;
    else if (result === 'good') c.box = Math.min(MAX_BOX, c.box + 1);
    else c.box = Math.min(MAX_BOX, c.box + 2);
    c.due = addDaysISO(todayISO(), INTERVALS[c.box]);
  }

  function dueCards(langState) {
    const t = todayISO();
    return Object.entries(langState.srs)
      .filter(([, c]) => c.due <= t)
      .map(([key, c]) => ({ key, card: c }));
  }

  function deckSize(langState) { return Object.keys(langState.srs).length; }

  /* ---- practice & streak ---- */
  function markPractice(langState) {
    langState.practice[todayISO()] = 1;
    Store.save();
  }
  function streak(langState) { return calcStreak(iso => !!langState.practice[iso]); }
  function practicedToday(langState) { return !!langState.practice[todayISO()]; }

  /* ---- quiz widget ---- */
  function quizHTML(quiz) {
    return '<div class="quiz-box">' +
      quiz.map((q, qi) =>
        '<div class="quiz-q" data-qi="' + qi + '"><div class="q">' + (qi + 1) + '. ' + esc(q.q) + '</div>' +
        q.options.map((o, oi) =>
          '<div class="quiz-opt" data-oi="' + oi + '">' + esc(o) + '</div>').join('') +
        '</div>').join('') +
      '<div class="row"><button class="btn" data-quiz-check>Check answers</button>' +
      '<span class="quiz-result small" style="font-weight:700"></span></div></div>';
  }

  /* wires the quiz inside `root`; calls onChecked(score, total) once */
  function wireQuiz(root, quiz, langState, onChecked) {
    let checked = false;
    root.addEventListener('click', (e) => {
      const opt = e.target.closest('.quiz-opt');
      if (opt && !checked) {
        $$('.quiz-opt', opt.parentElement).forEach(x => x.classList.remove('sel'));
        opt.classList.add('sel');
        return;
      }
      if (e.target.hasAttribute && e.target.hasAttribute('data-quiz-check') && !checked) {
        const qEls = $$('.quiz-q', root);
        if (!qEls.every(el => $('.quiz-opt.sel', el))) { toast('Answer all questions first'); return; }
        checked = true;
        let score = 0;
        qEls.forEach((el) => {
          const qi = Number(el.getAttribute('data-qi'));
          const correct = quiz[qi].answer;
          $$('.quiz-opt', el).forEach((o, oi) => {
            if (oi === correct) o.classList.add('correct');
            else if (o.classList.contains('sel')) o.classList.add('wrong');
          });
          if ($$('.quiz-opt', el)[correct].classList.contains('sel')) score++;
        });
        langState.quiz.asked += quiz.length;
        langState.quiz.correct += score;
        Store.save();
        const res = $('.quiz-result', root);
        if (res) {
          res.textContent = score + '/' + quiz.length + (score === quiz.length ? ' — perfect! 🎉' : score >= quiz.length - 1 ? ' — nice! 💪' : ' — review and retry tomorrow');
          res.style.color = score >= quiz.length - 1 ? 'var(--green)' : 'var(--amber)';
        }
        e.target.disabled = true;
        if (onChecked) onChecked(score, quiz.length);
      }
    });
  }

  /* ---- flashcard review session ---- */
  function makeSession(langState) {
    const due = shuffle(dueCards(langState)).slice(0, 20);
    let practiceMode = false;
    let cards = due;
    if (!cards.length) {
      practiceMode = true;
      cards = shuffle(Object.entries(langState.srs).map(([key, card]) => ({ key, card }))).slice(0, 10);
    }
    return { cards, idx: 0, flipped: false, graded: 0, practiceMode, finished: cards.length === 0 };
  }

  function sessionHTML(sess) {
    if (!sess.cards.length) {
      return '<div class="empty">Your review deck is empty — complete today’s lesson to add words. 📚</div>';
    }
    if (sess.finished) {
      return '<div class="center" style="padding:26px 0"><div style="font-size:44px">🎉</div>' +
        '<h2 style="justify-content:center">Review done!</h2>' +
        '<p class="muted">' + plural(sess.graded, 'card') + ' reviewed. Come back tomorrow — spaced repetition does the rest.</p></div>';
    }
    const { card } = sess.cards[sess.idx];
    const count = sess.idx + 1 + ' / ' + sess.cards.length;
    return '<div class="spread small muted"><span>' + (sess.practiceMode ? '🔁 Free practice (nothing due)' : '📆 Due today') + '</span><span>' + count + '</span></div>' +
      '<div class="flashcard" data-flip>' +
      (!sess.flipped
        ? '<div class="big">' + esc(card.front) + '</div><div class="hint">tap to reveal</div>'
        : '<div class="big">' + esc(card.back) + '</div>' +
          (card.sub ? '<div class="muted">' + esc(card.sub) + '</div>' : '') +
          '<div class="hint">' + esc(card.front) + '</div>') +
      '</div>' +
      (sess.flipped
        ? '<div class="row" style="margin-top:14px;justify-content:center">' +
          '<button class="btn danger" data-grade="again">↻ Again</button>' +
          '<button class="btn secondary" data-grade="good">Good</button>' +
          '<button class="btn success" data-grade="easy">Easy</button></div>'
        : '<div class="center small faint" style="margin-top:14px">think of the answer, then tap the card</div>');
  }

  function wireSession(container, sess, langState, rerender) {
    container.addEventListener('click', (e) => {
      if (e.target.closest('[data-flip]') && !sess.flipped && !sess.finished) {
        sess.flipped = true; rerender(); return;
      }
      const g = e.target.getAttribute && e.target.getAttribute('data-grade');
      if (g && sess.flipped) {
        grade(langState, sess.cards[sess.idx].key, g);
        sess.graded++;
        sess.flipped = false;
        if (sess.idx + 1 >= sess.cards.length) {
          sess.finished = true;
          markPractice(langState);
        } else {
          sess.idx++;
        }
        Store.save();
        rerender();
      }
    });
  }

  /* ---- progress helpers ---- */
  function progressGrid(langState, total, doneCheck) {
    let out = '<div class="row" style="gap:6px">';
    for (let d = 1; d <= total; d++) {
      const done = doneCheck(d);
      const cur = d === langState.current;
      out += '<span class="lesson-dot' + (done ? ' done' : '') + (cur && !done ? ' cur' : '') + '">' + d + '</span>';
    }
    return out + '</div>';
  }

  function practiceStrip(langState) {
    return '<div class="strip" title="Last 4 weeks of practice">' +
      lastNDays(28).map(iso => '<i class="' + (langState.practice[iso] ? 'on' : '') + '" title="' + iso + '"></i>').join('') +
      '</div>';
  }

  function accuracy(langState) {
    return langState.quiz.asked ? pct(langState.quiz.correct, langState.quiz.asked) : null;
  }

  return {
    addWord, grade, dueCards, deckSize, markPractice, streak, practicedToday,
    quizHTML, wireQuiz, makeSession, sessionHTML, wireSession,
    progressGrid, practiceStrip, accuracy,
  };
})();
