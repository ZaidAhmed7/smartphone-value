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
// A growth figure that stands alone (a heading, a sentence about one thing): the later value
// divided by the earlier one, "8×" when it at least doubled and "+69%" when it did not. On its
// own it does not say what is compared, so the page never prints it without the two values it
// comes from (see avgSpan() below). Figures that sit side by side go through groupFig() instead,
// so that one comparison keeps to one unit.
export const fmtRatio = (r) => (!Number.isFinite(r) ? '–' : r >= 2 ? `${d3.format('.2~r')(r)}×` : fmtPct(r - 1));
// The comparison as the end of a sentence: "is 8× the 2015 average", "is 69% above the 2015 average".
export const saidVs = (r, base) =>
  !Number.isFinite(r)
    ? 'is not available'
    : r === 1
      ? `is the same as ${base}`
      : r >= 2
        ? `is ${fmtRatio(r)} ${base}`
        : `is ${Math.abs(Math.round((r - 1) * 100))}% ${r > 1 ? 'above' : 'below'} ${base}`;
// One phone set against another, as the middle of a sentence:
// "has 16× as much storage as", "has 115% more battery capacity than", "has the same memory as".
// Megapixels are counted, so they read "4× as many megapixels as" (four times the megapixels is
// not four times the sharpness, which is why the sentence names the megapixels and nothing else).
export const hasVs = (m, r) => {
  const thing = m.counted ?? m.thing;
  if (!Number.isFinite(r)) return `cannot be compared on ${thing} with`;
  const pct = Math.abs(Math.round((r - 1) * 100));
  if (r === 1) return m.counted ? `has the same number of ${thing} as` : `has the same ${thing} as`;
  if (r >= 2) return `has ${d3.format('.2~r')(r)}× as ${m.counted ? 'many' : 'much'} ${thing} as`;
  if (pct === 0) return m.counted ? `has almost the same number of ${thing} as` : `has almost the same ${thing} as`;
  return `has ${pct}% ${r > 1 ? 'more' : m.counted ? 'fewer' : 'less'} ${thing} than`;
};

// ---- one unit inside one comparison ----
// Growth figures that sit side by side (a pair of big numbers, a list of labels, a table column)
// share one unit. If any figure in the group at least doubled, every figure in it is written as a
// multiple of its baseline, and a multiple under 2 is followed by its percent: "1.55× (+55%)"
// beside "3×". If none doubled, all of them stay percents: "+69%" beside "+55%".
// The number in a multiple. From 2 up it has two significant figures ("3.7×"). Under 2 it has two
// decimals ("1.55×"), so that it agrees digit for digit with the percent printed after it: 1.55×
// is +55%. With one decimal the pair would read "1.6× (+55%)", and 1.6× is +60%.
const mult = (r) => d3.format(r >= 2 ? '.2~r' : '.2~f')(r);
export const fmtMult = mult;
export function groupFig(ratios) {
  const big = ratios.some((r) => Number.isFinite(r) && r >= 2);
  // lead: the figure in the group's unit. extra: the percent that follows a multiple under 2.
  const parts = (r) => {
    if (!Number.isFinite(r)) return { lead: '–', extra: '' };
    if (!big) return { lead: fmtPct(r - 1), extra: '' };
    if (r >= 2) return { lead: `${mult(r)}×`, extra: '' };
    return { lead: `${mult(r)}×`, extra: Math.round((r - 1) * 100) === 0 ? 'no change' : fmtPct(r - 1) };
  };
  return {
    big,
    parts,
    // a label: "1.55× (+55%)"
    label: (r) => {
      const p = parts(r);
      return p.extra ? `${p.lead} (${p.extra})` : p.lead;
    },
    // inside a sentence that already uses brackets: "1.55×, or +55%"
    said: (r) => {
      const p = parts(r);
      return p.extra ? `${p.lead}, or ${p.extra}` : p.lead;
    },
    // where there is room for one number only: "1.55×"
    short: (r) => parts(r).lead,
    // followed by the two values it comes from, in one pair of brackets:
    // "8× (24 GB → 192 GB)", "1.69× (+69%; 2,754 mAh → 4,666 mAh)"
    withSpan: (r, span) => {
      const p = parts(r);
      return `${p.lead} (${p.extra ? `${p.extra}; ` : ''}${span})`;
    },
    // with the baseline named: "8× the 2015 average", "1.69× the 2015 average (+69%)", "+69% vs the 2015 average"
    vsBase: (r, base) => {
      if (!Number.isFinite(r)) return 'not available';
      if (r === 1) return `no change from ${base}`;
      const p = parts(r);
      if (!big) return `${p.lead} vs ${base}`;
      return p.extra ? `${p.lead} ${base} (${p.extra})` : `${p.lead} ${base}`;
    },
  };
}
// The division behind a growth figure, as plain numbers: 8, 3.68, 1.69.
export const fmtQuot = d3.format('.3~r');
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
// Small counts as words ("all four brands"), larger ones as digits.
export const numWord = (n) => WORDS[n] ?? String(n);
export const listAnd = (a) => (a.length <= 1 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);

