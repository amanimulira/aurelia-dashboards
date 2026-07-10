/* Aurelia — Marketing Data Foundations dashboards
   Dependency-free. Renders sidebar, KPI cards and SVG charts from the data
   below, keyed off <body data-page>. Numbers are the corrected, internally
   consistent trailing-12-month figures from the reference build. */

/* ------------------------------- icons ------------------------------- */
const I = {
  home:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
  bars:'<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M20 20H2"/>',
  pie:'<path d="M12 3a9 9 0 1 0 9 9h-9V3Z"/>',
  users:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="M16 5.2A3.2 3.2 0 0 1 16 14"/>',
  db:'<ellipse cx="12" cy="5.5" rx="7" ry="2.8"/><path d="M5 5.5v13c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-13"/>',
  cog:'<circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/>',
  bag:'<path d="M6 8h12l-1 12H7L6 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  cart:'<circle cx="9" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/><path d="M3 4h2l2.2 11h11l1.8-8H6"/>',
  pound:'<path d="M7 20h10"/><path d="M9 20c2-1 2-3 2-5V9a4 4 0 0 1 7-2.6"/><path d="M7 13h6"/>',
  pct:'<circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/><path d="M18 6 6 18"/>',
  trend:'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  cal:'<rect x="3" y="4.5" width="18" height="16" rx="2.5"/><path d="M3 9h18M8 3v3M16 3v3"/>',
  filter:'<path d="M3 5h18l-7 8v5l-4 2v-7L3 5Z"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  chart2:'<path d="M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-8"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  more:'<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  up:'<path d="M12 19V5M5 12l7-7 7 7"/>',
  down:'<path d="M12 5v14M5 12l7 7 7-7"/>',
};
const svg = (p, w=22) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w/12}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;

/* ------------------------------- data -------------------------------- */
const C = { grey:'#5b6676', cyan:'#26c6da', green:'#3fb950', blue:'#3b82f6', orange:'#f5a623', teal:'#2dd4bf' };

