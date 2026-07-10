"""
export_data.py
==============
Export compact, date-grain JSON from the Marketing Data Foundations DuckDB marts
for the interactive dashboards. Everything the front-end needs to slice by date
and metric, kept small enough to ship with a static site.

Run with the reference build's venv, e.g.:
  /Users/amani/Desktop/Marketing\\ Data\\ Foundations/.venv/bin/python tools/export_data.py
"""
import json, os
from decimal import Decimal
import duckdb

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), "data")
DB = os.environ.get(
    "AURELIA_DUCKDB",
    "/Users/amani/Desktop/Marketing Data Foundations/data/aurelia.duckdb",
)
M = "analytics_marts."

os.makedirs(OUT, exist_ok=True)
con = duckdb.connect(DB, read_only=True)


def rows(sql):
    cur = con.execute(sql)
    cols = [c[0] for c in cur.description]
    out = []
    for r in cur.fetchall():
        d = {}
        for c, v in zip(cols, r):
            if hasattr(v, "isoformat"):
                v = v.isoformat()[:10]
            elif isinstance(v, Decimal):
                v = round(float(v), 3)
            elif isinstance(v, float):
                v = round(v, 3)
            d[c] = v
        out.append(d)
    return out


def write(name, data):
    with open(os.path.join(OUT, f"{name}.json"), "w") as f:
        json.dump(data, f, separators=(",", ":"))
    print(f"  {name:16} {len(data) if isinstance(data, list) else 1:>6} rows")


print(f"Exporting dashboard JSON -> {OUT}")

# marketing side: date x channel (spend / reported revenue / orders / new custs)
write("daily", rows(f"""
    select date_day as date, channel, channel_label as label, is_paid, is_upper_funnel as upper,
           round(spend,2) as spend, round(reported_revenue,2) as rep_rev,
           orders, new_customers as new_cust
    from {M}mart_marketing_daily order by date_day, channel"""))

# sales side: date x region x category (short keys keep the file small).
# This is the grain that lets the UI slice revenue/margin by date, region and
# category simultaneously.
write("sales", rows(f"""
    select order_date as d, region as r, category as c,
           round(sum(net_revenue),1) as rev,
           round(sum(contribution_margin),1) as con,
           count(distinct order_id) as o
    from {M}mart_sales_detail group by 1,2,3 order by 1"""))

# dimension lists for the slicers
regions = [r[0] for r in con.execute(f"select distinct region from {M}dim_customer order by 1").fetchall()]
categories = [r[0] for r in con.execute(f"select distinct category from {M}dim_product order by 1").fetchall()]

# channel-grain MMM (period-level: not date-sliceable, by design)
write("channel", rows(f"""
    select cp.channel, cp.channel_label as label, cp.is_paid, cp.is_upper_funnel as upper,
           round(cp.mmm_incremental_revenue,2) as mmm_inc_rev,
           round(cp.incremental_roas,2) as inc_roas,
           round(mr.mmm_contribution_pct,4) as mmm_pct
    from {M}mart_channel_performance cp
    left join {M}mart_mmm_results mr using (channel)"""))

# cohort-grain LTV (customer grain -> cohort x acquisition channel x region)
write("cohort", rows(f"""
    select l.cohort_month as cohort, l.acquisition_channel as channel, c.region as region,
           count(*) as new_cust,
           round(avg(l.predicted_ltv),2) as pred_ltv,
           round(avg(l.predicted_contribution_ltv),2) as pred_contrib_ltv,
           round(avg(case when l.lifetime_orders>1 then 1.0 else 0 end),4) as repeat_rate,
           round(avg(l.revenue_90d),2) as rev90, round(avg(l.revenue_180d),2) as rev180,
           round(avg(l.revenue_365d),2) as rev365, round(avg(l.contribution_180d),2) as contrib180
    from {M}fct_customer_ltv l
    join {M}dim_customer c using (customer_id)
    group by 1,2,3 order by 1,2"""))

meta = con.execute(f"select min(order_date), max(order_date) from {M}mart_sales_detail").fetchone()
write("meta", {"min_date": meta[0].isoformat()[:10], "max_date": meta[1].isoformat()[:10],
               "regions": regions, "categories": categories})

con.close()
print("Done.")
