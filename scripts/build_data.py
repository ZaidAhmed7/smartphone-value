"""Data pipeline for the CS171 project.

Reads the hand-verified raw files in data/raw, validates and cleans them, writes the
files the website loads (public/data) plus a derived table with the computed metrics,
and prints the summary numbers used in the process book.

Run:  python scripts/build_data.py
"""
import csv, math, os, statistics, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, 'data', 'raw')
OUT = os.path.join(ROOT, 'public', 'data')
SPECS = [('storage_gb', True), ('ram_gb', False), ('battery_mah', False), ('screen_in', False), ('camera_mp', False)]
NUMERIC = ['year', 'price_usd'] + [k for k, _ in SPECS]
BRANDS = ['Apple', 'Samsung', 'Google', 'OnePlus']

def read(path):
    with open(path, newline='', encoding='utf-8') as f:
        return list(csv.DictReader(f))

def clean_phones(rows):
    out = []
    for r in rows:
        row = {k: v.strip() for k, v in r.items()}
        for k in NUMERIC:
            row[k] = float(row[k])
        row['year'] = int(row['year'])
        assert row['brand'] in BRANDS, f"unknown brand {row['brand']}"
        assert 2010 <= row['year'] <= 2030, f"bad year for {row['model']}"
        assert 100 <= row['price_usd'] <= 3000, f"bad price for {row['model']}"
        assert all(row[k] > 0 for k, _ in SPECS), f"missing spec for {row['model']}"
        out.append(row)
    keys = {(r['brand'], r['year']) for r in out}
    assert len(keys) == len(out), 'one phone per brand per year expected'
    return sorted(out, key=lambda r: (BRANDS.index(r['brand']), r['year']))

def clean_cpi(rows):
    out = [{'year': int(r['year']), 'cpi': float(r['cpi'])} for r in rows]
    years = [r['year'] for r in out]
    assert years == list(range(min(years), max(years) + 1)), 'CPI must cover every year'
    return out

def main():
    phones = clean_phones(read(os.path.join(RAW, 'phones.csv')))
    cpi = clean_cpi(read(os.path.join(RAW, 'cpi.csv')))
    cpi_map = {r['year']: r['cpi'] for r in cpi}
    base_year = max(cpi_map)

    # per-spec extents for the 0-100 feature score (storage on a doubling scale)
    tf = lambda k, log, v: math.log2(v) if log else v
    ext = {k: (min(tf(k, log, r[k]) for r in phones), max(tf(k, log, r[k]) for r in phones)) for k, log in SPECS}

    for r in phones:
        r['price_' + str(base_year) + 'usd'] = round(r['price_usd'] * cpi_map[base_year] / cpi_map[r['year']], 2)
        parts = [100 * (tf(k, log, r[k]) - ext[k][0]) / (ext[k][1] - ext[k][0]) for k, log in SPECS]
        r['feature_score'] = round(sum(parts) / len(parts), 1)

    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, 'phones.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=['brand', 'model', 'year', 'price_usd'] + [k for k, _ in SPECS], lineterminator='\n')
        w.writeheader()
        for r in phones:
            w.writerow({k: (int(r[k]) if isinstance(r[k], float) and r[k].is_integer() else r[k]) for k in w.fieldnames})
    with open(os.path.join(OUT, 'cpi.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=['year', 'cpi'], lineterminator='\n'); w.writeheader(); w.writerows(cpi)
    with open(os.path.join(OUT, 'phones_derived.csv'), 'w', newline='', encoding='utf-8') as f:
        fields = list(phones[0].keys())
        w = csv.DictWriter(f, fieldnames=fields, lineterminator='\n'); w.writeheader(); w.writerows(phones)

    # summary numbers for the process book
    first, last = min(r['year'] for r in phones), max(r['year'] for r in phones)
    def avg(year, key): return statistics.mean(r[key] for r in phones if r['year'] == year)
    pg = avg(last, 'price_usd') / avg(first, 'price_usd') - 1
    pg_real = (avg(last, 'price_usd') / avg(first, 'price_usd')) / (cpi_map[last] / cpi_map[first]) - 1
    growth = {k: avg(last, k) / avg(first, k) - 1 for k, _ in SPECS}
    fg = math.exp(statistics.mean(math.log(1 + g) for g in growth.values())) - 1
    print(f"{len(phones)} phones, {first}-{last}; CPI {min(cpi_map)}-{max(cpi_map)}")
    print(f"average launch price {first}->{last}: {pg:+.0%} in launch-year dollars, {pg_real:+.0%} in {base_year} dollars")
    # the site's rule for a growth figure: "8x" once a feature has at least doubled, a percent before that
    shown = lambda g: f"{1 + g:.2g}x" if 1 + g >= 2 else f"{g:+.0%}"
    for k, g in growth.items(): print(f"  {k}: {shown(g)}")
    print(f"the five features together (geometric mean): {shown(fg)}")

if __name__ == '__main__':
    sys.exit(main())
