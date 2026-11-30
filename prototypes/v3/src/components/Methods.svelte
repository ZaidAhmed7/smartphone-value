<script>
  // Data, definitions, sources and credits.
  let { D } = $props();
  // Set this to the GitHub repository URL after publishing, and the link appears below.
  const REPO_URL = '';
</script>

<section class="chapter wrap" id="methods">
  <div class="chapter-head">
    <p class="kicker">About this story</p>
    <h2>Data and methods</h2>
  </div>
  <div class="mgrid">
    <div class="card">
      <h3>The data</h3>
      <p>One base-model flagship per brand per year for Apple, Samsung, Google and OnePlus, {D.first} to {D.last}: {D.phones.length} phones. For each phone, the U.S. launch price of the cheapest version and five features: base storage, memory (RAM), battery capacity, screen size and main camera megapixels. Every brand’s price is the same measure: the U.S. list price in dollars on launch day, before tax and carrier deals.</p>
      <p>Base models only, because they are what most buyers compare. Google’s {D.first} phone is the Nexus 6P (the Pixel line began in 2016). OnePlus’s 2019 and 2022 entries are the 7 Pro and 10 Pro, the models it sold in the U.S. those years.</p>
      <p>Prices in {D.cpiBase} dollars use the Bureau of Labor Statistics CPI-U annual averages ({D.cpiBase} is an eleven-month average because October’s figure was never published).</p>
    </div>
    <div class="card">
      <h3>How the numbers are made</h3>
      <p><b>The average flagship</b>: the plain average of the four brands’ phones in a year, for the price and for each feature.</p>
      <p><b>Feature growth</b> (the balance scales): the growth of each counted feature for the average flagship, combined with a geometric mean so that no single feature dominates.</p>
      <p><b>The fingerprint</b>: one line per feature, thicker where the feature grew more from the first year to the last. The thickness follows the square root of the growth, so the label beside each line is the number to read.</p>
      <p><b>Upgrade gain</b> (the staircase and the upgrade calendar): the same growth measure, comparing a model with the one its brand launched the year before.</p>
      <p><b>Match</b> (the answer): each phone’s specs divided by the best phone in the group, averaged with the weights you choose. <b>Best value</b> is match per dollar.</p>
      <p><b>Feature score</b> (explore): each spec scaled 0 to 100 across all {D.phones.length} phones (storage on a doubling scale), then averaged.</p>
    </div>
    <div class="card">
      <h3>What this leaves out</h3>
      <p>A spec sheet is not the whole phone. Chip speed, camera quality, software updates, build and repairability all matter and are not measured here. Launch prices are list prices; carrier deals and sales change what people pay. Pro, Plus and Ultra models are not included.</p>
    </div>
    <div class="card">
      <h3>Sources</h3>
      <ul>
        <li>iPhone launch prices: <a href="https://blog.ecoatm.com/iphone-price-history/">ecoATM, iPhone price history</a>, compiled from Apple’s launch announcements</li>
        <li>Galaxy S prices: <a href="https://www.androidauthority.com/samsung-galaxy-s-prices-1192063/">Android Authority</a>; Galaxy S25: <a href="https://www.tomsguide.com/phones/samsung-phones/samsung-galaxy-s25">Tom’s Guide</a></li>
        <li>Pixel prices: <a href="https://www.techadvisor.com/article/1969467/google-pixel-specs-comparisons.html">Tech Advisor</a>; Pixel 10: <a href="https://www.androidcentral.com/phones/google-pixel/google-pixel-10-release-date">Android Central</a></li>
        <li>OnePlus prices: <a href="https://www.androidauthority.com/oneplus-phones-prices-change-1102026/">Android Authority</a>; OnePlus 10 Pro to 13: <a href="https://www.phonearena.com/oneplus-13-release-date-price-features-news">PhoneArena</a></li>
        <li>Inflation: <a href="https://www.bls.gov/cpi/">U.S. Bureau of Labor Statistics, CPI-U</a> (annual averages as tabulated by <a href="https://ir.mit.edu/projects/cpi-u/">MIT Institutional Research</a>)</li>
        <li>Specs: manufacturer spec sheets and <a href="https://www.gsmarena.com">GSMArena</a></li>
      </ul>
    </div>
  </div>
  <footer class="credits">
    <p><b>By Zaid Ahmed</b> for Harvard’s CS171 (Visualization), fall 2026. Built with Svelte and D3. Claude (Anthropic) helped write the code and check sources; the story, design decisions and final checks are the author’s.</p>
    {#if REPO_URL}<p><a href={REPO_URL}>Code and data on GitHub</a></p>{/if}
  </footer>
</section>

<style>
  .mgrid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr)); gap: 18px; }
  .mgrid .card { display: grid; gap: 10px; align-content: start; font-size: 16px; color: var(--ink-2); }
  h3 { font-size: 19px; color: var(--ink); font-stretch: 104%; }
  ul { margin: 0; padding-left: 18px; display: grid; gap: 6px; }
  .credits { margin: 40px 0 64px; padding-top: 20px; border-top: 1px solid var(--rule); font-size: 15px; color: var(--muted); display: grid; gap: 6px; }
</style>
