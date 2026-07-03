/* ============ app shell: routing, nav, reminders ============ */
'use strict';

const App = (() => {
  const ROUTES = ['today', 'tasks', 'habits', 'focus', 'calendar', 'plan', 'journal', 'content', 'xplainery', 'spanish', 'russian', 'settings'];
  const SECTIONS = { xplainery: 'Business', spanish: 'Learn' }; // sidebar section breaks before these routes
  let current = 'today';

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', Store.state.settings.theme || 'dark');
  }

  function go(id) {
    location.hash = '#/' + id;
  }

  function routeFromHash() {
    const id = (location.hash || '').replace(/^#\/?/, '');
    return ROUTES.includes(id) ? id : 'today';
  }

  function renderNav() {
    const mk = (id) =>
      '<button class="nav-item' + (id === current ? ' active' : '') + '" data-nav="' + id + '">' +
      '<span class="ico">' + Views[id].icon + '</span><span>' + Views[id].label + '</span></button>';
    const side = ROUTES.map(id => (SECTIONS[id] ? '<div class="nav-sep">' + SECTIONS[id] + '</div>' : '') + mk(id)).join('');
    $('#nav').innerHTML = side;
    $('#mobile-nav').innerHTML = ROUTES.map(mk).join('');
    $$('[data-nav]', $('#nav')).forEach(b => b.onclick = () => go(b.getAttribute('data-nav')));
    $$('[data-nav]', $('#mobile-nav')).forEach(b => b.onclick = () => go(b.getAttribute('data-nav')));
  }

  function render() {
    const next = routeFromHash();
    const routeChanged = next !== current;
    current = next;
    renderNav();
    const view = $('#view');
    // fresh container each render so per-view event listeners don't stack up
    const box = document.createElement('div');
    const keepY = routeChanged ? 0 : window.scrollY; // in-place refreshes keep scroll position
    view.replaceChildren(box);
    Views[current].render(box);
    window.scrollTo(0, keepY);
  }

  function refresh() { render(); }

  /* ---- daily language-practice reminder ---- */
  function checkDailyReminder() {
    const s = Store.state.settings;
    if (!s.reminderTime) return;
    const today = todayISO();
    if (Store.state.meta.lastPracticeReminder === today) return;
    const now = new Date();
    const hm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    if (hm < s.reminderTime) return;
    Store.state.meta.lastPracticeReminder = today;
    Store.save();
    const missing = [];
    if (!Spanish.summary().practicedToday) missing.push('🇪🇸 Spanish');
    if (!Russian.summary().practicedToday) missing.push('🇷🇺 Russian');
    if (missing.length) {
      notify('🗣 Language time!', missing.join(' and ') + ' still waiting for you today.');
      beep();
    }
  }

  /* ---- first run ---- */
  function welcome() {
    if (Store.state.meta.welcomed) return;
    const m = openModal(
      '<h2>⚡ Welcome to LifeOS</h2>' +
      '<p class="muted">Your personal system for tasks, habits, focus, content, journaling — plus your 🚀 Xplainery business HQ, a daily 🇪🇸 Spanish coach and 🇷🇺 Russian challenges. Everything is stored privately in this browser.</p>' +
      '<label class="field">What’s your name?<input id="wl-name" maxlength="40" placeholder="Your name" value="' + esc(Store.state.settings.name) + '"></label>' +
      '<div class="modal-actions"><button class="btn" id="wl-go">Let’s go 🚀</button></div>'
    );
    const finish = () => {
      Store.state.settings.name = $('#wl-name', m).value.trim();
      Store.state.meta.welcomed = true;
      Store.save();
      closeModal();
      refresh();
      toast('Tip: open Settings to enable reminders 🔔');
    };
    $('#wl-go', m).onclick = finish;
    $('#wl-name', m).addEventListener('keydown', e => { if (e.key === 'Enter') finish(); });
    $('#wl-name', m).focus();
  }

  /* ---- boot ---- */
  function init() {
    Store.load();
    applyTheme();
    Focus.init();
    window.addEventListener('hashchange', render);
    $('#theme-toggle').onclick = () => {
      Store.state.settings.theme = Store.state.settings.theme === 'dark' ? 'light' : 'dark';
      Store.save();
      applyTheme();
    };
    render();
    welcome();

    let ticks = 0;
    let day = todayISO();
    setInterval(() => {
      ticks++;
      Focus.tick();
      if (ticks % 20 === 0) { // every ~20s
        Tasks.checkReminders();
        checkDailyReminder();
        if (todayISO() !== day) { // midnight rollover: new day, fresh dashboard
          // don't wipe in-flight typing or an open modal; retry on a later tick
          const ae = document.activeElement;
          const busy = (ae && ae.matches('input, textarea, select')) ||
            $('#modal-root').childElementCount > 0;
          if (!busy) {
            day = todayISO();
            refresh();
          }
        }
      }
    }, 1000);
    Tasks.checkReminders();
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    go, refresh, applyTheme,
    get current() { return current; },
  };
})();
