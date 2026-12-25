const sections = {
  Workspace: {
    split: 'Main workspace',
    collapsed: 'Both sidebars hidden',
    folders: 'Folders only',
    list: 'Note list only',
    editor: 'Editor only',
    preview: 'Preview only',
    wide: 'Resized split',
    yaml: 'Expanded front matter',
    format: 'Selection formatting',
  },
  Navigation: {
    project: 'Switch project',
    all: 'All notes',
    recent: 'Recent notes',
    favorites: 'Favorites',
    tag: 'Filtered by tag',
    sort: 'Sort and filter',
    search: 'Global search',
    commands: 'Command palette',
    noresults: 'No matches',
  },
  'Note actions': {
    create: 'Create note',
    move: 'Move note',
    folder: 'New folder',
    menu: 'Note context menu',
    foldermenu: 'Folder context menu',
    tags: 'Edit tags',
    attachments: 'Attachments',
    history: 'Version history',
    template: 'Insert template',
  },
  Preferences: {
    settings: 'Appearance settings',
    custom: 'Custom CSS',
    writing: 'Editor settings',
    shortcuts: 'Keyboard shortcuts',
  },
  Feedback: { empty: 'Empty project', toasts: 'Errors and warnings', conflict: 'Save conflict' },
  'Design system': {
    colors: 'Color roles',
    type: 'Type and layout',
    components: 'Component library',
  },
};
const titles = Object.assign({}, ...Object.values(sections));
const screens = Object.keys(titles);
const layer = (inside, cl = '') =>
  `<div class="veil ${cl}"><div role="dialog" class="dialog">${inside}</div></div>`;
const popup = (cl, inside) => `<div class="popup ${cl}">${inside}</div>`;
const close = () => btn('x', 'split', 'Close');
const actions = (text, target = 'split') =>
  `<div class="actions">${action('Cancel', 'split') + action(text, target, true)}</div>`;
const field = (label, value, extra = '') =>
  `<label class="field">${label}<span class="input"><input value="${value}">${extra}</span></label>`;
const title = (icon, text) => `<div class="dialog-title">${I(icon)}${text}${fill + close()}</div>`;
const option = (text, description, value) =>
  `<div class="option"><span>${text}<small>${description}</small></span>${fill}${typeof value === 'boolean' ? `<button role="switch" aria-label="${text}" aria-checked="${value}" class="switch"></button>` : `<span class="select">${value}${I('chevron-down')}</span>`}</div>`;
