import * as d3 from 'd3';
import { prepare } from './metrics.js';

// Data loading: the two CSVs under public/data are the cleaned output of scripts/build_data.py.
export async function loadData() {
  const base = import.meta.env.BASE_URL;
  const [phones, cpi] = await Promise.all([
    d3.csv(base + 'data/phones.csv', d3.autoType),
    d3.csv(base + 'data/cpi.csv', d3.autoType),
  ]);
  return prepare(phones, cpi);
}