const PAGES = {
  profitability: {
    nav: 'bars', href: 'index.html',
    title: 'Profitability &amp; Measurement',
    subtitle: 'From last-click, revenue-based reporting to MMM-calibrated, profit-based measurement',
    topRight: `<div class="control"><div><div class="lbl">Attribution Model</div><div>Last-click vs MMM</div></div>${svg(I.pie,15)}</div><div class="brandmark">${logoGlyph()}</div>`,
    kpis: [
      { ico:'pound',  col:'#2dd4bf', label:'T12M Revenue',        value:'£4.80M', delta:'12.6%', dir:'up', vs:'vs prior 12 months' },
      { ico:'pct',    col:'#26c6da', label:'Contribution Margin', value:'34%',    delta:'3pp',   dir:'up', vs:'vs prior 12 months' },
      { ico:'trend',  col:'#3b82f6', label:'Revenue MER',         value:'3.4×',   delta:'0.3×',  dir:'up', vs:'reported (last-click)' },
      { ico:'trend',  col:'#3fb950', label:'Incremental MER',     value:'2.8×',   delta:'0.4×',  dir:'up', vs:'MMM-calibrated' },
      { ico:'users',  col:'#a855f7', label:'Blended CAC',         value:'£41',    delta:'£4',    dir:'down', vs:'per new customer' },
    ],
    panels: [
      { kind:'hbar', title:'Where credit really comes from', sub:'Channel share of revenue: last-click vs MMM',
        select:'Share (%)', unit:'%', ticks:[0,10,20,30],
        colorA:C.grey, colorB:C.cyan, labelA:'Last-click', labelB:'MMM',
        rows:[
          {label:'Email (Klaviyo)', a:27, b:14},
          {label:'Google Brand',    a:24, b:12},
          {label:'Google Non-Brand',a:18, b:19},
          {label:'Meta Retargeting',a:16, b:11},
          {label:'Meta Prospecting',a:8,  b:22},
          {label:'TikTok',          a:4,  b:13},
          {label:'YouTube',         a:2,  b:9 },
        ] },
      { kind:'hbar', title:'Reported vs incremental ROAS', sub:'Last-click flatters harvesting, hides the upper funnel',
        select:'ROAS (×)', unit:'×', ticks:[0,5,10,15], dec:1,
        colorA:C.cyan, colorB:C.green, labelA:'Reported ROAS', labelB:'Incremental ROAS',
        rows:[
          {label:'Google Brand',    a:14.6, b:6.3},
          {label:'Google Non-Brand',a:2.4,  b:2.1},
          {label:'Meta Prospecting',a:1.1,  b:2.4},
          {label:'Meta Retargeting',a:2.7,  b:1.5},
          {label:'TikTok',          a:0.9,  b:2.7},
          {label:'YouTube',         a:0.9,  b:3.8},
        ] },
    ],
    note: `Read: last-click over-credits email &amp; Google Brand and buries the upper funnel — the MMM re-allocates credit to Meta prospecting, TikTok and YouTube.`,
  },

  clv: {
    nav: 'users', href: 'customer-lifetime-value.html',
    title: 'Customer Lifetime Value',
    subtitle: 'Acquisition economics: predicted LTV, payback and the LTV:CAC ratio by channel',
    topRight: `<div class="control">${svg(I.cal,15)}<span>Trailing 12 months</span><span class="chev">▾</span></div><div class="control">${svg(I.filter,15)}<span>Filter</span></div>`,
    kpis: [
      { ico:'trend', col:'#3fb950', label:'Predicted LTV',     value:'£172',   delta:'8.4%', dir:'up', vs:'illustrative, per customer' },
      { ico:'pie',   col:'#3b82f6', label:'LTV : CAC',         value:'4.2×',   delta:'0.6×', dir:'up', vs:'lifetime basis' },
      { ico:'clock', col:'#a855f7', label:'CAC Payback',       value:'5.2 mo', delta:'0.3 mo', dir:'down', vs:'contribution basis' },
      { ico:'users', col:'#f5a623', label:'Repeat Rate',       value:'55%',    delta:'3pp',  dir:'up', vs:'2+ orders' },
      { ico:'pound', col:'#2dd4bf', label:'Contribution LTV',  value:'£58',    delta:'£4',   dir:'up', vs:'margin basis' },
    ],
    panels: [
      { kind:'vbar', title:'Realised value by cohort age', sub:'Average revenue per acquired customer (mature cohorts)',
        select:'Value (£)', color:C.green, prefix:'£', ticks:[0,50,100,150,200], max:200,
        rows:[ {label:'Avg. Revenue 90D', value:114}, {label:'Avg. Revenue 180D', value:132}, {label:'Avg. Revenue 365D', value:143} ],
        legend:'Realised Value (£)' },
      { kind:'vbar', title:'Blended CAC by acquisition channel', sub:'Last-click acquisition: harvesting looks cheap, prospecting dear',
        select:'Blended CAC (£)', color:C.orange, prefix:'£', ticks:[0,50,100,150,200], max:200,
        rows:[ {label:'YouTube', value:160}, {label:'TikTok', value:150}, {label:'Meta Prosp.', value:120}, {label:'Google NB', value:57}, {label:'Meta Retgt.', value:51}, {label:'Google Brand', value:9} ],
        legend:'Blended CAC (£)' },
    ],
    note: `Predicted LTV is an illustrative cohort-blended projection, not a trained model (12-month realised LTV:CAC is bounded by MER; lifetime LTV projects the repeat tail).`,
  },

  commerce: {
    nav: 'bag', href: 'total-commerce.html',
    title: 'Total Commerce (DTC + Marketplaces)',
    subtitle: 'DTC + marketplaces — the blended view of demand across owned and third-party channels',
    topRight: `<div class="control">${svg(I.cal,15)}<span>Trailing 12 months</span><span class="chev">▾</span></div><div class="brandmark">${logoGlyph()}</div>`,
    kpis: [
      { ico:'cart',  col:'#3b82f6', label:'DTC Revenue',        value:'£4.8M', delta:'14.2%', dir:'up', vs:'Shopify (live)' },
      { ico:'bag',   col:'#f5a623', label:'Amazon Revenue',     value:'£1.6M', delta:'9.7%',  dir:'up', vs:'representative' },
      { ico:'chart2',col:'#2dd4bf', label:'TikTok Shop Revenue',value:'£0.6M', delta:'18.1%', dir:'up', vs:'representative' },
      { ico:'pound', col:'#a855f7', label:'Total Commerce',     value:'£7.0M', delta:'13.0%', dir:'up', vs:'all channels' },
      { ico:'pie',   col:'#2dd4bf', label:'DTC Share',          value:'68%',   delta:'3pp',   dir:'up', vs:'of total commerce' },
    ],
    panels: [
      { kind:'vbar', title:'Revenue by commerce channel', sub:'Blended demand across owned DTC and marketplace surfaces', wide:true,
        select:'Revenue (£)', color:C.blue, prefix:'£', suffix:'M', ticks:[0,1,2,3,4,5,6], max:6,
        rows:[ {label:'DTC (Shopify)', value:4.8}, {label:'Amazon', value:1.6}, {label:'TikTok Shop', value:0.6} ] },
    ],
    stretch: `STRETCH MODULE · DTC is live from the marts; Amazon &amp; TikTok Shop are representative (marketplace ingestion scaffolded, not built).`,
  },
};