const commands = [
  ['file-plus', 'Create note', 'create', '⌘ N'],
  ['folder-input', 'Move note to folder', 'move', ''],
  ['notebook-pen', 'Insert template', 'template', ''],
  ['panel-left', 'Toggle folders', 'toggleLeft', ''],
  ['columns-2', 'Show editor and preview', 'split', '⌘ P'],
  ['settings', 'Open settings', 'settings', '⌘ ,'],
];
function results(value) {
  const cmd = value.startsWith('>'),
    term = value.replace(/^>/, '').trim().toLowerCase();
  let list = cmd
    ? commands
        .filter((c) => c[1].toLowerCase().includes(term))
        .map(([i, n, t, k]) => [i, n, '', k ? key(k) : '', t])
    : notes
        .map(([n, d, time], i) => ['file-text', n, 'Travel  /  Dolomites', time, 'note-' + i, d])
        .filter((r) => (r[1] + r[5]).toLowerCase().includes(term));
  return list.length
    ? label(cmd ? 'Commands' : term ? 'Matching notes' : 'Recently opened') +
        list.map((r, i) => row(...r.slice(0, 5), i === 0)).join('')
    : `<div class="zero">${I('search')}<h2>No matches</h2>Try another phrase or remove a filter.</div>`;
}
function finder(value) {
  return layer(
    `<div class="query">${I(value.startsWith('>') ? 'square-terminal' : 'search')}<input id="query" aria-label="Search notes and commands" placeholder="Search notes or type > for commands" value="${value}">${key('esc')}</div><div class="matches">${results(value)}</div><footer>${key('↑ ↓')} Navigate ${key('↵')} Select ${fill}<button data-action="${value.startsWith('>') ? 'search' : 'commands'}">${value.startsWith('>') ? 'Search notes' : 'Show commands  ›'}</button></footer>`,
    'finder',
  );
}
function settings() {
  const options = [
    ['palette', 'Appearance', 'settings'],
    ['pen-line', 'Editor', 'writing'],
    ['code', 'Custom CSS', 'custom'],
    ['keyboard', 'Shortcuts', 'shortcuts'],
  ];
  if (scene === 'custom')
    return layer(
      `<div class="preferences"><div class="prefsnav"><h2>Settings</h2>${options.map(([i, t, s]) => item(i, t, '', scene === s, 0, s)).join('')}</div>
    <div class="prefs">${title('code', 'Custom CSS')}
    <p>Style the workspace in both themes. Save a copy before closing the studio.</p>
    <label for="user-css">Workspace stylesheet · ${userSheet.disabled ? 'Off' : 'On'}</label>
    <textarea id="user-css" rows="8" spellcheck="false"></textarea>
    <div class="r"><input type="file" id="user-file" accept=".css" aria-label="Load custom CSS">${fill + action('Save CSS', 'saveStyle')}</div>
    <div class="actions">${action('Disable', 'disableStyle') + fill + action('Cancel', 'split') + action('Apply', 'applyStyle', true)}</div></div></div>`,
      'settings',
    );
  let detail =
    scene === 'settings'
      ? `<p>Choose how Noteeditor looks on this device.</p><div class="themes">${['Light', 'Dark'].map((t, i) => `<button data-theme="${t.toLowerCase()}" data-action="set-${i}" class="sample ${+dark === i ? 'picked' : ''}"><span class="mini"><i></i><b>Aa</b></span>${t} ${+dark === i ? I('circle-check') : ''}</button>`).join('')}</div>
${option('Folder sidebar', 'Show projects, folders and tags.', true) + option('Note excerpts', 'Show two lines below each title.', true) + option('Reduce motion', 'Skip panel transitions.', false)}`
      : scene === 'writing'
        ? `<p>Editor and preview typography are independent.</p>${option('Editor font', 'Code and Markdown', 'JetBrains Mono') + option('Editor size', 'In pixels', '14') + option('Preview font', 'Rendered Markdown', 'Inter') + option('Show line numbers', 'Display a number for each line.', true) + option('Collapse front matter', 'Fold metadata when opening a note.', true)}`
        : `<p>Proposed defaults for macOS.</p>${[
            ['Search notes', '⌘ O'],
            ['Command palette', '⌘ K'],
            ['Create note', '⌘ N'],
            ['Save', '⌘ S'],
            ['Side by side', '⌘ P'],
            ['Editor or preview', '⌘ E'],
            ['Settings', '⌘ ,'],
          ]
            .map(([n, k]) => `<div class="option">${n}${fill + key(k)}</div>`)
            .join('')}`;
  return layer(
    `<div class="preferences"><div class="prefsnav"><h2>Settings</h2>${options.map(([i, t, s]) => item(i, t, '', scene === s, 0, s)).join('')}</div><div class="prefs"><div class="dialog-title">${options.find((o) => o[2] === scene)[1]}${fill + close()}</div>${detail}<div class="actions">${action('Done', 'split', true)}</div></div></div>`,
    'settings',
  );
}
function overlay() {
  switch (scene) {
    case 'search':
      return finder('');
    case 'commands':
      return finder('> ');
    case 'noresults':
      return finder('Winter cabin');
    case 'custom':
    case 'settings':
    case 'writing':
    case 'shortcuts':
      return settings();
    case 'project':
      return popup(
        'project',
        label('Projects') +
          row('layers', 'Noteeditor', '128 notes', I('check'), 'split', true) +
          row('folder', 'Studio', '42 notes', '', 'all') +
          row('folder', 'Fieldwork', 'No notes', '', 'empty') +
          '<hr>' +
          row('plus', 'New project', '', '', 'empty'),
      );
    case 'sort':
      return popup(
        'sort',
        label('Sort by') +
          row('clock-3', 'Last edited', '', I('check'), 'split', true) +
          row('arrow-up-down', 'Name') +
          row('calendar-days', 'Date created') +
          '<hr>' +
          label('Filter') +
          row('star', 'Favorites', '', '', 'favorites') +
          row('tag', 'Tags', '', '', 'tags'),
      );
    case 'menu':
      return popup(
        'context',
        row('star', 'Add to favorites', '', '', 'favorites') +
          row('pin', 'Unpin note') +
          '<hr>' +
          row('pen-line', 'Rename') +
          row('folder-input', 'Move to…', '', '', 'move') +
          row('tag', 'Edit tags…', '', '', 'tags') +
          row('link-2', 'Copy note link', '', '', 'link') +
          row('clock-3', 'View history', '', '', 'history') +
          '<hr>' +
          row('trash-2', 'Move to trash'),
      );
    case 'foldermenu':
      return popup(
        'foldermenu',
        label('Travel') +
          row('file-plus', 'New note', '', '', 'create') +
          row('folder-plus', 'New subfolder', '', '', 'folder') +
          '<hr>' +
          row('pen-line', 'Rename folder') +
          row('folder-input', 'Move folder…') +
          '<hr>' +
          row('trash-2', 'Delete folder'),
      );
    case 'tags':
      return popup(
        'tagmenu',
        `<div class="r">${primaryTag()}</div><div class="query">${I('search')} Find or create a tag</div>` +
          ['outdoors', 'photography', 'ideas', 'writing']
            .map((t, i) =>
              item(
                '@' + ['green', 'blue', 'gold', 'pink'][i],
                t,
                i < 2 ? I('check') : '',
                false,
                0,
                'tag',
              ),
            )
            .join(''),
      );
    case 'format':
      return popup(
        'format',
        ['bold', 'italic', 'link-2', 'code', 'strikethrough', 'quote']
          .map(
            (ic, i) =>
              `<button title="${ic}" data-action="split">${I(ic)}<small>${i + 1}</small></button>`,
          )
          .join(''),
      );
    case 'create':
      return layer(
        title('file-plus', 'New note') +
          field('Title', 'A day in the mountains') +
          field('Folder', 'Travel  /  Dolomites', I('chevron-down')) +
          field('Template', 'Blank note', I('chevron-down')) +
          actions('Create note'),
      );
    case 'folder':
      return layer(
        title('folder-plus', 'New folder') +
          field('Name', 'Field trips') +
          field('Inside', 'Travel', I('chevron-down')) +
          actions('Create folder'),
      );
    case 'move':
      return layer(
        title('folder-input', 'Move note') +
          `<p>Choose a new home for <b>Lake at sunrise</b>.</p><div class="place">${item('folder', 'Project root') + item('folder', 'Studio') + item('folder', 'Personal') + item('folder-open', 'Travel') + item('folder', 'Dolomites', 'Current', false, 24) + item('folder', 'Kyoto', I('check'), true, 24) + item('folder', 'Archive')}</div>` +
          actions('Move here'),
      );
    case 'template':
      return layer(
        title('notebook-pen', 'Insert template') +
          `<p>Insert a copy at the cursor. Keep this note’s title and tags.</p>` +
          row(
            'list-checks',
            'Implementation plan',
            'Requirements, phases and verification',
            I('check'),
            'split',
            true,
          ) +
          row('calendar-days', 'Daily note', 'Priorities, notes and reflections') +
          row('map', 'Travel journal', 'Route, weather and field notes') +
          actions('Insert template'),
      );
    case 'history':
      return layer(
        title('clock-3', 'Note history') +
          '<p>Lake at sunrise</p>' +
          row('file-text', 'Today at 9:42 AM', 'Current version') +
          row('clock-3', 'Today at 8:16 AM', 'Added route notes', I('check'), 'split', true) +
          row('clock-3', 'Yesterday at 5:20 PM', 'Added the packing list') +
          actions('Restore version'),
      );
    case 'attachments':
      return layer(
        title('paperclip', 'Attachments') +
          `<img class="art" src="assets/braies.svg" alt="Mountain lake at dawn">` +
          row('image', 'braies.svg', '26 KB · Used in this note') +
          actions('Add attachment', 'pickAttachment'),
      );
    case 'toasts':
      return `<div class="stack">${toast() + toast(true)}</div>`;
    case 'conflict':
      return layer(
        title('triangle-alert', 'This note has changed') +
          `<p>Another window saved a newer version of <b>Lake at sunrise</b>. Your local edits are still open.</p>` +
          row('pen-line', 'Your draft', 'Unsaved · 9:42 AM') +
          row('file-text', 'Saved version', 'Updated · 9:43 AM') +
          `<div class="actions">${action('Keep editing', 'split') + action('Review versions', 'history', true)}</div>`,
      );
    default:
      return '';
  }
}
function emptyProject() {
  return `<div class="zero empty"><span class="logo">${I('notebook-pen')}</span><h1>Welcome to Fieldwork</h1><p>Create your first note or import a Markdown file.</p><div class="r">${action('Create a note', 'create', true) + action('Import Markdown', 'pickMarkdown')}</div></div>`;
}
