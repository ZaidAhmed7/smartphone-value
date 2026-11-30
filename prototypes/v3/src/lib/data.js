// Data loading and every metric the story uses. All charts read from here.
import * as d3 from 'd3';

export const BRANDS = ['Apple', 'Samsung', 'Google', 'OnePlus'];
// Validated categorical palette (dataviz validator, light surface): identity only.
export const BRAND_COLOR = { Apple: '#6250d6', Samsung: '#1baf7a', Google: '#eda100', OnePlus: '#e87ba4' };
// Semantic colors used everywhere: orange = price, blue = features.
export const PRICE = '#eb6834';
export const FEATURE = '#2a78d6';

export const fmtUSD = d3.format('$,.0f');
export const fmtPct = (v) => (Number.isFinite(v) ? d3.format('+.0%')(v) : '–');
// A growth ratio as people say it: "×8" for big jumps, "+22%" for small ones.
export const fmtRatio = (r) => (!Number.isFinite(r) ? '–' : r >= 2 ? `×${d3.format('.2~r')(r)}` : fmtPct(r - 1));
// The same ratio inside a sentence: "grew 8-fold", "grew 69%".
export const foldWords = (r) => (r >= 2 ? `${d3.format('.2~r')(r)}-fold` : `${Math.round((r - 1) * 100)}%`);
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
// Small counts as words ("all four brands"), larger ones as digits.
export const numWord = (n) => WORDS[n] ?? String(n);
export const listAnd = (a) => (a.length <= 1 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);

const int = d3.format(',.0f');
const sig3 = d3.format('.3~r');

// The five features on the spec sheet. `what` and `higher` are the plain-language definitions
// shown where a feature first appears; `gloss` is the one-line version printed on the phone
// itself in Part 2; `part` is its short name on the phone drawing.
export const SPECS = [
  {
    key: 'storage_gb', label: 'Storage', name: 'Storage', part: 'Storage', noun: 'storage',
    unit: 'GB', unitLong: 'gigabytes (GB)', num: int, ticks: [0, 64, 128, 256],
    about: 'room for photos, apps and video', most: 'the most storage', least: 'the least',
    gloss: 'Room for photos and apps, in GB. More is roomier.',
    what: 'How much the phone can keep: photos, videos, apps and messages.',
    higher: 'More gigabytes means more room before the phone fills up.',
  },
  {
    key: 'ram_gb', label: 'Memory (RAM)', short: 'RAM', name: 'Memory (RAM)', part: 'Memory', noun: 'memory',
    unit: 'GB', unitLong: 'gigabytes (GB)', num: sig3,
    about: 'how many apps stay open at once', most: 'the most memory', least: 'the least',
    gloss: 'Working space for open apps, in GB. More keeps more apps open.',
    what: 'The phone’s short-term working space, used by the apps that are open right now.',
    higher: 'More memory lets more apps stay open without reloading.',
  },
  {
    key: 'camera_mp', label: 'Camera megapixels', short: 'Camera', name: 'Camera resolution', part: 'Camera', noun: 'camera megapixels',
    unit: 'MP', unitLong: 'megapixels (MP)', num: sig3,
    about: 'resolution of the main camera', most: 'the most megapixels', least: 'the fewest',
    gloss: 'Megapixels (MP) of the main camera. More can show finer detail.',
    what: 'How many million dots (pixels) the main rear camera can record in one photo.',
    higher: 'More megapixels can show finer detail, but they do not by themselves make a better photo.',
  },
  {
    key: 'battery_mah', label: 'Battery', name: 'Battery capacity', part: 'Battery', noun: 'battery capacity',
    unit: 'mAh', unitLong: 'milliamp-hours (mAh)', num: int,
    about: 'battery capacity', most: 'the biggest battery', least: 'the smallest',
    gloss: 'Charge it holds, in mAh. More usually lasts longer.',
    what: 'How much electric charge the battery holds when it is full.',
    higher: 'A higher number usually means more hours between charges.',
  },
  {
    key: 'screen_in', label: 'Screen size', short: 'Screen', name: 'Screen size', part: 'Screen', noun: 'screen size',
    unit: 'in', unitLong: 'inches', num: sig3,
    about: 'diagonal of the display', most: 'the biggest screen', least: 'the smallest',
    gloss: 'Inches, corner to corner. Higher means a bigger screen.',
    what: 'How big the display is, measured from one corner to the opposite corner.',
    higher: 'A higher number means a bigger screen, and usually a bigger phone to hold.',
  },
].map((s) => ({ ...s, fmt: (v) => `${s.num(v)} ${s.unit}` }));
export const SPEC_KEYS = SPECS.map((s) => s.key);
export const specByKey = Object.fromEntries(SPECS.map((s) => [s.key, s]));

// The price is the sixth thing a reader can tap on the phone.
export const PRICE_MEASURE = {
  key: 'price', label: 'Launch price', name: 'Launch price', part: 'Price', noun: 'the launch price',
  unit: '$', unitLong: 'U.S. dollars', num: fmtUSD, fmt: fmtUSD,
  gloss: 'U.S. dollars on launch day. Lower is better for the buyer.',
  what: 'What the cheapest version of the phone cost in the U.S. on the day it launched, before tax and carrier deals.',
  higher: 'A lower number is better for the buyer.',
};
// Top to bottom on the phone drawing.
export const PHONE_PARTS = ['camera_mp', 'battery_mah', 'storage_gb', 'ram_gb', 'screen_in'];
export const MEASURES = [PRICE_MEASURE, ...PHONE_PARTS.map((k) => specByKey[k])];
export const measureByKey = Object.fromEntries(MEASURES.map((m) => [m.key, m]));
// "24 → 192 GB": the unit once, at the end.
export const spanOf = (m, a, b) => (m.key === 'price' ? `${m.fmt(a)} → ${m.fmt(b)}` : `${m.num(a)} → ${m.fmt(b)}`);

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
// One measure of one phone: the price (launch or in today's dollars) or a feature.
export const valueOf = (p, key, real = false) => (key === 'price' ? priceOf(p, real) : p[key]);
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

// One measure of the average flagship, year by year.
export function avgSeries(D, key, { brands = BRANDS, real = false } = {}) {
  return D.years.map((year) => {
    const v = phonesIn(D, year, brands);
    return { year, v: v.length ? d3.mean(v, (p) => valueOf(p, key, real)) : NaN };
  });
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

// Each new model compared with the brand's previous one, for a single measure:
// dir is +1 (went up), 0 (no change) or -1 (went down).
export function changes(D, brand, key) {
  const s = byBrand(D, brand);
  return s.slice(1).map((p, i) => {
    const a = valueOf(s[i], key);
    const b = valueOf(p, key);
    return { p, prev: s[i], a, b, dir: Math.sign(b - a) };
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
