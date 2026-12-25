const app = document.querySelector('#app'),
  bar = document.querySelector('#bar');
const I = (k) => `<svg aria-hidden="true" viewBox="0 0 24 24" class="i">${icons[k]}</svg>`;
const fill = '<span class="fill"></span>',
  divider = '<span class="v"></span>';
const traffic = '<div class="traffic"><b></b><b></b><b></b></div>';
const dot = (c) => `<span class="dot" style="color:var(--${c})"></span>`;
function hit(action) {
  return action ? `data-action="${action}"` : '';
}
function btn(icon, action, label) {
  return action
    ? `<button title="${label}" aria-label="${label}" class="icon" ${hit(action)}>${I(icon)}</button>`
    : `<span class="icon">${I(icon)}</span>`;
}
function label(t, action) {
  return `<div class="label">${t}${fill}${action ? btn('plus', action, 'Add ' + t) : ''}</div>`;
}
function item(icon, name, n = '', selected = false, indent = 0, action = '') {
  const tag = action ? 'button' : 'div';
  return `<${tag} ${hit(action)} class="item ${selected ? 'on' : ''}" style="padding-left:${10 + indent}px">${icon.startsWith('@') ? dot(icon.slice(1)) : I(icon)}${name}<span class="count">${n}</span></${tag}>`;
}
const pill = (tag, color) => `<span class="pill" style="color:var(--${color})"># ${tag}</span>`;
const key = (s) => `<kbd>${s}</kbd>`;
const action = (text, target, primary = false) =>
  `<button class="action ${primary ? 'primary' : ''}" ${hit(target)}>${text}</button>`;
function toast(warning = false) {
  return `<div class="toast ${warning ? 'warning' : ''}" role="${warning ? 'status' : 'alert'}">${I(warning ? 'triangle-alert' : 'circle-alert')}<div><b>${warning ? 'Warning' : 'Error'}</b><p>${warning ? 'Editor settings could not be loaded. Using the defaults.' : 'Could not save your note. Your edits are still here.'}</p>${warning ? '' : `<button data-action="dismiss">Try again</button>`}</div>${btn('x', 'dismiss', 'Dismiss')}</div>`;
}
const row = (icon, title, detail = '', end = '', target = '', active = false) =>
  `<button class="result ${active ? 'on' : ''}" ${hit(target)}>${I(icon)}<span>${title}${detail ? `<small>${detail}</small>` : ''}</span>${fill}${end}</button>`;
