export function clamp(value, minimum, maximum) {
  return Math.min(Math.max(value, minimum), maximum);
}

export function getFiniteDuration(media) {
  return Number.isFinite(media.duration) && media.duration > 0 ? media.duration : 0;
}

export function formatMediaTime(seconds) {
  const safeSeconds = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
  const minutes = Math.floor(safeSeconds / 60);
  const remainder = Math.floor(safeSeconds % 60);
  return `${minutes}:${String(remainder).padStart(2, '0')}`;
}

export function setRangeProgress(range, percentage) {
  const safePercentage = Number.isFinite(percentage) ? clamp(percentage, 0, 100) : 0;
  range.style.setProperty('--range-progress', `${safePercentage}%`);
}

export function isTextEntryTarget(target) {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])'));
}

export async function safePlay(media) {
  try {
    await media.play();
    return true;
  } catch {
    return false;
  }
}
