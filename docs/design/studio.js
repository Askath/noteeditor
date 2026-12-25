const $ = (selector) => document.querySelector(selector);
const names = {
  bg: 'Canvas',
  side: 'Sidebar',
  panel: 'Note list',
  raised: 'Dialog',
  fg: 'Primary text',
  sub: 'Body text',
  dim: 'Secondary text',
  line: 'Divider',
  accent: 'Accent',
  inverse: 'On accent',
  green: 'Outdoors',
  blue: 'Photography',
  gold: 'Ideas',
  pink: 'Writing',
};
const limits = {
  'ui-size': [12, 16],
  'editor-size': [12, 18],
  'reading-size': [14, 20],
  round: [2, 14],
  'dialog-radius': [8, 24],
  gap: [4, 14],
  row: [30, 38],
  toolbar: [50, 72],
  folders: [204, 275],
  notes: [248, 304],
  motion: [0, 300],
};
const shared = [...Object.keys(limits), 'error', 'warning'];
const root = document.documentElement;
function readTokens(keys) {
  const style = getComputedStyle(root);
  return Object.fromEntries(keys.map((k) => [k, style.getPropertyValue('--' + k).trim()]));
}
function readDefaults() {
  const defaults = { shared: readTokens(shared) };
  for (const theme of ['light', 'dark']) {
    root.dataset.theme = theme;
    defaults[theme] = readTokens(Object.keys(names));
  }
  return defaults;
}
const defaults = readDefaults();
let values = structuredClone(defaults),
  dark = true,
  scene = 'split',
  mode = 1,
  left = true,
  list = true,
  zoom = 100,
  note = 0,
  ratio = 50,
  scale = 1,
  previous = 'split';
const themeName = () => (dark ? 'dark' : 'light');
const isSystem = () => scene in sections['Design system'];
function css() {
  return (
    Object.entries(values)
      .map(
        ([group, tokens]) =>
          (group === 'shared' ? ':root' : '[data-theme="' + group + '"]') +
          ' {\n' +
          Object.entries(tokens)
            .map(([k, v]) => '  --' + k + ': ' + v + ';')
            .join('\n') +
          '\n}',
      )
      .join('\n\n') + '\n'
  );
}
const changes = document.createElement('style');
document.head.append(changes);
function apply() {
  root.dataset.theme = themeName();
  changes.textContent = css();
}
let userStyle = `.preview h1 {
  color: var(--accent);
}

.preview article {
  line-height: 1.8;
}`;
const userSheet = new CSSStyleSheet();
userSheet.disabled = true;