// A space that does not break: "4,666 mAh" stays on one line, and "24 GB → 192 GB" wraps before the arrow.
const NB = '\u00a0';
const int = d3.format(',.0f');
const sig3 = d3.format('.3~r');

// The five features on the spec sheet. `what` and `higher` are the plain-language definitions
// shown where a feature first appears; `gloss` is the one-line version printed on the phone
// itself in Part 2; `part` is its short name on the phone drawing.
export const SPECS = [
  {
    key: 'storage_gb', label: 'Storage', name: 'Storage', part: 'Storage', noun: 'storage', thing: 'storage',
    unit: 'GB', unitLong: 'gigabytes (GB)', num: int, ticks: [0, 64, 128, 256],
    about: 'room for photos, apps and video', most: 'the most storage', least: 'the least',
    gloss: 'Room for photos and apps, in GB. More is roomier.',
    what: 'How much the phone can keep: photos, videos, apps and messages.',
    higher: 'More gigabytes means more room before the phone fills up.',
  },
  {
    key: 'ram_gb', label: 'Memory (RAM)', short: 'RAM', name: 'Memory (RAM)', part: 'Memory', noun: 'memory', thing: 'memory',
    unit: 'GB', unitLong: 'gigabytes (GB)', num: sig3,
    about: 'how many apps stay open at once', most: 'the most memory', least: 'the least',
    gloss: 'Working space for open apps, in GB. More keeps more apps open.',
    what: 'The phone’s short-term working space, used by the apps that are open right now.',
    higher: 'More memory lets more apps stay open without reloading.',
  },
  {
    // One name for this measure everywhere: "Camera megapixels", or "Megapixels" where space is short.
    // It is a count, not a judgment of the camera, so it is never called "resolution" or just "Camera".
    key: 'camera_mp', label: 'Camera megapixels', short: 'Megapixels', name: 'Camera megapixels', part: 'Megapixels', noun: 'camera megapixels', thing: 'camera megapixels',
    counted: 'megapixels', unit: 'MP', unitLong: 'megapixels (MP)', unitTail: ' (MP)', axis: 'Camera megapixels (MP)', measured: '(MP)', num: sig3,
    about: 'how many million pixels the main camera records', most: 'the most megapixels', least: 'the fewest',
    gloss: 'Megapixels (MP) of the main camera. More can show finer detail.',
    what: 'How many million dots (pixels) the main rear camera can record in one photo.',
    higher: 'More megapixels can show finer detail, but they do not by themselves make a better photo.',
  },
  {
    key: 'battery_mah', label: 'Battery', name: 'Battery capacity', part: 'Battery', noun: 'battery capacity', thing: 'battery capacity',
    unit: 'mAh', unitLong: 'milliamp-hours (mAh)', num: int,
    about: 'battery capacity', most: 'the biggest battery', least: 'the smallest',
    gloss: 'Charge it holds, in mAh. More usually lasts longer.',
    what: 'How much electric charge the battery holds when it is full.',
    higher: 'A higher number usually means more hours between charges.',
  },
  {
    key: 'screen_in', label: 'Screen size', short: 'Screen', name: 'Screen size', part: 'Screen', noun: 'screen size', thing: 'screen size',
    unit: 'in', unitLong: 'inches', num: sig3,
    about: 'diagonal of the display', most: 'the biggest screen', least: 'the smallest',
    gloss: 'Inches, corner to corner. Higher means a bigger screen.',
    what: 'How big the display is, measured from one corner to the opposite corner.',
    higher: 'A higher number means a bigger screen, and usually a bigger phone to hold.',
  },
].map((s) => withUnitText({ ...s, fmt: (v) => `${s.num(v)}${NB}${s.unit}` }));
// How a measure's unit is written beside its name. "Storage, in gigabytes (GB)" for most, and
// "Camera megapixels (MP)" for the one measure whose name already holds its unit.
//   unitTail  after the name in a definition      ", in gigabytes (GB)"   " (MP)"
//   axis      an axis title                       "Storage, gigabytes (GB)"   "Camera megapixels (MP)"
//   measured  beside the name on a definition card  "measured in gigabytes (GB)"   "(MP)"
function withUnitText(s) {
  return { unitTail: `, in ${s.unitLong}`, axis: `${s.name}, ${s.unitLong}`, measured: `measured in ${s.unitLong}`, ...s };
}
export const SPEC_KEYS = SPECS.map((s) => s.key);
export const specByKey = Object.fromEntries(SPECS.map((s) => [s.key, s]));

