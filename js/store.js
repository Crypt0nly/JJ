/* ============ persistent state (localStorage) ============ */
'use strict';

const Store = (() => {
  const KEY = 'lifeos-state-v1';

  function defaults() {
    return {
      version: 1,
      settings: {
        name: 'Janine',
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
      xplainery: {          // business HQ (see js/xplainery.js)
        profile: { what: '', customer: '', problem: '', offer: '', channels: '', hours: '', edge: '' },
        strategy: { mission: '', vision: '', values: '', positioning: '', pitch: '' },
        leads: [],          // {id,name,channel,contact,value,stage,reached,notes,nextTouch,lastTouch,createdAt,wonAt}
        finance: [],        // {id,date,kind:'income'|'expense',category,amount,notes}
        legal: {},          // {itemId: {done}}
        legalCustom: [],    // {id,cat,label}
        outreach: {},       // {iso: touches}
        review: {},         // {weekISO: {wins,blockers,learned,nextFocus}}
        currency: '€',
        meta: { onboarded: false, firstWonAt: null },
      },
    };
  }

  let state = defaults();

  /* merge saved data over defaults per top-level key, rejecting type mismatches,
     so both load() and importJSON() tolerate partial/older data */
  function mergeIntoDefaults(saved) {
    const out = defaults();
    for (const k of Object.keys(out)) {
      if (saved[k] === undefined) continue;
      const base = out[k], val = saved[k];
      if (Array.isArray(base)) {
        if (Array.isArray(val)) out[k] = val;
      } else if (base && typeof base === 'object') {
        if (val && typeof val === 'object' && !Array.isArray(val)) out[k] = Object.assign({}, base, val);
      } else {
        out[k] = val;
      }
    }
    return out;
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) state = mergeIntoDefaults(JSON.parse(raw));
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
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) ||
        !parsed.settings || typeof parsed.settings !== 'object') {
      throw new Error('Not a LifeOS backup file');
    }
    state = mergeIntoDefaults(parsed);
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
