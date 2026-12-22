(() => {
  if (!/^https?:$/.test(location.protocol) || window !== window.top) return;
  if (document.getElementById('devbuddy-save-overlay')) return;

  let pageUrl = location.href;
  const host = document.createElement('div');
  host.id = 'devbuddy-save-overlay';
  const shadow = host.attachShadow({ mode: 'closed' });
  const icons = {
    bookmark: '<path d="M6 4.5h12v15l-6-4-6 4z"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10H3z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>'
  };
  const svg = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
  const style = document.createElement('style');
  style.textContent = `
    :host { all: initial; position: fixed; z-index: 2147483647; bottom: 24px; right: 24px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color-scheme: light; }
    * { box-sizing: border-box; }
    .card { position: relative; overflow: hidden; width: 166px; border: 1px solid rgba(255,255,255,.9); border-radius: 16px; background: rgba(225,235,251,.38); -webkit-backdrop-filter: blur(30px) saturate(185%) brightness(1.08); backdrop-filter: blur(30px) saturate(185%) brightness(1.08); box-shadow: 0 14px 38px rgba(20,35,63,.24), inset 0 1.5px 0 rgba(255,255,255,.98), inset 0 -1px 0 rgba(255,255,255,.48); color: #17243a; animation: enter .26s cubic-bezier(.16,1,.3,1) both; transition: width .24s cubic-bezier(.16,1,.3,1), border-color .18s, background .18s, box-shadow .18s; }
    .card::before { content: ""; position: absolute; inset: 0; pointer-events: none; border-radius: inherit; background: linear-gradient(135deg, rgba(255,255,255,.63), rgba(255,255,255,.08) 44%, rgba(183,204,238,.18) 100%); }
    .card.saving { border-color: rgba(170,208,255,.94); box-shadow: 0 17px 42px rgba(20,48,91,.28), inset 0 1.5px 0 #fff; }
    .card.saved { width: 178px; animation: savedPulse .55s cubic-bezier(.16,1,.3,1) both; }
    .card.saved.expanded { width: 286px; }
    .topline { position: relative; display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 5px 6px 5px 10px; }
    .status-icon { display: grid; place-items: center; flex: none; width: 26px; height: 26px; border-radius: 9px; background: rgba(0,102,204,.12); color: #0066cc; }
    .status-icon.success { background: rgba(16,134,86,.13); color: #087f55; animation: success .42s cubic-bezier(.2,1.4,.3,1) both; }
    .status-icon.success svg path { stroke-dasharray: 27; stroke-dashoffset: 27; animation: drawCheck .42s .12s ease-out forwards; }
    .status-icon svg { width: 17px; height: 17px; }
    .primary { display: flex; align-items: center; flex: 1; min-width: 0; height: 32px; padding: 0; border: 0; border-radius: 8px; background: transparent; color: inherit; cursor: pointer; text-align: left; font: 600 13px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; white-space: nowrap; }
    .primary:hover { color: #0066cc; }
    .primary:active { opacity: .65; }
    .primary:disabled { cursor: default; opacity: .8; }
    .status-button { display: flex; flex-direction: column; gap: 1px; flex: 1; min-width: 0; padding: 0; border: 0; border-radius: 6px; background: transparent; color: inherit; text-align: left; cursor: pointer; }
    .status-button:hover strong { color: #0066cc; }
    .copy { display: flex; flex-direction: column; gap: 1px; flex: 1; min-width: 0; }
    .copy strong, .status-button strong { font-size: 13px; font-weight: 650; line-height: 17px; }
    .copy small, .status-button small { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #55647a; font-size: 11px; line-height: 14px; }
    .icon-button { display: grid; place-items: center; flex: none; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 8px; background: transparent; color: #596779; cursor: pointer; }
    .icon-button:hover { background: rgba(83,105,142,.12); color: #1a2e4a; }
    .icon-button:active { background: rgba(83,105,142,.2); }
    .icon-button svg { width: 16px; height: 16px; }
    .folder-row { position: relative; display: flex; align-items: center; gap: 6px; margin: 0 8px 8px; padding-top: 7px; border-top: 1px solid rgba(53,73,105,.15); animation: reveal .22s ease-out both; }
    .folder-row label { display: flex; align-items: center; gap: 5px; color: #43536c; font-size: 11px; font-weight: 600; white-space: nowrap; }
    .folder-row label svg { width: 14px; height: 14px; }
    select { flex: 1; min-width: 0; height: 30px; padding: 0 6px; border: 1px solid rgba(79,102,140,.2); border-radius: 8px; background: rgba(255,255,255,.64); color: #18283f; font: 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; cursor: pointer; }
    .new-folder { position: relative; display: flex; gap: 6px; padding: 0 8px 8px; animation: reveal .18s ease-out both; }
    .new-folder input { min-width: 0; flex: 1; height: 30px; padding: 0 8px; border: 1px solid rgba(79,102,140,.25); border-radius: 8px; background: rgba(255,255,255,.72); color: #18283f; font: 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
    .new-folder button { padding: 0 10px; border: 0; border-radius: 8px; background: #0066cc; color: white; font: 600 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; cursor: pointer; }
    .new-folder button:disabled { opacity: .55; cursor: default; }
    button:focus-visible, input:focus-visible, select:focus-visible { outline: 2px solid #0066cc; outline-offset: 1px; }
    .progress { position: absolute; right: 0; bottom: 0; left: 0; height: 2px; overflow: hidden; background: rgba(0,102,204,.1); }
    .progress::after { content: ""; display: block; width: 40%; height: 100%; background: #0066cc; animation: progress .65s ease-in-out infinite alternate; }
    .spinner { width: 16px; height: 16px; border: 2px solid rgba(0,102,204,.18); border-top-color: #0066cc; border-radius: 50%; animation: spin .75s linear infinite; }
    .error { position: relative; margin: 0 9px 8px; color: #b4232d; font-size: 11px; line-height: 1.35; }
    @keyframes enter { from { opacity: 0; transform: translateY(18px) scale(.96); } to { opacity: 1; transform: translateY(0) scale(1); } }
    @keyframes savedPulse { 0% { box-shadow: 0 14px 38px rgba(20,35,63,.24), 0 0 0 0 rgba(46,178,118,.26), inset 0 1.5px 0 #fff; } 60% { box-shadow: 0 14px 38px rgba(20,35,63,.24), 0 0 0 7px rgba(46,178,118,0), inset 0 1.5px 0 #fff; } 100% { box-shadow: 0 14px 38px rgba(20,35,63,.24), inset 0 1.5px 0 #fff; } }
    @keyframes drawCheck { to { stroke-dashoffset: 0; } }
    @keyframes reveal { from { opacity: 0; transform: translateY(-5px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes success { from { transform: scale(.6); } to { transform: scale(1); } }
    @keyframes spin { to { transform: rotate(360deg); } }
    @keyframes progress { from { transform: translateX(-100%); } to { transform: translateX(250%); } }
    @media (prefers-color-scheme: dark) {
      :host { color-scheme: dark; }
      .card { border-color: rgba(255,255,255,.34); background: rgba(25,34,50,.48); -webkit-backdrop-filter: blur(30px) saturate(180%) brightness(1.08); backdrop-filter: blur(30px) saturate(180%) brightness(1.08); color: #f5f6f8; box-shadow: 0 14px 38px rgba(0,0,0,.38), inset 0 1.5px 0 rgba(255,255,255,.4), inset 0 -1px 0 rgba(255,255,255,.08); }
      .card::before { background: linear-gradient(135deg, rgba(255,255,255,.22), rgba(255,255,255,.025) 46%, rgba(113,154,214,.06)); }
      .status-icon { background: rgba(115,180,255,.18); color: #8ac3ff; }
      .status-icon.success { background: rgba(87,201,143,.17); color: #74dfa5; }
      .primary:hover, .status-button:hover strong { color: #8ac3ff; }
      .copy small, .status-button small, .icon-button, .folder-row label { color: #c1c9d7; }
      .icon-button:hover { background: rgba(255,255,255,.11); color: white; }
      .folder-row { border-top-color: rgba(255,255,255,.17); }
      select, .new-folder input { border-color: rgba(255,255,255,.2); background: rgba(33,39,49,.8); color: #f5f6f8; }
      .new-folder button { background: #0066cc; }
      .error { color: #ff9a9f; }
    }
    @media (max-width: 340px) { :host { right: 8px; bottom: 8px; } .card.saved.expanded { width: min(286px, calc(100vw - 16px)); } }
    @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; } }
  `;
  const card = document.createElement('div');
  card.className = 'card';
  shadow.append(style, card);
  (document.documentElement || document.body).append(host);

  let folders = [];
  let savedSite = null;
  let saving = false;
  let creating = false;
  let dismissed = false;
  let expandedSaved = false;
  let collapseTimer;
  let error = '';

  function folderName() {
    return folders.find(folder => folder?.id === savedSite?.folderId)?.name || 'Unfiled';
  }
  function render() {
    if (dismissed) return;
    card.classList.toggle('saved', !!savedSite);
    card.classList.toggle('saving', saving);
    card.classList.toggle('expanded', !!savedSite && expandedSaved);
    if (savedSite) {
      card.innerHTML = `<div class="topline"><span class="status-icon success">${svg('check')}</span><button class="status-button" type="button" aria-label="Saved. ${expandedSaved ? 'Hide' : 'Choose'} folder" aria-expanded="${expandedSaved}"><strong>Saved</strong><small></small></button><button class="icon-button close" type="button" aria-label="Close save control" title="Close">${svg('close')}</button></div>${expandedSaved ? `<div class="folder-row"><label for="folder-choice">${svg('folder')} Folder</label><select id="folder-choice" aria-label="Choose saved page folder"></select><button class="icon-button add-folder" type="button" aria-label="Create folder" title="New folder">${svg('plus')}</button></div>${creating ? '<form class="new-folder"><input aria-label="New folder name" placeholder="Folder name" maxlength="60" required><button type="submit">Add</button></form>' : ''}` : ''}${error ? '<p class="error" role="alert"></p>' : ''}`;
      card.querySelector('.status-button').addEventListener('click', () => { expandedSaved = !expandedSaved; creating = false; error = ''; render(); if (expandedSaved) scheduleCollapse(); });
      card.querySelector('.status-button small').textContent = `In ${folderName()}`;
      const select = card.querySelector('select');
      if (select) {
      const unfiled = document.createElement('option');
      unfiled.value = '';
      unfiled.textContent = 'Unfiled';
      select.append(unfiled);
      folders.filter(folder => folder && typeof folder.name === 'string').forEach(folder => {
        const option = document.createElement('option');
        option.value = folder.id;
        option.textContent = folder.name;
        select.append(option);
      });
      select.value = savedSite.folderId || '';
      select.addEventListener('change', () => moveToFolder(select.value));
      card.querySelector('.add-folder').addEventListener('click', () => { creating = !creating; error = ''; render(); if (creating) card.querySelector('.new-folder input').focus(); });
      card.querySelector('.new-folder')?.addEventListener('submit', createFolder);
      }
    } else {
      card.innerHTML = `<div class="topline"><span class="status-icon">${saving ? '<span class="spinner"></span>' : svg('bookmark')}</span><button class="primary" type="button" ${saving ? 'disabled' : ''}>${saving ? 'Saving…' : 'Save page'}</button><button class="icon-button close" type="button" aria-label="Close save control" title="Close">${svg('close')}</button></div>${saving ? '<div class="progress" role="progressbar" aria-label="Saving page"></div>' : ''}${error ? '<p class="error" role="alert"></p>' : ''}`;
      card.querySelector('.primary').addEventListener('click', savePage);
    }
    card.querySelector('.close').addEventListener('click', close);
    if (error) card.querySelector('.error').textContent = error;
  }
  function scheduleCollapse() {
    clearTimeout(collapseTimer);
    collapseTimer = setTimeout(() => {
      if (dismissed || !expandedSaved) return;
      if (creating || shadow.activeElement?.tagName === 'SELECT' || shadow.activeElement?.tagName === 'INPUT') { scheduleCollapse(); return; }
      expandedSaved = false;
      render();
    }, 8000);
  }
  function close() {
    dismissed = true;
    clearTimeout(collapseTimer);
    host.remove();
    clearInterval(routeTimer);
    window.removeEventListener('popstate', syncUrl);
    window.removeEventListener('hashchange', syncUrl);
    chrome.storage.onChanged.removeListener(onStorageChanged);
  }
  async function refresh() {
    const url = pageUrl;
    try {
      const data = await chrome.storage.local.get(['sites', 'folders']);
      if (url !== pageUrl || dismissed) return;
      folders = Array.isArray(data.folders) ? data.folders : [];
      savedSite = Array.isArray(data.sites) ? data.sites.find(site => site?.url === pageUrl) || null : null;
      if (!saving && !dismissed) render();
    } catch {
      if (url !== pageUrl || dismissed) return;
      error = 'Could not load saved pages';
      render();
    }
  }
  async function savePage() {
    if (saving || savedSite) return;
    const url = pageUrl;
    saving = true;
    error = '';
    render();
    const started = Date.now();
    try {
      const data = await chrome.storage.local.get('sites');
      const sites = Array.isArray(data.sites) ? data.sites : [];
      const existing = sites.find(site => site?.url === url);
      savedSite = existing || { id: crypto.randomUUID(), title: document.title || new URL(url).hostname, url, folderId: '' };
      if (!existing) await chrome.storage.local.set({ sites: [savedSite, ...sites] });
      await new Promise(resolve => setTimeout(resolve, Math.max(0, 550 - (Date.now() - started))));
      if (dismissed) return;
      if (pageUrl !== url) { saving = false; await refresh(); return; }
      saving = false;
      creating = false;
      expandedSaved = true;
      render();
      scheduleCollapse();
    } catch {
      if (pageUrl !== url) { saving = false; await refresh(); return; }
      savedSite = null;
      saving = false;
      error = 'Could not save. Try again.';
      render();
    }
  }
  async function moveToFolder(folderId) {
    if (!savedSite) return;
    const url = pageUrl;
    const previous = savedSite.folderId || '';
    savedSite.folderId = folderId;
    error = '';
    render();
    try {
      const data = await chrome.storage.local.get('sites');
      const sites = Array.isArray(data.sites) ? data.sites : [];
      const updated = sites.map(site => site?.url === url ? { ...site, folderId } : site);
      await chrome.storage.local.set({ sites: updated });
      if (url !== pageUrl || dismissed) return;
      savedSite = updated.find(site => site?.url === url) || savedSite;
      render();
      scheduleCollapse();
    } catch {
      if (url !== pageUrl || dismissed) return;
      savedSite.folderId = previous;
      error = 'Could not change folder';
      render();
    }
  }
  async function createFolder(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const input = form.querySelector('input');
    const name = input.value.trim();
    if (!name) return;
    if (folders.some(folder => folder?.name?.toLowerCase() === name.toLowerCase())) {
      error = 'Folder already exists';
      render();
      return;
    }
    form.querySelector('button').disabled = true;
    try {
      const data = await chrome.storage.local.get('folders');
      const current = Array.isArray(data.folders) ? data.folders : [];
      const folder = { id: crypto.randomUUID(), name };
      await chrome.storage.local.set({ folders: [...current, folder] });
      folders = [...current, folder];
      creating = false;
      await moveToFolder(folder.id);
    } catch {
      error = 'Could not create folder';
      render();
    }
  }
  function onStorageChanged(changes, area) {
    if (area !== 'local' || (!changes.sites && !changes.folders)) return;
    refresh();
  }
  function syncUrl() {
    if (dismissed || location.href === pageUrl) return;
    pageUrl = location.href;
    savedSite = null;
    saving = false;
    creating = false;
    expandedSaved = false;
    clearTimeout(collapseTimer);
    error = '';
    refresh();
  }
  const routeTimer = setInterval(syncUrl, 1000);
  window.addEventListener('popstate', syncUrl);
  window.addEventListener('hashchange', syncUrl);
  chrome.storage.onChanged.addListener(onStorageChanged);
  refresh();
})();
