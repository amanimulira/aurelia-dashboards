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

The numbers are the corrected, internally consistent trailing-12-month figures
from the reference build (revenue £4.8M, reported MER 3.4× / incremental 2.8×,
Google Brand reported ROAS 14.6× → 6.3× incremental).

## Tech

Zero dependencies — plain HTML, CSS and vanilla JS. Charts are inline SVG
rendered from the data in `assets/app.js`; there is no build step. Deployed as
static files via GitHub Pages.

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
