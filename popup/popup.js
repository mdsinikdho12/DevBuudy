const $ = id => document.getElementById(id);
const icon = name => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
const node = (tag, className = '', text = '') => {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
};
const store = {
  get: keys => chrome.storage.local.get(keys),
  set: values => chrome.storage.local.set(values)
};
const DEFAULT_AI = [
  { name: 'ChatGPT', url: 'https://chatgpt.com/', logo: 'icons/openai.svg' },
  { name: 'Gemini', url: 'https://gemini.google.com/', logo: 'icons/gemini-color.svg' },
  { name: 'Claude', url: 'https://claude.ai/', logo: 'icons/claude-color.svg' },
  { name: 'DeepSeek', url: 'https://chat.deepseek.com/', logo: 'icons/deepseek-color.svg' },
  { name: 'Grok', url: 'https://grok.com/', logo: 'icons/grok.svg' }
];
const TOOLS = [
  { id: 'json', name: 'JSON formatter', icon: 'braces' },
  { id: 'base64', name: 'Base64', icon: 'binary' },
  { id: 'jwt', name: 'JWT decoder', icon: 'badge' },
  { id: 'regex', name: 'Regex tester', icon: 'regex' },
  { id: 'password', name: 'Password', icon: 'key' },
  { id: 'timestamp', name: 'Timestamp', icon: 'clock' },
  { id: 'css', name: 'CSS units', icon: 'ruler' },
  { id: 'color', name: 'Color picker', icon: 'palette' },
  { id: 'api', name: 'API request', icon: 'globe' },
  { id: 'storage', name: 'Page storage', icon: 'database' },
  { id: 'url', name: 'URL encoder', icon: 'link' },
  { id: 'hash', name: 'SHA-256 hash', icon: 'hash' },
  { id: 'audit', name: 'Page audit', icon: 'badge' },
  { id: 'contrast', name: 'Contrast checker', icon: 'palette' }
];
let state = { sites: [], folders: [], customAi: [] };
let usage = {}, filter = 'all', expanded = false, currentTool = null;
let toastTimer, undoAction = null, paletteItems = [], selectedIndex = 0;

