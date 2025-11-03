// demo app script for the Product Launch Intelligence report
// ---------------------------
// NOTE: replace the sampleData below with actual API calls in production.
// Example API call placeholders (to be implemented server-side or via SDK):
// const report = await getProductLaunchReport(launchId); // API: getProductLaunchReport(launchId)
// const market = await fetchMarketResearch(report.id); // API: fetchMarketResearch(reportId)
// const roadmap = await fetchRoadmap(report.id); // API: fetchRoadmap(launchId)
// const financials = await fetchFinancials(report.id); // API: fetchFinancials(launchId)

// prefer a server-provided or previously generated report stored in localStorage
let sampleData = (function(){
  try{ const raw = localStorage.getItem('intelli_report'); if(raw) return JSON.parse(raw); }catch(e){}
  return {
    title: 'IntelliLaunch — Watch Launch',
    summary: 'Targeting fashion-conscious millennials and practical professionals with a versatile watch lineup. Sample market and roadmap details below.',
    market_research: {
      target_customers: [
        {segment: 'Fashion-conscious millennials (25-35)', demographics: 'Urban, social, income $50k-$100k', needs: 'Stylish, affordable, versatile watches', opportunity: 'Collaborate with fashion influencers for limited-edition drops.', preferred_brands: ['Fossil', 'Michael Kors'], buying_behavior: 'Responds to social proof, seasonal trends, and curated collections.'},
        {segment: 'Practical professionals (35-55)', demographics: 'Career-oriented, value quality', needs: 'Reliable, durable watches', opportunity: 'Bundle extended warranties with core models to emphasize dependability.', preferred_brands: ['Citizen', 'Seiko'], buying_behavior: 'Research-driven, consults expert reviews and brick-and-mortar associates.'},
        {segment: 'Athletic individuals (18-45)', demographics: 'Active, fitness-focused', needs: 'Water-resistant, performance features', opportunity: 'Launch a sport line with biometric tracking integrations.', preferred_brands: ['Garmin', 'Apple'], buying_behavior: 'Compares technical specs and seeks community feedback before purchase.'}
      ],
      competitors: [
        {brand:'Casio',positioning:'Affordable, durable',strengths:'Wide range',weaknesses:'Less fashionable'},
        {brand:'Fossil',positioning:'Fashionable',strengths:'Stylish designs',weaknesses:'Quality inconsistency'},
        {brand:'Apple Watch',positioning:'Smartwatch',strengths:'Advanced features',weaknesses:'High price'}
      ],
      market_size: {TAM:'$80B',SAM:'$5B (affordable watches)',SOM:'$20M (3 years)'}
    },
    roadmap: [
      {phase:'Design & Prototyping',duration:'2 months',milestones:['Define segments','Design concepts','Prototypes','User testing','Refine designs']},
      {phase:'Manufacturing & Sourcing',duration:'3 months',milestones:['Find manufacturers','Select supplier','Source materials','Finalize specs','Produce small batch']},
      {phase:'Sales & Distribution',duration:'2 months',milestones:['Setup e-commerce','Retail partnerships','Pre-orders','Launch']}
    ],
    pricing: {tiers:[{type:'Basic',cost:'$50',price:'$150'},{type:'Mid-range',cost:'$100',price:'$300'},{type:'Premium',cost:'$150',price:'$450'}]},
    financials: {year_1:'$500,000',year_2:'$1,500,000',year_3:'$3,000,000',profit_margin:'30%'}
  };
})();
// note: when integrating with a real backend, remove the localStorage-backed mock and fetch live data

const reportMeta = (function(){
  try{ const raw = localStorage.getItem('intelli_meta'); if(raw) return JSON.parse(raw); }catch(e){}
  return {};
})();

// helper to generate placeholder analyst images (uses picsum.photos seeded images)
function avatarFor(seed) {
  const clean = encodeURIComponent(String(seed).replace(/\s+/g,'-').toLowerCase());
  return `https://picsum.photos/seed/${clean}/96/96`;
}

