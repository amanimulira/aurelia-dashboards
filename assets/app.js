/* Aurelia — Marketing Data Foundations dashboards (interactive, themed)
   Loads exported marts (data/*.json) and slices by date / region / category /
   metric in the browser, with light+dark themes and hover tooltips.
   Media & MMM metrics are channel/period-level; where a region or category
   filter can't apply to them they are marked "Network". */

/* ------------------------------- icons ------------------------------- */
const I={
  home:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
  bars:'<path d="M4 20V10M10 20V4M16 20v-7M20 20H2"/>',
  users:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="M16 5.2A3.2 3.2 0 0 1 16 14"/>',
  bag:'<path d="M6 8h12l-1 12H7L6 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  db:'<ellipse cx="12" cy="5.5" rx="7" ry="2.8"/><path d="M5 5.5v13c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-13"/>',
  cog:'<circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/>',
  cart:'<circle cx="9" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/><path d="M3 4h2l2.2 11h11l1.8-8H6"/>',
  pound:'<path d="M7 20h10"/><path d="M9 20c2-1 2-3 2-5V9a4 4 0 0 1 7-2.6"/><path d="M7 13h6"/>',
  pct:'<circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/><path d="M18 6 6 18"/>',
  trend:'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  pie:'<path d="M12 3a9 9 0 1 0 9 9h-9V3Z"/>',
  cal:'<rect x="3" y="4.5" width="18" height="16" rx="2.5"/><path d="M3 9h18M8 3v3M16 3v3"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  chart2:'<path d="M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-8"/>',
  pin:'<path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z"/><circle cx="12" cy="10" r="2.4"/>',
  layers:'<path d="M12 3 3 8l9 5 9-5-9-5Z"/><path d="M3 12l9 5 9-5"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/>',
  moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z"/>',
  up:'<path d="M12 19V5M5 12l7-7 7 7"/>', down:'<path d="M12 5v14M5 12l7 7 7-7"/>',
};
const svg=(p,w=22)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w/12}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const logoGlyph=()=>`<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M4 18 9 7l3 6 3-6 5 11" stroke="#fff" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
const cvar=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();

/* ------------------------------- state ------------------------------- */
const PRESETS={ t12m:{label:'Trailing 12 months',days:365}, d90:{label:'Last 90 days',days:90}, d30:{label:'Last 30 days',days:30}, all:{label:'All time',days:null} };
const state={ range:'t12m', region:'all', category:'all', contribMetric:'share', cacMetric:'cac', theme: localStorage.getItem('aurelia-theme')||'light' };
const DB={}; let MMM_INC_TOTAL=0, T12M_SPEND=0;

/* ------------------------------ helpers ------------------------------ */
const addDays=(iso,n)=>{ const d=new Date(iso+'T00:00:00Z'); d.setUTCDate(d.getUTCDate()+n); return d.toISOString().slice(0,10); };
const daysBetween=(a,b)=>Math.round((new Date(b)-new Date(a))/864e5);
const clampR=(s,e)=>({s:s<DB.meta.min_date?DB.meta.min_date:s, e:e>DB.meta.max_date?DB.meta.max_date:e});
const MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function rangeFor(k){
  if(PRESETS[k]){ const p=PRESETS[k],e=DB.meta.max_date; return p.days?{s:addDays(e,-(p.days-1)),e}:{s:DB.meta.min_date,e}; }
  if(k[0]==='y') return clampR(`${k.slice(1)}-01-01`,`${k.slice(1)}-12-31`);
  if(k[0]==='m'){ const [y,mo]=k.slice(1).split('-').map(Number); const last=new Date(Date.UTC(y,mo,0)).getUTCDate(); return clampR(`${k.slice(1)}-01`,`${k.slice(1)}-${String(last).padStart(2,'0')}`); }
  return {s:DB.meta.min_date,e:DB.meta.max_date};
}
function priorFor(k){ if(k==='all') return null; const r=rangeFor(k), L=daysBetween(r.s,r.e)+1; return {s:addDays(r.s,-L),e:addDays(r.s,-1)}; }
function rangeLabel(k){ if(PRESETS[k]) return PRESETS[k].label; if(k[0]==='y') return k.slice(1); if(k[0]==='m'){ const [y,mo]=k.slice(1).split('-'); return MN[+mo-1]+' '+y; } return 'Custom'; }
function yearsList(){ const a=+DB.meta.min_date.slice(0,4),b=+DB.meta.max_date.slice(0,4),o=[]; for(let y=a;y<=b;y++)o.push(y); return o; }
function monthsList(){ const o=[]; let [y,m]=DB.meta.min_date.split('-').map(Number); const [ey,em]=DB.meta.max_date.split('-').map(Number); while(y<ey||(y===ey&&m<=em)){ o.push(`${y}-${String(m).padStart(2,'0')}`); if(++m>12){m=1;y++;} } return o.reverse(); }

const inR=(d,r)=>d>=r.s&&d<=r.e;
const sum=(a,f)=>a.reduce((t,x)=>t+(f(x)||0),0);
const money=v=>{ v=v||0; const a=Math.abs(v); if(a>=1e6) return '£'+(v/1e6).toFixed(2)+'M'; if(a>=1e4) return '£'+(v/1e3).toFixed(0)+'k'; return '£'+Math.round(v).toLocaleString(); };
const moneyM=v=>'£'+(v/1e6).toFixed(1)+'M';
const pct0=v=>Math.round(v*100)+'%';
const x1=v=>v.toFixed(1)+'×';
const enc=o=>encodeURIComponent(JSON.stringify(o));
function niceCeil(v,unit){ if(unit==='%') return Math.max(Math.ceil(v*100/10)*10/100,0.1); if(v<=0) return 1; const p=Math.pow(10,Math.floor(Math.log10(v))),n=v/p,m=n<=1?1:n<=2?2:n<=5?5:10; return m*p; }
function delta(cur,prior,kind,goodDown){ if(prior==null||prior===0||!isFinite(prior)) return null; let raw,txt;
  if(kind==='pct'){ raw=(cur-prior)/Math.abs(prior); txt=(raw>=0?'+':'')+(raw*100).toFixed(1)+'%'; }
  else if(kind==='pp'){ raw=cur-prior; txt=(raw>=0?'+':'')+Math.round(raw*100)+'pp'; }
  else if(kind==='x'){ raw=cur-prior; txt=(raw>=0?'+':'')+raw.toFixed(1)+'×'; }
  else { raw=cur-prior; txt=(raw>=0?'+':'-')+'£'+Math.abs(Math.round(raw)); }
  return { txt, up:raw>=0, good: goodDown?raw<0:raw>0 }; }

/* -------------------------- sales aggregation ------------------------ */
function salesAgg(r, region, cat){
  let rev=0,con=0,o=0,days=new Set();
  for(const s of DB.sales){ if(s.d<r.s||s.d>r.e) continue; if(region!=='all'&&s.r!==region) continue; if(cat!=='all'&&s.c!==cat) continue; rev+=s.rev; con+=s.con; o+=s.o; days.add(s.d); }
  return {rev,con,orders:o,days:days.size||1};
}

/* ---------------------------- computations --------------------------- */
const ord=(map,keys)=>keys.slice().sort((a,b)=>(map[b]||0)-(map[a]||0));

function computeProfitability(){
  const r=rangeFor(state.range), rp=priorFor(state.range), rc=state.region!=='all'||state.category!=='all';
  const f=salesAgg(r,state.region,state.category), net=salesAgg(r,'all','all');
  const daily=DB.daily.filter(d=>inR(d.date,r));
  const rev=f.rev, margin=rev?f.con/rev:0, spend=sum(daily,d=>d.spend), newc=sum(daily,d=>d.new_cust);
  const mer=spend?net.rev/spend:0, cac=newc?spend/newc:0, incMer=T12M_SPEND?MMM_INC_TOTAL/T12M_SPEND:0;
  let pRevRate=null,pMargin=null,pMer=null,pCac=null;
  if(rp){ const pf=salesAgg(rp,state.region,state.category), pn=salesAgg(rp,'all','all'), pd=DB.daily.filter(d=>inR(d.date,rp));
    if(pf.orders){ pRevRate=pf.rev/pf.days; pMargin=pf.rev?pf.con/pf.rev:null; const psp=sum(pd,d=>d.spend),pnc=sum(pd,d=>d.new_cust); pMer=psp?pn.rev/psp:null; pCac=pnc?psp/pnc:null; } }
  const byCh={}; daily.forEach(d=>{ const c=byCh[d.channel]=byCh[d.channel]||{label:d.label,rep:0,spend:0,paid:d.is_paid}; c.rep+=d.rep_rev; c.spend+=d.spend; });
  const repTot=Object.values(byCh).reduce((t,c)=>t+c.rep,0)||1, mmm={}; DB.channel.forEach(c=>mmm[c.channel]=c);
  const share=state.contribMetric==='share';
  const c1=ord(Object.fromEntries(Object.entries(byCh).map(([k,v])=>[k,v.rep])),Object.keys(byCh)).map(k=>({label:byCh[k].label,a:share?byCh[k].rep/repTot:byCh[k].rep,b:share?(mmm[k]?mmm[k].mmm_pct:0):(mmm[k]?mmm[k].mmm_inc_rev:0)}));
  const paid=Object.keys(byCh).filter(k=>byCh[k].paid);
  const c2=ord(Object.fromEntries(paid.map(k=>[k,byCh[k].spend])),paid).map(k=>({label:byCh[k].label,a:byCh[k].spend?byCh[k].rep/byCh[k].spend:0,b:mmm[k]?mmm[k].inc_roas:0}));
  const netTag=rc?'Network':null;
  return { rc, kpis:[
      {ico:'pound',label:'Revenue',value:money(rev),d:delta(rev/f.days,pRevRate,'pct'),vs:'vs prior period'},
      {ico:'pct',label:'Contribution Margin',value:pct0(margin),d:delta(margin,pMargin,'pp'),vs:'after COGS, fees, returns'},
      {ico:'trend',label:'Revenue MER',value:x1(mer),d:netTag?null:delta(mer,pMer,'x'),tag:netTag,vs:'reported (last-click)'},
      {ico:'trend',label:'Incremental MER',value:x1(incMer),tag:'MMM · T12M',vs:'MMM-calibrated'},
      {ico:'users',label:'Blended CAC',value:money(cac),d:netTag?null:delta(cac,pCac,'money',true),tag:netTag,vs:'per new customer'},
    ], c1:{rows:c1,share}, c2:{rows:c2} };
}

function computeCLV(){
  const r=rangeFor(state.range), region=state.region;
  const co=DB.cohort.filter(x=>x.cohort>=r.s&&x.cohort<=r.e&&(region==='all'||x.region===region));
  const daily=DB.daily.filter(d=>inR(d.date,r));
  const W=sum(co,x=>x.new_cust)||1, w=f=>sum(co,x=>x.new_cust*f(x))/W;
  const predLtv=w(x=>x.pred_ltv), contribLtv=w(x=>x.pred_contrib_ltv), repeat=w(x=>x.repeat_rate), c180=w(x=>x.contrib180);
  const spend=sum(daily,d=>d.spend), newc=sum(daily,d=>d.new_cust), cac=newc?spend/newc:0;
  const ltvCac=cac?predLtv/cac:0, payback=c180?cac/(c180/6):0;
  // realised-value curve uses MATURE cohorts (acquired >=365d ago), region-
  // filtered but independent of the date picker — recent cohorts aren't mature.
  const matCut=addDays(DB.meta.max_date,-365), mat=DB.cohort.filter(x=>x.cohort<=matCut&&(region==='all'||x.region===region)), MW=sum(mat,x=>x.new_cust)||1, mw=f=>sum(mat,x=>x.new_cust*f(x))/MW;
  const curve=[['Avg. Revenue 90D',mw(x=>x.rev90)],['Avg. Revenue 180D',mw(x=>x.rev180)],['Avg. Revenue 365D',mw(x=>x.rev365)]].map(([l,v])=>({label:l,value:Math.round(v)}));
  const byCh={}; daily.forEach(d=>{ if(!d.is_paid) return; const c=byCh[d.channel]=byCh[d.channel]||{label:d.label,spend:0,newc:0}; c.spend+=d.spend; c.newc+=d.new_cust; });
  const m=state.cacMetric, valOf=c=>m==='cac'?(c.newc?c.spend/c.newc:0):m==='spend'?c.spend:c.newc;
  const cacRows=Object.keys(byCh).sort((a,b)=>valOf(byCh[b])-valOf(byCh[a])).map(k=>({label:byCh[k].label.replace(' Prospecting',' Prosp.').replace(' Retargeting',' Retgt.').replace('Google Non-Brand','Google NB'),value:Math.round(valOf(byCh[k]))}));
  const regTag=region!=='all'?'Network':null;
  return { kpis:[
      {ico:'trend',label:'Predicted LTV',value:money(predLtv),tag:'illustrative',vs:'per customer'},
      {ico:'pie',label:'LTV : CAC',value:x1(ltvCac),tag:regTag,vs:'lifetime basis'},
      {ico:'clock',label:'CAC Payback',value:payback.toFixed(1)+' mo',tag:regTag,vs:'contribution basis'},
      {ico:'users',label:'Repeat Rate',value:pct0(repeat),vs:'2+ orders'},
      {ico:'pound',label:'Contribution LTV',value:money(contribLtv),vs:'margin basis'},
    ], curve, cacRows, cacMetric:m, regTag };
}

function computeCommerce(){
  const r=rangeFor(state.range), rp=priorFor(state.range);
  const f=salesAgg(r,state.region,state.category), dtc=f.rev, rate=dtc/f.days;
  let pRate=null; if(rp){ const pf=salesAgg(rp,state.region,state.category); if(pf.orders) pRate=pf.rev/pf.days; }
  const amazon=dtc*0.34, tiktok=dtc*0.12, total=dtc+amazon+tiktok;
  return { kpis:[
      {ico:'cart',label:'DTC Revenue',value:moneyM(dtc),d:delta(rate,pRate,'pct'),vs:'Shopify (live)'},
      {ico:'bag',label:'Amazon Revenue',value:moneyM(amazon),tag:'representative',vs:'marketplace'},
      {ico:'chart2',label:'TikTok Shop Revenue',value:moneyM(tiktok),tag:'representative',vs:'marketplace'},
      {ico:'pound',label:'Total Commerce',value:moneyM(total),d:delta(rate,pRate,'pct'),vs:'all channels'},
      {ico:'pie',label:'DTC Share',value:'68%',vs:'of total commerce'},
    ], bars:[{label:'DTC (Shopify)',value:dtc},{label:'Amazon',value:amazon},{label:'TikTok Shop',value:tiktok}] };
}

/* ------------------------------ charts ------------------------------- */
function hbar(rows,{cA,cB,lA,lB,unit,dec}){
  const W=640,LP=138,RP=54,top=32,rowH=54,bh=12,gap=5;
  const maxV=Math.max(...rows.map(r=>Math.max(r.a,r.b)),unit==='%'?0.01:1), nice=niceCeil(maxV,unit), tc=4;
  const ticks=Array.from({length:tc},(_,i)=>nice*i/(tc-1)), H=top+rows.length*rowH+4, plotW=W-LP-RP, x=v=>LP+plotW*(v/nice);
  const fmt=v=>unit==='%'?Math.round(v*100)+'%':unit==='×'?v.toFixed(1)+'×':unit==='£'?money(v):Math.round(v);
  const axf=t=>unit==='%'?Math.round(t*100)+'%':unit==='£'?money(t):(dec?t.toFixed(1):Math.round(t));
  let s=`<svg viewBox="0 0 ${W} ${H}" role="img">`;
  ticks.forEach(t=>s+=`<line class="grid-line" x1="${x(t)}" y1="${top}" x2="${x(t)}" y2="${H-4}"/><text class="axis-txt" x="${x(t)}" y="${top-9}" text-anchor="middle">${axf(t)}</text>`);
  rows.forEach((r,i)=>{ const yc=top+i*rowH+11, wa=Math.max(plotW*(r.a/nice),2), wb=Math.max(plotW*(r.b/nice),2);
    s+=`<rect class="row-hit" x="0" y="${top+i*rowH+1}" width="${W}" height="${rowH}" fill="transparent" rx="6" data-tip="${enc({title:r.label,rows:[{label:lA,val:fmt(r.a),color:cA},{label:lB,val:fmt(r.b),color:cB}]})}"/>`;
    s+=`<text class="cat-txt" x="0" y="${yc+bh+2}" pointer-events="none">${r.label}</text>`;
    s+=`<rect class="bargrow" x="${LP}" y="${yc}" width="${wa}" height="${bh}" rx="3" fill="${cA}" pointer-events="none"/><text class="val-txt" x="${LP+wa+7}" y="${yc+bh-1}" pointer-events="none">${fmt(r.a)}</text>`;
    s+=`<rect class="bargrow" x="${LP}" y="${yc+bh+gap}" width="${wb}" height="${bh}" rx="3" fill="${cB}" pointer-events="none"/><text class="val-txt" x="${LP+wb+7}" y="${yc+2*bh+gap-1}" pointer-events="none">${fmt(r.b)}</text>`;
  });
  return s+`</svg><div class="legend"><span><i style="background:${cA}"></i>${lA}</span><span><i style="background:${cB}"></i>${lB}</span></div>`;
}
function vbar(rows,{color,prefix,suffix,legend,wide}){
  const W=wide?820:520,H=290,LP=44,BP=44,top=16;
  const maxV=Math.max(...rows.map(r=>r.value),1),nice=niceCeil(maxV,''),plotH=H-top-BP,n=rows.length,gap=wide?70:36,bw=(W-LP-16-gap*(n-1))/n,y=v=>top+plotH*(1-v/nice);
  const ticks=Array.from({length:5},(_,i)=>nice*i/4), fmt=v=>(prefix||'')+(v%1?v.toFixed(1):v.toLocaleString())+(suffix||'');
  let s=`<svg viewBox="0 0 ${W} ${H}" role="img">`;
  ticks.forEach(t=>s+=`<line class="grid-line" x1="${LP}" y1="${y(t)}" x2="${W-8}" y2="${y(t)}"/><text class="axis-txt" x="${LP-8}" y="${y(t)+4}" text-anchor="end">${t%1?t.toFixed(1):t}</text>`);
  rows.forEach((r,i)=>{ const bx=LP+14+i*(bw+gap),bh=Math.max(plotH*(r.value/nice),2),by=top+plotH-bh;
    s+=`<rect class="bargrow-v" x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="5" fill="${color}" data-tip="${enc({title:r.label,rows:[{label:legend||'Value',val:fmt(r.value),color}]})}"/>`;
    s+=`<text class="val-txt" x="${bx+bw/2}" y="${by-9}" text-anchor="middle" pointer-events="none">${fmt(r.value)}</text><text class="cat-txt" x="${bx+bw/2}" y="${H-15}" text-anchor="middle" pointer-events="none">${r.label}</text>`;
  });
  return s+`</svg>`+(legend?`<div class="legend"><span><i style="background:${color}"></i>${legend}</span></div>`:'');
}

/* ------------------------------ controls ----------------------------- */
function dateControl(){
  const on=k=>state.range===k?'on':'';
  let m=`<div class="menu-sec">Quick ranges</div>`+Object.entries(PRESETS).map(([k,p])=>`<div class="menu-item ${on(k)}" data-act="range" data-val="${k}">${p.label}</div>`).join('');
  m+=`<div class="menu-sec">By year</div>`+yearsList().map(y=>`<div class="menu-item ${on('y'+y)}" data-act="range" data-val="y${y}">${y}</div>`).join('');
  m+=`<div class="menu-sec">By month</div>`+monthsList().map(ym=>{ const [y,mo]=ym.split('-'); return `<div class="menu-item ${on('m'+ym)}" data-act="range" data-val="m${ym}">${MN[+mo-1]} ${y}</div>`; }).join('');
  return `<div class="menu-wrap"><div class="control" data-menu="range">${svg(I.cal,15)}<span>${rangeLabel(state.range)}</span><span class="chev">▾</span></div><div class="menu hidden" data-for="range">${m}</div></div>`;
}
function pickControl(id,icon,prefix,cur,opts){
  const items=[`<div class="menu-item ${cur==='all'?'on':''}" data-act="pick" data-key="${id}" data-val="all">All ${prefix}s</div>`]
    .concat(opts.map(o=>`<div class="menu-item ${cur===o?'on':''}" data-act="pick" data-key="${id}" data-val="${o}">${o}</div>`)).join('');
  const lbl=cur==='all'?`All ${prefix}s`:cur;
  return `<div class="menu-wrap"><div class="control ${cur!=='all'?'':''}" data-menu="${id}">${svg(icon,15)}<span>${lbl}</span><span class="chev">▾</span></div><div class="menu hidden" data-for="${id}">${items}</div></div>`;
}
function miniSelect(id,label,opts){
  const items=opts.map(o=>`<div class="menu-item ${state[id]===o.v?'on':''}" data-act="metric" data-key="${id}" data-val="${o.v}">${o.t}</div>`).join('');
  return `<div class="menu-wrap"><span class="mini-select" data-menu="${id}">${label} ▾</span><div class="menu hidden left" data-for="${id}">${items}</div></div>`;
}
const themeBtn=()=>`<div class="control icon-btn" data-act="theme" title="Toggle theme">${svg(state.theme==='light'?I.moon:I.sun,16)}</div>`;

/* ------------------------------ render ------------------------------- */
function sidebar(active){
  const items=[['bars','Profitability','index.html'],['users','Customer LTV','customer-lifetime-value.html'],['bag','Total Commerce','total-commerce.html']];
  let n=`<div class="logo">${logoGlyph()}</div><a class="nav-icon"><span class="tip">Home</span>${svg(I.home,18)}</a>`;
  items.forEach(([ic,l,h])=>n+=`<a class="nav-icon ${active===ic?'active':''}" href="${h}"><span class="tip">${l}</span>${svg(I[ic],18)}</a>`);
  n+=`<a class="nav-icon"><span class="tip">Data</span>${svg(I.db,18)}</a><div class="nav-spacer"></div><a class="nav-icon">${svg(I.cog,18)}</a><div class="avatar">AM</div>`;
  return `<div class="sidebar">${n}</div>`;
}
function kpiRow(kpis){ return `<div class="kpi-row">`+kpis.map(k=>{
    let foot;
    if(k.d){ foot=`<span class="delta ${k.d.good?'up':'bad'}">${svg(k.d.up?I.up:I.down,12)}${k.d.txt}</span><span class="vs">${k.vs}</span>`; }
    else if(k.tag){ foot=`<span class="tag">${k.tag}</span><span class="vs">${k.vs}</span>`; }
    else foot=`<span class="vs">${k.vs}</span>`;
    return `<div class="kpi"><div class="kpi-top"><span class="kpi-label">${k.label}</span><span class="kpi-ico">${svg(I[k.ico],16)}</span></div><div class="kpi-value">${k.value}</div><div class="kpi-foot">${foot}</div></div>`;
  }).join('')+`</div>`; }
function panel(title,sub,select,body,tag){
  return `<div class="panel"><div class="panel-head"><div><h2>${title}${tag?` <span class="tag">${tag}</span>`:''}</h2><p class="p-sub">${sub}</p></div>${select||''}</div><div class="chart">${body}</div></div>`;
}

const PAGEMETA={ profitability:{nav:'bars',title:'Profitability &amp; Measurement',sub:'From last-click, revenue-based reporting to MMM-calibrated, profit-based measurement'},
  clv:{nav:'users',title:'Customer Lifetime Value',sub:'Acquisition economics: predicted LTV, payback and the LTV:CAC ratio by channel'},
  commerce:{nav:'bag',title:'Total Commerce (DTC + Marketplaces)',sub:'DTC + marketplaces — the blended view of demand across owned and third-party channels'} };

function render(){
  document.documentElement.dataset.theme=state.theme;
  const page=document.body.dataset.page, m=PAGEMETA[page];
  const CO={neutral:cvar('--c-neutral'),primary:cvar('--c-primary'),pos:cvar('--c-pos'),cost:cvar('--c-cost'),rev:cvar('--c-rev'),cohort:cvar('--c-cohort'),amber:cvar('--amber')};
  const controls=`<div class="top-right">${dateControl()}${pickControl('region',I.pin,'region',state.region,DB.meta.regions)}${pickControl('category',I.layers,'categorie',state.category,DB.meta.categories)}${themeBtn()}</div>`;
  let kpis,panels,note='';
  if(page==='profitability'){
    const d=computeProfitability(); kpis=d.kpis;
    const netTag=d.rc?'Network · period':'MMM · period';
    const p1=panel('Where credit really comes from','Channel share of revenue: last-click vs MMM',
      miniSelect('contribMetric',state.contribMetric==='share'?'Share (%)':'Revenue (£)',[{v:'share',t:'Share (%)'},{v:'revenue',t:'Revenue (£)'}]),
      hbar(d.c1.rows,{cA:CO.neutral,cB:CO.primary,lA:'Last-click',lB:'MMM',unit:d.c1.share?'%':'£'}), netTag);
    const p2=panel('Reported vs incremental ROAS','Last-click flatters harvesting, hides the upper funnel','',
      hbar(d.c2.rows,{cA:CO.primary,cB:CO.pos,lA:'Reported ROAS',lB:'Incremental ROAS',unit:'×',dec:1}), netTag);
    panels=`<div class="grid-2">${p1}${p2}</div>`;
    note=noteHtml('Last-click over-credits email &amp; Google Brand and buries the upper funnel — the MMM re-allocates credit to Meta prospecting, TikTok and YouTube. MMM figures reflect the trailing-12-month model; media metrics are network-level and are marked <b>Network</b> when a region or category filter is applied.');
  } else if(page==='clv'){
    const d=computeCLV(); kpis=d.kpis;
    const p1=panel('Realised value by cohort age','Average revenue per acquired customer (mature cohorts)','',vbar(d.curve,{color:CO.cohort,prefix:'£',legend:'Realised Value (£)'}));
    const lab={cac:'Blended CAC (£)',spend:'Spend (£)',newc:'New customers'};
    const p2=panel('Blended CAC by acquisition channel','Last-click acquisition: harvesting looks cheap, prospecting dear',
      miniSelect('cacMetric',lab[d.cacMetric],[{v:'cac',t:'Blended CAC (£)'},{v:'spend',t:'Spend (£)'},{v:'newc',t:'New customers'}]),
      vbar(d.cacRows,{color:CO.cost,prefix:d.cacMetric==='newc'?'':'£',legend:lab[d.cacMetric]}), d.regTag?'Network':null);
    panels=`<div class="grid-2">${p1}${p2}</div>`;
    note=noteHtml('Predicted LTV is an illustrative cohort-blended projection, not a trained model (12-month realised LTV:CAC is bounded by MER; lifetime LTV projects the repeat tail).');
  } else {
    const d=computeCommerce(); kpis=d.kpis;
    panels=`<div style="margin-bottom:18px">${panel('Revenue by commerce channel','Blended demand across owned DTC and marketplace surfaces','',vbar(d.bars.map(b=>({label:b.label,value:+(b.value/1e6).toFixed(1)})),{color:CO.rev,prefix:'£',suffix:'M',wide:true}))}</div>`;
    note=noteHtml('<span class="stretch">STRETCH MODULE ·</span> DTC is live from the marts; Amazon &amp; TikTok Shop are representative (marketplace ingestion scaffolded, not built).');
  }
  document.getElementById('app').innerHTML=`${sidebar(m.nav)}<div class="main"><div class="topbar"><div><h1>${m.title}</h1><p class="subtitle">${m.sub}</p></div>${controls}</div>${kpiRow(kpis)}${panels}${note}</div>`;
}
const noteHtml=t=>`<div class="note">${svg(I.info,17)}<span>${t}</span></div>`;

/* --------------------------- events / boot --------------------------- */
let tip;
function bindOnce(){
  tip=document.createElement('div'); tip.className='tooltip'; document.body.appendChild(tip);
  document.addEventListener('click',e=>{
    const t=e.target.closest('[data-act="theme"]');
    if(t){ state.theme=state.theme==='light'?'dark':'light'; localStorage.setItem('aurelia-theme',state.theme); render(); return; }
    const trig=e.target.closest('[data-menu]');
    document.querySelectorAll('.menu').forEach(mn=>{ if(!trig||mn.dataset.for!==trig.dataset.menu) mn.classList.add('hidden'); });
    if(trig){ const mn=document.querySelector(`.menu[data-for="${trig.dataset.menu}"]`); if(mn) mn.classList.toggle('hidden'); }
    const it=e.target.closest('.menu-item'); if(!it) return;
    const a=it.dataset.act;
    if(a==='range') state.range=it.dataset.val;
    else if(a==='pick') state[it.dataset.key]=it.dataset.val;
    else if(a==='metric') state[it.dataset.key]=it.dataset.val;
    render();
  });
  document.addEventListener('mousemove',e=>{
    const el=e.target.closest('[data-tip]'); if(!el){ tip.style.opacity=0; return; }
    const d=JSON.parse(decodeURIComponent(el.dataset.tip));
    tip.innerHTML=`<div class="tt-title">${d.title}</div>`+d.rows.map(r=>`<div class="tt-row"><span><span class="tt-dot" style="background:${r.color}"></span>${r.label}</span><b>${r.val}</b></div>`).join('');
    tip.style.opacity=1; const pad=15,w=tip.offsetWidth,h=tip.offsetHeight;
    let x=e.clientX+pad,y=e.clientY+pad; if(x+w>innerWidth-8)x=e.clientX-w-pad; if(y+h>innerHeight-8)y=e.clientY-h-pad;
    tip.style.left=x+'px'; tip.style.top=y+'px';
  });
}
async function boot(){
  document.documentElement.dataset.theme=state.theme;
  try{
    const [daily,sales,channel,cohort,meta]=await Promise.all(['daily','sales','channel','cohort','meta'].map(f=>fetch(`data/${f}.json`).then(r=>r.json())));
    Object.assign(DB,{daily,sales,channel,cohort,meta});
    MMM_INC_TOTAL=channel.reduce((t,c)=>t+(c.mmm_inc_rev||0),0);
    const t=rangeFor('t12m'); T12M_SPEND=daily.filter(x=>inR(x.date,t)).reduce((s,x)=>s+x.spend,0);
    bindOnce(); render();
  }catch(err){ document.getElementById('app').innerHTML=`<div class="loading">Failed to load data: ${err.message}</div>`; }
}
document.addEventListener('DOMContentLoaded',boot);