const primaryTag = () => pill('outdoors', 'green') + pill('photography', 'blue');
function nav(empty) {
  return `<aside>${traffic}<button class="brand" data-action="project"><span class="logo">${I('layers')}</span>${empty ? 'Fieldwork' : 'Noteeditor'}${fill + I('chevrons-up-down')}</button>
${item('search', 'Search', '⌘ O', false, 0, 'search') + item('files', 'All notes', empty ? '0' : '128', empty, false, 'all') + item('clock-3', 'Recent', '', false, 0, 'recent') + item('star', 'Favorites', empty ? '' : '8', false, 0, 'favorites')}
${label('Folders', 'folder')}
${empty ? '<p class="hint">No folders yet</p>' : item('folder', 'Studio', '24') + item('folder', 'Personal', '36') + item('folder-open', 'Travel', '18', !['tag', 'all', 'favorites', 'recent'].includes(scene), 0, 'split') + item('folder', 'Dolomites', '6', false, 21, 'split') + item('folder', 'Kyoto', '12', false, 21) + item('folder', 'Reading', '32') + item('folder', 'Archive', '18')}
${label('Tags', 'tags')}
${empty ? '<p class="hint">Tags appear here as you add them to notes.</p>' : ['outdoors', 'photography', 'ideas', 'writing'].map((t, i) => item('@' + ['green', 'blue', 'gold', 'pink'][i], t, [12, 8, 16, 9][i], scene === 'tag' && i === 0, 0, i === 0 ? 'tag' : 'tags')).join('')}
<div class="bottom">${item('settings', 'Settings', '⌘ ,', false, 0, 'settings')}</div><div class="grip" data-drag="folders"></div></aside>`;
}
function entry([name, desc, time, c], i) {
  return `<button data-action="note-${i}" class="entry ${note === i ? 'on' : ''}"><span class="r"><b>${name}</b>${fill}${i === 0 ? I('pin') : ''}</span><p>${desc}</p><small class="r">${dot(c)}${time}</small></button>`;
}
function library(empty) {
  let heading =
    { tag: '# outdoors', all: 'All notes', recent: 'Recent', favorites: 'Favorites' }[scene] ||
    'Travel';
  let ids = scene === 'tag' ? [0, 1, 2, 5] : scene === 'favorites' ? [0, 4] : [0, 1, 2, 3, 4, 5];
  return `<section class="notes"><div class="name">${empty ? 'All notes' : heading}${fill + btn('list-filter', 'sort', 'Sort and filter') + btn('square-pen', 'create', 'New note')}</div>
${
  empty
    ? '<p class="hint">No notes yet</p>'
    : label('Pinned') +
      entry(notes[0], 0) +
      label('Earlier') +
      ids
        .slice(1)
        .map((i) => entry(notes[i], i))
        .join('')
}
${fill}<div class="bottom r">${empty ? 0 : { tag: 4, all: 128, recent: 6, favorites: 2 }[scene] || 18} notes ${fill + btn('arrow-down-wide-narrow', 'sort', 'Sort notes')} Edited</div><div class="grip" data-drag="notes"></div></section>`;
}
function modes() {
  return `<div class="seg">${['pen-line', 'columns-2', 'eye'].map((s, i) => `<button class="${i === mode ? 'on' : ''}" title="${['Editor only', 'Side by side', 'Preview only'][i]}" data-action="${['editor', 'split', 'preview'][i]}">${I(s)}</button>`).join('')}</div>`;
}
function toolbar(empty) {
  return `<header>${left ? '' : traffic}${btn('panel-left', 'toggleLeft', 'Toggle folders') + btn('list', 'toggleList', 'Toggle note list') + divider + btn('chevron-left', 'back', 'Previous note') + btn('chevron-right', 'forward', 'Next note')}
<span class="r crumb">${empty ? 'Fieldwork' : 'Travel ' + I('chevron-right') + ' Dolomites'}</span>
${fill}${empty ? '' : modes()}${mode && !empty ? btn('minus', 'minus', 'Zoom out') + `<button class="zoom" data-action="reset" title="Reset zoom">${zoom}%</button>` + btn('plus', 'plus', 'Zoom in') + divider : ''}
${btn(dark ? 'sun' : 'moon', 'theme', 'Switch theme') + btn('ellipsis', 'menu', 'Note actions')}</header>`;
}
function paper() {
  const current = notes[note];
  const yaml = scene === 'yaml';
  const heading = note ? current[0] : 'Lago di Braies';
  let lines = note
    ? [
        '›  Front matter',
        '',
        '<b># ' + heading + '</b>',
        '',
        current[1],
        '',
        '<b>## Next steps</b>',
        '',
        '- [ ] Review the details',
        '- [ ] Share with the group',
      ]
    : [...md];
  lines[0] = yaml
    ? '---'
    : `<button class="fold" data-action="yaml">${I('chevron-right')} Front matter <small>3 fields</small></button>`;
  if (yaml)
    lines.splice(
      0,
      1,
      '<button data-action="split">⌄  ---</button>',
      '<b>project_id:</b> <i>n8k24</i>',
      '<b>note_id:</b> <i>b7r3x</i>',
      '<b>tags:</b> [outdoors, photography]',
      '---',
    );
  if (scene === 'format') lines[7] = 'onto the <mark>eastern shore</mark>. Get there';
  const code = `<div class="code">${lines.map((s, i) => `<div class="line ${i === 14 ? 'here' : ''}"><span>${s}</span></div>`).join('')}</div>`;
  return `<div class="head"><div class="notetitle"><span contenteditable="plaintext-only" title="Edit note title">${current[0]}</span>${fill + btn('star', 'star', 'Favorite') + btn('paperclip', 'attachments', 'Attachments') + btn('link-2', 'link', 'Copy note link')}</div>
<div class="meta">${note ? pill('travel', current[3]) : primaryTag()}${btn('plus', 'tags', 'Edit tags') + divider}<button data-action="history">Edited ${note ? current[2] : 'today at 9:42 AM'}</button></div></div>
<div class="panes">${mode !== 2 ? `<section class="pane source" style="flex:${mode === 1 ? ratio : 1}"><div class="strip">${I('code-xml')} Markdown</div>${code}</section>` : ''}
${mode === 1 ? '<div class="splitter" data-drag="split" role="separator" aria-label="Resize preview" aria-orientation="vertical" tabindex="0"></div>' : ''}
${mode ? `<section class="pane preview" style="flex:${mode === 1 ? 100 - ratio : 1}"><div class="strip">${I('eye')} Preview ${fill + I('link-2')}</div><article style="zoom:${zoom / 100}">${note ? `<h1>${heading}</h1><p>${current[1]}</p><h2>Next steps</h2>□ Review the details<br>□ Share with the group` : body}</article></section>` : ''}</div>
<footer><span class="r">${scene === 'toasts' ? 'Unsaved changes' : I('check-check') + ' Saved locally'}</span>${fill}<span>Ln ${note ? 10 : 15}, Col ${note ? 21 : 32}</span><span>${note ? 24 : 51} words</span><span>Markdown</span></footer>`;
}
