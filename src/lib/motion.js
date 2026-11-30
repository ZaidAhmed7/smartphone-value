export const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const dur = (ms) => (reduced ? 0 : ms);

// After an action, bring its result on screen if it is not there already: the smallest scroll
// that shows the whole element between the top bar and the bottom of the window. If the result
// is already in view, nothing moves.
export function showResult(el) {
  if (!el || typeof window === 'undefined') return;
  const bar = document.querySelector('.topbar');
  const top = (bar && getComputedStyle(bar).display !== 'none' ? Math.max(0, bar.getBoundingClientRect().bottom) : 0) + 10;
  const bottom = window.innerHeight - 10;
  const r = el.getBoundingClientRect();
  let dy = 0;
  if (r.bottom > bottom) dy = Math.max(0, Math.min(r.bottom - bottom, r.top - top)); // its top never goes under the bar
  else if (r.top < top) dy = r.top - top;
  if (Math.abs(dy) > 4) window.scrollBy({ top: dy, behavior: reduced ? 'instant' : 'smooth' });
}