// The price is the sixth thing a reader can tap on the phone.
export const PRICE_MEASURE = withUnitText({
  key: 'price', label: 'Launch price', name: 'Launch price', part: 'Price', noun: 'the launch price', thing: 'launch price',
  unit: '$', unitLong: 'U.S. dollars', num: fmtUSD, fmt: fmtUSD,
  gloss: 'U.S. dollars on launch day. Lower is better for the buyer.',
  what: 'What the cheapest version of the phone cost in the U.S. on the day it launched, before tax and carrier deals.',
  higher: 'A lower number is better for the buyer.',
});
// Top to bottom on the phone drawing.
export const PHONE_PARTS = ['camera_mp', 'battery_mah', 'storage_gb', 'ram_gb', 'screen_in'];
export const MEASURES = [PRICE_MEASURE, ...PHONE_PARTS.map((k) => specByKey[k])];
export const measureByKey = Object.fromEntries(MEASURES.map((m) => [m.key, m]));
// A value for a table cell: the same text with an ordinary space, so that in a very narrow table
// (a 320-pixel screen with a wide fallback font) the unit may drop under the number instead of
// pushing the table off the side. The cell's own style keeps it on one line everywhere else.
export const cellText = (t) => t.replace(/\u00a0/g, ' ');
// "24 GB → 192 GB": a start and an end value, each with its unit.
export const spanOf = (m, a, b) => `${m.fmt(a)} →${NB}${m.fmt(b)}`;
// "2015 average 24 GB → 2025 average 192 GB": the same, saying that both are averages and of which years.
export const avgSpan = (m, a, b, from, to) => `${from} average ${m.fmt(a)} →${NB}${to} average ${m.fmt(b)}`;
// "$532 → $824": two dollar amounts; like spanOf, it wraps before the arrow, never after it.
export const usdSpan = (a, b) => `${fmtUSD(a)} →${NB}${fmtUSD(b)}`;
// An arrow that keeps hold of the word after it: `iPhone 6s $649 ${TO}iPhone 17 $799`.
export const TO = `→${NB}`;
// The same in two halves, for a label that should wrap before the arrow (see AvgSpan.svelte).
export const avgHalves = (m, a, b, from, to) => [`${from} average ${m.fmt(a)}`, `→ ${to} average ${m.fmt(b)}`];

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

// A year whose index is not a plain twelve-month average says so wherever the source is named.
// 2025: the Bureau of Labor Statistics published no October figure, and gives the annual average
// as the mean of the eleven months it did publish.
export const CPI_NOTE = { 2025: 'the 11 months published; there is no October figure' };

// A launch price is shown in one of two kinds of dollars. Both are the same launch price:
//   p.price  the U.S. list price on launch day, in the dollars of the launch year
//   p.real   that price × (CPI in the base year ÷ CPI in the launch year), i.e. in base-year dollars
// The base year is the newest year in cpi.csv (2025). CPI is the BLS CPI-U annual average.
export const priceOf = (p, real) => (real ? p.real : p.price);
// The name of the dollars in use: "2025 dollars", "2015 dollars" (one launch year), or "launch-year dollars" (many).
export const dollarsOf = (D, real, year = null) => (real ? `${D.cpiBase} dollars` : year ? `${year} dollars` : 'launch-year dollars');
// One measure of one phone: the price (in either kind of dollars) or a feature.
export const valueOf = (p, key, real = false) => (key === 'price' ? priceOf(p, real) : p[key]);
export const byBrand = (D, b) => D.phones.filter((p) => p.brand === b).sort((a, c) => a.year - c.year);
// The phones launched in a year, always in the same brand order (Apple, Samsung, Google, OnePlus).
export const phonesIn = (D, y, brands = BRANDS) =>
  D.phones.filter((p) => p.year === y && brands.includes(p.brand)).sort((a, b) => BRANDS.indexOf(a.brand) - BRANDS.indexOf(b.brand));
// The cheapest and priciest launch price among the phones of one year, and which phones those are.
// "Difference" is always priciest minus cheapest, in the dollars asked for. The amounts are whole
// dollars, as printed, so the difference on the page is what a reader gets by subtracting the two
// prices shown beside it ($881 − $447 = $434, not the $435 that unrounded amounts would give).
export function priceRange(D, y, real = false, brands = BRANDS) {
  const v = phonesIn(D, y, brands);
  if (!v.length) return null;
  const amt = (p) => Math.round(priceOf(p, real));
  const lo = d3.min(v, amt);
  const hi = d3.max(v, amt);
  return { year: y, v, lo, hi, diff: hi - lo, cheap: v.filter((p) => amt(p) === lo), dear: v.filter((p) => amt(p) === hi) };
}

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
