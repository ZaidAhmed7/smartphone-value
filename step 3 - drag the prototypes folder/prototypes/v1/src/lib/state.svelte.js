// Shared, reactive UI state: every view reads it, the controls and the views write it.
import { BRANDS, SPEC_KEYS } from './metrics.js';

export const ui = $state({
  brands: [...BRANDS],
  specs: [...SPEC_KEYS],
  real: false, // show launch prices in 2025 dollars
  from: 2015, // brushed window on the balance (snaps to two-year periods)
  to: 2025,
});

export function toggleBrand(b) {
  const next = ui.brands.includes(b) ? ui.brands.filter((x) => x !== b) : [...ui.brands, b];
  if (next.length) ui.brands = BRANDS.filter((x) => next.includes(x));
}
export function toggleSpec(k) {
  const next = ui.specs.includes(k) ? ui.specs.filter((x) => x !== k) : [...ui.specs, k];
  if (next.length) ui.specs = SPEC_KEYS.filter((x) => next.includes(x));
}
export function reset(first, last) {
  ui.brands = [...BRANDS]; ui.specs = [...SPEC_KEYS]; ui.real = false; ui.from = first; ui.to = last;
}