function logoGlyph(){ return `<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M4 18 9 7l3 6 3-6 5 11" stroke="#fff" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/></svg>`; }

/* ------------------------------ charts ------------------------------- */
function hbarChart(p){
  const W=640, leftPad=134, rightPad=48, top=34, rowH=56, barH=13, gap=4;
  const plotW=W-leftPad-rightPad, max=p.ticks[p.ticks.length-1];
  const H=top+p.rows.length*rowH+6;
  const x=v=>leftPad+plotW*(v/max);
  let s=`<svg viewBox="0 0 ${W} ${H}" role="img">`;
  // gridlines + top ticks
  p.ticks.forEach(t=>{ s+=`<line class="grid-line" x1="${x(t)}" y1="${top}" x2="${x(t)}" y2="${H-6}"/>`;
    s+=`<text class="axis-txt" x="${x(t)}" y="${top-8}" text-anchor="middle">${p.unit==='%'?t+'%':t}</text>`; });
  p.rows.forEach((r,i)=>{
    const yc=top+i*rowH+12;
    s+=`<text class="cat-txt" x="0" y="${yc+barH+2}">${r.label}</text>`;
    const wa=Math.max(plotW*(r.a/max),1), wb=Math.max(plotW*(r.b/max),1);
    const fmt=v=>(p.dec?v.toFixed(1):Math.round(v))+(p.unit==='%'?'%':(p.unit==='×'?'×':''));
    s+=`<rect class="bar" x="${leftPad}" y="${yc}" width="${wa}" height="${barH}" rx="3" fill="${p.colorA}"><title>${r.label} — ${p.labelA}: ${fmt(r.a)}</title></rect>`;
    s+=`<text class="val-txt" x="${leftPad+wa+7}" y="${yc+barH-2}">${fmt(r.a)}</text>`;
    s+=`<rect class="bar" x="${leftPad}" y="${yc+barH+gap}" width="${wb}" height="${barH}" rx="3" fill="${p.colorB}"><title>${r.label} — ${p.labelB}: ${fmt(r.b)}</title></rect>`;
    s+=`<text class="val-txt" x="${leftPad+wb+7}" y="${yc+2*barH+gap-2}">${fmt(r.b)}</text>`;
  });
  s+=`</svg>`;
  const leg=`<div class="legend"><span><i style="background:${p.colorA}"></i>${p.labelA}</span><span><i style="background:${p.colorB}"></i>${p.labelB}</span></div>`;
  return s+leg;
}

