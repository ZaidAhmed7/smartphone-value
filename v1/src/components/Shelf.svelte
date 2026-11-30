<script>
  // ZA3 Smartphone Shopping Shelf: the generation launched at the end of the brushed window,
  // cheapest to priciest; the fill is the feature score; the star is the best score per dollar.
  import * as d3 from 'd3';
  import { ui } from '../lib/state.svelte.js';
  import { SPECS, BRAND_COLORS, priceOf, scoreOf, fmtUSD, fmtSpec } from '../lib/metrics.js';

  let { D } = $props();
  let box, svgEl;
  let W = $state(640);
  let tip = $state({ show: false, x: 0, y: 0, lines: [] });

  const scored = $derived.by(() => {
    const gen = ui.to;
    const list = D.phones.filter((p) => ui.brands.includes(p.brand) && p.year === gen)
      .map((p) => { const price = priceOf(D, p, ui.real), score = scoreOf(D, p, ui.specs); return { p, price, score, value: score / price }; })
      .sort((a, b) => d3.ascending(a.price, b.price) || d3.ascending(a.p.brand, b.p.brand));
    const best = list.length ? list.reduce((m, d) => (d.value > m.value ? d : m), list[0]) : null;
    list.forEach((d) => { d.star = d === best; });
    return list;
  });

  function draw() {
    if (!svgEl) return;
    const svg = d3.select(svgEl);
    const cur = scored;
    const mL = 12, mR = 12, top = 18;
    const x = d3.scalePoint(cur.map((d) => d.p.id), [mL, W - mR]).padding(0.5);
    const slot = cur.length > 1 ? x.step() : W - mL - mR;
    const bodyW = Math.max(26, Math.min(40, slot * 0.4)), bodyH = Math.round(bodyW * 1.7);
    const shelfY = top + bodyH + 6, H = shelfY + 44;
    svg.attr('viewBox', `0 0 ${W} ${H}`);
    svg.select('.shelf-line').attr('x1', mL).attr('x2', W - mR).attr('y1', shelfY).attr('y2', shelfY);
    svg.select('.empty').attr('x', W / 2).attr('y', top + bodyH / 2).text(cur.length ? '' : 'No phones from the selected brands in ' + ui.to);
    const gg = svg.select('.glyphs').selectAll('g.glyph').data(cur, (d) => d.p.id)
      .join((enter) => {
        const e = enter.append('g').attr('class', 'glyph');
        e.append('rect').attr('class', 'body').attr('rx', 6).attr('fill', 'var(--panel)').attr('stroke-width', 1.5);
        e.append('rect').attr('class', 'fill').attr('rx', 3);
        e.append('text').attr('class', 'star').attr('text-anchor', 'middle').style('fill', 'var(--ok)').style('font-size', '12px');
        e.append('text').attr('class', 'model').attr('text-anchor', 'middle').style('fill', 'var(--ink)');
        e.append('text').attr('class', 'price').attr('text-anchor', 'middle');
        return e;
      });
    gg.attr('transform', (d) => `translate(${x(d.p.id) - bodyW / 2},${top})`);
    gg.select('.body').attr('width', bodyW).attr('height', bodyH).attr('stroke', (d) => BRAND_COLORS[d.p.brand] || 'var(--axis)');
    gg.select('.fill').attr('x', 4).attr('width', bodyW - 8)
      .transition().duration(400)
      .attr('y', (d) => 4 + (bodyH - 8) * (1 - d.score / 100)).attr('height', (d) => ((bodyH - 8) * d.score) / 100)
      .attr('fill', (d) => BRAND_COLORS[d.p.brand] || 'var(--axis)').attr('fill-opacity', 0.85);
    gg.select('.star').attr('x', bodyW / 2).attr('y', -5).text((d) => (d.star ? '★' : ''));
    gg.select('.model').attr('x', bodyW / 2).attr('y', bodyH + 22).text((d) => d.p.model);
    gg.select('.price').attr('x', bodyW / 2).attr('y', bodyH + 38).text((d) => fmtUSD(d.price));
    gg.on('mousemove', (event, d) => {
        const p = d.p;
        const lines = [
          { h: true, t: p.brand + ', ' + p.year },
          { b: p.model, t: '' },
          { t: 'Launch price ' + fmtUSD(d.price) + (ui.real ? ' in ' + D.cpiBase + ' dollars (' + fmtUSD(p.price) + ' at launch)' : '') },
          { t: SPECS.map((s) => fmtSpec(p, s)).join(', ') },
          { t: 'Feature score ' + Math.round(d.score) + ' of 100' + (d.star ? ', best score per dollar here' : '') },
        ];
        const rect = box.getBoundingClientRect();
        tip = { show: true, x: Math.min(event.clientX - rect.left + 14, rect.width - 280), y: event.clientY - rect.top + 14, lines };
      })
      .on('mouseleave', () => (tip = { ...tip, show: false }));
  }

  $effect(() => {
    const ro = new ResizeObserver(() => { W = Math.max(280, Math.floor(box.clientWidth)); });
    ro.observe(box);
    return () => ro.disconnect();
  });
  $effect(() => { W; scored; draw(); });
</script>

<div class="chart" bind:this={box}>
  <svg bind:this={svgEl} role="img" aria-label="One generation of phones on a shelf, cheapest to priciest, filled by feature score">
    <line class="shelf-line" stroke="var(--axis)" stroke-width="3" stroke-linecap="round"></line>
    <text class="empty" text-anchor="middle"></text>
    <g class="glyphs"></g>
  </svg>
  {#if tip.show}
    <div class="tip" style="left: {tip.x}px; top: {tip.y}px">
      {#each tip.lines as l}<div class={l.h ? 'h' : ''}>{#if l.b}<b>{l.b}</b>{/if}{l.t}</div>{/each}
    </div>
  {/if}
</div>
