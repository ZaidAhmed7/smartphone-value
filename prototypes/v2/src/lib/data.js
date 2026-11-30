// Data loading and every metric the story uses. All charts read from here.
import * as d3 from 'd3';

export const BRANDS = ['Apple', 'Samsung', 'Google', 'OnePlus'];
// Validated categorical palette (dataviz validator, light surface): identity only.
export const BRAND_COLOR = { Apple: '#6250d6', Samsung: '#1baf7a', Google: '#eda100', OnePlus: '#e87ba4' };
// Semantic colors used everywhere: orange = price, blue = features.
export const PRICE = '#eb6834';
export const FEATURE = '#2a78d6';

const num = d3.format(',.4~f');
export const SPECS = [
  { key: 'storage_gb', label: 'Storage', fmt: (v) => `${num(Math.round(v))} GB`, about: 'room for photos, apps and video' },
  { key: 'ram_gb', label: 'Memory (RAM)', short: 'RAM', fmt: (v) => `${d3.format('.3~r')(v)} GB`, about: 'how many apps stay open at once' },
  { key: 'camera_mp', label: 'Camera megapixels', short: 'Camera', fmt: (v) => `${d3.format('.3~r')(v)} MP`, about: 'resolution of the main camera' },
  { key: 'battery_mah', label: 'Battery', fmt: (v) => `${d3.format(',.0f')(v)} mAh`, about: 'battery capacity' },
  { key: 'screen_in', label: 'Screen size', short: 'Screen', fmt: (v) => `${d3.format('.3~r')(v)} in`, about: 'diagonal of the display' },
];
export const SPEC_KEYS = SPECS.map((s) => s.key);
export const specByKey = Object.fromEntries(SPECS.map((s) => [s.key, s]));

export const fmtUSD = d3.format('$,.0f');
export const fmtPct = (v) => (Number.isFinite(v) ? d3.format('+.0%')(v) : '–');
// A growth ratio as people say it: "×8" for big jumps, "+22%" for small ones.
export const fmtRatio = (r) => (!Number.isFinite(r) ? '–' : r >= 2 ? `×${d3.format('.2~r')(r)}` : fmtPct(r - 1));

export async function loadData() {
  const base = import.meta.env.BASE_URL;
  const [rows, cpiRows] = await Promise.all([
    d3.csv(`${base}data/phones.csv`, d3.autoType),
    d3.csv(`${base}data/cpi.csv`, d3.autoType),
  ]);
  const cpi = new Map(cpiRows.map((r) => [r.year, r.cpi]));
  const cpiBase = d3.max(cpiRows, (r) => r.year);
  const phones = rows.map((r) => ({
    ...r,
    model: String(r.model),
    id: `${r.brand}|${r.model}`,
    price: r.price_usd,
    real: (r.price_usd * cpi.get(cpiBase)) / cpi.get(r.year),
  }));
  const years = Array.from(new Set(phones.map((p) => p.year))).sort(d3.ascending);
  // Spec ranges across all 44 phones, for the 0–100 feature score (storage on a doubling scale).
  const tf = (k) => (k === 'storage_gb' ? Math.log2 : (v) => v);
  const ext = Object.fromEntries(SPEC_KEYS.map((k) => [k, d3.extent(phones, (p) => tf(k)(p[k]))]));
  for (const p of phones) {
    p.norm = Object.fromEntries(SPEC_KEYS.map((k) => [k, ((tf(k)(p[k]) - ext[k][0]) / (ext[k][1] - ext[k][0])) * 100]));
  }
  return { phones, years, cpi, cpiBase, first: years[0], last: years[years.length - 1] };
}

export const priceOf = (p, real) => (real ? p.real : p.price);
export const byBrand = (D, b) => D.phones.filter((p) => p.brand === b).sort((a, c) => a.year - c.year);
export const phonesIn = (D, y, brands = BRANDS) => D.phones.filter((p) => p.year === y && brands.includes(p.brand));

// Geometric mean of growth ratios, returned as a growth rate.
export function geo(ratios) {
  const ls = ratios.map(Math.log).filter(Number.isFinite);
  return ls.length ? Math.exp(d3.mean(ls)) - 1 : NaN;
}

// The average flagship of a year (selected brands).
export function avgYear(D, y, brands = BRANDS, real = false) {
  const v = phonesIn(D, y, brands);
  if (!v.length) return null;
  const o = { n: v.length, price: d3.mean(v, (p) => priceOf(p, real)) };
  for (const k of SPEC_KEYS) o[k] = d3.mean(v, (p) => p[k]);
  return o;
}

// Price growth and feature growth of the average flagship from year a to year b.
export function growth(D, a, b, { brands = BRANDS, specs = SPEC_KEYS, real = false } = {}) {
  const A = avgYear(D, a, brands, real);
  const B = avgYear(D, b, brands, real);
  if (!A || !B) return { A, B, pg: NaN, fg: NaN, ratio: {} };
  const ratio = Object.fromEntries(SPEC_KEYS.map((k) => [k, B[k] / A[k]]));
  return { A, B, pg: B.price / A.price - 1, fg: geo(specs.map((k) => ratio[k])), ratio };
}

export function periods(D, len = 2) {
  const out = [];
  for (let s = D.first; s < D.last; s += len) out.push({ start: s, end: Math.min(s + len, D.last) });
  return out;
}

// 0–100 feature score across all phones, for the counted specs.
export const featureScore = (p, specs = SPEC_KEYS) => d3.mean(specs, (k) => p.norm[k]);

// Each new model compared with the brand's previous one: price change and spec gain.
export function upgrades(D, brand) {
  const s = byBrand(D, brand);
  let cum = 1;
  return s.map((p, i) => {
    if (i === 0) return { p, prev: null, gain: 0, dPrice: 0, cum };
    const gain = geo(SPEC_KEYS.map((k) => p[k] / s[i - 1][k]));
    cum *= 1 + gain;
    return { p, prev: s[i - 1], gain, dPrice: p.price - s[i - 1].price, cum };
  });
}

// Typical one-year and two-year spec gains per brand.
export function upgradeSummary(D) {
  return BRANDS.map((b) => {
    const s = byBrand(D, b);
    const one = s.slice(1).map((p, i) => geo(SPEC_KEYS.map((k) => p[k] / s[i][k])));
    const two = s.slice(2).map((p, i) => geo(SPEC_KEYS.map((k) => p[k] / s[i][k])));
    return { brand: b, one: d3.median(one), two: d3.median(two), small: one.filter((g) => g < 0.05).length, n: one.length };
  });
}