function applyStyle(text) {
  // Parse each ordinary rule before inserting it into the workspace scope.
  const parsed = new CSSStyleSheet();
  parsed.replaceSync(text);
  if (
    !parsed.cssRules.length ||
    [...parsed.cssRules].some((rule) => !(rule instanceof CSSStyleRule))
  ) {
    window.alert('Use CSS selectors and declarations without at-rules.');
    return;
  }
  const scope = new CSSStyleSheet();
  scope.replaceSync('@scope (#app) to (.veil) {}');
  if (!scope.cssRules.length) {
    window.alert('This browser needs CSS @scope support to preview styles.');
    return;
  }
  const group = scope.cssRules[0];
  for (const rule of parsed.cssRules) group.insertRule(rule.cssText, group.cssRules.length);
  userSheet.replaceSync(group.cssText);
  userStyle = text;
  userSheet.disabled = false;
  go('split');
}
async function saveCSS(content = css(), filename = 'tokens.css') {
  if (window.showSaveFilePicker) {
    try {
      const file = await window.showSaveFilePicker({
        suggestedName: filename,
        types: [{ description: 'CSS stylesheet', accept: { 'text/css': ['.css'] } }],
      });
      const stream = await file.createWritable();
      await stream.write(content);
      await stream.close();
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
      if (error.name !== 'SecurityError') {
        window.alert('Could not save the stylesheet. Your changes are still in the studio.');
        return;
      }
    }
  }
  const url = URL.createObjectURL(new Blob([content], { type: 'text/css' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function inspector() {
  const box = $('#inspector');
  if (box.hidden) return;
  function control(key, group) {
    const v = values[group][key],
      range = limits[key];
    return `<label>${names[key] || key}<span class="fill"></span><output>${v}</output><input aria-label="${key}" data-key="${key}" data-section="${group}" ${range ? `type="range" min="${range[0]}" max="${range[1]}" value="${parseInt(v)}"` : `type="color" value="${v}"`}></label>`;
  }
  box.innerHTML = `<div class="r"><b>Design tokens</b>${fill + btn('x', 'edit', 'Close editor')}</div><p>Edit any value to preview it. Export both themes before closing this page.</p>
 <div class="r">${action('Reset all', 'defaults') + action('Export CSS', 'export', true)}</div><p><input id="loadcss" type="file" aria-label="Import tokens.css" accept=".css"></p><p id="status" role="status"></p><p id="contrast">${contrastReport()}</p><h3>${dark ? 'Dark' : 'Light'} theme</h3>${Object.keys(
   names,
 )
   .map((k) => control(k, themeName()))
   .join('')}<h3>Shared sizes and feedback</h3>${shared.map((k) => control(k, 'shared')).join('')}`;
}
function system() {
  const nav = Object.entries(sections['Design system'])
    .map(([id, t], i) => item(['palette', 'type', 'layers'][i], t, '', scene === id, 0, id))
    .join('');
  let content = '';
  if (scene === 'colors')
    content = `<p>Choose a swatch to adjust the active theme. Export CSS saves both themes together.</p><div class="swatches">${Object.entries(
      { ...values[themeName()], error: values.shared.error, warning: values.shared.warning },
    )
      .map(
        ([k, v]) =>
          `<label class="swatch"><input type="color" aria-label="${k}" data-key="${k}" data-section="${shared.includes(k) ? 'shared' : themeName()}" value="${v}"><b>${names[k] || k}</b><span>--${k}</span><output>${v}</output></label>`,
      )
      .join('')}</div>
<div class="r legend">${primaryTag() + pill('ideas', 'gold') + pill('writing', 'pink') + fill + action('Create note', 'create', true)}</div>`;
  if (scene === 'type')
    content = `<p>Use Inter for navigation and reading, and JetBrains Mono for editable Markdown.</p>
<div class="duo"><div class="card"><h3>Type scale</h3><div class="notetitle">Lake at sunrise</div><small>Note title · Inter 28 / 660</small><h2>Before we leave</h2><small>Section · Inter 20 / 660</small><p style="font-size:var(--reading-size);color:var(--sub)">The trail starts in the pines.</p><small>Preview · --reading-size / 1.65</small><div class="code"><b>## Route notes</b></div><small>Editor · --editor-size / 1.94</small>${label('Folders')}<small>Section label · Inter 11 / 650</small></div>
<div class="card"><h3>Spacing and geometry</h3>${['gap', 'round', 'dialog-radius', 'row', 'toolbar', 'folders', 'notes'].map((k) => `<div class="measure"><span>${k}</span><i style="width:var(--${k})"></i>${fill}<code>${values.shared[k]}</code></div>`).join('')}<h3>Motion</h3><p>Use ${values.shared.motion} for panel transitions. Follow the operating system’s reduced motion preference.</p></div></div>
<h3>Workspace anatomy</h3><div class="diagram"><b>Folders</b><b>Notes</b><b>Markdown</b><b>Preview</b></div><p>Drag the dividers in the workspace. The editor and preview each keep at least 30% of the writing area.</p>`;
  if (scene === 'components')
    content = `<p>These examples share the controls, styles and tokens used in the workspace. Select an example to open its screen.</p>
<div class="duo"><div class="card"><h3>Navigation</h3>${item('files', 'All notes', '128', false, 0, 'all') + item('folder-open', 'Travel', '18', true, 0, 'split') + item('folder', 'Dolomites', '6', false, 23, 'split')}
<h3>Selected note</h3>${entry(notes[0], 0)}
<h3>Tags</h3><div class="r">${primaryTag() + pill('ideas', 'gold') + btn('plus', 'tags', 'Edit tags')}</div>
<h3>Actions</h3><div class="r">${action('Cancel', 'split') + action('Create note', 'create', true) + btn('ellipsis', 'menu', 'More')}</div>
<h3>Input</h3>${field('Title', 'Lake at sunrise')}</div>
<div class="card"><h3>View switcher and zoom</h3><div class="r">${modes() + divider + btn('minus', 'minus', 'Zoom out')}${zoom}%${btn('plus', 'plus', 'Zoom in')}</div><h3>Command result</h3>${row('notebook-pen', 'Insert template', 'Use a saved outline', key('↵'), 'template', true)}<h3>Preference</h3>${option('Fold front matter', 'Keep YAML out of the way.', true)}<h3>Feedback</h3>${toast() + toast(true)}</div></div>`;
  return `<aside class="systemnav"><div class="brand"><span class="logo">${I('layers')}</span>Notebooks</div>${label('Design system') + nav + fill + item('arrow-left', 'Back to workspace', '', false, 0, previous)}</aside>
<main class="reference"><div class="r"><h1>${titles[scene]}</h1>${fill + action('Edit tokens', 'edit') + action('Export CSS', 'export', true)}</div>${content}</main>`;
}
function go(id) {
  if (!titles[id]) return;
  if (!isSystem() && id in sections['Design system']) previous = scene;
  scene = id;
  left = !['collapsed', 'list'].includes(id);
  list = !['collapsed', 'folders'].includes(id);
  mode = id === 'editor' ? 0 : id === 'preview' ? 2 : 1;
  ratio = id === 'wide' ? 36 : 50;
  note = 0;
  zoom = 100;
  render();
}
function render() {
  const draft = $('#user-css')?.value;
  apply();
  app.dataset.view = scene;
  if (scene === 'custom' || isSystem()) document.adoptedStyleSheets = [];
  else document.adoptedStyleSheets = [userSheet];
  $('#views').value = scene;
  $('#theme').textContent = dark ? 'Light mode' : 'Dark mode';
  $('#system').textContent = isSystem() ? 'Workspace' : 'Design system';
  const empty = scene === 'empty';
  app.innerHTML = isSystem()
    ? system()
    : (left ? nav(empty) : '') +
      (list ? library(empty) : '') +
      `<main>${toolbar(empty)}${empty ? emptyProject() : paper()}</main>${overlay()}`;
  inspector();
  fit();
  if ($('#user-css')) $('#user-css').value = draft ?? userStyle;
  if ($('#query')) $('#query').focus();
}
function fit() {
  const space = $('#space'),
    stage = $('#stage');
  scale = Math.min(space.clientWidth / 1500, space.clientHeight / 944);
  app.style.transform = 'scale(' + scale + ')';
  stage.style.width = 1500 * scale + 'px';
  stage.style.height = 944 * scale + 'px';
}
function selectNote(num) {
  note = num;
  scene = 'split';
  render();
}
function act(id, el) {
  if (id === 'theme' || id.startsWith('set-')) {
    dark = id === 'theme' ? !dark : id === 'set-1';
    render();
    return;
  }
  if (id === 'edit') {
    $('#inspector').hidden = !$('#inspector').hidden;
    inspector();
    fit();
    return;
  }
  if (id === 'pickMarkdown' || id === 'pickAttachment') {
    const picker = document.createElement('input');
    picker.type = 'file';
    if (id === 'pickMarkdown') picker.accept = '.md,.markdown';
    // Demonstrate the handoff without reading the user's file.
    picker.onchange = () => {
      picker.remove();
      if (picker.files.length) go('split');
    };
    picker.hidden = true;
    document.body.append(picker);
    picker.oncancel = () => picker.remove();
    picker.click();
    return;
  }
  if (id === 'applyStyle') return applyStyle($('#user-css').value);
  if (id === 'saveStyle') return saveCSS($('#user-css').value, 'user.css');
  if (id === 'disableStyle') {
    userSheet.disabled = true;
    return go('split');
  }
  if (id === 'export') return saveCSS();
  if (id === 'defaults') {
    values = structuredClone(defaults);
    render();
    return;
  }
  if (id === 'dismiss') {
    el.closest('.toast').remove();
    return;
  }
  if (id === 'star') {
    el.classList.toggle('starred');
    return;
  }
  if (id === 'link') {
    el.innerHTML = I('check');
    return;
  }
  if (id.startsWith('note-')) return selectNote(Number(id.slice(5)));
  if (id === 'back' || id === 'forward') return selectNote((note + (id === 'back' ? 5 : 1)) % 6);
  if (id === 'toggleLeft' || id === 'toggleList') {
    if (id === 'toggleLeft') left = !left;
    else list = !list;
    scene = left ? (list ? 'split' : 'folders') : list ? 'list' : 'collapsed';
    render();
    return;
  }
  if (['editor', 'preview', 'split'].includes(id) && el?.closest('.seg') && !isSystem()) {
    mode = ['editor', 'split', 'preview'].indexOf(id);
    scene = id;
    render();
    return;
  }
  if (['plus', 'minus', 'reset'].includes(id)) {
    zoom = id === 'reset' ? 100 : Math.max(50, Math.min(200, zoom + (id === 'minus' ? -10 : 10)));
    render();
    return;
  }
  go(id);
}
$('#views').innerHTML = Object.entries(sections)
  .map(
    ([group, items]) =>
      `<optgroup label="${group}">${Object.entries(items)
        .map(
          ([id, t]) =>
            `<option value="${id}">${String(screens.indexOf(id) + 1).padStart(2, '0')} · ${t}</option>`,
        )
        .join('')}</optgroup>`,
  )
  .join('');
$('#views').onchange = (e) => go(e.target.value);
function step(d) {
  go(screens[(screens.indexOf(scene) + d + screens.length) % screens.length]);
}
$('#next').onclick = () => step(1);
$('#prev').onclick = () => step(-1);
$('#theme').onclick = () => act('theme');
$('#edit').onclick = () => act('edit');
$('#system').onclick = () => go(isSystem() ? previous : 'colors');
document.addEventListener('click', (e) => {
  const button = e.target.closest('[data-action]');
  if (button) act(button.dataset.action, button);
  else if (e.target.matches('.veil')) go('split');
  else if (e.target.matches('.switch'))
    e.target.setAttribute('aria-checked', String(e.target.getAttribute('aria-checked') !== 'true'));
  else if (e.target.closest('.source') && getSelection().toString().trim()) go('format');
});
document.addEventListener('input', (e) => {
  const { key, section } = e.target.dataset;
  if (key) {
    const v = e.target.value + (limits[key] ? (key === 'motion' ? 'ms' : 'px') : '');
    values[section][key] = v;
    apply();
    if ($('#contrast')) $('#contrast').textContent = contrastReport();
    document.querySelectorAll('[data-key="' + key + '"]').forEach((input) => {
      input.value = e.target.value;
      input.closest('label').querySelector('output').textContent = v;
    });
  }
  if (e.target.id === 'query') $('.matches').innerHTML = results(e.target.value);
});
document.addEventListener('change', async (e) => {
  if (e.target.id === 'user-file' && e.target.files.length) {
    const editor = $('#user-css');
    try {
      editor.value = await e.target.files[0].text();
    } catch {
      window.alert('Could not read the stylesheet.');
    }
  }
  if (e.target.id === 'loadcss' && e.target.files.length) {
    try {
      importTokens(await e.target.files[0].text());
      $('#status').textContent = 'Loaded both themes.';
    } catch {
      $('#status').textContent = 'Select an unmodified CSS export from this studio.';
    }
  }
  if (e.target.dataset.key && isSystem()) app.innerHTML = system();
});
document.addEventListener('contextmenu', (e) => {
  if (e.target.closest('.entry,aside .item')) {
    e.preventDefault();
    go(e.target.closest('.entry') ? 'menu' : 'foldermenu');
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    go('split');
    return;
  }
  if (e.target.id === 'query') {
    const rows = [...document.querySelectorAll('.matches .result')],
      i = rows.indexOf($('.matches .on'));
    if (e.key === 'Enter') rows[i]?.click();
    if (rows.length && ['ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault();
      rows[i]?.classList.remove('on');
      rows[(i + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length].classList.add('on');
    }
    return;
  }
  if (e.target.matches('input,select,textarea,[contenteditable]')) return;
  if (e.key === '/' && !isSystem()) {
    e.preventDefault();
    go('search');
    return;
  }
  if (e.key === '>' && !isSystem()) {
    e.preventDefault();
    go('commands');
    return;
  }
  if (e.target.matches('.splitter') && e.key.startsWith('Arrow')) {
    ratio = Math.min(70, Math.max(30, ratio + (e.key === 'ArrowRight' ? 5 : -5)));
    resizePanes();
    return;
  }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') step(e.key === 'ArrowRight' ? 1 : -1);
});
function resizePanes() {
  $('.source').style.flex = ratio;
  $('.preview').style.flex = 100 - ratio;
}
app.onpointerdown = (e) => {
  const handle = e.target.closest('[data-drag]');
  if (!handle) return;
  const kind = handle.dataset.drag,
    start = e.clientX,
    width = handle.parentElement.offsetWidth;
  handle.setPointerCapture(e.pointerId);
  handle.onpointermove = (ev) => {
    const delta = (ev.clientX - start) / scale;
    if (kind === 'split') {
      ratio = Math.max(
        30,
        Math.min(
          70,
          (100 * (ev.clientX - $('.panes').getBoundingClientRect().left)) / (width * scale),
        ),
      );
      resizePanes();
    } else
      handle.parentElement.style.width =
        Math.max(limits[kind][0], Math.min(limits[kind][1], width + delta)) + 'px';
  };
  handle.onlostpointercapture = () => (handle.onpointermove = null);
};
window.onresize = fit;
go(screens.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'split');
function importTokens(text) {
  // Only accept the known color and dimension values. Never inject an imported stylesheet.
  const next = structuredClone(defaults);
  for (const [group, keys] of Object.entries(next)) {
    const selector = group === 'shared' ? ':root' : '[data-theme="' + group + '"]';
    const block = text.replaceAll("'", '"').split(selector)[1]?.split('}')[0];
    for (const k of Object.keys(keys)) {
      const raw = block
        ?.split('--' + k + ':')[1]
        ?.split(';')[0]
        .trim();
      if (!raw) throw Error('Missing ' + k);
      if (limits[k]) {
        const unit = k === 'motion' ? 'ms' : 'px';
        const n = parseInt(raw);
        if (n + unit !== raw || n < limits[k][0] || n > limits[k][1]) throw Error('Check ' + k);
      } else if (!/^#[a-f0-9]{6}$/i.test(raw)) throw Error('Check ' + k);
      keys[k] = raw;
    }
  }
  values = next;
  render();
}
function contrast(a, b) {
  const light = (hex) =>
    hex
      .slice(1)
      .match(/../g)
      .reduce((sum, h, i) => {
        const x = parseInt(h, 16) / 255;
        return (
          sum +
          [0.2126, 0.7152, 0.0722][i] * (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)
        );
      }, 0.05);
  const x = light(a),
    y = light(b);
  return Math.max(x, y) / Math.min(x, y);
}
function contrastReport() {
  const t = values[themeName()];
  return [
    ['Body', t.sub, t.bg],
    ['Secondary', t.dim, t.side],
    ['Button', t.inverse, t.accent],
  ]
    .map(([label, fg, bg]) => {
      const r = contrast(fg, bg);
      return label + ' ' + r.toFixed(2) + ':1' + (r < 4.5 ? ' (below AA)' : '');
    })
    .join(' · ');
}
