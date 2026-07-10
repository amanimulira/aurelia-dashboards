# Aurelia — Marketing Data Foundations dashboards

Live, interactive HTML dashboards for the **[Marketing Data Foundations](https://github.com/amanimulira/marketing-data-foundations)**
reference build — a D2C marketing analytics stack that moves from last-click,
revenue-based reporting to MMM-calibrated, profit-based measurement.

**→ Live:** https://amanimulira.github.io/aurelia-dashboards/

## Dashboards

| Page | Shows |
|---|---|
| [Profitability &amp; Measurement](index.html) | Last-click vs MMM channel credit, reported vs incremental ROAS, T12M revenue, margin, MER, CAC |
| [Customer Lifetime Value](customer-lifetime-value.html) | Predicted LTV, LTV:CAC, payback, repeat rate, cohort-age value, blended CAC by channel |
| [Total Commerce](total-commerce.html) | DTC + marketplace demand (Amazon, TikTok Shop) |

**Interactive & themeable** — light / dark mode, and live slicing by:

- **Date** — quick ranges (T12M / 90d / 30d / all) plus any **year** or **month**
- **Region** and **Category** (10 UK regions, 6 product categories)
- **Metric** toggles per chart, with hover tooltips throughout

KPIs and charts recompute in the browser from the exported marts. Sales metrics
(revenue, margin, LTV, commerce) respond to region/category; **media & MMM
metrics are channel/period-level** and are marked **"Network"** where a
region/category filter can't honestly apply to them — because ad platforms don't
report spend by your customers' region or by SKU. That honesty is the point.

## Tech

Zero runtime dependencies — plain HTML, CSS and vanilla JS. The dashboards load
the marts as JSON from `data/*.json` and aggregate/slice client-side; charts are
inline SVG. No build step. Deployed as static files via GitHub Pages.

Refresh the data from the DuckDB warehouse:

```bash
python tools/export_data.py     # → data/{daily,sales,channel,cohort,meta}.json
```

(A production version would swap the JSON for DuckDB-WASM or a live warehouse
connection behind the same UI.)

## Run locally

Any static server works, e.g.:

```bash
node serve.cjs        # → http://localhost:8080
# or: python3 -m http.server 8080
```

## Notes

- Marketplace figures on Total Commerce (Amazon, TikTok Shop) are representative
  placeholders, flagged on the page — DTC is the live figure.
- Predicted LTV is an illustrative cohort-blended projection, not a trained model.
