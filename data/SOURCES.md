# Data sources

Dataset: one base-model flagship per brand per year, 2015–2025 (44 phones), for Apple, Samsung, Google and OnePlus.
Columns: brand, model, year, price_usd (U.S. starting price at launch), storage_gb, ram_gb, battery_mah, screen_in, camera_mp (main camera).

Launch prices
- iPhone: Apple launch announcements as compiled in ecoATM, "iPhone Price History: Launch Prices From 2007 to 2026".
- Galaxy S: Android Authority, "How the price of Samsung Galaxy S phones changed over the years"; Galaxy S24/S25 from launch coverage (Tom's Guide, Android Central).
- Pixel / Nexus 6P: Tech Advisor, "The history of the Google Pixel"; Pixel 10 from Android Central launch coverage.
- OnePlus: Android Authority, "OnePlus phone prices: how have they changed over the years"; OnePlus 10 Pro–13 from PhoneArena.

Consumer price index (used to state a launch price in 2025 dollars)
- U.S. Bureau of Labor Statistics, CPI-U all items, U.S. city average, annual averages (1982–84 = 100). 2025 is an eleven-month average (October 2025 unpublished).
- A launch price in 2025 dollars = launch price × (index for 2025) ÷ (index for the launch year). Example: iPhone 6s, $649 × 321.9 ÷ 237.0 = $881. The base year is 2025, the newest year in `cpi.csv`.

Specifications
- Manufacturer spec sheets (Apple, Samsung, Google, OnePlus) and GSMArena listings. The 2015 and 2025 phones were checked individually.

Corrections made after verification (Nov 2026): Galaxy S8 launch price $749 (was $724); 2025 CPI 321.9 (was 322.0).
