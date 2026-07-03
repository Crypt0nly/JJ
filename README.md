# ⚡ LifeOS — Personal Tracker & Language Coach

Your private, all-in-one system for becoming your best self: tasks & reminders, habits,
focus sessions, calendar, goals & weekly planning, journaling, a content pipeline,
a **🚀 Xplainery business HQ** (coach, sales pipeline, finances, legal & strategy) —
plus a **daily Spanish coach (60 lessons, A1 → A2+)** and **60 Russian challenges (A1 → A2)**
with flashcards and spaced repetition.

No accounts, no server, no tracking. **All data stays in your browser** (localStorage),
with one-click JSON export/import for backups.

## 🚀 Getting started

Option 1 — just open it:

1. Download / clone this repository.
2. Open `index.html` in any modern browser. Done.

Option 2 — serve it locally (nicer URL, enables notifications on some browsers):

```bash
cd JJ
python3 -m http.server 8080
# open http://localhost:8080
```

Option 3 — free hosting with GitHub Pages: repo **Settings → Pages → Deploy from branch**,
pick your branch and `/ (root)`. Your tracker is then available on any device at
`https://<user>.github.io/<repo>/`.

> 💡 Tip: keep the tab pinned. Reminders (task times + daily language nudge) fire while
> a LifeOS tab is open. Enable browser notifications in **Settings**.

## 🧭 What's inside

| View | What it does |
| --- | --- |
| ☀️ **Today** | Everything at a glance: streaks, today's tasks & habits, both language lessons, weekly top-3, journal nudge, upcoming events |
| ✅ **Tasks** | Tasks with due date/time reminders, priorities, tags, daily/weekly/monthly repeat |
| 🌱 **Habits** | Daily habit check-ins, current & best streaks, weekly targets, 4-week history |
| 🎯 **Focus** | Pomodoro timer (25/5, 45/10, 50/10, 90/20), session log, weekly focus chart |
| 📅 **Calendar** | Month view with your events and due tasks; click any day to plan it |
| 🧭 **Plan** | Long-term goals with milestones per life area + weekly top-3 priorities and weekly review |
| 📓 **Journal** | Daily mood, gratitude, win of the day, free notes; mood chart and streak |
| 🎬 **Content** | Kanban pipeline for your content: Idea → Draft → Production → Editing → Published |
| 🚀 **Xplainery** | Business HQ: adaptive coach ("next best moves"), self-tracking first-customer roadmap, sales pipeline (CRM), income/expense ledger, legal & ops checklists, strategy (mission, vision, offer, positioning), outreach streaks and weekly business reviews |
| 🇪🇸 **Español** | 60 structured daily lessons (vocab + phrases + grammar + quiz), spaced-repetition flashcards, streaks |
| 🇷🇺 **Русский** | 60 daily challenges that push A1 → A2 (real mini-tasks + quiz), flashcards, Cyrillic reference |
| ⚙️ **Settings** | Name, theme, reminder time, timer lengths, backup export/import |

## 🚀 How the business HQ works

The **Xplainery** view is a command center for every side of the business, built around
whatever your current goal is — starting with **goal #1: land the first paying customer**.

- **Setup interview** — a 2-minute questionnaire (what you do, ideal customer, offer &
  price, channels, hours/week, your strengths). The coach shapes its advice around your
  answers; refine them anytime in the **Strategy** tab.
- **🧠 HQ tab** — an adaptive coach that reads your real data (strategy gaps, pipeline,
  due follow-ups, money, legal checklist, day of week) and surfaces your *next best
  moves*, each with a one-tap "Go" or "add as today's task". Plus: a first-customer
  roadmap that ticks itself off from your actual progress, business pulse stats, a daily
  outreach counter with streaks, and a weekly business review.
- **🧭 Strategy tab** — business profile, mission, vision, values, positioning and pitch.
- **🤝 Pipeline tab** — a mini-CRM kanban: Prospects → Contacted → In talks → Proposal →
  Won / Lost, with deal values and follow-up reminders. Winning your first deal triggers
  a well-earned celebration 🎉 and unlocks the growth checklist.
- **💰 Money tab** — income/expense ledger with monthly summaries and your currency.
- **⚖️ Legal & Ops tab** — checklists for legal foundations, website & privacy, tools &
  environment, and (after customer #1) growth. Add your own items; rules differ by
  country, so treat them as prompts, not legal advice.

Everything lives in the same local state as the rest of LifeOS and is included in
Settings → Export backups.

## 🗣 How the language coaching works

- **One lesson/challenge per day.** Finish it to unlock the next and keep your 🔥 streak.
- Completing a lesson adds its vocabulary to your **flashcard deck**.
- Flashcards use a **Leitner spaced-repetition system** (boxes 1–6, reviews after
  1/2/4/7/15/30 days). Grade yourself *Again / Good / Easy* — the app schedules the rest.
- The **daily reminder** (Settings → Reminders) nudges you if you haven't practiced by your chosen time.
- Quizzes track your accuracy over time (see the Progress tab).

## 🔒 Your data

- Stored under the `lifeos-state-v1` key in your browser's localStorage.
- **Export** a JSON backup anytime in Settings; **Import** restores it on any device.
- Clearing browser site-data deletes your state — export backups regularly.

## 🛠 Tech

Zero dependencies, no build step: plain HTML + CSS + JavaScript. Works offline once loaded.
Structure:

```
index.html            app shell
css/style.css         theme (dark/light) & components
js/util.js            date/DOM helpers, toasts, modals, notifications
js/store.js           localStorage persistence, export/import
js/lang-core.js       shared language engine (SRS, quizzes, streaks)
js/<feature>.js       one module per view
js/data/*.js          generated Spanish lessons & Russian challenges
```