// return an inline SVG icon string wrapped in a container for known segments
function iconFor(seed){
  const s = String(seed||'').toLowerCase();
  let svg = '';
  if(/millennial|fashion|style|stylish|fashion-conscious/.test(s)){
    // sunglasses / fashion icon
    svg = `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 9c1 2 3 3 6 3s5-1 6-3" stroke="white" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M2 12v1a3 3 0 003 3h2" stroke="white" stroke-width="1.2" opacity="0.9"/><path d="M22 12v1a3 3 0 01-3 3h-2" stroke="white" stroke-width="1.2" opacity="0.9"/></svg>`;
  } else if(/professional|professional|professions|career|professional-oriented|practical/.test(s)){
    // tie icon for professionals
    svg = `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 2l3 6-3 4-3-4 3-6z" fill="white" opacity="0.95"/><path d="M9 12l-4 8 7-2 7 2-4-8" stroke="white" stroke-width="0.9" fill="none" opacity="0.9"/></svg>`;
  } else if(/athletic|fitness|athlete|sport|active|dumbbell/.test(s)){
    // dumbbell icon
    svg = `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="2" y="9" width="3" height="6" rx="0.8" fill="white"/><rect x="19" y="9" width="3" height="6" rx="0.8" fill="white"/><rect x="6.5" y="10.5" width="11" height="3" rx="1.2" fill="white" opacity="0.95"/></svg>`;
  } else {
    // fallback simple watch icon or circle
    svg = `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="8" stroke="white" stroke-width="1.4"/><path d="M12 8v4l2 2" stroke="white" stroke-width="1.2" stroke-linecap="round"/></svg>`;
  }
  return `<div class="icon-svg" aria-hidden="true">${svg}</div>`;
}

// small radial pie indicator (returns inline svg) - percent 0..100
function miniPie(percent, color){
  const p = Math.max(0, Math.min(100, Number(percent)||0));
  const r = 16;
  const c = 2 * Math.PI * r;
  const dash = (p/100) * c;
  const offset = Math.round(c - dash);
  const stroke = color || 'url(#prog)';
  return `<svg class="mini-pie" viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs><linearGradient id="mini" x1="0" x2="1"><stop offset="0%" stop-color="#06b6d4"/><stop offset="100%" stop-color="#ffbf4d"/></linearGradient></defs>
    <circle cx="18" cy="18" r="16" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="4" />
    <circle cx="18" cy="18" r="16" fill="none" stroke="${stroke}" stroke-width="4" stroke-linecap="round" transform="rotate(-90 18 18)" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${offset}" />
  </svg>`;
}

// small sparkline generator (returns inline SVG string)
function sparklineSVG(values, stroke="var(--accent)"){
  if(!values || values.length === 0) return '';
  const uid = Math.random().toString(36).slice(2,8);
  const w = 100, h = 36, padding = 6;
  const max = Math.max(...values), min = Math.min(...values);
  const range = max - min || 1;
  const pts = values.map((v,i)=>{
    const x = padding + (i/(values.length-1))*(w-padding*2);
    const y = padding + (1 - (v-min)/range)*(h-padding*2);
    return {x,y};
  });
  const points = pts.map(p=>`${p.x},${p.y}`).join(' ');
  // area polygon (baseline to bottom)
  const areaPoints = [`${padding},${h-padding}`, ...pts.map(p=>`${p.x},${p.y}`), `${w-padding},${h-padding}`].join(' ');
  const gradId = `gsp_${uid}`;
  const filterId = `filt_${uid}`;
  // small grid lines at 25/50/75%
  const gridLines = [0.25,0.5,0.75].map(fr=>{
    const y = padding + (1-fr)*(h-padding*2);
    return `<line x1="${padding}" y1="${y}" x2="${w-padding}" y2="${y}" stroke="rgba(255,255,255,0.02)" stroke-width="1" />`;
  }).join('');

  return `<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="${gradId}" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0%" stop-color="rgba(6,182,212,0.18)" />
        <stop offset="100%" stop-color="rgba(124,58,237,0.02)" />
      </linearGradient>
      <filter id="${filterId}" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="rgba(0,0,0,0.45)" />
      </filter>
    </defs>
    <rect x="0" y="0" width="${w}" height="${h}" fill="transparent" rx="6" />
    ${gridLines}
    <g filter="url(#${filterId})">
      <polygon points="${areaPoints}" fill="url(#${gradId})" opacity="0.9" />
    </g>
    <polyline fill="none" stroke="${stroke}" stroke-width="2.6" points="${points}" stroke-linecap="round" stroke-linejoin="round" />
    <circle cx="${pts[pts.length-1].x}" cy="${pts[pts.length-1].y}" r="2.2" fill="${stroke}" />
  </svg>`;
}

