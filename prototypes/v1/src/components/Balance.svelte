<script>
  // ZA4 Prices vs. Features Balance: one scale per two-year period; the faster-growing side sinks.
  // Brushing across the scales sets the window the fingerprint and the shelf follow.
  import * as d3 from 'd3';
  import { ui } from '../lib/state.svelte.js';
  import { spanStats, fmtUSD, fmtPct } from '../lib/metrics.js';

  let { D } = $props();
  let box, svgEl;
  let W = $state(640);
  let tip = $state({ show: false, x: 0, y: 0, lines: [] });

  const st = $derived({ brands: ui.brands, specs: ui.specs, real: ui.real });
  const stats = $derived(D.periods.map((p) => ({ period: p, ...spanStats(D, st, p.start, p.end) })));
  const win = $derived([ui.from, ui.to]);

  let brush, x, bw, dragging = false, lastW = 0, hover = null;
  const H = 128;

  function periodAtX(mx) {
    let best = null, bd = Infinity;
    for (const p of D.periods) { const d = Math.abs(x(p.end) + bw / 2 - mx); if (d < bd) { bd = d; best = p; } }
    return best;
  }
  function windowIn(sel) {
    const inside = D.periods.filter((p) => x(p.end) + bw > sel[0] && x(p.end) < sel[1]);
    if (inside.length) return [inside[0].start, inside[inside.length - 1].end];
    const p = periodAtX((sel[0] + sel[1]) / 2);
    return [p.start, p.end];
  }
  function moved(event) {
    if (!event.sourceEvent) return;
    if (event.selection) { const w = windowIn(event.selection); ui.from = w[0]; ui.to = w[1]; }
  }
  function ended(event) {
    if (!event.sourceEvent) return;
    dragging = false;
    const w = event.selection ? windowIn(event.selection) : [D.years[0], D.years[D.years.length - 1]];
    ui.from = w[0]; ui.to = w[1];
    draw();
  }

  function showTip(event, p) {
    const d = stats.find((s) => s.period === p);
    if (!d) return;
    const lines = [{ h: true, t: p.start + ' to ' + p.end }];
    if (d.A && d.B) {
      lines.push({ b: 'Average launch price ', t: fmtUSD(d.A.price) + ' → ' + fmtUSD(d.B.price) + ' (' + fmtPct(d.pg) + ')' });
      lines.push({ b: 'Features ', t: fmtPct(d.fg) });
      lines.push({ t: d.fg > d.pg ? 'Features grew faster' : 'Prices grew faster' });
    } else lines.push({ t: 'No phones from the selected brands in these years' });
    const r = box.getBoundingClientRect();
    tip = { show: true, x: Math.min(event.clientX - r.left + 14, r.width - 260), y: event.clientY - r.top + 14, lines };
  }

  function draw() {
    if (!svgEl) return;
    const svg = d3.select(svgEl);
    svg.attr('viewBox', `0 0 ${W} ${H}`);
    const ends = D.periods.map((p) => p.end);
    x = d3.scaleBand(ends, [0, W]).padding(0.1);
    bw = x.bandwidth();
    const halfBeam = Math.min(44, bw * 0.4), pivotY = 36, stringL = 22, panR = Math.max(5, Math.min(10, bw * 0.1)), baseY = pivotY + 56;
    const cur = stats, w = win;
    const angle = (p) => {
      const d = cur.find((s) => s.period === p);
      return d && Number.isFinite(d.fg) && Number.isFinite(d.pg) ? Math.max(-22, Math.min(22, (d.fg - d.pg) * 100)) : 0;
    };
    const g = svg.select('.scales').selectAll('g.scale').data(D.periods, (p) => p.end)
      .join((enter) => {
        const e = enter.append('g').attr('class', 'scale');
        e.append('line').attr('class', 'post');
        e.append('line').attr('class', 'foot').attr('stroke', 'var(--axis)').attr('stroke-width', 3).attr('stroke-linecap', 'round');
        const beam = e.append('g').attr('class', 'beam');
        beam.append('line').attr('class', 'bar').attr('stroke', 'var(--ink)').attr('stroke-width', 2.5).attr('stroke-linecap', 'round');
        beam.append('circle').attr('r', 3).attr('fill', 'var(--ink)');
        for (const side of ['l', 'r']) {
          const pan = e.append('g').attr('class', 'pan pan-' + side);
          pan.append('line').attr('stroke', 'var(--axis)').attr('stroke-width', 1);
          pan.append('path').attr('class', 'dish');
        }
        e.append('text').attr('class', 'period').attr('text-anchor', 'middle');
        return e;
      });
    g.attr('transform', (p) => `translate(${x(p.end) + bw / 2},0)`);
    g.select('.post').attr('x1', 0).attr('x2', 0).attr('y1', pivotY).attr('y2', baseY);
    g.select('.foot').attr('x1', -11).attr('x2', 11).attr('y1', baseY).attr('y2', baseY);
    g.select('.bar').attr('x1', -halfBeam).attr('x2', halfBeam).attr('y1', 0).attr('y2', 0);
    g.select('.beam').transition().duration(400).attr('transform', (p) => `translate(0,${pivotY}) rotate(${angle(p)})`);
    const endPos = (p, side) => { const a = (angle(p) * Math.PI) / 180, s = side === 'l' ? -1 : 1; return [s * halfBeam * Math.cos(a), pivotY + s * halfBeam * Math.sin(a)]; };
    for (const side of ['l', 'r']) {
      const pan = g.select('.pan-' + side);
      pan.transition().duration(400).attr('transform', (p) => { const e = endPos(p, side); return `translate(${e[0]},${e[1]})`; });
      pan.select('line').attr('x1', 0).attr('x2', 0).attr('y1', 0).attr('y2', stringL);
      pan.select('.dish').attr('d', `M${-panR},${stringL} A${panR},${panR} 0 0 0 ${panR},${stringL} Z`).attr('fill', side === 'l' ? 'var(--axis)' : 'var(--ink)');
    }
    g.select('.period').attr('y', H - 8).text((p) => p.start + '–' + String(p.end).slice(-2));
    g.classed('dim', (p) => p.start < w[0] || p.end > w[1]).classed('hl', (p) => p === hover);

    if (!brush) brush = d3.brushX().on('start', (e) => { if (e.sourceEvent) dragging = true; }).on('brush', moved).on('end', ended);
    const gb = svg.select('.brush');
    if (lastW !== W) { brush.extent([[0, 2], [W, H - 22]]); gb.call(brush); lastW = W; }
    if (!dragging) {
      const fp = D.periods.find((p) => p.start === w[0]) || D.periods[0];
      const lp = D.periods.find((p) => p.end === w[1]) || D.periods[D.periods.length - 1];
      gb.call(brush.move, [x(fp.end), x(lp.end) + bw]);
    }
  }

  function onMove(event) {
    if (!x) return;
    const mx = d3.pointer(event, svgEl)[0];
    const p = mx >= 0 && mx <= W ? periodAtX(mx) : null;
    if (p !== hover) { hover = p; d3.select(svgEl).selectAll('g.scale').classed('hl', (d) => d === hover); }
    if (p) showTip(event, p); else tip = { ...tip, show: false };
  }
  function onLeave() { hover = null; d3.select(svgEl).selectAll('g.scale').classed('hl', false); tip = { ...tip, show: false }; }

  $effect(() => {
    const ro = new ResizeObserver(() => { W = Math.max(280, Math.floor(box.clientWidth)); });
    ro.observe(box);
    return () => ro.disconnect();
  });
  $effect(() => { W; stats; win; draw(); });
</script>

<div class="chart balance" bind:this={box}>
  <svg bind:this={svgEl} role="img" aria-label="One balance scale per two-year period comparing price growth with feature growth" onmousemove={onMove} onmouseleave={onLeave}>
    <g class="scales"></g>
    <g class="brush"></g>
  </svg>
  {#if tip.show}
    <div class="tip" style="left: {tip.x}px; top: {tip.y}px">
      {#each tip.lines as l}<div class={l.h ? 'h' : ''}>{#if l.b}<b>{l.b}</b>{/if}{l.t}</div>{/each}
    </div>
  {/if}
</div>
