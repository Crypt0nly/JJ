/* ============ content pipeline ============ */
'use strict';
window.Views = window.Views || {};

const Content = (() => {
  const S = () => Store.state;
  const STAGES = [
    ['idea', '💡 Ideas'], ['draft', '✍️ Script / Draft'], ['production', '🎬 In production'],
    ['editing', '✂️ Editing'], ['published', '✅ Published'],
  ];
  const PLATFORMS = ['YouTube', 'TikTok', 'Instagram', 'X / Twitter', 'Blog', 'Podcast', 'Other'];

  function add(data) {
    S().content.push(Object.assign({
      id: uid(), title: '', platform: 'YouTube', stage: 'idea', notes: '', due: '',
      createdAt: todayISO(), publishedAt: null,
    }, data));
    Store.save();
  }
  function move(id, dir) {
    const c = S().content.find(x => x.id === id);
    if (!c) return;
    const idx = STAGES.findIndex(s => s[0] === c.stage);
    const next = Math.min(STAGES.length - 1, Math.max(0, idx + dir));
    c.stage = STAGES[next][0];
    c.publishedAt = c.stage === 'published' ? (c.publishedAt || todayISO()) : null;
    if (c.stage === 'published') toast('🎉 Published: ' + c.title);
    Store.save();
  }
  function remove(id) {
    S().content = S().content.filter(x => x.id !== id);
    Store.save();
  }

  function openEditModal(id) {
    const c = id ? S().content.find(x => x.id === id) : null;
    const m = openModal(
      '<h2>' + (c ? 'Edit content' : 'New content idea') + '</h2>' +
      '<div class="form-grid">' +
      '<label class="field full">Title<input id="cf-title" maxlength="140" value="' + esc(c ? c.title : '') + '" placeholder="e.g. Morning routine video"></label>' +
      '<label class="field">Platform<select id="cf-platform">' +
      PLATFORMS.map(p => '<option' + (c && c.platform === p ? ' selected' : '') + '>' + p + '</option>').join('') + '</select></label>' +
      '<label class="field">Target date<input type="date" id="cf-due" value="' + esc(c ? c.due : '') + '"></label>' +
      '<label class="field full">Notes / outline<textarea id="cf-notes" maxlength="2000">' + esc(c ? c.notes : '') + '</textarea></label>' +
      '</div><div class="modal-actions">' +
      (c ? '<button class="btn danger" id="cf-del">Delete</button>' : '') +
      '<button class="ghost-btn" id="cf-cancel">Cancel</button>' +
      '<button class="btn" id="cf-save">Save</button></div>'
    );
    $('#cf-cancel', m).onclick = closeModal;
    if (c) $('#cf-del', m).onclick = () => {
      if (confirm('Delete "' + c.title + '"?')) { remove(c.id); closeModal(); App.refresh(); }
    };
    $('#cf-save', m).onclick = () => {
      const title = $('#cf-title', m).value.trim();
      if (!title) { toast('Give it a title'); return; }
      const data = {
        title, platform: $('#cf-platform', m).value,
        due: $('#cf-due', m).value, notes: $('#cf-notes', m).value.trim(),
      };
      if (c) { Object.assign(c, data); Store.save(); } else add(data);
      closeModal(); App.refresh();
    };
    $('#cf-title', m).focus();
  }

  function publishedThisMonth() {
    const prefix = todayISO().slice(0, 7);
    return S().content.filter(c => c.stage === 'published' && (c.publishedAt || '').startsWith(prefix)).length;
  }

  function render(root) {
    root.innerHTML =
      '<div class="view-head"><div><h1>🎬 Content</h1>' +
      '<div class="sub">' + plural(publishedThisMonth(), 'piece') + ' published this month · ' +
      S().content.filter(c => c.stage !== 'published').length + ' in the pipeline</div></div>' +
      '<button class="btn" id="ct-new">＋ New idea</button></div>' +
      '<div class="board">' +
      STAGES.map(([key, label]) => {
        const items = S().content.filter(c => c.stage === key)
          .sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
        return '<div class="board-col"><h3>' + label + '<span>' + items.length + '</span></h3>' +
          items.map(c =>
            '<div class="content-card" data-id="' + c.id + '">' +
            '<div class="t">' + esc(c.title) + '</div>' +
            '<div class="small faint">' + esc(c.platform) +
            (c.due && c.stage !== 'published' ? ' · 🎯 ' + esc(relDay(c.due)) : '') +
            (c.publishedAt ? ' · ✅ ' + esc(fmtDateShort(c.publishedAt)) : '') + '</div>' +
            '<div class="actions">' +
            '<span><button class="icon-btn" data-act="left" title="Move back">←</button>' +
            '<button class="icon-btn" data-act="right" title="Move forward">→</button></span>' +
            '<button class="icon-btn" data-act="edit" title="Edit">✏️</button>' +
            '</div></div>').join('') +
          (items.length === 0 ? '<div class="small faint center" style="padding:14px 0">empty</div>' : '') +
          '</div>';
      }).join('') +
      '</div>';

    $('#ct-new', root).onclick = () => openEditModal(null);
    root.addEventListener('click', (e) => {
      const act = e.target.getAttribute('data-act');
      if (!act) return;
      const card = e.target.closest('.content-card');
      if (!card) return;
      const id = card.getAttribute('data-id');
      if (act === 'left') { move(id, -1); App.refresh(); }
      else if (act === 'right') { move(id, +1); App.refresh(); }
      else if (act === 'edit') openEditModal(id);
    });
  }

  return { render, publishedThisMonth };
})();

Views.content = { icon: '🎬', label: 'Content', render: (root) => Content.render(root) };