// larger chart for modal: line chart with fake axes
function bigLineChart(values, color){
  const w = 520, h = 160, padding = 36;
  const max = Math.max(...values), min = Math.min(...values);
  const range = max - min || 1;
  const pts = values.map((v,i)=>{
    const x = padding + (i/(values.length-1))*(w-padding*2);
    const y = padding + (1 - (v-min)/range)*(h-padding*2);
    return `${x},${y}`;
  }).join(' ');
  // simple axis ticks and labels
  const yTicks = [0.0,0.25,0.5,0.75,1.0].map(fr=>{
    const y = padding + (1-fr)*(h-padding*2);
    const v = Math.round(min + fr*range);
    return `<g class="tick"><line x1="${padding}" y1="${y}" x2="${w-padding}" y2="${y}" stroke="rgba(255,255,255,0.04)" stroke-width="1" /><text x="${8}" y="${y+4}" fill="rgba(255,255,255,0.6)" font-size="11">${v}</text></g>`;
  }).join('');

  return `<div class="big-chart big-line"><svg viewBox="0 0 ${w} ${h}" width="100%" height="160" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect x="0" y="0" width="${w}" height="${h}" fill="transparent" rx="8" />
    <g class="ygrid">${yTicks}</g>
    <polyline fill="none" stroke="${color||'#06b6d4'}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${pts}" />
    <circle cx="${padding}" cy="${h-padding}" r="3" fill="rgba(255,255,255,0.06)" />
  </svg></div>`;
}

// larger pie for modal
function bigPie(percent, color){
  const p = Math.max(0, Math.min(100, Number(percent)||0));
  const r = 48; const c = 2 * Math.PI * r; const dash = (p/100)*c; const offset = Math.round(c - dash);
  return `<div class="big-chart big-pie" aria-hidden="true">
    <svg viewBox="0 0 120 120" width="120" height="120" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="bigg" x1="0" x2="1"><stop offset="0%" stop-color="#06b6d4"/><stop offset="100%" stop-color="#ffbf4d"/></linearGradient></defs>
      <circle cx="60" cy="60" r="48" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="12" />
      <circle cx="60" cy="60" r="48" fill="none" stroke="${color||'url(#bigg)'}" stroke-width="12" stroke-linecap="round" transform="rotate(-90 60 60)" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${offset}" />
      <text x="60" y="66" text-anchor="middle" fill="#fff" font-size="18" font-weight="700">${p}%</text>
    </svg>
  </div>`;
}

