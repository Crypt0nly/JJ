/* ============ Xplainery — business HQ, coach & CRM ============ */
'use strict';
window.Views = window.Views || {};

const Xplainery = (() => {
  const S = () => Store.state.xplainery;
  const has = (s) => !!(s || '').trim();

  /* ---- config ---- */
  const TABS = [
    ['hq', '🧠 HQ'], ['strategy', '🧭 Strategy'], ['pipeline', '🤝 Pipeline'],
    ['money', '💰 Money'], ['legal', '⚖️ Legal & Ops'],
  ];
  let tab = 'hq';
  let lastAdvice = [];

  const STAGES = [
    ['lead', '🎯 Prospects'], ['contacted', '📨 Contacted'], ['talks', '💬 In talks'],
    ['proposal', '📄 Proposal'], ['won', '🏆 Won'], ['lost', '🗄 Lost'],
  ];
  const ACTIVE = ['lead', 'contacted', 'talks', 'proposal'];
  const WON_IDX = 4;
  const CHANNELS = ['Referral', 'LinkedIn', 'Instagram', 'Cold email', 'Cold call', 'Website', 'Community', 'Event', 'Other'];
  const stageIdx = (k) => STAGES.findIndex(s => s[0] === k);

  const PROFILE_FIELDS = [
    ['what', 'What does Xplainery do?', 'One clear sentence — what you offer and for whom', 'text'],
    ['customer', 'Ideal first customer', 'Who exactly? Industry, size, role — narrower is easier to win', 'text'],
    ['problem', 'Problem you solve', 'The pain they already know they have', 'area'],
    ['offer', 'Your offer & price', 'One concrete package with a number — concrete beats clever', 'area'],
    ['channels', 'Where you’ll find customers', '1–2 channels you can work every single day', 'text'],
    ['hours', 'Hours per week for Xplainery', 'Be honest — plans should fit your real life', 'text'],
    ['edge', 'Your edge & interests', 'Skills you love using — build the business around these', 'area'],
  ];
  const STRATEGY_FIELDS = [
    ['mission', 'Mission — why Xplainery exists', 'The change you create for customers, in one sentence', 'area'],
    ['vision', 'Vision — where this goes', 'What does Xplainery look like in 3 years if this works?', 'area'],
    ['values', 'Values — how you operate', '3–5 words you won’t compromise on', 'area'],
    ['positioning', 'Positioning — why you', 'For [customer] who [need], Xplainery is the [category] that [difference]', 'area'],
    ['pitch', 'Elevator pitch', 'Say it in 15 seconds without blushing', 'area'],
  ];

  const CHECK_CATS = [
    ['legal', '⚖️ Legal foundations', [
      ['form', 'Choose your legal form', 'sole proprietor / freelancer is the usual lean start — upgrade later'],
      ['register', 'Register the business', 'trade office / company register — whatever applies in your country'],
      ['tax', 'Sort tax registration', 'tax number / VAT ID; check if a small-business VAT exemption fits'],
      ['bank', 'Open a business bank account', 'keep business & private money strictly separate from day 1'],
      ['contract', 'Create an offer / contract template', 'scope, price, payment terms, revisions — protects every deal'],
      ['insurance', 'Check liability insurance', 'professional / business liability — cheap peace of mind'],
      ['name', 'Check the “Xplainery” name & trademark', 'quick trademark + domain + social-handle search'],
    ]],
    ['online', '🌐 Website & privacy', [
      ['domain', 'Secure domain & professional email', 'you@xplainery… beats a gmail address in outreach'],
      ['imprint', 'Add legal notice / imprint', 'required on business sites in many countries (e.g. Impressum)'],
      ['privacy', 'Publish a privacy policy', 'GDPR-compliant if you serve EU visitors'],
      ['cookies', 'Cookie consent if you track', 'skip trackers early — fewer banners, faster site'],
    ]],
    ['ops', '🛠 Tools & environment', [
      ['workspace', 'Set up a focused workspace', 'a repeatable environment beats motivation'],
      ['invoice', 'Pick an invoicing tool', 'numbered, compliant invoices from customer #1'],
      ['books', 'Set up simple bookkeeping', 'log every income & expense — the Money tab gets you started'],
      ['scheduling', 'Create a booking link', 'remove friction: let prospects grab a slot themselves'],
      ['backup', 'Back up your business data', 'export LifeOS backups + cloud copies of contracts'],
    ]],
    ['growth', '📈 After customer #1', [
      ['testimonial', 'Ask customer #1 for a testimonial', 'social proof makes customer #2 far easier'],
      ['referral', 'Ask for 2 referrals', 'happy customers know your next customers'],
      ['case', 'Write the win up as a mini case study', 'what problem, what you did, what changed'],
      ['repeat', 'Double down on the channel that worked', 'do more of what produced customer #1'],
      ['price', 'Review your pricing', 'each win is evidence — price the next deal accordingly'],
    ]],
  ];
  const FIN_CATS = [
    ['income', ['Sale', 'Retainer', 'Other income']],
    ['expense', ['Software & tools', 'Marketing', 'Legal & fees', 'Equipment', 'Education', 'Other cost']],
  ];
  const CURRENCIES = ['€', '$', '£', 'CHF ', 'kr '];

  /* ---- data helpers ---- */
  function leads() { return S().leads; }
  function activeLeads() { return leads().filter(l => ACTIVE.includes(l.stage)); }
  function wonLeads() { return leads().filter(l => l.stage === 'won'); }
  function reachedCount(minIdx) { return leads().filter(l => (l.reached || 0) >= minIdx).length; }
  function followupsDue() {
    const t = todayISO();
    return activeLeads().filter(l => l.nextTouch && l.nextTouch <= t)
      .sort((a, b) => a.nextTouch.localeCompare(b.nextTouch));
  }
  function staleLeads() {
    const cutoff = addDaysISO(todayISO(), -7);
    return activeLeads().filter(l => !l.nextTouch && (l.lastTouch || l.createdAt) < cutoff);
  }
  function outreachToday() { return S().outreach[todayISO()] || 0; }
  function itemState(id) { return S().legal[id] || {}; }
  function catItems(catKey) {
    const cat = CHECK_CATS.find(c => c[0] === catKey);
    const builtin = cat ? cat[2].map(it => ({ id: it[0], label: it[1], hint: it[2] })) : [];
    const custom = S().legalCustom.filter(c => c.cat === catKey).map(c => ({ id: c.id, label: c.label, hint: '', custom: true }));
    return builtin.concat(custom);
  }
  function catProgress(catKey) {
    const items = catItems(catKey);
    return { done: items.filter(it => itemState(it.id).done).length, total: items.length };
  }
  function nextUnchecked(catKey) {
    return catItems(catKey).find(it => !itemState(it.id).done) || null;
  }
  function review(weekIso) {
    const r = S().review[weekIso] = S().review[weekIso] || { wins: '', blockers: '', learned: '', nextFocus: '' };
    return r;
  }
  function monthStats(prefix) {
    let inc = 0, exp = 0;
    S().finance.forEach(e => {
      if (!e.date.startsWith(prefix)) return;
      if (e.kind === 'income') inc += e.amount; else exp += e.amount;
    });
    return { inc, exp, net: inc - exp };
  }
  function fmtMoney(n) {
    const sign = n < 0 ? '−' : '';
    return sign + esc(S().currency) + Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: 2 });
  }
  function monthLabel(prefix) {
    return MONTHS[Number(prefix.slice(5, 7)) - 1].slice(0, 3) + ' ' + prefix.slice(0, 4);
  }

  /* ---- the coach: rule-based "next best moves" ---- */
  function advise() {
    const xp = S(), p = xp.profile, st = xp.strategy, out = [];
    const won = wonLeads().length, due = followupsDue(), act = activeLeads();
    if (!xp.meta.onboarded) {
      out.push({ pri: 0, icon: '👋', text: 'Set up your business profile', why: 'Two minutes — the coach tailors everything to your answers.', go: 'setup' });
    }
    if (due.length) {
      out.push({ pri: 1, icon: '📨', text: 'Follow up with ' + due[0].name + (due.length > 1 ? ' (+' + (due.length - 1) + ' more)' : ''), why: 'Deals die from silence, not from “no”.', go: 'pipeline', task: 'Follow up with ' + due[0].name });
    }
    if (xp.meta.onboarded && !has(p.offer)) {
      out.push({ pri: 2, icon: '🎁', text: 'Write down your offer & price', why: 'You can’t sell a vague thing. One package, one price.', go: 'strategy', task: 'Define the Xplainery offer & price' });
    }
    if (xp.meta.onboarded && !has(p.customer)) {
      out.push({ pri: 2.2, icon: '🔍', text: 'Sharpen your ideal-customer profile', why: 'The narrower the target, the easier the first yes.', go: 'strategy' });
    }
    if (xp.meta.onboarded && !has(st.pitch)) {
      out.push({ pri: 3, icon: '🎤', text: 'Nail your elevator pitch', why: 'Every DM, email and call starts from this sentence.', go: 'strategy', task: 'Write the Xplainery elevator pitch' });
    }
    if (won === 0) {
      if (leads().length === 0) {
        out.push({ pri: 2.5, icon: '🎯', text: 'List your first 10 prospects', why: 'Real names, not “the market” — people you could contact this week.', go: 'pipeline', task: 'Brainstorm 10 Xplainery prospects' });
      } else if (leads().length < 10) {
        out.push({ pri: 4, icon: '🎯', text: 'Top the pipeline up to 10 prospects (' + leads().length + '/10)', why: 'Volume protects your mood: one “no” barely matters out of ten.', go: 'pipeline' });
      }
      if (leads().length && outreachToday() === 0) {
        out.push({ pri: 3.5, icon: '📞', text: 'Make 3 outreach touches today', why: 'First customers come from conversations you start.', go: 'hq', task: '3 Xplainery outreach touches' });
      }
    } else {
      const nx = nextUnchecked('growth');
      if (nx) out.push({ pri: 3, icon: '📈', text: nx.label, why: nx.hint || 'Momentum move from the growth checklist.', go: 'legal' });
      if (act.length < 5) out.push({ pri: 4, icon: '🎯', text: 'Refill the pipeline (' + act.length + ' active — aim for 5+)', why: 'Sell while you deliver, or you’ll swing between feast and famine.', go: 'pipeline' });
      if (outreachToday() === 0) out.push({ pri: 5, icon: '📞', text: 'Make 1 outreach touch today', why: 'Keep the sales muscle warm even with work on the table.', go: 'hq' });
    }
    const stale = staleLeads();
    if (stale.length) {
      out.push({ pri: 5.5, icon: '🥶', text: 'Re-warm ' + stale[0].name + (stale.length > 1 ? ' (+' + (stale.length - 1) + ' more going cold)' : ''), why: 'No touch in 7+ days and no follow-up planned — set a date.', go: 'pipeline' });
    }
    const lp = catProgress('legal');
    if (xp.meta.onboarded && lp.done < lp.total) {
      const nx = nextUnchecked('legal');
      if (nx) out.push({ pri: 6, icon: '⚖️', text: 'Legal basics: ' + nx.label.toLowerCase(), why: nx.hint || 'One checkbox at a time — boring now, painful later if skipped.', go: 'legal' });
    }
    if (xp.meta.onboarded && !xp.finance.length) {
      out.push({ pri: 7, icon: '💰', text: 'Log your startup costs and any income', why: 'Knowing your numbers is a founder habit — start in week 1.', go: 'money' });
    }
    const wk = review(startOfWeekISO(todayISO()));
    const dow = (new Date().getDay() + 6) % 7; // 0 = Monday
    if (dow >= 4 && !has(wk.wins) && !has(wk.nextFocus)) {
      out.push({ pri: 8, icon: '🔍', text: 'Do your weekly business review', why: '10 honest minutes: what moved the needle, what’s next.', go: 'hq' });
    }
    if (!out.length) {
      out.push({ pri: 9, icon: '🚀', text: 'All clear — go make something a customer would pay for', why: 'Pipeline, product, proof: pick one and push it forward today.', go: 'pipeline' });
    }
    return out.sort((a, b) => a.pri - b.pri).slice(0, 4);
  }

  /* ---- self-tracking roadmap toward the current big goal ---- */
  function roadmap() {
    const xp = S(), won = wonLeads().length;
    if (won === 0) {
      return {
        title: '🎯 Goal #1 — land the first paying customer',
        steps: [
          ['Define your offer & price', has(xp.profile.offer), ''],
          ['Nail your elevator pitch', has(xp.strategy.pitch), ''],
          ['Fill the pipeline with 10 prospects', leads().length >= 10, Math.min(leads().length, 10) + '/10'],
          ['Reach out to 5 of them', reachedCount(1) >= 5, Math.min(reachedCount(1), 5) + '/5'],
          ['Get 1 real conversation going', reachedCount(2) >= 1, ''],
          ['Send your first proposal', reachedCount(3) >= 1, ''],
          ['Win customer #1 🏆', false, ''],
        ],
      };
    }
    return {
      title: '📈 Next goal — momentum: 3 customers & a channel that works',
      steps: [
        ['Win 3 customers', won >= 3, Math.min(won, 3) + '/3'],
        ['Get a testimonial from customer #1', !!itemState('testimonial').done, ''],
        ['Ask for 2 referrals', !!itemState('referral').done, ''],
        ['Write the win up as a mini case study', !!itemState('case').done, ''],
        ['Keep 5+ active prospects in the pipeline', activeLeads().length >= 5, Math.min(activeLeads().length, 5) + '/5'],
        ['Make this month cash-positive', monthStats(todayISO().slice(0, 7)).net > 0, ''],
      ],
    };
  }

  /* ---- leads ---- */
  function addLead(data) {
    S().leads.push(Object.assign({
      id: uid(), name: '', channel: 'Referral', contact: '', value: 0, stage: 'lead',
      reached: 0, notes: '', nextTouch: '', lastTouch: todayISO(), createdAt: todayISO(), wonAt: null,
    }, data));
    Store.save();
  }
  function move(id, dir) {
    const l = leads().find(x => x.id === id);
    if (!l || l.stage === 'lost') return;
    const idx = Math.min(WON_IDX, Math.max(0, stageIdx(l.stage) + dir));
    if (STAGES[idx][0] === l.stage) return;
    const wasWon = l.stage === 'won';
    l.stage = STAGES[idx][0];
    l.reached = Math.max(l.reached || 0, idx);
    if (dir > 0) l.lastTouch = todayISO();
    if (l.stage === 'won' && !wasWon) {
      l.wonAt = l.wonAt || todayISO();
      if (!S().meta.firstWonAt) {
        S().meta.firstWonAt = todayISO();
        celebrate(l);
      } else {
        toast('🏆 Won: ' + l.name);
      }
    }
    Store.save();
  }
  function celebrate(lead) {
    beep();
    notify('🏆 FIRST CUSTOMER!', lead.name + ' said yes to Xplainery!');
    const m = openModal(
      '<h2>🎉🎉 First customer!</h2>' +
      '<p><b>' + esc(lead.name) + '</b> just became Xplainery’s first paying customer. ' +
      'This is the day the business became real — remember it.</p>' +
      '<p class="muted small">Next: over-deliver, then hit the 📈 growth checklist that just unlocked in Legal & Ops — testimonial, referrals, case study.</p>' +
      '<div class="modal-actions"><button class="btn" id="xc-ok">Let’s deliver 🚀</button></div>'
    );
    $('#xc-ok', m).onclick = () => { closeModal(); App.refresh(); };
  }

  function openLeadModal(id) {
    const l = id ? leads().find(x => x.id === id) : null;
    const m = openModal(
      '<h2>' + (l ? 'Edit prospect' : 'New prospect') + '</h2>' +
      '<div class="form-grid">' +
      '<label class="field full">Name / company<input id="xl-name" maxlength="120" value="' + esc(l ? l.name : '') + '" placeholder="e.g. Dr. Weber Dental Clinic"></label>' +
      '<label class="field">Channel<select id="xl-channel">' +
      CHANNELS.map(c => '<option' + (l && l.channel === c ? ' selected' : '') + '>' + c + '</option>').join('') + '</select></label>' +
      '<label class="field">Deal value (' + esc(S().currency.trim()) + ')<input type="number" id="xl-value" min="0" step="1" value="' + (l && l.value ? l.value : '') + '" placeholder="0"></label>' +
      '<label class="field full">Contact (email / phone / handle)<input id="xl-contact" maxlength="160" value="' + esc(l ? l.contact : '') + '"></label>' +
      '<label class="field">Next follow-up<input type="date" id="xl-next" value="' + esc(l ? l.nextTouch : '') + '"></label>' +
      '<label class="field full">Notes<textarea id="xl-notes" maxlength="1000">' + esc(l ? l.notes : '') + '</textarea></label>' +
      '</div><div class="modal-actions">' +
      (l ? '<button class="btn danger" id="xl-del">Delete</button>' : '') +
      '<button class="ghost-btn" id="xl-cancel">Cancel</button>' +
      '<button class="btn" id="xl-save">Save</button></div>'
    );
    $('#xl-cancel', m).onclick = closeModal;
    if (l) $('#xl-del', m).onclick = () => {
      if (confirm('Delete "' + l.name + '" from the pipeline?')) {
        S().leads = leads().filter(x => x.id !== l.id);
        Store.save(); closeModal(); App.refresh();
      }
    };
    $('#xl-save', m).onclick = () => {
      const name = $('#xl-name', m).value.trim();
      if (!name) { toast('Give the prospect a name'); return; }
      const data = {
        name, channel: $('#xl-channel', m).value,
        value: Math.max(0, Number($('#xl-value', m).value) || 0),
        contact: $('#xl-contact', m).value.trim(),
        nextTouch: $('#xl-next', m).value,
        notes: $('#xl-notes', m).value.trim(),
      };
      if (l) { Object.assign(l, data); Store.save(); } else addLead(data);
      closeModal(); App.refresh();
    };
    $('#xl-name', m).focus();
  }

  /* ---- setup interview ---- */
  function openSetup() {
    const p = S().profile;
    const m = openModal(
      '<h2>🚀 Tell me about Xplainery</h2>' +
      '<p class="muted small">Answer roughly — you can refine everything later in Strategy. The coach uses this to shape your next moves around <i>your</i> goals and strengths.</p>' +
      '<div class="form-grid">' +
      PROFILE_FIELDS.map(f =>
        '<label class="field full">' + esc(f[1]) +
        (f[3] === 'area'
          ? '<textarea id="xs-' + f[0] + '" maxlength="600" placeholder="' + esc(f[2]) + '">' + esc(p[f[0]] || '') + '</textarea>'
          : '<input id="xs-' + f[0] + '" maxlength="200" placeholder="' + esc(f[2]) + '" value="' + esc(p[f[0]] || '') + '">') +
        '</label>').join('') +
      '</div><div class="modal-actions">' +
      '<button class="ghost-btn" id="xs-cancel">Later</button>' +
      '<button class="btn" id="xs-save">Save & start 🚀</button></div>'
    );
    $('#xs-cancel', m).onclick = closeModal;
    $('#xs-save', m).onclick = () => {
      PROFILE_FIELDS.forEach(f => { p[f[0]] = $('#xs-' + f[0], m).value.trim(); });
      S().meta.onboarded = true;
      Store.save(); closeModal(); App.refresh();
      toast('🧠 Coach calibrated to your goals');
    };
    $('#xs-what', m).focus();
  }

  /* ---- tab bodies ---- */
  function hqHtml() {
    const xp = S(), t = todayISO();
    const rm = roadmap();
    const doneSteps = rm.steps.filter(s => s[1]).length;
    lastAdvice = advise();
    const oc = outreachToday();
    const streak = calcStreak(iso => (xp.outreach[iso] || 0) > 0);
    const mo = monthStats(t.slice(0, 7));
    const act = activeLeads();
    const pipeValue = act.reduce((a, l) => a + (l.value || 0), 0);
    const wkIso = startOfWeekISO(t);
    const wk = review(wkIso);

    return (!xp.meta.onboarded
      ? '<div class="card" style="border-color:var(--accent)"><h2>👋 Welcome to your business HQ</h2>' +
        '<p class="muted">This is your co-pilot for everything Xplainery — strategy, customers, money, legal, and a coach that always knows your next best move. First: a 2-minute setup so it thinks in <i>your</i> goals and interests.</p>' +
        '<button class="btn" data-act="setup">Start setup (2 min)</button></div>'
      : '') +

      '<div class="card"><h2>' + rm.title + '</h2>' +
      '<div class="row" style="margin:2px 0 8px"><div class="progress" style="flex:1"><div style="width:' + pct(doneSteps, rm.steps.length) + '%"></div></div>' +
      '<b class="small">' + pct(doneSteps, rm.steps.length) + '%</b></div>' +
      rm.steps.map(s =>
        '<div class="task-item"><span>' + (s[1] ? '✅' : '◻️') + '</span>' +
        '<div class="t-title"' + (s[1] ? ' style="color:var(--text-faint);text-decoration:line-through"' : '') + '>' + esc(s[0]) + '</div>' +
        (s[2] ? '<span class="badge blue">' + esc(s[2]) + '</span>' : '') + '</div>').join('') +
      '<div class="small faint" style="margin-top:8px">This roadmap tracks itself from your strategy & pipeline — no manual updating.</div></div>' +

      '<div class="card"><h2>🧠 Coach — next best moves</h2>' +
      lastAdvice.map((a, i) =>
        '<div class="coach-item"><span class="ico">' + a.icon + '</span>' +
        '<div class="body"><b>' + esc(a.text) + '</b><div class="why">' + esc(a.why) + '</div></div>' +
        (a.go === 'setup'
          ? '<button class="btn sm" data-act="setup">Start</button>'
          : '<span class="row" style="gap:4px;flex-wrap:nowrap">' +
            (a.task ? '<button class="icon-btn" data-act="adv-task" data-i="' + i + '" title="Add as task for today">＋✅</button>' : '') +
            '<button class="btn sm secondary" data-act="adv-go" data-i="' + i + '">Go</button></span>') +
        '</div>').join('') +
      (has(xp.profile.edge) ? '<div class="small muted" style="margin-top:8px">💪 Your edge: ' + esc(xp.profile.edge) + '</div>' : '') +
      '</div>' +

      '<div class="card"><h2>📊 Pulse</h2><div class="stat-tiles">' +
      '<div class="stat-tile"><div class="n">' + act.length + '</div><div class="l">Active prospects</div></div>' +
      '<div class="stat-tile"><div class="n">' + leads().filter(l => l.stage === 'proposal').length + '</div><div class="l">Proposals out</div></div>' +
      '<div class="stat-tile"><div class="n">' + wonLeads().length + '</div><div class="l">Customers</div></div>' +
      '<div class="stat-tile"><div class="n">' + fmtMoney(pipeValue) + '</div><div class="l">Pipeline value</div></div>' +
      '<div class="stat-tile"><div class="n">' + fmtMoney(mo.net) + '</div><div class="l">Net this month</div></div>' +
      '</div></div>' +

      '<div class="card"><h2>📞 Daily hustle</h2>' +
      '<div class="row">' +
      '<div style="flex:1;min-width:180px"><div class="small muted">Outreach touches today — DMs, emails, calls, comments that start a conversation.</div>' +
      '<div class="strip">' + lastNDays(7).map(iso =>
        '<i' + ((xp.outreach[iso] || 0) > 0 ? ' class="on"' : '') + ' title="' + iso + ': ' + (xp.outreach[iso] || 0) + '"></i>').join('') + '</div></div>' +
      '<span class="chip">📞 <b>' + oc + '</b> today</span>' +
      '<span class="chip">🔥 <b>' + streak + '</b>-day streak</span>' +
      '<button class="btn" data-act="out-plus">＋1 touch</button>' +
      (oc ? '<button class="icon-btn" data-act="out-minus" title="Undo">−1</button>' : '') +
      '</div></div>' +

      '<div class="card"><h2>🔍 Weekly review <span class="count">' + fmtDateShort(wkIso) + ' – ' + fmtDateShort(addDaysISO(wkIso, 6)) + '</span></h2>' +
      '<div class="grid-2">' +
      '<label class="field">Wins — what moved the business?<textarea id="xr-wins" maxlength="600">' + esc(wk.wins) + '</textarea></label>' +
      '<label class="field">Blockers — what’s in the way?<textarea id="xr-blockers" maxlength="600">' + esc(wk.blockers) + '</textarea></label>' +
      '<label class="field">Lessons — what did the market teach you?<textarea id="xr-learned" maxlength="600">' + esc(wk.learned) + '</textarea></label>' +
      '<label class="field">Next week’s #1 focus<textarea id="xr-next" maxlength="600">' + esc(wk.nextFocus) + '</textarea></label>' +
      '</div></div>';
  }

  function fieldHtml(scope, f, val) {
    const input = f[3] === 'area'
      ? '<textarea data-scope="' + scope + '" data-key="' + f[0] + '" maxlength="600" placeholder="' + esc(f[2]) + '">' + esc(val || '') + '</textarea>'
      : '<input data-scope="' + scope + '" data-key="' + f[0] + '" maxlength="200" placeholder="' + esc(f[2]) + '" value="' + esc(val || '') + '">';
    return '<label class="field full">' + esc(f[1]) + input + '</label>';
  }
  function strategyHtml() {
    const xp = S();
    const all = PROFILE_FIELDS.map(f => xp.profile[f[0]]).concat(STRATEGY_FIELDS.map(f => xp.strategy[f[0]]));
    const filled = all.filter(v => has(v)).length;
    return '<div class="card"><h2>🧩 Strategy completeness</h2>' +
      '<div class="row"><div class="progress" style="flex:1"><div style="width:' + pct(filled, all.length) + '%"></div></div>' +
      '<b class="small">' + filled + '/' + all.length + '</b></div>' +
      '<div class="small faint" style="margin-top:6px">Everything here feeds the coach — the clearer your answers, the sharper its moves. Saved as you type (on blur).</div></div>' +

      '<div class="card"><h2>📇 Business profile</h2><div class="form-grid" style="display:grid;grid-template-columns:1fr;gap:12px">' +
      PROFILE_FIELDS.map(f => fieldHtml('profile', f, xp.profile[f[0]])).join('') + '</div></div>' +

      '<div class="card"><h2>🧭 Mission, vision & positioning</h2><div style="display:grid;grid-template-columns:1fr;gap:12px">' +
      STRATEGY_FIELDS.map(f => fieldHtml('strategy', f, xp.strategy[f[0]])).join('') + '</div>' +
      '<div class="row" style="margin-top:12px"><button class="ghost-btn" data-act="setup">↻ Re-run the setup interview</button></div></div>';
  }

  function pipelineHtml() {
    const act = activeLeads(), wonArr = wonLeads(), due = followupsDue();
    const pipeValue = act.reduce((a, l) => a + (l.value || 0), 0);
    const wonValue = wonArr.reduce((a, l) => a + (l.value || 0), 0);
    return '<div class="chip-row" style="margin-bottom:14px">' +
      '<span class="chip">🎯 <b>' + act.length + '</b> active</span>' +
      '<span class="chip">💼 pipeline <b>' + fmtMoney(pipeValue) + '</b></span>' +
      '<span class="chip">🏆 <b>' + wonArr.length + '</b> won · <b>' + fmtMoney(wonValue) + '</b></span>' +
      (due.length ? '<span class="chip" style="border-color:var(--red)">📨 <b>' + due.length + '</b> follow-up' + (due.length === 1 ? '' : 's') + ' due</span>' : '') +
      '</div>' +
      '<div class="board">' +
      STAGES.map(([key, label]) => {
        const items = leads().filter(l => l.stage === key)
          .sort((a, b) => (a.nextTouch || '9999').localeCompare(b.nextTouch || '9999'));
        return '<div class="board-col"><h3>' + label + '<span>' + items.length + '</span></h3>' +
          items.map(l =>
            '<div class="content-card" data-lid="' + l.id + '">' +
            '<div class="t">' + esc(l.name) + '</div>' +
            '<div class="small faint">' + esc(l.channel) + (l.value ? ' · ' + fmtMoney(l.value) : '') + '</div>' +
            (l.nextTouch && ACTIVE.includes(l.stage)
              ? '<div class="small" style="color:' + (l.nextTouch <= todayISO() ? 'var(--red)' : 'var(--text-faint)') + '">📅 ' + esc(relDay(l.nextTouch)) + '</div>' : '') +
            (l.wonAt && l.stage === 'won' ? '<div class="small faint">🏆 ' + esc(fmtDateShort(l.wonAt)) + '</div>' : '') +
            '<div class="actions">' +
            (l.stage === 'lost'
              ? '<button class="icon-btn" data-act="revive" title="Back to prospects">↩</button>'
              : '<span><button class="icon-btn" data-act="left" title="Move back">←</button>' +
                '<button class="icon-btn" data-act="right" title="Move forward">→</button></span>') +
            '<span>' +
            (ACTIVE.includes(l.stage) ? '<button class="icon-btn" data-act="lost" title="Mark lost">✖</button>' : '') +
            '<button class="icon-btn" data-act="edit" title="Edit">✏️</button></span>' +
            '</div></div>').join('') +
          (items.length === 0 ? '<div class="small faint center" style="padding:14px 0">empty</div>' : '') +
          '</div>';
      }).join('') +
      '</div>' +
      '<div class="small faint" style="margin-top:8px">Move a deal to 🏆 Won when the money is agreed — the roadmap, coach and stats update themselves.</div>';
  }

  function moneyHtml() {
    const xp = S(), t = todayISO();
    const mo = monthStats(t.slice(0, 7));
    let totalNet = 0;
    xp.finance.forEach(e => { totalNet += e.kind === 'income' ? e.amount : -e.amount; });
    const months = [];
    for (let i = 5; i >= 0; i--) months.push(addMonthsISO(t.slice(0, 7) + '-01', -i).slice(0, 7));
    const entries = xp.finance.slice().sort((a, b) => b.date.localeCompare(a.date));
    const curSel = CURRENCIES.includes(xp.currency) ? xp.currency : '€';

    return '<div class="chip-row" style="margin-bottom:14px">' +
      '<span class="chip">💚 in <b>' + fmtMoney(mo.inc) + '</b></span>' +
      '<span class="chip">💸 out <b>' + fmtMoney(mo.exp) + '</b></span>' +
      '<span class="chip">🧮 net this month <b>' + fmtMoney(mo.net) + '</b></span>' +
      '<span class="chip">🏦 all-time net <b>' + fmtMoney(totalNet) + '</b></span>' +
      '</div>' +

      '<div class="card"><h2>➕ Log income / expense</h2><div class="row">' +
      '<input type="date" id="xm-date" value="' + t + '">' +
      '<select id="xm-cat">' +
      FIN_CATS.map(([kind, cats]) =>
        '<optgroup label="' + (kind === 'income' ? 'Income' : 'Expense') + '">' +
        cats.map(c => '<option value="' + kind + ':' + c + '">' + c + '</option>').join('') + '</optgroup>').join('') +
      '</select>' +
      '<input type="number" id="xm-amount" min="0" step="0.01" placeholder="Amount" style="width:110px">' +
      '<input id="xm-notes" placeholder="Note (optional)" maxlength="120" style="flex:1;min-width:140px">' +
      '<button class="btn" id="xm-add">Add</button></div>' +
      '<div class="row" style="margin-top:10px"><span class="small faint">Currency</span>' +
      '<select id="xm-cur">' + CURRENCIES.map(c =>
        '<option value="' + esc(c) + '"' + (c === curSel ? ' selected' : '') + '>' + esc(c.trim()) + '</option>').join('') + '</select></div></div>' +

      '<div class="card"><h2>📆 Last 6 months</h2><table class="vocab-table">' +
      '<tr><td class="p">Month</td><td class="p" style="text-align:right">In</td><td class="p" style="text-align:right">Out</td><td class="p" style="text-align:right">Net</td></tr>' +
      months.map(mp => {
        const ms = monthStats(mp);
        return '<tr><td class="w">' + monthLabel(mp) + '</td>' +
          '<td style="text-align:right;color:var(--green)">' + fmtMoney(ms.inc) + '</td>' +
          '<td style="text-align:right;color:var(--red)">' + fmtMoney(ms.exp) + '</td>' +
          '<td style="text-align:right"><b>' + fmtMoney(ms.net) + '</b></td></tr>';
      }).join('') + '</table></div>' +

      '<div class="card"><h2>🧾 Entries <span class="count">' + entries.length + '</span></h2>' +
      (entries.length ? entries.slice(0, 15).map(e =>
        '<div class="task-item"><span>' + (e.kind === 'income' ? '💚' : '💸') + '</span>' +
        '<div class="t-title">' + esc(e.category) +
        (e.notes ? ' <span class="small faint">— ' + esc(e.notes) + '</span>' : '') +
        '<div class="small faint">' + esc(fmtDateShort(e.date)) + '</div></div>' +
        '<b style="color:' + (e.kind === 'income' ? 'var(--green)' : 'var(--red)') + '">' +
        (e.kind === 'income' ? '+' : '−') + fmtMoney(e.amount) + '</b>' +
        '<button class="icon-btn" data-del-entry="' + e.id + '" title="Delete">🗑</button></div>').join('') +
        (entries.length > 15 ? '<div class="small faint center" style="padding:8px 0">+ ' + (entries.length - 15) + ' older entries (all kept & exported in backups)</div>' : '')
        : '<div class="empty">Nothing logged yet. Start with your startup costs — domain, tools, registrations.</div>') +
      '</div>';
  }

  function legalHtml() {
    const locked = wonLeads().length === 0;
    return CHECK_CATS.map(([key, label]) => {
      const isGrowth = key === 'growth';
      const dim = isGrowth && locked;
      const prog = catProgress(key);
      const items = catItems(key);
      return '<div class="card' + (dim ? ' locked' : '') + '"><h2>' + label +
        ' <span class="count">' + prog.done + '/' + prog.total + '</span></h2>' +
        (dim ? '<div class="small faint" style="margin-bottom:8px">🔒 Unlocks when you win customer #1 — stay focused on the first deal.</div>' : '') +
        items.map(it =>
          '<div class="milestone' + (itemState(it.id).done ? ' done' : '') + '">' +
          '<input type="checkbox" data-chk="' + it.id + '"' + (itemState(it.id).done ? ' checked' : '') + (dim ? ' disabled' : '') + '>' +
          '<span><b>' + esc(it.label) + '</b>' + (it.hint ? ' <span class="small faint">— ' + esc(it.hint) + '</span>' : '') + '</span>' +
          (it.custom ? '<button class="icon-btn" data-delcust="' + it.id + '" title="Remove">🗑</button>' : '') +
          '</div>').join('') +
        (dim ? '' :
          '<div class="row" style="margin-top:10px"><input id="xg-add-' + key + '" placeholder="Add your own item…" maxlength="140" style="flex:1">' +
          '<button class="btn secondary sm" data-addcust="' + key + '">Add</button></div>') +
        '</div>';
    }).join('') +
    '<div class="small faint" style="margin-top:8px">Rules differ by country — treat these as prompts, and confirm specifics with your local authority or an advisor.</div>';
  }

  /* ---- render & wiring ---- */
  function render(root) {
    const xp = S();
    const sub = has(xp.profile.what) ? esc(xp.profile.what)
      : 'Your whole business in one place — strategy, customers, money, legal & a coach.';
    root.innerHTML =
      '<div class="view-head"><div><h1>🚀 Xplainery</h1><div class="sub">' + sub + '</div></div>' +
      (tab === 'pipeline' ? '<button class="btn" id="xl-new">＋ Prospect</button>' : '') + '</div>' +
      '<div class="lang-tabs">' + TABS.map(([k, l]) =>
        '<button class="lang-tab' + (k === tab ? ' active' : '') + '" data-tab="' + k + '">' + l + '</button>').join('') + '</div>' +
      (tab === 'hq' ? hqHtml()
        : tab === 'strategy' ? strategyHtml()
        : tab === 'pipeline' ? pipelineHtml()
        : tab === 'money' ? moneyHtml()
        : legalHtml());

    $$('[data-tab]', root).forEach(b => b.onclick = () => { tab = b.getAttribute('data-tab'); App.refresh(); });
    if (tab === 'pipeline') $('#xl-new', root).onclick = () => openLeadModal(null);
    if (tab === 'money') {
      $('#xm-add', root).onclick = () => {
        const amt = Number($('#xm-amount', root).value);
        const date = $('#xm-date', root).value;
        if (!date || !(amt > 0)) { toast('Enter a date and a positive amount'); return; }
        const parts = $('#xm-cat', root).value.split(':');
        S().finance.push({ id: uid(), date, kind: parts[0], category: parts[1], amount: Math.round(amt * 100) / 100, notes: $('#xm-notes', root).value.trim() });
        Store.save(); App.refresh();
        toast(parts[0] === 'income' ? '💚 Income logged' : '💸 Expense logged');
      };
      $('#xm-cur', root).addEventListener('change', e => { S().currency = e.target.value; Store.save(); App.refresh(); });
    }

    root.addEventListener('click', (e) => {
      const el = e.target;
      const act = el.getAttribute('data-act');
      if (act === 'setup') { openSetup(); return; }
      if (act === 'out-plus' || act === 'out-minus') {
        const t = todayISO();
        S().outreach[t] = Math.max(0, (S().outreach[t] || 0) + (act === 'out-plus' ? 1 : -1));
        Store.save(); App.refresh();
        if (act === 'out-plus') toast('📞 Touch logged — momentum!');
        return;
      }
      if (act === 'adv-go' || act === 'adv-task') {
        const a = lastAdvice[Number(el.getAttribute('data-i'))];
        if (!a) return;
        if (act === 'adv-task') {
          Tasks.add({ title: a.task, due: todayISO(), priority: 'high', tag: 'xplainery' });
          toast('Added to today’s tasks ✅');
        } else if (a.go === 'setup') openSetup();
        else { tab = a.go; App.refresh(); }
        return;
      }
      const card = el.closest('[data-lid]');
      if (card && act) {
        const id = card.getAttribute('data-lid');
        if (act === 'left') { move(id, -1); App.refresh(); }
        else if (act === 'right') { move(id, +1); App.refresh(); }
        else if (act === 'edit') openLeadModal(id);
        else if (act === 'lost') {
          const l = leads().find(x => x.id === id);
          if (l) { l.stage = 'lost'; Store.save(); App.refresh(); }
        } else if (act === 'revive') {
          const l = leads().find(x => x.id === id);
          if (l) { l.stage = 'lead'; l.lastTouch = todayISO(); Store.save(); App.refresh(); }
        }
        return;
      }
      const delEntry = el.getAttribute('data-del-entry');
      if (delEntry && confirm('Delete this entry?')) {
        S().finance = S().finance.filter(x => x.id !== delEntry);
        Store.save(); App.refresh();
        return;
      }
      const addCat = el.getAttribute('data-addcust');
      if (addCat) {
        const input = $('#xg-add-' + addCat, root);
        const label = input.value.trim();
        if (!label) { toast('Type the item first'); return; }
        S().legalCustom.push({ id: uid(), cat: addCat, label });
        Store.save(); App.refresh();
        return;
      }
      const delCust = el.getAttribute('data-delcust');
      if (delCust && confirm('Remove this item?')) {
        S().legalCustom = S().legalCustom.filter(c => c.id !== delCust);
        delete S().legal[delCust];
        Store.save(); App.refresh();
      }
    });

    root.addEventListener('change', (e) => {
      const el = e.target;
      const scope = el.getAttribute('data-scope');
      if (scope) {
        S()[scope][el.getAttribute('data-key')] = el.value.trim();
        Store.save();
        return;
      }
      const chk = el.getAttribute('data-chk');
      if (chk) {
        S().legal[chk] = { done: el.checked };
        Store.save(); App.refresh();
        return;
      }
      const wk = review(startOfWeekISO(todayISO()));
      if (el.id === 'xr-wins') { wk.wins = el.value; Store.save(); }
      else if (el.id === 'xr-blockers') { wk.blockers = el.value; Store.save(); }
      else if (el.id === 'xr-learned') { wk.learned = el.value; Store.save(); }
      else if (el.id === 'xr-next') { wk.nextFocus = el.value; Store.save(); }
    });
  }

  /* ---- summary for the Today dashboard ---- */
  function summary() {
    const adv = advise();
    return {
      onboarded: S().meta.onboarded,
      topAdvice: adv.length ? adv[0].icon + ' ' + adv[0].text : '',
      followupsDue: followupsDue().length,
      outreachToday: outreachToday(),
      activeLeads: activeLeads().length,
      wonCount: wonLeads().length,
    };
  }

  return { render, summary, openSetup };
})();

Views.xplainery = { icon: '🚀', label: 'Xplainery', render: (root) => Xplainery.render(root) };
