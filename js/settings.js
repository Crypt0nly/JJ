/* ============ settings ============ */
'use strict';
window.Views = window.Views || {};

const Settings = (() => {
  const S = () => Store.state;

  function notifStatus() {
    if (!('Notification' in window)) return 'not supported in this browser';
    return Notification.permission === 'granted' ? 'enabled ✅'
      : Notification.permission === 'denied' ? 'blocked by browser ❌' : 'not enabled yet';
  }

  function render(root) {
    const s = S().settings;
    root.innerHTML =
      '<div class="view-head"><div><h1>⚙️ Settings</h1>' +
      '<div class="sub">Your data lives only in this browser — export a backup regularly.</div></div></div>' +

      '<div class="card"><h2>Profile</h2><div class="grid-2">' +
      '<label class="field">Your name<input id="st-name" maxlength="40" value="' + esc(s.name) + '" placeholder="How should LifeOS greet you?"></label>' +
      '<label class="field">Theme<select id="st-theme">' +
      '<option value="dark"' + (s.theme === 'dark' ? ' selected' : '') + '>Dark</option>' +
      '<option value="light"' + (s.theme === 'light' ? ' selected' : '') + '>Light</option></select></label>' +
      '</div></div>' +

      '<div class="card"><h2>Reminders</h2>' +
      '<div class="grid-2">' +
      '<label class="field">Daily language-practice reminder<input type="time" id="st-remind" value="' + esc(s.reminderTime) + '"></label>' +
      '<div class="field"><span>Browser notifications — ' + notifStatus() + '</span>' +
      '<div class="row"><button class="btn secondary" id="st-notif">Enable notifications</button>' +
      '<button class="ghost-btn" id="st-notif-test">Test</button></div></div>' +
      '</div>' +
      '<div class="small faint" style="margin-top:8px">Reminders fire while a LifeOS tab is open. Keep it pinned 📌 for reliable nudges.</div></div>' +

      '<div class="card"><h2>Focus timer</h2><div class="grid-2">' +
      '<label class="field">Focus length (min)<input type="number" id="st-focus" min="5" max="180" value="' + s.focusMin + '"></label>' +
      '<label class="field">Break length (min)<input type="number" id="st-break" min="1" max="60" value="' + s.breakMin + '"></label>' +
      '</div></div>' +

      '<div class="card"><h2>Data</h2><div class="row">' +
      '<button class="btn secondary" id="st-export">⬇ Export backup</button>' +
      '<label class="btn secondary" style="cursor:pointer">⬆ Import backup<input type="file" id="st-import" accept=".json,application/json" style="display:none"></label>' +
      '<button class="btn danger" id="st-reset">Reset everything</button>' +
      '</div><div class="small faint" style="margin-top:8px">Export downloads a JSON file with all tasks, habits, journal entries and language progress.</div></div>';

    $('#st-name', root).addEventListener('change', e => { s.name = e.target.value.trim(); Store.save(); });
    $('#st-theme', root).addEventListener('change', e => { s.theme = e.target.value; Store.save(); App.applyTheme(); });
    $('#st-remind', root).addEventListener('change', e => { s.reminderTime = e.target.value; Store.save(); toast('Daily reminder set for ' + e.target.value); });
    $('#st-focus', root).addEventListener('change', e => {
      s.focusMin = Math.min(180, Math.max(5, Number(e.target.value) || 25)); Store.save();
    });
    $('#st-break', root).addEventListener('change', e => {
      s.breakMin = Math.min(60, Math.max(1, Number(e.target.value) || 5)); Store.save();
    });
    $('#st-notif', root).onclick = async () => {
      if (!('Notification' in window)) { toast('Notifications not supported here'); return; }
      const perm = await Notification.requestPermission();
      toast(perm === 'granted' ? '🔔 Notifications enabled' : 'Notifications ' + perm);
      App.refresh();
    };
    $('#st-notif-test', root).onclick = () => notify('🔔 LifeOS test', 'Notifications are working!');
    $('#st-export', root).onclick = () => {
      downloadFile('lifeos-backup-' + todayISO() + '.json', Store.exportJSON());
      toast('Backup downloaded');
    };
    $('#st-import', root).addEventListener('change', (e) => {
      const file = e.target.files[0];
      e.target.value = ''; // allow re-selecting the same file after a cancel/failure
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          if (!confirm('Importing replaces ALL current data with the backup. Continue?')) return;
          Store.importJSON(String(reader.result));
          App.applyTheme();
          App.refresh();
          toast('✅ Backup imported');
        } catch (err) {
          toast('⚠️ Import failed: ' + err.message);
        }
      };
      reader.readAsText(file);
    });
    $('#st-reset', root).onclick = () => {
      if (confirm('Delete ALL data (tasks, habits, journal, language progress)? This cannot be undone.') &&
          confirm('Really sure? Consider exporting a backup first.')) {
        Store.reset();
        App.applyTheme();
        App.refresh();
        toast('Fresh start 🌱');
      }
    };
  }

  return { render };
})();

Views.settings = { icon: '⚙️', label: 'Settings', render: (root) => Settings.render(root) };
