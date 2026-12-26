const fs = require('node:fs');
const path = require('node:path');

const minimum = { minWidth: 800, minHeight: 600 };
const filename = 'window-bounds.json';

function readBounds(directory, workAreas) {
  if (!workAreas.length) return;
  let bounds;
  try {
    bounds = JSON.parse(fs.readFileSync(path.join(directory, filename), 'utf8'));
  } catch {
    return;
  }
  if (!bounds) return;
  const { x, y, width, height } = bounds;
  if (
    ![x, y, width, height].every(Number.isSafeInteger) ||
    width < minimum.minWidth ||
    height < minimum.minHeight
  )
    return;

  // If the old display is gone, let Electron center the window on the primary display.
  const display = workAreas.find(
    (area) => x >= area.x && x < area.x + area.width && y >= area.y && y < area.y + area.height,
  );
  const area = display ?? workAreas[0];
  const size = { width: Math.min(width, area.width), height: Math.min(height, area.height) };
  if (!display) return size;
  return {
    ...size,
    x: Math.min(x, area.x + area.width - size.width),
    y: Math.min(y, area.y + area.height - size.height),
  };
}

function saveBounds(directory, bounds) {
  // A close event cannot await an asynchronous write during a quick quit.
  const file = path.join(directory, filename);
  try {
    fs.writeFileSync(file + '.tmp', JSON.stringify(bounds), { mode: 0o600 });
    fs.renameSync(file + '.tmp', file);
  } catch (error) {
    console.warn('Could not save window bounds', error);
  }
}

module.exports = { minimum, readBounds, saveBounds };