// modal helper
function showModal(title, html, options){
  // create backdrop; returns the element and optionally invokes onClose when removed
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <h3>${title}</h3>
        <button class="close-btn" id="modalClose">Close</button>
      </div>
      <div class="modal-body">${html}</div>
    </div>
  `;
  document.body.appendChild(backdrop);
  // remove any internal 'More' buttons cloned into the modal to avoid nested actions
  try{
    backdrop.querySelectorAll('.more-btn').forEach(m=>m.remove());
  }catch(e){}
  // wire expand chevrons inside the modal (cloned content won't have listeners)
  try{
    backdrop.querySelectorAll('.expand-milestones').forEach(btn=>{
      const head = btn.closest('.modal-card-head');
      const details = head ? head.parentElement.querySelector('.modal-card-details') : backdrop.querySelector('.modal-card-details');
      btn.addEventListener('click',(e)=>{
        const expanded = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', (!expanded).toString());
        if(details) details.classList.toggle('show-milestones', !expanded);
      });
      btn.addEventListener('keydown',(e)=>{
        if(e.key === 'Enter' || e.key === ' ') { e.preventDefault(); btn.click(); }
      });
    });
  }catch(e){}
  const close = () => {
    try{ if(options && typeof options.onClose === 'function') options.onClose(); }catch(e){}
    backdrop.remove();
  };
  const modalCloseBtn = backdrop.querySelector('#modalClose');
  if(modalCloseBtn) modalCloseBtn.addEventListener('click', close);
  backdrop.addEventListener('click', (e)=>{ if(e.target === backdrop) close(); });
  return backdrop;
}

// DOM references
const slidesRoot = document.getElementById('slides');
const summaryText = document.getElementById('summaryText');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const summaryCircle = document.getElementById('summaryProgressCircle');
const footnoteEl = document.getElementById('dataSourceFootnote');

let currentSlide = 0;
let slides = [];

function updateFootnote(){
  if(!footnoteEl) return;
  const source = reportMeta && reportMeta.source;
  let text;
  if(source === 'model'){
    text = 'Demo • Report data generated live via Gemini API';
    if(reportMeta.attempt && Number(reportMeta.attempt) > 1){
      text += ` (retry ${reportMeta.attempt})`;
    }
  } else if(source === 'model-raw'){
    text = 'Demo • Gemini output required cleanup — displaying sanitized report';
    if(reportMeta.error){
      text += ` (reason: ${reportMeta.error})`;
    }
  } else if(source === 'mock'){
    const reason = (reportMeta.error || '').trim();
    const trimmed = reason && reason.length > 120 ? reason.slice(0,117) + '…' : reason;
    text = trimmed ? `Demo • Model unavailable — ${trimmed}` : 'Demo • Model unavailable — showing fallback demo report';
  } else {
    text = 'Demo • Showing built-in sample report (generate a new request for live data)';
  }
  footnoteEl.textContent = text;
}

function createSlide(title, htmlContent) {
  const el = document.createElement('article');
  el.className = 'slide';
  el.innerHTML = `
    <h2>${title}</h2>
    <div class="content">${htmlContent}</div>
  `;
  return el;
}

function render() {
  // populate summary (will update per-slide in updateSlides)
  summaryText.textContent = sampleData.summary;



  // Slide 0: Intro
  const introHtml = `
    <div class="intro">
      <h1>${sampleData.title}</h1>
      <p>${sampleData.summary}</p>
      <div class="meta">Preview • Generated sample report</div>
      <div style="margin-top:8px">
        <button class="start-btn" id="startBtn">Start Report</button>
      </div>
    </div>
  `;
  slidesRoot.appendChild(createSlide('', introHtml));

  // Slide 1: Market Overview
  const marketHtml = `
    <p class="muted">Market size estimates — 
      <span>TAM: <strong>${sampleData.market_research.market_size.TAM}</strong>
        <span class="info-icon">i<span class="tooltip">TAM: Total Addressable Market — total demand for the product.</span></span>
      </span>
      • <span>SAM: <strong>${sampleData.market_research.market_size.SAM}</strong>
        <span class="info-icon">i<span class="tooltip">SAM: Serviceable Available Market — portion of TAM your product can serve.</span></span>
      </span>
      • <span>SOM: <strong>${sampleData.market_research.market_size.SOM}</strong>
        <span class="info-icon">i<span class="tooltip">SOM: Serviceable Obtainable Market — realistic share you can capture.</span></span>
      </span>
    </p>
    <div class="cards">${sampleData.market_research.target_customers.map((tc,idx)=>{
      // synthetic metrics for demo
      const values = [Math.random()*0.6+0.4, Math.random()*0.6+0.4, Math.random()*0.6+0.4, Math.random()*0.6+0.4, Math.random()*0.6+0.4].map(v=>Math.round(v*100));
      const avg = Math.round(values.reduce((a,b)=>a+b,0)/values.length);
      const opportunity = (tc.opportunity && tc.opportunity.trim()) ? tc.opportunity.trim() : 'Opportunity insight not provided';
      const brandList = Array.isArray(tc.preferred_brands)
        ? tc.preferred_brands.filter(b=>b && String(b).trim()).map(b=>String(b).trim()).join(', ')
        : ((tc.preferred_brands && String(tc.preferred_brands).trim()) || 'Not enough category-specific data');
      const buyingBehavior = (tc.buying_behavior && tc.buying_behavior.trim()) ? tc.buying_behavior.trim() : 'Buying behavior insight not provided';
      return `
      <div class="card fadeIn" tabindex="0" data-type="customer" data-index="${idx}">
        <div class="content-layer">
          <div class="card-head">
            ${iconFor(tc.segment)}
            <div>
              <h4>${tc.segment}</h4>
              <p class="muted">${tc.demographics}</p>
              <p>${tc.needs}</p>
            </div>
          </div>
        </div>
        <div class="details" aria-hidden="true">
          <div class="title">Opportunity & Recommendation</div>
          <p>Opportunity: ${opportunity}</p>
          <p><strong>Top brands preferred:</strong> ${brandList}</p>
          <p><strong>Key buying behavior:</strong> ${buyingBehavior}</p>
          <div class="detail-metrics">
            ${sparklineSVG(values)}
            ${miniPie(avg)}
            <div style="display:flex;flex-direction:column;gap:6px;margin-left:8px;min-width:80px">
              <div class="kpi">Interest: ${avg}%</div>
              <div class="muted">Search trend: +${Math.round((values[values.length-1]-values[0])/Math.max(1,values[0])*100)}%</div>
              <div class="progress-meter" aria-hidden="true"><div class="progress-fill" data-percent="${avg}"></div></div>
            </div>
          </div>
        </div>
        <button class="more-btn card-more" data-type="customer" data-index="${idx}">More</button>
      </div>`
    }).join('')}</div>
  `;
  slidesRoot.appendChild(createSlide('Market Overview', marketHtml));

  // Slide 2: Competitive Landscape
  const compHtml = `
    <div class="cards">${sampleData.market_research.competitors.map((c,idx)=>{
      const values = [60,62,58,61,63].map(v=>v + Math.round(Math.random()*6-3));
      const avg = Math.round(values.reduce((a,b)=>a+b,0)/values.length);
      return `
      <div class="card fadeIn" tabindex="0" data-type="competitor" data-index="${idx}">
        <div class="content-layer">
          <div class="card-head">
            ${iconFor(c.brand)}
            <div>
              <h4>${c.brand}</h4>
              <p class="muted">${c.positioning}</p>
              <p><strong>Strengths:</strong> ${c.strengths}</p>
              <p><strong>Weaknesses:</strong> ${c.weaknesses}</p>
            </div>
          </div>
        </div>
        <div class="details" aria-hidden="true">
          <div class="title">Competitive Insight</div>
          <p>Action: Monitor pricing promos and emphasize unique design elements in marketing to differentiate.</p>
          <p><strong>Distribution strength:</strong> High online marketplace presence.</p>
          <div class="detail-metrics">
            ${sparklineSVG(values,'#ffd166')}
            ${miniPie(avg,'#ffd166')}
            <div style="display:flex;flex-direction:column;gap:6px;margin-left:8px;min-width:80px">
              <div class="kpi">Share est: ${avg}%</div>
              <div class="muted">Recent promo activity detected</div>
              <div class="progress-meter" aria-hidden="true"><div class="progress-fill" data-percent="${avg}"></div></div>
            </div>
          </div>
        </div>
        <button class="more-btn card-more" data-type="competitor" data-index="${idx}">More</button>
      </div>`
    }).join('')}</div>
  `;
  slidesRoot.appendChild(createSlide('Competitive Landscape', compHtml));

  // Slide 3: Roadmap
  const roadmapHtml = `
    <div class="cards">${sampleData.roadmap.map((r,idx)=>{
      const values = [0,20,40,60,80,100].slice(0,5).map(v=>v + Math.round(Math.random()*8-4));
      return `
      <div class="card fadeIn" tabindex="0" data-type="roadmap" data-index="${idx}">
        <div class="card-head">
          <div style="margin-right:12px;flex:0 0 auto">
            <div class="icon-badge cyan">${r.phase.split(' ')[0]}</div>
          </div>
          <div style="margin-left:0;flex:1">
            <h4>${r.phase} <span class="muted">(${r.duration})</span></h4>
            <p class="muted">${r.milestones.length} milestones</p>
          </div>
          <button class="expand-milestones" aria-expanded="false" title="Show milestones">▾</button>
        </div>
        <div class="details" aria-hidden="true">
          <div class="title">Roadmap Snapshot</div>
          <p>Next milestone: <strong>${r.milestones[0]}</strong></p>
          <ul class="milestones">
            ${r.milestones.map((m,i)=>`<li style="--i:${i}">${m}</li>`).join('')}
          </ul>
          <div class="detail-metrics">
            ${sparklineSVG(values)}
            <div style="display:flex;flex-direction:column;gap:4px;margin-left:6px">
              <div class="kpi">Completion est: ${values[values.length-1]}%</div>
              <div class="muted">Lead: Product Team</div>
            </div>
          </div>
        </div>
        <button class="more-btn card-more" data-type="roadmap" data-index="${idx}">More</button>
      </div>`
    }).join('')}</div>
  `;
  slidesRoot.appendChild(createSlide('Roadmap & Milestones', roadmapHtml));

  // Slide 4: Pricing & Financials
  const pricingHtml = `
    <div class="cards">${sampleData.pricing.tiers.map((t,idx)=>{
      const values = [30,45,60,55,70].map(v=>v + Math.round(Math.random()*10-5));
      const estSales = Math.round(1000 + Math.random()*4000);
      return `
      <div class="card fadeIn" tabindex="0" data-type="pricing" data-index="${idx}">
        <div class="card-head">
          <div class="icon-badge amber">${t.type.charAt(0)}</div>
          <div style="margin-left:12px;flex:1">
            <h4>${t.type} <span class="muted">(${t.price})</span></h4>
            <p class="muted">Cost: ${t.cost}</p>
          </div>
        </div>
        <div class="details" aria-hidden="true">
          <div class="title">Pricing Snapshot</div>
          <p>Estimated monthly sales: <strong>${estSales}</strong></p>
          <div class="detail-metrics">
            ${sparklineSVG(values,'#a78bfa')}
            <div style="display:flex;flex-direction:column;gap:4px;margin-left:6px">
              <div class="kpi">Avg demand: ${Math.round(values.reduce((a,b)=>a+b,0)/values.length)}%</div>
              <div class="muted">Margin target: ${sampleData.financials.profit_margin}</div>
            </div>
          </div>
        </div>
        <button class="more-btn card-more" data-type="pricing" data-index="${idx}">More</button>
      </div>`
    }).join('')}</div>
    <div style="margin-top:14px"><strong>Financial Projections:</strong>
      <p class="muted">Year 1: ${sampleData.financials.year_1} • Year 2: ${sampleData.financials.year_2} • Year 3: ${sampleData.financials.year_3}</p>
      <p class="muted">Projected profit margin: ${sampleData.financials.profit_margin}</p>
    </div>
  `;
  slidesRoot.appendChild(createSlide('Pricing & Financials', pricingHtml));

  slides = Array.from(document.querySelectorAll('.slide'));
  // wire intro start button (if present)
  const startBtn = document.getElementById('startBtn');
  if (startBtn) startBtn.addEventListener('click', ()=>{ currentSlide = 1; updateSlides(); });
  // wire 'More' buttons for modal details
  setTimeout(()=>{
    document.querySelectorAll('.more-btn').forEach(b=>{
      b.addEventListener('click',(e)=>{
        const type = b.getAttribute('data-type');
        const idx = Number(b.getAttribute('data-index'));
        const cardEl = b.closest('.card');
        let title = 'Details';
        let html = '';
        if(type === 'customer'){
          const tc = sampleData.market_research.target_customers[idx];
          title = `${tc.segment} — Deep Dive`;
          // keep a small text header; details (charts) will be cloned below if available
          html = `<p class="muted">${tc.demographics}</p><p>${tc.needs}</p><h4>Strategy</h4><p>Use targeted creatives and micro-influencers; offer limited edition colorways to test price sensitivity.</p><h4>Estimated impact</h4><p class="muted">+12-18% pre-order conversion (model estimate)</p>`;
        } else if(type === 'competitor'){
          const c = sampleData.market_research.competitors[idx];
          title = `${c.brand} — Competitive Notes`;
          html = `<p class="muted">${c.positioning}</p><p><strong>Strengths:</strong> ${c.strengths}</p><p><strong>Weaknesses:</strong> ${c.weaknesses}</p><h4>Recommendation</h4><p class="muted">Track weekly pricing and place limited-time bundles on launch to undercut seasonal promotions.</p>`;
        } else if(type === 'roadmap'){
          const r = sampleData.roadmap[idx];
          title = `${r.phase} — Roadmap Details`;
          html = `<p class="muted">Duration: ${r.duration}</p><h4>Milestones</h4><ul>${r.milestones.map(m=>`<li class="muted">${m}</li>`).join('')}</ul><h4>Notes</h4><p class="muted">Assign owners and track weekly progress against milestones.</p>`;
        } else if(type === 'pricing'){
          const t = sampleData.pricing.tiers[idx];
          title = `${t.type} — Pricing Deep Dive`;
          html = `<p class="muted">Cost: ${t.cost} • Price: ${t.price}</p><h4>Recommendations</h4><p class="muted">Consider introductory bundle discounts for mid-range tier to boost adoption.</p><h4>Forecast</h4><p class="muted">Estimate monthly sales and margin scenarios available in the full report.</p>`;
        }

        // If the card DOM exists, clone its .details to include the charts/metrics inside the modal.
        let modalBodyHtml = html;
        if(cardEl){
          const det = cardEl.querySelector('.details');
          if(det){
            // clone detail DOM to preserve inline SVGs and chart markup
            modalBodyHtml = `<div class="modal-card-head">${cardEl.querySelector('.card-head')?.innerHTML || ''}</div><div class="modal-card-details">${det.innerHTML}</div>`;
          }
        }

        // append larger fake charts to the modal so users can inspect visuals
        try{
          // create a small synthetic dataset for display in the modal
          const chartVals = Array.from({length:8}).map(()=>Math.round(30 + Math.random()*70));
          const avgVal = Math.round(chartVals.reduce((a,b)=>a+b,0)/chartVals.length);
          let color = null;
          if(type === 'competitor') color = '#ffd166';
          if(type === 'pricing') color = '#a78bfa';
          const chartsHtml = `<div class="modal-charts">${bigLineChart(chartVals, color)}${bigPie(avgVal, color)}<div class="chart-legend"><small class="muted">Note: charts are synthetic demo data</small></div></div>`;
          modalBodyHtml += chartsHtml;
        }catch(e){ /* ignore if chart helpers fail */ }
        // pin the card so its expanded details remain visible while the modal is open
        if(cardEl) cardEl.classList.add('pinned');
        showModal(title, modalBodyHtml, { onClose: ()=>{ if(cardEl) cardEl.classList.remove('pinned'); } });
      });
    });
    // wire expand chevron for roadmap milestones
    document.querySelectorAll('.expand-milestones').forEach(btn=>{
      btn.addEventListener('click', (e)=>{
        const card = btn.closest('.card');
        const expanded = btn.getAttribute('aria-expanded') === 'true';
        if(card){
          card.classList.toggle('show-milestones', !expanded);
        }
        btn.setAttribute('aria-expanded', (!expanded).toString());
      });
    });
  }, 80);
  // animate progress fills and icons on slides when visible
  setTimeout(()=>{
    // stagger icon entrance
    slides.forEach((sl,si)=>{
      const icons = sl.querySelectorAll('.avatar, .icon-badge');
      icons.forEach((ic,idx)=>{
        setTimeout(()=>ic.classList && ic.classList.add('in','icon-animate'), 150 + idx*80 + si*40);
      });
    });
  }, 120);
  updateSlides();
}

function updateSlides() {
  slides.forEach((s,i)=>{
    s.classList.toggle('active', i===currentSlide);
    // apply subtle stagger animation on active slide children
    if(i===currentSlide){
      Array.from(s.querySelectorAll('.card, .metric')).forEach((c,idx)=>{
        c.style.animationDelay = `${idx*80}ms`;
        c.classList.add('fadeIn');
      });
    }
  });
  // If intro slide is active (index 0) show 0% in the summary area.
  // Note: the linear slide progress bar was removed; we update only the circular summary indicator and the sidebar text.
  if (currentSlide === 0) {
    summaryText.textContent = sampleData.title;
    prevBtn.disabled = true;
  } else {
    // restore summary to the sample summary text
    summaryText.textContent = sampleData.summary;
    prevBtn.disabled = false;
  }
  // animate progress bars inside the active slide
  const active = slides[currentSlide];
  if(active){
    Array.from(active.querySelectorAll('.progress-fill')).forEach((pf, i)=>{
      const percent = pf.getAttribute('data-percent') || '60';
      // small stagger
      setTimeout(()=>{ pf.style.width = (percent) + '%'; }, i*120 + 80);
    });
  }
  // update circular summary indicator to match linear progress
  try{
    if(summaryCircle){
      const reportSlides = slides.length - 1;
      const pct = currentSlide === 0 ? 0 : Math.round(((currentSlide) / reportSlides) * 100);
      // circle circumference for r=28 is 2*pi*28 ~= 175.93
      const circumference = 2 * Math.PI * 28;
      const offset = Math.round(circumference - (pct/100) * circumference);
      summaryCircle.style.strokeDashoffset = offset;
    }
  }catch(e){/* ignore */}
}

prevBtn.addEventListener('click',()=>{ currentSlide = Math.max(0,currentSlide-1); updateSlides(); });
nextBtn.addEventListener('click',()=>{ currentSlide = Math.min(slides.length-1,currentSlide+1); updateSlides(); });

// Keyboard navigation
document.addEventListener('keydown', (e)=>{
  if(e.key === 'ArrowRight') nextBtn.click();
  if(e.key === 'ArrowLeft') prevBtn.click();
});

// Initialize the demo UI
updateFootnote();
render();

/*
Integration notes / where to call the API:

1) When integrating with a backend, replace sampleData assignment above with an async fetch pattern, e.g.:

   // API call example (replace with actual endpoint):
   // async function loadReport(launchId) {
   //   // API: getProductLaunchReport(launchId)
   //   const report = await fetch(`/api/reports/${launchId}`).then(r=>r.json());
   //   // API: fetchMarketResearch(report.id)
   //   const market = await fetch(`/api/reports/${report.id}/market`).then(r=>r.json());
   //   // merge into page model and call renderFrom(reportModel)
   // }

2) If you have granular APIs for roadmap / pricing /financials, call them in parallel and combine results:

   // API: fetchRoadmap(launchId), fetchPricing(launchId), fetchFinancials(launchId)

3) For live updates (e.g., progress or new competitor intel), open a WebSocket or polling connection to update `sampleData` and call updateSlides() after applying new data.

*/
