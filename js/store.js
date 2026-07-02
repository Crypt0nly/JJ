/* ============ persistent state (localStorage) ============ */
'use strict';

const Store = (() => {
  const KEY = 'lifeos-state-v1';

  function defaults() {
    return {
      version: 1,
      settings: {
        name: '',
        theme: 'dark',
        reminderTime: '19:00',
        focusMin: 25,
        breakMin: 5,
      },
      meta: { firstUse: todayISO(), lastPracticeReminder: '' },
      tasks: [],        // {id,title,notes,due,time,priority,repeat,tag,done,createdAt,completedAt,notifiedAt}
      events: [],       // {id,date,time,title,notes,color}
      habits: [],       // {id,name,emoji,target,createdAt,archived}
      habitLog: {},     // {habitId: {iso: 1}}
      goals: [],        // {id,area,title,why,deadline,milestones:[{text,done}],status,createdAt}
      weekly: {},       // {weekISO: {priorities:[{text,done}x3], intention, wentWell, improve}}
      journal: {},      // {iso: {mood,energy,gratitude,win,notes,ts}}
      content: [],      // {id,title,platform,stage,notes,due,createdAt,publishedAt}
      focusSessions: [],// {id,date,minutes,label,ts}
      focusTimer: null, // {mode,endTs,label,startedTs,totalSec,paused,remainSec}
      spanish: { current: 1, completed: {}, practice: {}, srs: {}, quiz: { asked: 0, correct: 0 } },
      russian: { current: 1, completed: {}, practice: {}, srs: {}, quiz: { asked: 0, correct: 0 } },
    };
  }

  let state = defaults();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        const base = defaults();
        // shallow merge per top-level key so new fields appear after updates
        for (const k of Object.keys(base)) {
          if (saved[k] === undefined) continue;
          if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) && saved[k] && typeof saved[k] === 'object') {
            state[k] = Object.assign({}, base[k], saved[k]);
          } else {
            state[k] = saved[k];
          }
        }
      }
    } catch (e) {
      console.error('Failed to load state, starting fresh', e);
    }
    return state;
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      console.error('Failed to save state', e);
      toast('⚠️ Could not save — storage full?');
    }
  }

  function exportJSON() {
    return JSON.stringify(state, null, 2);
  }

  function importJSON(text) {
    const parsed = JSON.parse(text); // throws on invalid
    if (!parsed || typeof parsed !== 'object' || !parsed.settings) {
      throw new Error('Not a LifeOS backup file');
    }
    state = Object.assign(defaults(), parsed);
    save();
  }

  function reset() {
    state = defaults();
    save();
  }

  return {
    get state() { return state; },
    load, save, exportJSON, importJSON, reset,
  };
})();
