// Shared data model and metric definitions for every view.
import * as d3 from 'd3';

export const BRANDS = ['Apple', 'Samsung', 'Google', 'OnePlus'];
export const BRAND_COLORS = { Apple: '#2F6DF6', Samsung: '#1BA39C', Google: '#E8702A', OnePlus: '#B8860B' };
export const SPECS = [
  { key: 'storage_gb', label: 'Storage', unit: 'GB', log: true },
  { key: 'ram_gb', label: 'RAM', unit: 'GB' },
  { key: 'battery_mah', label: 'Battery', unit: 'mAh' },
  { key: 'screen_in', label: 'Screen', unit: 'in' },
  { key: 'camera_mp', label: 'Camera', unit: 'MP' },
];
export const SPEC_KEYS = SPECS.map((s) => s.key);
export const PERIOD = 2; // years per balance scale

export const fmtUSD = d3.format('$,.0f');
export const fmtInt = d3.format(',');
const fmtPctRaw = d3.format('+.0%');
export const fmtPct = (v) => (Number.isFinite(v) ? fmtPctRaw(v) : '–');

const tf = (s) => (s.log ? Math.log2 : (v) => v);

// Turn the two CSVs into one data object every component shares.
export function prepare(rows, cpiRows) {
  const phones = rows
    .map((r) => ({
      brand: String(r.brand), model: String(r.model), year: +r.year, price: +r.price_usd,
      storage_gb: +r.storage_gb, ram_gb: +r.ram_gb, battery_mah: +r.battery_mah, screen_in: +r.screen_in, camera_mp: +r.camera_mp,
    }))
    .filter((p) => Number.isFinite(p.year) && p.price > 0);
  phones.forEach((p) => { p.id = p.brand + '|' + p.model; });
  const years = Array.from(new Set(phones.map((p) => p.year))).sort(d3.ascending);
  const periods = [];
  if (years.length > 1) {
    const first = years[0], last = years[years.length - 1];
    for (let e = first + PERIOD; e <= last; e += PERIOD) periods.push({ start: e - PERIOD, end: e });
    if (!periods.length || periods[periods.length - 1].end !== last) periods.push({ start: periods.length ? periods[periods.length - 1].end : first, end: last });
  }
  const cpi = new Map(cpiRows.map((r) => [+r.year, +r.cpi]).filter((d) => Number.isFinite(d[0]) && d[1] > 0));
  const cpiBase = cpi.size ? d3.max(Array.from(cpi.keys())) : null;
  const ext = {};
  for (const s of SPECS) ext[s.key] = d3.extent(phones, (p) => tf(s)(p[s.key]));
  return { phones, years, periods, cpi, cpiBase, ext };
}

export const priceOf = (D, p, real) => (real && D.cpiBase !== null && D.cpi.has(p.year) ? (p.price * D.cpi.get(D.cpiBase)) / D.cpi.get(p.year) : p.price);

// Each spec scaled 0–100 across every phone in the data (storage on a doubling scale).
export function norm(D, p, s) {
  const [a, b] = D.ext[s.key];
  return b > a ? ((tf(s)(p[s.key]) - a) / (b - a)) * 100 : 50;
}
export const scoreOf = (D, p, specs) => d3.mean(SPECS.filter((s) => specs.includes(s.key)), (s) => norm(D, p, s));

// Geometric mean of growth ratios, as a growth rate.
export function geo(ratios) {
  const ls = ratios.map((r) => Math.log(r)).filter((v) => Number.isFinite(v));
  return ls.length ? Math.exp(d3.mean(ls)) - 1 : NaN;
}

export function aggYear(D, st, y) {
  const v = D.phones.filter((p) => st.brands.includes(p.brand) && p.year === y);
  if (!v.length) return null;
  const o = { n: v.length, price: d3.mean(v, (p) => priceOf(D, p, st.real)) };
  for (const s of SPECS) o[s.key] = d3.mean(v, (p) => p[s.key]);
  return o;
}

// Growth of the average flagship from year a to year b (price, each spec, and the feature total).
export function spanStats(D, st, a, b) {
  const A = aggYear(D, st, a), B = aggYear(D, st, b);
  const out = { a, b, A, B, pg: NaN, fg: NaN, specG: {} };
  if (A && B) {
    out.pg = B.price / A.price - 1;
    for (const s of SPECS) out.specG[s.key] = B[s.key] / A[s.key] - 1;
    out.fg = geo(st.specs.map((k) => B[k] / A[k]));
  }
  return out;
}

export const fmtSpec = (p, s) => (s.key === 'battery_mah' ? fmtInt(p[s.key]) : String(p[s.key])) + ' ' + s.unit + (s.key === 'ram_gb' ? ' RAM' : '');
