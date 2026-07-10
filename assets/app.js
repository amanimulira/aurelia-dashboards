/* Aurelia — Marketing Data Foundations dashboards (interactive)
   Loads the exported marts (data/*.json), slices by date + metric in the
   browser, and renders KPI cards + SVG charts with tooltips. MMM/incremental
   figures are period-level (trailing-12-month model) and are shown fixed. */

/* ------------------------------- icons ------------------------------- */
const I = {
  home:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
  bars:'<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M20 20H2"/>',
  users:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="M16 5.2A3.2 3.2 0 0 1 16 14"/>',
  db:'<ellipse cx="12" cy="5.5" rx="7" ry="2.8"/><path d="M5 5.5v13c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-13"/>',
  cog:'<circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/>',
  bag:'<path d="M6 8h12l-1 12H7L6 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  cart:'<circle cx="9" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/><path d="M3 4h2l2.2 11h11l1.8-8H6"/>',
  pound:'<path d="M7 20h10"/><path d="M9 20c2-1 2-3 2-5V9a4 4 0 0 1 7-2.6"/><path d="M7 13h6"/>',
  pct:'<circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/><path d="M18 6 6 18"/>',
  trend:'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  pie:'<path d="M12 3a9 9 0 1 0 9 9h-9V3Z"/>',
  cal:'<rect x="3" y="4.5" width="18" height="16" rx="2.5"/><path d="M3 9h18M8 3v3M16 3v3"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  chart2:'<path d="M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-8"/>',
  up:'<path d="M12 19V5M5 12l7-7 7 7"/>', down:'<path d="M12 5v14M5 12l7 7 7-7"/>',
};
const svg = (p,w=22)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w/12}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const logoGlyph = ()=>`<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M4 18 9 7l3 6 3-6 5 11" stroke="#fff" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
const C = { grey:'#5b6676', cyan:'#26c6da', green:'#3fb950', blue:'#3b82f6', orange:'#f5a623', teal:'#2dd4bf', purple:'#a855f7' };

/* ------------------------------- state ------------------------------- */
const PRESETS = { t12m:{label:'Trailing 12 months',days:365}, d90:{label:'Last 90 days',days:90}, d30:{label:'Last 30 days',days:30}, all:{label:'All time',days:null} };
const state = { range:'t12m', contribMetric:'share', cacMetric:'cac' };
const DB = {};
let MMM_INC_TOTAL=0, T12M_SPEND=0;

/* ------------------------------ helpers ------------------------------ */
const addDays=(iso,n)=>{ const d=new Date(iso+'T00:00:00Z'); d.setUTCDate(d.getUTCDate()+n); return d.toISOString().slice(0,10); };
function rangeFor(key){ const e=DB.meta.max_date, p=PRESETS[key]; if(!p.days) return {s:DB.meta.min_date,e}; return {s:addDays(e,-(p.days-1)),e}; }
function priorFor(key){ const p=PRESETS[key]; if(!p.days) return null; const r=rangeFor(key); return {s:addDays(r.s,-p.days),e:addDays(r.s,-1)}; }
const inR=(d,r)=>d.date>=r.s&&d.date<=r.e;
const sum=(a,f)=>a.reduce((t,x)=>t+(f(x)||0),0);
const money=v=>{ v=v||0; const a=Math.abs(v); if(a>=1e6) return '£'+(v/1e6).toFixed(2)+'M'; if(a>=1e4) return '£'+(v/1e3).toFixed(0)+'k'; return '£'+Math.round(v).toLocaleString(); };
const moneyM=v=>'£'+(v/1e6).toFixed(1)+'M';
const pct0=v=>Math.round(v*100)+'%';
const x1=v=>v.toFixed(1)+'×';
const enc=o=>encodeURIComponent(JSON.stringify(o));
function niceCeil(v,unit){ if(unit==='%') return Math.ceil(v*1000)/1000<=0?0.1:Math.ceil(v*100/10)*10/100||0.1; if(v<=0) return 1; const p=Math.pow(10,Math.floor(Math.log10(v))),n=v/p,m=n<=1?1:n<=2?2:n<=5?5:10; return m*p; }

function delta(cur, prior, kind, goodDown){
  if(prior==null||prior===0||!isFinite(prior)) return null;
  let raw, txt;
  if(kind==='pct'){ raw=(cur-prior)/Math.abs(prior); txt=(raw>=0?'+':'')+(raw*100).toFixed(1)+'%'; }
  else if(kind==='pp'){ raw=cur-prior; txt=(raw>=0?'+':'')+Math.round(raw*100)+'pp'; }
  else if(kind==='x'){ raw=cur-prior; txt=(raw>=0?'+':'')+raw.toFixed(1)+'×'; }
  else { raw=cur-prior; txt=(raw>=0?'+':'-')+'£'+Math.abs(Math.round(raw)); }
  const good = goodDown ? raw<0 : raw>0;
  return { txt, up: raw>=0, good };
}

/* ---------------------------- computations --------------------------- */
function channelOrder(map, keys){ return keys.slice().sort((a,b)=>(map[b]||0)-(map[a]||0)); }

function computeProfitability(){
  const r=rangeFor(state.range), rp=priorFor(state.range);
  const sales=DB.sales.filter(x=>inR(x,r)), daily=DB.daily.filter(x=>inR(x,r));
  const rev=sum(sales,x=>x.net_rev), contrib=sum(sales,x=>x.contribution);
  const spend=sum(daily,x=>x.spend), newc=sum(daily,x=>x.new_cust);
  const margin=rev?contrib/rev:0, mer=spend?rev/spend:0, cac=newc?spend/newc:0;
  // prior window — flow metrics (revenue) compared on a per-day rate so a
  // partial prior window (data spans only ~18 months) doesn't distort the delta.
  const days=Math.max(sales.length,1);
  let pRevRate=null,pMargin=null,pMer=null,pCac=null;
  if(rp){ const ps=DB.sales.filter(x=>inR(x,rp)), pd=DB.daily.filter(x=>inR(x,rp)), pdays=Math.max(ps.length,1);
    if(ps.length){ pRevRate=sum(ps,x=>x.net_rev)/pdays; const pc=sum(ps,x=>x.contribution), psp=sum(pd,x=>x.spend), pn=sum(pd,x=>x.new_cust);
      pMargin=pc/(sum(ps,x=>x.net_rev)||1); pMer=psp?sum(ps,x=>x.net_rev)/psp:0; pCac=pn?psp/pn:0; } }
  const incMer=T12M_SPEND?MMM_INC_TOTAL/T12M_SPEND:0;

  // per-channel reported revenue + spend (date-filtered)
  const byCh={}; daily.forEach(d=>{ (byCh[d.channel]=byCh[d.channel]||{label:d.label,rep:0,spend:0,paid:d.is_paid})[0]; byCh[d.channel].rep+=d.rep_rev; byCh[d.channel].spend+=d.spend; });
  const repTotal=Object.values(byCh).reduce((t,c)=>t+c.rep,0)||1;
  const mmm={}; DB.channel.forEach(c=>mmm[c.channel]=c);

  // chart 1: last-click vs MMM (share or revenue)
  const share=state.contribMetric==='share';
  const c1keys=channelOrder(Object.fromEntries(Object.entries(byCh).map(([k,v])=>[k,v.rep])), Object.keys(byCh));
  const chart1={ share, rows:c1keys.map(k=>{
    const lc = share ? (byCh[k].rep/repTotal) : byCh[k].rep;
    const mm = share ? (mmm[k]?mmm[k].mmm_pct:0) : (mmm[k]?mmm[k].mmm_inc_rev:0);
    return { label:byCh[k].label, a:lc, b:mm };
  })};
  // chart 2: reported vs incremental ROAS (paid only)
  const c2keys=Object.keys(byCh).filter(k=>byCh[k].paid);
  const roa={}; c2keys.forEach(k=>roa[k]=byCh[k].spend?byCh[k].rep/byCh[k].spend:0);
  const c2ord=channelOrder(Object.fromEntries(c2keys.map(k=>[k,byCh[k].spend])),c2keys);
  const chart2={ rows:c2ord.map(k=>({ label:byCh[k].label, a:roa[k], b:mmm[k]?mmm[k].inc_roas:0 })) };

  return {
    kpis:[
      {ico:'pound',col:C.teal,label:'Revenue',value:money(rev),d:delta(rev/days,pRevRate,'pct'),vs:'vs prior period'},
      {ico:'pct',col:C.cyan,label:'Contribution Margin',value:pct0(margin),d:delta(margin,pMargin,'pp'),vs:'after COGS, fees, returns'},
      {ico:'trend',col:C.blue,label:'Revenue MER',value:x1(mer),d:delta(mer,pMer,'x'),vs:'reported (last-click)'},
      {ico:'trend',col:C.green,label:'Incremental MER',value:x1(incMer),fixed:'MMM · T12M',vs:'MMM-calibrated'},
      {ico:'users',col:C.purple,label:'Blended CAC',value:money(cac),d:delta(cac,pCac,'money',true),vs:'per new customer'},
    ],
    chart1, chart2,
  };
}

function computeCLV(){
  const r=rangeFor(state.range);
  const co=DB.cohort.filter(x=>x.cohort>=r.s&&x.cohort<=r.e);
  const daily=DB.daily.filter(x=>inR(x,r));
  const W=sum(co,x=>x.new_cust)||1;
  const wavg=f=>sum(co,x=>x.new_cust*f(x))/W;
  const predLtv=wavg(x=>x.pred_ltv), contribLtv=wavg(x=>x.pred_contrib_ltv), repeat=wavg(x=>x.repeat_rate), contrib180=wavg(x=>x.contrib180);
  const spend=sum(daily,x=>x.spend), newc=sum(daily,x=>x.new_cust), cac=newc?spend/newc:0;
  const ltvCac=cac?predLtv/cac:0, payback=contrib180?cac/(contrib180/6):0;
  // mature cohorts for the realised-value curve
  const matCut=addDays(DB.meta.max_date,-365);
  const mat=co.filter(x=>x.cohort<=matCut); const MW=sum(mat,x=>x.new_cust)||1;
  const mavg=f=>sum(mat,x=>x.new_cust*f(x))/MW;
  const curve=[{label:'Avg. Revenue 90D',value:Math.round(mavg(x=>x.rev90))},{label:'Avg. Revenue 180D',value:Math.round(mavg(x=>x.rev180))},{label:'Avg. Revenue 365D',value:Math.round(mavg(x=>x.rev365))}];
  // CAC / spend / new customers by channel
  const byCh={}; daily.forEach(d=>{ if(!d.is_paid)return; (byCh[d.channel]=byCh[d.channel]||{label:d.label,spend:0,newc:0}); byCh[d.channel].spend+=d.spend; byCh[d.channel].newc+=d.new_cust; });
  const metric=state.cacMetric;
  const valOf=c=> metric==='cac'?(c.newc?c.spend/c.newc:0): metric==='spend'?c.spend : c.newc;
  const keys=Object.keys(byCh).sort((a,b)=>valOf(byCh[b])-valOf(byCh[a]));
  const cacRows=keys.map(k=>({label:byCh[k].label.replace(' Prospecting',' Prosp.').replace(' Retargeting',' Retgt.').replace('Google Non-Brand','Google NB'),value:Math.round(valOf(byCh[k]))}));
  return {
    kpis:[
      {ico:'trend',col:C.green,label:'Predicted LTV',value:money(predLtv),fixed:'illustrative',vs:'per customer'},
      {ico:'pie',col:C.blue,label:'LTV : CAC',value:x1(ltvCac),vs:'lifetime basis'},
      {ico:'clock',col:C.purple,label:'CAC Payback',value:payback.toFixed(1)+' mo',vs:'contribution basis'},
      {ico:'users',col:C.orange,label:'Repeat Rate',value:pct0(repeat),vs:'2+ orders'},
      {ico:'pound',col:C.teal,label:'Contribution LTV',value:money(contribLtv),vs:'margin basis'},
    ],
    curve, cacRows, cacMetric:metric,
  };
}

function computeCommerce(){
  const r=rangeFor(state.range), rp=priorFor(state.range);
  const sF=DB.sales.filter(x=>inR(x,r)), dtc=sum(sF,x=>x.net_rev), days=Math.max(sF.length,1);
  let pRate=null; if(rp){ const ps=DB.sales.filter(x=>inR(x,rp)); if(ps.length) pRate=sum(ps,x=>x.net_rev)/Math.max(ps.length,1); }
  const rate=dtc/days;
  const amazon=dtc*0.34, tiktok=dtc*0.12, total=dtc+amazon+tiktok;
  return {
    kpis:[
      {ico:'cart',col:C.blue,label:'DTC Revenue',value:moneyM(dtc),d:delta(rate,pRate,'pct'),vs:'Shopify (live)'},
      {ico:'bag',col:C.orange,label:'Amazon Revenue',value:moneyM(amazon),fixed:'representative',vs:'marketplace'},
      {ico:'chart2',col:C.teal,label:'TikTok Shop Revenue',value:moneyM(tiktok),fixed:'representative',vs:'marketplace'},
      {ico:'pound',col:C.purple,label:'Total Commerce',value:moneyM(total),d:delta(rate,pRate,'pct'),vs:'all channels'},
      {ico:'pie',col:C.teal,label:'DTC Share',value:'68%',vs:'of total commerce'},
    ],
    bars:[{label:'DTC (Shopify)',value:dtc},{label:'Amazon',value:amazon},{label:'TikTok Shop',value:tiktok}], barMax:Math.max(dtc,1),
  };
}

/* ------------------------------ charts ------------------------------- */
function hbarChart(rows,{colorA,colorB,labelA,labelB,unit,dec}){
  const W=640,leftPad=134,rightPad=54,top=34,rowH=56,barH=13,gap=4;
  const maxV=Math.max(...rows.map(r=>Math.max(r.a,r.b)),unit==='%'?0.01:1);
  const tickCount=4, niceMax=niceCeil(maxV,unit);
  const ticks=Array.from({length:tickCount},(_,i)=>niceMax*i/(tickCount-1));
  const H=top+rows.length*rowH+6, plotW=W-leftPad-rightPad, x=v=>leftPad+plotW*(v/niceMax);
  const fmt=v=> unit==='%'?Math.round(v*100)+'%' : unit==='×'?v.toFixed(1)+'×' : unit==='£'?money(v) : Math.round(v);
  const axf=t=> unit==='%'?Math.round(t*100)+'%' : unit==='£'?money(t) : (dec?t.toFixed(1):Math.round(t));
  let s=`<svg viewBox="0 0 ${W} ${H}" role="img">`;
  ticks.forEach(t=>{ s+=`<line class="grid-line" x1="${x(t)}" y1="${top}" x2="${x(t)}" y2="${H-6}"/><text class="axis-txt" x="${x(t)}" y="${top-8}" text-anchor="middle">${axf(t)}</text>`; });
  rows.forEach((r,i)=>{
    const yc=top+i*rowH+12;
    const tip=enc({title:r.label,rows:[{label:labelA,val:fmt(r.a),color:colorA},{label:labelB,val:fmt(r.b),color:colorB}]});
    s+=`<rect class="row-hit" x="0" y="${top+i*rowH+2}" width="${W}" height="${rowH}" fill="transparent" data-tip="${tip}"/>`;
    s+=`<text class="cat-txt" x="0" y="${yc+barH+2}" pointer-events="none">${r.label}</text>`;
    const wa=Math.max(plotW*(r.a/niceMax),1),wb=Math.max(plotW*(r.b/niceMax),1);
    s+=`<rect x="${leftPad}" y="${yc}" width="${wa}" height="${barH}" rx="3" fill="${colorA}" pointer-events="none"/>`;
    s+=`<text class="val-txt" x="${leftPad+wa+7}" y="${yc+barH-2}" pointer-events="none">${fmt(r.a)}</text>`;
    s+=`<rect x="${leftPad}" y="${yc+barH+gap}" width="${wb}" height="${barH}" rx="3" fill="${colorB}" pointer-events="none"/>`;
    s+=`<text class="val-txt" x="${leftPad+wb+7}" y="${yc+2*barH+gap-2}" pointer-events="none">${fmt(r.b)}</text>`;
  });
  s+=`</svg>`;
  return s+`<div class="legend"><span><i style="background:${colorA}"></i>${labelA}</span><span><i style="background:${colorB}"></i>${labelB}</span></div>`;
}

function vbarChart(rows,{color,prefix,suffix,legend,wide}){
  const W=wide?820:520,H=300,leftPad=46,bottomPad=46,top=18;
  const maxV=Math.max(...rows.map(r=>r.value),1), niceMax=(()=>{ const p=Math.pow(10,Math.floor(Math.log10(maxV))); return Math.ceil(maxV/p)*p; })();
  const plotH=H-top-bottomPad, n=rows.length, gap=wide?60:34, bw=(W-leftPad-16-gap*(n-1))/n, y=v=>top+plotH*(1-v/niceMax);
  const ticks=Array.from({length:5},(_,i)=>niceMax*i/4);
  const fmt=v=>(prefix||'')+(v%1?v.toFixed(1):v)+(suffix||'');
  let s=`<svg viewBox="0 0 ${W} ${H}" role="img">`;
  ticks.forEach(t=>{ s+=`<line class="grid-line" x1="${leftPad}" y1="${y(t)}" x2="${W-8}" y2="${y(t)}"/><text class="axis-txt" x="${leftPad-8}" y="${y(t)+4}" text-anchor="end">${t%1?t.toFixed(1):t}</text>`; });
  rows.forEach((r,i)=>{
    const bx=leftPad+14+i*(bw+gap),bh=Math.max(plotH*(r.value/niceMax),1),by=top+plotH-bh;
    const tip=enc({title:r.label,rows:[{label:legend||'Value',val:fmt(r.value),color}]});
    s+=`<rect class="bar" x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="5" fill="${color}" data-tip="${tip}"/>`;
    s+=`<text class="val-txt" x="${bx+bw/2}" y="${by-9}" text-anchor="middle" pointer-events="none">${fmt(r.value)}</text>`;
    s+=`<text class="cat-txt" x="${bx+bw/2}" y="${H-16}" text-anchor="middle" pointer-events="none">${r.label}</text>`;
  });
  s+=`</svg>`;
  return s+(legend?`<div class="legend"><span><i style="background:${color}"></i>${legend}</span></div>`:'');
}

/* ------------------------------ controls ----------------------------- */
function dateControl(){
  const items=Object.entries(PRESETS).map(([k,p])=>`<div class="menu-item ${state.range===k?'on':''}" data-act="range" data-val="${k}">${p.label}</div>`).join('');
  return `<div class="menu-wrap"><div class="control click" data-menu="range">${svg(I.cal,15)}<span>${PRESETS[state.range].label}</span><span class="chev">▾</span></div><div class="menu hidden" data-for="range">${items}</div></div>`;
}
function miniSelect(id,label,opts){
  const items=opts.map(o=>`<div class="menu-item ${state[id]===o.v?'on':''}" data-act="metric" data-key="${id}" data-val="${o.v}">${o.t}</div>`).join('');
  return `<div class="menu-wrap"><span class="mini-select click" data-menu="${id}">${label} ▾</span><div class="menu hidden" data-for="${id}">${items}</div></div>`;
}

/* ------------------------------ render ------------------------------- */
function sidebar(active){
  const items=[['bars','Profitability','index.html'],['users','Customer LTV','customer-lifetime-value.html'],['bag','Total Commerce','total-commerce.html']];
  let n=`<div class="logo">${logoGlyph()}</div><a class="nav-icon"><span class="tip">Home</span>${svg(I.home,18)}</a>`;
  items.forEach(([ic,l,h])=>n+=`<a class="nav-icon ${active===ic?'active':''}" href="${h}"><span class="tip">${l}</span>${svg(I[ic],18)}</a>`);
  n+=`<a class="nav-icon"><span class="tip">Data</span>${svg(I.db,18)}</a><div class="nav-spacer"></div><a class="nav-icon">${svg(I.cog,18)}</a><div class="avatar">AM</div>`;
  return `<div class="sidebar">${n}</div>`;
}
function kpiRow(kpis){
  return `<div class="kpi-row">`+kpis.map(k=>{
    let foot;
    if(k.d){ const cls=k.d.good?'up':'bad'; foot=`<span class="delta ${cls}">${svg(k.d.up?I.up:I.down,11)}${k.d.txt}</span><span class="vs">${k.vs}</span>`; }
    else if(k.fixed){ foot=`<span class="fixed-tag">${k.fixed}</span><span class="vs">${k.vs}</span>`; }
    else foot=`<span class="vs">${k.vs}</span>`;
    return `<div class="kpi"><div class="kpi-head"><div class="kpi-ico" style="background:${k.col}22;color:${k.col}">${svg(I[k.ico],19)}</div><div class="kpi-label">${k.label}</div></div><div class="kpi-value">${k.value}</div><div class="kpi-foot">${foot}</div></div>`;
  }).join('')+`</div>`;
}
function panel(title,sub,select,body,info){
  return `<div class="panel"><div class="panel-head"><div><h2>${title} ${svg(I.info,15).replace('<svg','<svg class="info-dot"')}${info||''}</h2><p class="p-sub">${sub}</p></div>${select||''}</div><div class="chart">${body}</div></div>`;
}

const META = {
  profitability:{nav:'bars',title:'Profitability &amp; Measurement',sub:'From last-click, revenue-based reporting to MMM-calibrated, profit-based measurement',brand:true},
  clv:{nav:'users',title:'Customer Lifetime Value',sub:'Acquisition economics: predicted LTV, payback and the LTV:CAC ratio by channel'},
  commerce:{nav:'bag',title:'Total Commerce (DTC + Marketplaces)',sub:'DTC + marketplaces — the blended view of demand across owned and third-party channels',brand:true},
};

function render(){
  const page=document.body.dataset.page, m=META[page];
  const topRight=`<div class="top-right">${dateControl()}${m.brand?`<div class="brandmark">${logoGlyph()}</div>`:''}</div>`;
  let kpis, panels, note='';
  if(page==='profitability'){
    const d=computeProfitability(); kpis=d.kpis;
    const p1=panel('Where credit really comes from','Channel share of revenue: last-click vs MMM',
      miniSelect('contribMetric',state.contribMetric==='share'?'Share (%)':'Revenue (£)',[{v:'share',t:'Share (%)'},{v:'revenue',t:'Revenue (£)'}]),
      hbarChart(d.chart1.rows,{colorA:C.grey,colorB:C.cyan,labelA:'Last-click',labelB:'MMM',unit:d.chart1.share?'%':'£'}),
      '<span class="fixed-tag">MMM · period</span>');
    const p2=panel('Reported vs incremental ROAS','Last-click flatters harvesting, hides the upper funnel','',
      hbarChart(d.chart2.rows,{colorA:C.cyan,colorB:C.green,labelA:'Reported ROAS',labelB:'Incremental ROAS',unit:'×',dec:1}),
      '<span class="fixed-tag">MMM · period</span>');
    panels=`<div class="grid-2">${p1}${p2}</div>`;
    note=`<div class="note">${svg(I.info,17)}<span>Read: last-click over-credits email &amp; Google Brand and buries the upper funnel — the MMM re-allocates credit to Meta prospecting, TikTok and YouTube. MMM figures reflect the trailing-12-month model and do not change with the date filter.</span></div>`;
  } else if(page==='clv'){
    const d=computeCLV(); kpis=d.kpis;
    const p1=panel('Realised value by cohort age','Average revenue per acquired customer (mature cohorts)','',vbarChart(d.curve,{color:C.green,prefix:'£',legend:'Realised Value (£)'}));
    const metricLabels={cac:'Blended CAC (£)',spend:'Spend (£)',newc:'New customers'};
    const p2=panel('Blended CAC by acquisition channel','Last-click acquisition: harvesting looks cheap, prospecting dear',
      miniSelect('cacMetric',metricLabels[d.cacMetric],[{v:'cac',t:'Blended CAC (£)'},{v:'spend',t:'Spend (£)'},{v:'newc',t:'New customers'}]),
      vbarChart(d.cacRows,{color:C.orange,prefix:d.cacMetric==='newc'?'':'£',legend:metricLabels[d.cacMetric]}));
    panels=`<div class="grid-2">${p1}${p2}</div>`;
    note=`<div class="note">${svg(I.info,17)}<span>Predicted LTV is an illustrative cohort-blended projection, not a trained model (12-month realised LTV:CAC is bounded by MER; lifetime LTV projects the repeat tail).</span></div>`;
  } else {
    const d=computeCommerce(); kpis=d.kpis;
    panels=`<div style="margin-bottom:18px">${panel('Revenue by commerce channel','Blended demand across owned DTC and marketplace surfaces','',vbarChart(d.bars.map(b=>({label:b.label,value:+(b.value/1e6).toFixed(1)})),{color:C.blue,prefix:'£',suffix:'M',wide:true}))}</div>`;
    note=`<div class="note">${svg(I.info,17)}<span><span class="stretch">STRETCH MODULE ·</span> DTC is live from the marts; Amazon &amp; TikTok Shop are representative (marketplace ingestion scaffolded, not built).</span></div>`;
  }
  document.getElementById('app').innerHTML=`${sidebar(m.nav)}<div class="main"><div class="topbar"><div><h1>${m.title}</h1><p class="subtitle">${m.sub}</p></div>${topRight}</div>${kpiRow(kpis)}${panels}${note}</div>`;
}

/* --------------------------- events / boot --------------------------- */
let tip;
function bindOnce(){
  tip=document.createElement('div'); tip.className='tooltip'; document.body.appendChild(tip);
  document.addEventListener('click', e=>{
    const trig=e.target.closest('[data-menu]');
    document.querySelectorAll('.menu').forEach(mn=>{ if(!trig || mn.dataset.for!==trig.dataset.menu) mn.classList.add('hidden'); });
    if(trig){ const mn=document.querySelector(`.menu[data-for="${trig.dataset.menu}"]`); if(mn) mn.classList.toggle('hidden'); }
    const it=e.target.closest('.menu-item');
    if(it){ if(it.dataset.act==='range') state.range=it.dataset.val; else if(it.dataset.act==='metric') state[it.dataset.key]=it.dataset.val; render(); }
  });
  document.addEventListener('mousemove', e=>{
    const el=e.target.closest('[data-tip]');
    if(!el){ tip.style.opacity=0; return; }
    const d=JSON.parse(decodeURIComponent(el.dataset.tip));
    tip.innerHTML=`<div class="tt-title">${d.title}</div>`+d.rows.map(r=>`<div class="tt-row"><span><span class="tt-dot" style="background:${r.color}"></span>${r.label}</span><b>${r.val}</b></div>`).join('');
    tip.style.opacity=1;
    const pad=14; let x=e.clientX+pad, y=e.clientY+pad;
    const w=tip.offsetWidth, h=tip.offsetHeight;
    if(x+w>innerWidth-8) x=e.clientX-w-pad; if(y+h>innerHeight-8) y=e.clientY-h-pad;
    tip.style.left=x+'px'; tip.style.top=y+'px';
  });
}

async function boot(){
  try{
    const [daily,sales,channel,cohort,meta]=await Promise.all(
      ['daily','sales','channel','cohort','meta'].map(f=>fetch(`data/${f}.json`).then(r=>r.json())));
    Object.assign(DB,{daily,sales,channel,cohort,meta});
    MMM_INC_TOTAL=channel.reduce((t,c)=>t+(c.mmm_inc_rev||0),0);
    const t12=rangeFor('t12m'); T12M_SPEND=daily.filter(x=>inR(x,t12)).reduce((t,x)=>t+x.spend,0);
    bindOnce(); render();
  }catch(err){ document.getElementById('app').innerHTML=`<div class="loading">Failed to load data: ${err.message}</div>`; }
}
document.addEventListener('DOMContentLoaded', boot);
