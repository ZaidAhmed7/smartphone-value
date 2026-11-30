<script>
  // ZA5 Feature Fingerprint: one ridge per spec, thicker when that spec grew more over the brushed window.
  // Clicking a ridge drops that spec from (or returns it to) the feature score used by the balance and the shelf.
  import * as d3 from 'd3';
  import { ui, toggleSpec } from '../lib/state.svelte.js';
  import { SPECS, spanStats, fmtPct } from '../lib/metrics.js';

  let { D } = $props();
  let box, svgEl;
  let W = $state(640);
  let tip = $state({ show: false, x: 0, y: 0, lines: [] });

  const st = $derived({ brands: ui.brands, specs: ui.specs, real: ui.real });
  const rows = $derived.by(() => {
    const g = spanStats(D, st, ui.from, ui.to).specG;
    return SPECS.map((s) => ({ s, g: g[s.key], on: ui.specs.includes(s.key) }));
  });

  const rowH = 42, mT = 20;
  const H = mT + SPECS.length * rowH;
  const labelOf = (r) => r.s.label + (r.on ? ' ' + fmtPct(r.g) : ' (not counted)');

  function draw() {
    if (!svgEl) return;
    const svg = d3.select(svgEl);
    svg.attr('viewBox', `0 0 ${W} ${H}`);
    const cur = rows;
    const lw = 128;
    const x0 = 10, x1 = Math.max(x0 + 40, W - lw - 6);
    const thick = d3.scaleSqrt([0, 8], [2.5, 22]).clamp(true);
    const line = d3.line().curve(d3.curveBasis);
    const pathFor = (i) => { const pts = []; for (let k = 0; k <= 24; k++) { const t = k / 24; pts.push([x0 + (x1 - x0) * t, mT + i * rowH + 10 + 7 * Math.sin(t * Math.PI * 1.5 + i * 0.5)]); } return line(pts); };
    const rg = svg.select('.ridges').selectAll('g.ridge-g').data(cur, (r) => r.s.key)
      .join((enter) => { const e = enter.append('g').attr('class', 'ridge-g'); e.append('path').attr('class', 'ridge'); e.append('path').attr('class', 'ridge-hit'); e.append('text').attr('class', 'lbl'); return e; });
    rg.select('.ridge').attr('d', (r, i) => pathFor(i)).classed('off', (r) => !r.on).classed('neg', (r) => r.on && r.g < 0)
      .transition().duration(400).attr('stroke-width', (r) => (r.on && Number.isFinite(r.g) ? thick(Math.max(0, r.g)) : 2));
    rg.select('.ridge-hit').attr('d', (r, i) => pathFor(i));
    rg.select('.lbl').attr('x', x1 + 8).attr('y', (r, i) => mT + i * rowH + 14).text(labelOf).style('fill', (r) => (r.on ? 'var(--ink)' : 'var(--muted)'));
    rg.on('click', (event, r) => toggleSpec(r.s.key))
      .on('mousemove', (event, r) => {
        const lines = [{ h: true, t: r.s.label + (r.on ? '' : ', not counted in the feature score') }];
        if (Number.isFinite(r.g)) lines.push({ b: 'Growth ', t: fmtPct(r.g) });
        lines.push({ t: r.on ? 'Click to drop it from the feature score' : 'Click to count it again' });
        const rect = box.getBoundingClientRect();
        tip = { show: true, x: Math.min(event.clientX - rect.left + 14, rect.width - 260), y: event.clientY - rect.top + 14, lines };
      })
      .on('mouseleave', () => (tip = { ...tip, show: false }));
  }

  $effect(() => {
    const ro = new ResizeObserver(() => { W = Math.max(280, Math.floor(box.clientWidth)); });
    ro.observe(box);
    return () => ro.disconnect();
  });
  $effect(() => { W; rows; draw(); });
</script>

<div class="chart" bind:this={box}>
  <svg bind:this={svgEl} role="img" aria-label="Fingerprint ridges, one per spec, thicker where that spec improved more"><g class="ridges"></g></svg>
  {#if tip.show}
    <div class="tip" style="left: {tip.x}px; top: {tip.y}px">
      {#each tip.lines as l}<div class={l.h ? 'h' : ''}>{#if l.b}<b>{l.b}</b>{/if}{l.t}</div>{/each}
    </div>
  {/if}
</div>
