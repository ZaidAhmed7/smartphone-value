"""Where three kinds of figure on the site come from, worked out from the two CSV files alone.

It uses none of the website's code, so it is an independent check of what the pages print:
  1. the difference between the cheapest and the priciest flagship of each year (Part 1)
  2. a launch price in launch-year dollars and in base-year dollars (the "Launch price in" switch)
  3. the growth figures such as 8x, 4x and +69% (Parts 2 and 3)

Run:  python scripts/trace_figures.py
"""
import csv, math, os
from statistics import mean

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'public', 'data')
BRANDS = ['Apple', 'Samsung', 'Google', 'OnePlus']

def read(name):
    with open(os.path.join(DATA, name), newline='', encoding='utf-8') as f:
        return list(csv.DictReader(f))

phones = [{k: (v if k in ('brand', 'model') else float(v)) for k, v in r.items()} for r in read('phones.csv')]
cpi = {int(float(r['year'])): float(r['cpi']) for r in read('cpi.csv')}
years = sorted({int(p['year']) for p in phones})
first, last, base = years[0], years[-1], max(cpi)

def in_year(y):
    return sorted([p for p in phones if int(p['year']) == y], key=lambda p: BRANDS.index(p['brand']))

def real(p):
    """The same launch price in base-year dollars."""
    return p['price_usd'] * cpi[base] / cpi[int(p['year'])]

def usd(v):
    return '${:,.0f}'.format(math.floor(v + 0.5))

def names(ps):
    return ', '.join(p['model'] for p in ps)

print(f'{len(phones)} phones, {first} to {last}. Base year for the price index: {base}.\n')

print('1. Cheapest and priciest flagship of each year (priciest launch price minus cheapest)')
rows = []
for y in years:
    v = in_year(y)
    lo, hi = min(p['price_usd'] for p in v), max(p['price_usd'] for p in v)
    rlo, rhi = (math.floor(x + 0.5) for x in (min(real(p) for p in v), max(real(p) for p in v)))
    rows.append((y, hi - lo, rhi - rlo))
    cheap = names([p for p in v if p['price_usd'] == lo]); dear = names([p for p in v if p['price_usd'] == hi])
    print(f'   {y}: cheapest {usd(lo)} ({cheap}); priciest {usd(hi)} ({dear}); difference {usd(hi - lo)}; in {base} dollars {usd(rlo)} and {usd(rhi)}, difference {usd(rhi - rlo)}')
big = max(rows, key=lambda r: r[1]); big_real = max(rows, key=lambda r: r[2])
print(f'   Biggest difference of the {len(years)} years: {big[0]} ({usd(big[1])}) in launch-year dollars, {big_real[0]} ({usd(big_real[2])}) in {base} dollars.')
# the next biggest, so "biggest" can be weighed against something
for label, col in (('launch-year dollars', 1), (f'{base} dollars', 2)):
    top_diff = max(r[col] for r in rows)
    nxt = max(r[col] for r in rows if r[col] < top_diff)
    print(f"   Next biggest in {label}: {usd(nxt)} ({', '.join(str(r[0]) for r in rows if r[col] == nxt)}).")
top = max(phones, key=lambda p: p['price_usd'])
print(f"   Highest launch price of the {len(phones)} phones: {top['model']}, {usd(top['price_usd'])} in {int(top['year'])} ({usd(real(top))} in {base} dollars).\n")

print('2. One launch price, two kinds of dollars')
print(f'   {base} dollars = launch price x (price index for {base}) / (price index for the launch year)')
print('   Index: U.S. Bureau of Labor Statistics, CPI-U, all items, annual averages.')
print(f'   The {base} figure ({cpi[base]}) is the average of the 11 months published; there is no October {base} figure.')
for model in ['iPhone 6s', 'OnePlus 2', 'Galaxy S20']:
    p = next(q for q in phones if q['model'] == model); y = int(p['year'])
    print(f"   {model} ({y}): {usd(p['price_usd'])} x {cpi[base]} / {cpi[y]} = {usd(real(p))}")
print()

print(f'3. Growth figures: the average of the four {last} flagships divided by the average of the four {first} flagships')
KEYS = [('storage_gb', 'GB', 'Storage'), ('ram_gb', 'GB', 'Memory (RAM)'), ('camera_mp', 'MP', 'Camera megapixels'),
        ('battery_mah', 'mAh', 'Battery capacity'), ('screen_in', 'in', 'Screen size'), ('price_usd', 'USD', 'Launch price')]
ratios = []
for key, unit, name in KEYS:
    a, b = in_year(first), in_year(last)
    A, B = mean(p[key] for p in a), mean(p[key] for p in b)
    r = B / A
    # On its own a figure is a multiple once it at least doubled and a percent before that. Where
    # figures are compared side by side and one of them is 2x or more, all are written as multiples,
    # and a multiple under 2 is followed by its percent.
    shown = f'{r:.2g}x' if r >= 2 else f'{(r - 1) * 100:+.0f}% (beside a figure of 2x or more: {math.floor(r * 100 + 0.5) / 100:g}x ({(r - 1) * 100:+.0f}%))'
    print(f'   {name}')
    print(f"      {first}: " + ' + '.join(f"{p[key]:g} ({p['model']})" for p in a) + f' = {sum(p[key] for p in a):g}; divided by {len(a)} = {A:g} {unit}')
    print(f"      {last}: " + ' + '.join(f"{p[key]:g} ({p['model']})" for p in b) + f' = {sum(p[key] for p in b):g}; divided by {len(b)} = {B:g} {unit}')
    print(f'      {B:g} / {A:g} = {r:.3f}, shown as {shown}' + ('' if r >= 2 else f' (the {first} average is the baseline)'))
    if key != 'price_usd':
        ratios.append(r)
together = math.exp(mean(math.log(r) for r in ratios))
print(f"   The five features together: ({' x '.join(f'{r:.3g}' for r in ratios)}) to the power 1/5 = {together:.3f}, shown as {together:.2g}x")