function safeUrl(raw) {
  try {
    const url = new URL(raw);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : null;
  } catch { return null; }
}
function showToast(message, undo) {
  $('toast-text').textContent = message;
  undoAction = undo || null;
  $('undo-button').classList.toggle('hidden', !undo);
  $('toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').classList.remove('show'); undoAction = null; }, undo ? 6000 : 3000);
}
$('undo-button').addEventListener('click', async () => {
  if (!undoAction) return;
  const action = undoAction;
  undoAction = null;
  try { await action(); showToast('Restored'); }
  catch { showToast('Could not restore item'); }
});
function openUrl(raw) {
  const url = safeUrl(raw);
  if (url) chrome.tabs.create({ url });
  else showToast('Invalid URL');
}
async function persist() {
  await store.set({ sites: state.sites, folders: state.folders, customAi: state.customAi });
  render();
}
async function load() {
  const data = await store.get(['sites', 'folders', 'customAi', 'toolUsage']);
  state.sites = Array.isArray(data.sites) ? data.sites.map(site => ({ ...site, id: site.id || crypto.randomUUID() })) : [];
  state.folders = Array.isArray(data.folders) ? data.folders : [];
  state.customAi = Array.isArray(data.customAi) ? data.customAi : [];
  usage = data.toolUsage && typeof data.toolUsage === 'object' ? data.toolUsage : {};
  render();
}
function rankedTools() {
  return [...TOOLS].sort((a, b) => (usage[b.id] || 0) - (usage[a.id] || 0) || TOOLS.indexOf(a) - TOOLS.indexOf(b));
}
function render() { renderAi(); renderTools(); renderFolders(); renderSites(); }
function renderAi() {
  const list = $('ai-grid');
  list.replaceChildren();
  [...DEFAULT_AI, ...state.customAi].forEach((item, index) => {
    const card = node('div', 'ai-item');
    card.setAttribute('role', 'button');
    card.tabIndex = 0;
    card.setAttribute('aria-label', `Open ${item.name}`);
    const logo = node('span', 'ai-logo');
    if (item.logo) {
      const image = document.createElement('img');
      image.src = item.logo;
      image.alt = '';
      image.onerror = () => { logo.innerHTML = icon('globe'); };
      logo.append(image);
    } else logo.innerHTML = icon('globe');
    card.append(logo, node('span', 'label', item.name || 'Custom link'));
    card.addEventListener('click', () => openUrl(item.url));
    card.addEventListener('keydown', event => {
      if (event.target !== card) return;
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openUrl(item.url); }
    });
    if (index >= DEFAULT_AI.length) {
      const remove = node('button', 'ai-remove');
      remove.type = 'button';
      remove.innerHTML = icon('close');
      remove.setAttribute('aria-label', `Remove ${item.name}`);
      remove.addEventListener('click', async event => {
        event.stopPropagation();
        const position = index - DEFAULT_AI.length;
        const [removed] = state.customAi.splice(position, 1);
        await persist();
        showToast('AI link removed', async () => { state.customAi.splice(position, 0, removed); await persist(); });
      });
      card.append(remove);
    }
    list.append(card);
  });
}
function renderTools() {
  const query = $('site-search').value.trim().toLowerCase();
  const list = $('tool-grid');
  list.replaceChildren();
  const matching = rankedTools().filter(tool => !query || tool.name.toLowerCase().includes(query));
  const visible = query || expanded ? matching : matching.slice(0, 6);
  visible.forEach((tool, index) => {
    const button = node('button', 'tool-item');
    button.type = 'button';
    button.innerHTML = icon(tool.icon);
    button.append(node('span', '', tool.name));
    if (!query && !expanded) button.append(node('kbd', '', `${/Mac|iPhone|iPad/.test(navigator.platform) ? '⌥' : 'Alt+'}${index + 1}`));
    button.title = `Open ${tool.name}${!query && !expanded ? ` (Alt+${index + 1})` : ''}`;
    button.addEventListener('click', () => openTool(tool.id));
    list.append(button);
  });
  $('tools-empty').classList.toggle('hidden', matching.length > 0);
  list.classList.toggle('hidden', matching.length === 0);
  $('show-all-tools').textContent = expanded ? 'Show less' : 'Show all';
  $('show-all-tools').classList.toggle('hidden', !!query);
}
function renderFolders() {
  const select = $('folder-filter');
  select.replaceChildren();
  [{ id: 'all', name: 'All pages' }, { id: '', name: 'Unfiled' }, ...state.folders].forEach(folder => {
    if (typeof folder?.name !== 'string') return;
    const option = node('option', '', folder.name);
    option.value = folder.id;
    select.append(option);
  });
  if (![...select.options].some(option => option.value === filter)) filter = 'all';
  select.value = filter;
  $('manage-folder').disabled = filter === 'all' || filter === '';
}
function renderSites() {
  const query = $('site-search').value.trim().toLowerCase();
  const list = $('site-list');
  list.replaceChildren();
  const matching = state.sites.filter(site => {
    if (!site || !safeUrl(site.url)) return false;
    const folderName = state.folders.find(folder => folder.id === site.folderId)?.name || '';
    return (filter === 'all' || (site.folderId || '') === filter) &&
      `${site.title || ''} ${site.url} ${folderName}`.toLowerCase().includes(query);
  });
  if (!matching.length) {
    list.append(node('p', 'empty', query ? 'No matching pages' : state.sites.length ? 'No pages in this folder' : 'No saved pages yet. Save the current tab to begin.'));
    return;
  }
  matching.forEach(site => {
    const row = node('div', 'site-row');
    const open = node('button', 'site-open');
    open.type = 'button';
    open.setAttribute('aria-label', `Open ${site.title || site.url}`);
    open.innerHTML = `<span class="site-glyph">${icon('globe')}</span>`;
    const meta = node('span', 'site-meta');
    meta.append(node('strong', '', site.title || site.url), node('small', '', new URL(site.url).hostname));
    open.append(meta);
    open.addEventListener('click', () => openUrl(site.url));
    const actions = node('span', 'site-actions');
    const move = iconButton('folder', `Organize ${site.title || site.url}`);
    move.addEventListener('click', () => editSite(site));
    const remove = iconButton('trash', `Remove ${site.title || site.url}`);
    remove.addEventListener('click', async () => {
      const position = state.sites.indexOf(site);
      state.sites.splice(position, 1);
      await persist();
      showToast('Page removed', async () => { state.sites.splice(position, 0, site); await persist(); });
    });
    actions.append(move, remove);
    row.append(open, actions);
    list.append(row);
  });
}
function iconButton(name, label) {
  const button = node('button', 'icon-button');
  button.type = 'button';
  button.innerHTML = icon(name);
  button.setAttribute('aria-label', label);
  button.title = label;
  return button;
}
function showForm(title, fields, onSubmit, extraAction) {
  $('form-title').textContent = title;
  const form = $('form-fields');
  form.replaceChildren();
  fields.forEach(field => {
    const label = node('label');
    label.append(node('span', 'field-label', field.label));
    const input = node(field.options ? 'select' : 'input', 'field');
    input.name = field.name;
    input.required = field.required !== false;
    if (field.options) field.options.forEach(choice => {
      const option = node('option', '', choice.label);
      option.value = choice.value;
      input.append(option);
    });
    else { input.type = field.type || 'text'; input.placeholder = field.placeholder || ''; }
    input.value = field.value || '';
    label.append(input);
    form.append(label);
  });
  const submit = node('button', 'action-button', 'Save');
  submit.type = 'submit';
  form.append(submit);
  if (extraAction) form.append(extraAction);
  form.onsubmit = async event => {
    event.preventDefault();
    try { await onSubmit(Object.fromEntries(new FormData(form))); $('form-dialog').close(); }
    catch (error) { showToast(error.message); }
  };
  $('form-dialog').showModal();
  form.querySelector('.field')?.focus();
}
function folderOptions() {
  return [{ value: '', label: 'Unfiled' }, ...state.folders.map(folder => ({ value: folder.id, label: folder.name }))];
}
function editSite(site) {
  showForm('Organize page', [
    { name: 'title', label: 'Title', value: site.title || '' },
    { name: 'folderId', label: 'Folder', value: site.folderId || '', options: folderOptions() }
  ], async values => { site.title = values.title.trim() || site.title; site.folderId = values.folderId; await persist(); showToast('Page updated'); });
}
function manageFolder() {
  const folder = state.folders.find(item => item.id === filter);
  if (!folder) return;
  const remove = node('button', 'secondary-button', 'Delete folder');
  remove.type = 'button';
  remove.addEventListener('click', async () => {
    const position = state.folders.indexOf(folder);
    const affected = state.sites.filter(site => site.folderId === folder.id);
    affected.forEach(site => { site.folderId = ''; });
    state.folders.splice(position, 1);
    filter = 'all';
    await persist();
    $('form-dialog').close();
    showToast('Folder deleted; pages moved to Unfiled', async () => {
      state.folders.splice(position, 0, folder);
      affected.forEach(site => { site.folderId = folder.id; });
      filter = folder.id;
      await persist();
    });
  });
  showForm('Manage folder', [{ name: 'name', label: 'Folder name', value: folder.name }], async values => {
    const name = values.name.trim();
    if (!name) throw Error('Enter a folder name');
    if (state.folders.some(item => item.id !== folder.id && item.name.toLowerCase() === name.toLowerCase())) throw Error('Folder already exists');
    folder.name = name;
    await persist();
    showToast('Folder renamed');
  }, remove);
}
async function saveCurrentTab() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const url = safeUrl(tab?.url);
    if (!url) return showToast('This tab cannot be saved');
    if (state.sites.some(site => site.url === url)) return showToast('This page is already saved');
    state.sites.unshift({ id: crypto.randomUUID(), url, title: tab.title || new URL(url).hostname, folderId: filter === 'all' ? '' : filter });
    await persist();
    showToast('Page saved');
  } catch { showToast('Could not read the current tab'); }
}
async function copyPageLink() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const url = safeUrl(tab?.url);
    if (!url) return showToast('Open a web page first');
    const title = (tab.title || new URL(url).hostname).replace(/[\[\]\\]/g, '\\$&');
    await navigator.clipboard.writeText(`[${title}](${url})`);
    showToast('Markdown link copied');
  } catch { showToast('Could not copy page link'); }
}
$('site-search').addEventListener('input', () => { renderTools(); renderSites(); });
$('folder-filter').addEventListener('change', event => { filter = event.target.value; renderFolders(); renderSites(); });
$('show-all-tools').addEventListener('click', () => { expanded = !expanded; renderTools(); });
$('save-current').addEventListener('click', saveCurrentTab);
$('copy-page-link').addEventListener('click', copyPageLink);
$('manage-folder').addEventListener('click', manageFolder);
$('new-folder').addEventListener('click', () => showForm('New folder', [{ name: 'name', label: 'Folder name', placeholder: 'e.g. Project references' }], async values => {
  const name = values.name.trim();
  if (!name) throw Error('Enter a folder name');
  if (state.folders.some(folder => folder.name.toLowerCase() === name.toLowerCase())) throw Error('Folder already exists');
  filter = crypto.randomUUID();
  state.folders.push({ id: filter, name });
  await persist();
  showToast('Folder created');
}));
$('add-ai').addEventListener('click', () => showForm('Add AI link', [
  { name: 'name', label: 'Name', placeholder: 'Assistant name' },
  { name: 'url', label: 'URL', type: 'url', placeholder: 'https://example.com' }
], async values => {
  const url = safeUrl(values.url);
  if (!url) throw Error('Use a valid http or https URL');
  state.customAi.push({ name: values.name.trim(), url, icon: '', color: '' });
  await persist();
  showToast('AI link added');
}));
$('open-shortcuts').addEventListener('click', () => chrome.tabs.create({ url: 'chrome://extensions/shortcuts' }));
$('close-form').addEventListener('click', () => $('form-dialog').close());
$('back-tool').addEventListener('click', backTool);
function backTool() {
  if (!currentTool) return;
  currentTool = null;
  $('detail-screen').classList.add('hidden');
  $('home-screen').classList.remove('hidden');
  renderTools();
  $('site-search').focus();
}
function toolHtml(id) {
  const text = placeholder => `<textarea id="input" aria-label="Input" placeholder="${placeholder}"></textarea>`;
  const output = '<pre class="result" id="result" aria-live="polite">Result appears here.</pre>';
  const button = (name, label, secondary = false) => `<button class="${secondary ? 'secondary-button' : 'action-button'}" id="${name}" type="button">${label}</button>`;
  switch (id) {
    case 'json': return text('Paste JSON') + button('run', 'Format JSON') + button('compact', 'Minify', true) + button('copy', 'Copy result', true) + output;
    case 'base64': return text('Enter text') + button('run', 'Encode') + button('decode', 'Decode', true) + button('copy', 'Copy result', true) + output;
    case 'jwt': return text('Paste a JWT token') + button('run', 'Decode token') + output + '<p class="status">Decoded content is not signature verified.</p>';
    case 'regex': return '<input class="field" id="pattern" aria-label="Regular expression" placeholder="Regular expression"><input class="field" id="flags" aria-label="Flags" placeholder="Flags, e.g. gi" value="g">' + text('Text to test') + button('run', 'Find matches') + output;
    case 'password': return '<label class="field-label" for="length">Length (8–128)</label><input class="field" id="length" type="number" min="8" max="128" value="20"><label class="check-row">Uppercase <input type="checkbox" id="upper" checked></label><label class="check-row">Lowercase <input type="checkbox" id="lower" checked></label><label class="check-row">Numbers <input type="checkbox" id="numbers" checked></label><label class="check-row">Symbols <input type="checkbox" id="symbols" checked></label>' + button('run', 'Generate password') + button('copy', 'Copy password', true) + output;
    case 'timestamp': return '<input class="field" id="input" type="number" aria-label="Unix timestamp" placeholder="Unix seconds or milliseconds">' + button('run', 'Convert') + button('now', 'Use current time', true) + output;
    case 'css': return '<div class="field-row"><input class="field" id="input" type="number" aria-label="Value" placeholder="Value"><select class="field" id="from" aria-label="From unit"><option>px</option><option>rem</option><option>em</option></select><select class="field" id="to" aria-label="To unit"><option>rem</option><option>px</option><option>em</option></select></div><label class="field-label" for="base">Base font size in px</label><input class="field" id="base" type="number" value="16">' + button('run', 'Convert') + output;
    case 'color': return '<input class="field" type="color" id="input" aria-label="Choose color" value="#0066cc">' + button('run', 'Get color values') + output;
    case 'api': return '<div class="field-row"><select class="field" id="method" aria-label="HTTP method"><option>GET</option><option>POST</option><option>PUT</option><option>PATCH</option><option>DELETE</option></select><input class="field" id="url" type="url" aria-label="Request URL" placeholder="https://api.example.com"></div>' + text('Optional JSON request body') + button('run', 'Send request') + output;
    case 'storage': return button('run', 'Load current page storage') + output;
    case 'url': return text('Enter text') + button('run', 'Encode component') + button('decode', 'Decode component', true) + button('copy', 'Copy result', true) + output;
    case 'hash': return text('Enter text') + button('run', 'Create SHA-256 hash') + button('copy', 'Copy result', true) + output;
    case 'audit': return '<p class="status">Check metadata, headings, image alt text, and button names on the current page.</p>' + button('run', 'Analyze current page') + button('copy', 'Copy report', true) + output;
    case 'contrast': return '<div class="field-row"><label class="color-field"><span>Text</span><input type="color" id="foreground" value="#1d1d1f" aria-label="Text color"></label><label class="color-field"><span>Background</span><input type="color" id="background" value="#ffffff" aria-label="Background color"></label></div><div id="contrast-preview" class="contrast-preview">Readable text preview</div>' + button('run', 'Check contrast') + button('copy', 'Copy result', true) + output;
  }
}
function bind(id, action) { $(id)?.addEventListener('click', action); }
function setResult(value, status = '') {
  const result = $('result');
  result.textContent = String(value);
  result.className = `result ${status || (String(value).startsWith('Error:') ? 'error' : '')}`;
}
function toolValue() { return $('input')?.value || ''; }
function openTool(id) {
  const tool = TOOLS.find(item => item.id === id);
  if (!tool) return;
  currentTool = id;
  usage[id] = (usage[id] || 0) + 1;
  store.set({ toolUsage: usage }).catch(() => {});
  $('tool-title').textContent = tool.name;
  $('tool-body').innerHTML = `<div class="tool-body">${toolHtml(id)}</div>`;
  $('home-screen').classList.add('hidden');
  $('detail-screen').classList.remove('hidden');
  $('detail-screen').scrollTop = 0;
  bind('run', () => runTool(id));
  bind('decode', () => runTool(id, 'decode'));
  bind('compact', () => runTool(id, 'compact'));
  bind('now', () => { $('input').value = String(Math.floor(Date.now() / 1000)); runTool('timestamp'); });
  if (id === 'contrast') {
    for (const field of ['foreground', 'background']) $(field).addEventListener('input', () => runTool('contrast'));
    runTool('contrast');
  }
  bind('copy', async () => {
    const result = $('result');
    if (!result || result.classList.contains('error') || result.textContent === 'Result appears here.') return showToast('Generate a result first');
    try { await navigator.clipboard.writeText(result.textContent); showToast('Copied'); }
    catch { showToast('Copy failed'); }
  });
  ($('input') || $('back-tool')).focus();
}
function buildPalette(query) {
  const term = query.trim().toLowerCase();
  const items = [];
  for (const tool of rankedTools()) if (!term || tool.name.toLowerCase().includes(term)) items.push({ label: tool.name, kind: 'Tool', icon: tool.icon, action: () => openTool(tool.id) });
  for (const assistant of [...DEFAULT_AI, ...state.customAi]) if (!term || assistant.name?.toLowerCase().includes(term)) items.push({ label: assistant.name, kind: 'AI', icon: 'globe', action: () => openUrl(assistant.url) });
  for (const site of state.sites) if (safeUrl(site?.url) && (!term || `${site.title || ''} ${site.url}`.toLowerCase().includes(term))) items.push({ label: site.title || site.url, kind: 'Page', icon: 'globe', action: () => openUrl(site.url) });
  if (!term || 'save current tab'.includes(term)) items.push({ label: 'Save current tab', kind: 'Action', icon: 'plus', action: saveCurrentTab });
  if (!term || 'copy page as markdown link'.includes(term)) items.push({ label: 'Copy page as Markdown link', kind: 'Action', icon: 'link', action: copyPageLink });
  return items.slice(0, 50);
}
function renderPalette() {
  paletteItems = buildPalette($('palette-input').value);
  selectedIndex = Math.min(selectedIndex, Math.max(0, paletteItems.length - 1));
  const results = $('palette-results');
  results.replaceChildren();
  if (!paletteItems.length) { results.append(node('p', 'empty', 'No matching commands')); return; }
  paletteItems.forEach((item, index) => {
    const button = node('button', 'palette-item');
    button.type = 'button';
    button.role = 'option';
    button.setAttribute('aria-selected', String(index === selectedIndex));
    button.innerHTML = icon(item.icon);
    button.append(node('span', '', item.label), node('small', '', item.kind));
    button.addEventListener('mouseenter', () => { selectedIndex = index; updatePaletteSelection(); });
    button.addEventListener('click', () => activatePalette(index));
    results.append(button);
  });
}
function updatePaletteSelection() {
  [...$('palette-results').children].forEach((element, index) => element.setAttribute('aria-selected', String(index === selectedIndex)));
  $('palette-results').children[selectedIndex]?.scrollIntoView({ block: 'nearest' });
}
function activatePalette(index) {
  const item = paletteItems[index];
  if (!item) return;
  $('palette').close();
  item.action();
}
function openPalette() {
  if ($('palette').open) return;
  $('palette-input').value = '';
  selectedIndex = 0;
  renderPalette();
  $('palette').showModal();
  $('palette-input').focus();
}
$('palette-input').addEventListener('input', () => { selectedIndex = 0; renderPalette(); });
$('palette-input').addEventListener('keydown', event => {
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    if (!paletteItems.length) return;
    selectedIndex = (selectedIndex + (event.key === 'ArrowDown' ? 1 : -1) + paletteItems.length) % paletteItems.length;
    updatePaletteSelection();
  } else if (event.key === 'Enter') { event.preventDefault(); activatePalette(selectedIndex); }
});
$('close-palette').addEventListener('click', () => $('palette').close());
document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); openPalette(); return; }
  const quickKey = event.code?.match(/^Digit([1-6])$/)?.[1] || (event.key.match(/^[1-6]$/) ? event.key : null);
  if (event.altKey && quickKey && !$('form-dialog').open && !$('palette').open) {
    event.preventDefault();
    openTool(rankedTools()[Number(quickKey) - 1].id);
    return;
  }
  if (event.key === 'Escape' && !$('form-dialog').open && !$('palette').open && currentTool) { event.preventDefault(); backTool(); }
});
async function runPageAudit() {
  setResult('Analyzing current page…', 'loading');
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!safeUrl(tab?.url)) throw Error('Open an http or https page first');
    const [entry] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => {
      const meta = name => document.querySelector(`meta[name="${name}"]`)?.content?.trim() || '';
      const images = [...document.images];
      const buttons = [...document.querySelectorAll('button, [role="button"]')];
      return {
        title: document.title.trim(),
        description: meta('description'),
        canonical: document.querySelector('link[rel="canonical"]')?.href || '',
        language: document.documentElement.lang || '',
        viewport: meta('viewport'),
        headings: [...document.querySelectorAll('h1, h2, h3')].slice(0, 20).map(el => `${el.tagName}: ${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 100)}`),
        h1Count: document.querySelectorAll('h1').length,
        imageCount: images.length,
        imagesMissingAlt: images.filter(img => !img.hasAttribute('alt')).length,
        buttonsMissingName: buttons.filter(button => !button.textContent.trim() && !button.getAttribute('aria-label') && !button.getAttribute('title') && !button.querySelector('img[alt]')).length
      };
    } });
    const data = entry?.result;
    if (!data) throw Error('Could not inspect this page');
    const checks = [
      `${data.title ? '✓' : '!' } Title: ${data.title || 'Missing'}`,
      `${data.description ? '✓' : '!' } Description: ${data.description || 'Missing'}`,
      `${data.canonical ? '✓' : '!' } Canonical: ${data.canonical || 'Missing'}`,
      `${data.language ? '✓' : '!' } Language: ${data.language || 'Missing'}`,
      `${data.viewport ? '✓' : '!' } Viewport: ${data.viewport || 'Missing'}`,
      `${data.h1Count === 1 ? '✓' : '!' } H1 headings: ${data.h1Count}`,
      `${data.imagesMissingAlt ? '!' : '✓'} Images without alt: ${data.imagesMissingAlt} of ${data.imageCount}`,
      `${data.buttonsMissingName ? '!' : '✓'} Buttons without name: ${data.buttonsMissingName}`,
      '', 'HEADINGS', ...(data.headings.length ? data.headings : ['None found'])
    ];
    setResult(checks.join('\n'));
  } catch (error) { setResult(`Error: ${error.message}`); }
}
function runContrast() {
  const foreground = $('foreground').value;
  const background = $('background').value;
  $('contrast-preview').style.color = foreground;
  $('contrast-preview').style.backgroundColor = background;
  const luminance = hex => {
    const channels = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
    return channels.map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).reduce((sum, value, i) => sum + value * [.2126, .7152, .0722][i], 0);
  };
  const a = luminance(foreground), b = luminance(background);
  const ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
  setResult(`${foreground.toUpperCase()} on ${background.toUpperCase()}\nContrast ${ratio.toFixed(2)}:1\nAA normal text: ${ratio >= 4.5 ? 'Pass' : 'Fail'}\nAA large text: ${ratio >= 3 ? 'Pass' : 'Fail'}\nAAA normal text: ${ratio >= 7 ? 'Pass' : 'Fail'}`);
}
const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
$('search-hint').textContent = isMac ? '⌘ K' : 'Ctrl K';
load().then(() => $('site-search').focus()).catch(() => showToast('Could not load saved data'));
async function runTool(id,mode=''){if(id==='audit')return runPageAudit();if(id==='contrast')return runContrast();try{const raw=toolValue();switch(id){case'json':setResult(JSON.stringify(JSON.parse(raw),null,mode==='compact'?0:2));break;case'base64':if(mode==='decode'){const binary=atob(raw.trim());setResult(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(binary,c=>c.charCodeAt(0))));}else{const bytes=new TextEncoder().encode(raw);setResult(btoa(Array.from(bytes,b=>String.fromCharCode(b)).join('')));}break;case'jwt':{const parts=raw.trim().split('.');if(parts.length!==3)throw Error('JWT must have three parts');const decode=s=>JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))));setResult('HEADER\n'+JSON.stringify(decode(parts[0]),null,2)+'\n\nPAYLOAD\n'+JSON.stringify(decode(parts[1]),null,2));break;}case'regex':{const pattern=$('pattern').value,flags=$('flags').value;const re=new RegExp(pattern,flags);const matches=[...raw.matchAll(new RegExp(re.source,flags.includes('g')?flags:flags+'g'))].slice(0,100);setResult(matches.length?matches.map((m,i)=>`${i+1}. ${m[0]} @ ${m.index}`).join('\n'):'No matches');break;}case'password':{const n=Number($('length').value);if(!Number.isInteger(n)||n<8||n>128)throw Error('Length must be 8–128');const sets=[['upper','ABCDEFGHIJKLMNOPQRSTUVWXYZ'],['lower','abcdefghijklmnopqrstuvwxyz'],['numbers','0123456789'],['symbols','!@#$%^&*()-_=+?']].filter(([key])=>$(key).checked).map(([,s])=>s);if(!sets.length)throw Error('Select at least one character set');const random=max=>{const limit=256-(256%max),b=new Uint8Array(1);do{crypto.getRandomValues(b);}while(b[0]>=limit);return b[0]%max;};const all=sets.join('');const chars=sets.map(s=>s[random(s.length)]);while(chars.length<n)chars.push(all[random(all.length)]);for(let i=chars.length-1;i>0;i--){const j=random(i+1);[chars[i],chars[j]]=[chars[j],chars[i]];}setResult(chars.join(''));break;}case'timestamp':{const n=Number(raw);if(!raw.trim()||!Number.isFinite(n))throw Error('Enter a timestamp');const d=new Date(Math.abs(n)>1e11?n:n*1000);if(Number.isNaN(d.getTime()))throw Error('Invalid timestamp');setResult(`Local: ${d.toLocaleString()}\nUTC: ${d.toUTCString()}\nISO: ${d.toISOString()}`);break;}case'css':{const n=Number(raw),base=Number($('base').value),from=$('from').value,to=$('to').value;if(!raw.trim()||!Number.isFinite(n)||!Number.isFinite(base)||base<=0)throw Error('Enter a value and positive base size');const px=from==='px'?n:n*base;setResult(`${n}${from} = ${Number((to==='px'?px:px/base).toFixed(5))}${to}`);break;}case'color':{const h=raw;const rgb=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));setResult(`${h.toUpperCase()}\nrgb(${rgb.join(', ')})\nhsl(${rgbToHsl(...rgb)})`);break;}case'api':{const url=safeUrl($('url').value);if(!url)throw Error('Enter a valid http or https URL');const method=$('method').value,body=raw.trim();const options={method};if(body&&method!=='GET'){JSON.parse(body);options.headers={'Content-Type':'application/json'};options.body=body;}setResult('Sending…', 'loading');const start=performance.now();const response=await fetch(url,options);const text=await response.text();let formatted=text;try{formatted=JSON.stringify(JSON.parse(text),null,2);}catch{}setResult(`${response.status} ${response.statusText} · ${Math.round(performance.now()-start)} ms\n\n${formatted.slice(0,50000)}`);break;}case'storage':{const [tab]=await chrome.tabs.query({active:true,currentWindow:true});if(!safeUrl(tab?.url))throw Error('Open a web page first');const result=await chrome.scripting.executeScript({target:{tabId:tab.id},func:()=>Object.fromEntries(Object.entries(localStorage))});setResult(JSON.stringify(result?.[0]?.result||{},null,2));break;}case'url':setResult(mode==='decode'?decodeURIComponent(raw):encodeURIComponent(raw));break;case'hash':{const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw));setResult(Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join(''));break;}}}catch(err){setResult(`Error: ${err.message}`);}}
function rgbToHsl(r,g,b){r/=255;g/=255;b/=255;const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;let h=0,s=0,l=(max+min)/2;if(d){s=d/(1-Math.abs(2*l-1));switch(max){case r:h=((g-b)/d)%6;break;case g:h=(b-r)/d+2;break;default:h=(r-g)/d+4;}h*=60;if(h<0)h+=360;}return `${Math.round(h)} ${Math.round(s*100)}% ${Math.round(l*100)}%`;}