function vbarChart(p){
  const W=p.wide?820:520, H=300, leftPad=46, bottomPad=46, top=18;
  const plotH=H-top-bottomPad, max=p.max;
  const n=p.rows.length, gap=p.wide?60:34, bw=(W-leftPad-16-gap*(n-1))/n;
  const y=v=>top+plotH*(1-v/max);
  let s=`<svg viewBox="0 0 ${W} ${H}" role="img">`;
  p.ticks.forEach(t=>{ s+=`<line class="grid-line" x1="${leftPad}" y1="${y(t)}" x2="${W-8}" y2="${y(t)}"/>`;
    s+=`<text class="axis-txt" x="${leftPad-8}" y="${y(t)+4}" text-anchor="end">${t}</text>`; });
  p.rows.forEach((r,i)=>{
    const bx=leftPad+14+i*(bw+gap), bh=plotH*(r.value/max), by=top+plotH-bh;
    s+=`<rect class="bar" x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="5" fill="${p.color}"><title>${r.label}: ${p.prefix||''}${r.value}${p.suffix||''}</title></rect>`;
    s+=`<text class="val-txt" x="${bx+bw/2}" y="${by-9}" text-anchor="middle">${p.prefix||''}${r.value}${p.suffix||''}</text>`;
    s+=`<text class="cat-txt" x="${bx+bw/2}" y="${H-16}" text-anchor="middle">${r.label}</text>`;
  });
  s+=`</svg>`;
  const leg=p.legend?`<div class="legend"><span><i style="background:${p.color}"></i>${p.legend}</span></div>`:'';
  return s+leg;
}

/* ------------------------------ render ------------------------------- */
function sidebar(active){
  const items=[['bars','Profitability','index.html'],['users','Customer LTV','customer-lifetime-value.html'],['bag','Total Commerce','total-commerce.html']];
  let nav=`<div class="logo">${logoGlyph()}</div>`;
  nav+=`<a class="nav-icon" title="Home"><span class="tip">Home</span>${svg(I.home,18)}</a>`;
  items.forEach(([ico,lbl,href])=>{ nav+=`<a class="nav-icon ${active===ico?'active':''}" href="${href}"><span class="tip">${lbl}</span>${svg(I[ico],18)}</a>`; });
  nav+=`<a class="nav-icon" title="Data"><span class="tip">Data</span>${svg(I.db,18)}</a>`;
  nav+=`<div class="nav-spacer"></div>`;
  nav+=`<a class="nav-icon"><span class="tip">Settings</span>${svg(I.cog,18)}</a>`;
  nav+=`<div class="avatar">AM</div>`;
  return `<div class="sidebar">${nav}</div>`;
}
function kpiRow(kpis){
  return `<div class="kpi-row">`+kpis.map(k=>{
    const arrow=k.dir==='down'?I.down:I.up;
    return `<div class="kpi">
      <div class="kpi-head">
        <div class="kpi-ico" style="background:${k.col}22;color:${k.col}">${svg(I[k.ico],19)}</div>
        <div class="kpi-label">${k.label}</div>
      </div>
      <div class="kpi-value">${k.value}</div>
      <div class="kpi-foot"><span class="delta ${k.dir}">${svg(arrow,11)}${k.delta}</span><span class="vs">${k.vs}</span></div>
    </div>`;
  }).join('')+`</div>`;
}
function panel(p){
  const body = p.kind==='hbar'?hbarChart(p):vbarChart(p);
  const sel = p.select?`<span class="mini-select">${p.select} ▾</span>`:'';
  return `<div class="panel">
    <div class="panel-head"><div><h2>${p.title} ${svg(I.info,15).replace('<svg','<svg class="info-dot"')}</h2><p class="p-sub">${p.sub}</p></div>${sel}</div>
    <div class="chart">${body}</div>
  </div>`;
}

function render(){
  const page = document.body.dataset.page;
  const d = PAGES[page];
  let panels;
  if(d.panels.length>1) panels=`<div class="grid-2">${d.panels.map(panel).join('')}</div>`;
  else panels=`<div style="margin-bottom:18px">${panel(d.panels[0])}</div>`;
  const noteHtml = d.stretch
    ? `<div class="note">${svg(I.info,17)}<span><span class="stretch">${d.stretch.split('·')[0]}·</span>${d.stretch.split('·').slice(1).join('·')}</span></div>`
    : (d.note?`<div class="note">${svg(I.info,17)}<span>${d.note}</span></div>`:'');
  document.getElementById('app').innerHTML = `
    ${sidebar(d.nav)}
    <div class="main">
      <div class="topbar">
        <div><h1>${d.title}</h1><p class="subtitle">${d.subtitle}</p></div>
        <div class="top-right">${d.topRight}</div>
      </div>
      ${kpiRow(d.kpis)}
      ${panels}
      ${noteHtml}
    </div>`;
}
document.addEventListener('DOMContentLoaded', render);
