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

**Interactive** — slice by date (trailing 12 months, last 90/30 days, all time)
and by metric, with hover tooltips on every chart. KPIs and charts recompute in
the browser from the exported marts. Reported/sales metrics respond to the date
filter; MMM/incremental metrics are period-level (the trailing-12-month model)
and are shown fixed, as they should be.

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
