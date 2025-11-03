// Simple demo server to proxy/generate product-launch reports.
// IMPORTANT: Do NOT store real API keys in source code. Use environment variables.
require('dotenv').config();
const express = require('express');
const path = require('path');
const app = express();
const port = process.env.PORT || 3000;
app.use(express.json());
// simple CORS for local development
app.use((req,res,next)=>{
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if(req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// serve the static frontend from the same origin to avoid CORS headaches
app.use(express.static(path.join(__dirname)));

// System prompt used when calling the model (example for Gemini-like models).
const SYSTEM_PROMPT = `You are IntelliLaunch, an expert product launch intelligence analyst. ALWAYS reply with a single JSON object whose structure exactly matches the schema below. Respond in English, keep wording concise, and focus on actionable insights that align with the user's product idea.

SCHEMA (all keys required):
{
  "title": "Short launch headline",
  "summary": "2-3 sentence executive summary",
  "market_research": {
    "target_customers": [
      { "segment": "Customer segment name", "demographics": "Key attributes", "needs": "Primary needs", "opportunity": "Specific go-to-market opportunity", "preferred_brands": ["Relevant brand 1", "Relevant brand 2"], "buying_behavior": "Short buying behavior insight" },
      ... at least 2 items
    ],
    "competitors": [
      { "brand": "Competitor name", "positioning": "Market positioning", "strengths": "Key strengths", "weaknesses": "Notable weaknesses" },
      ... at least 2 items
    ],
    "market_size": {
      "TAM": "Total addressable market (include currency)",
      "SAM": "Serviceable available market (include currency)",
      "SOM": "Serviceable obtainable market (include currency)"
    }
  },
  "roadmap": [
    { "phase": "Phase name", "duration": "Timeline (e.g. '2 months')", "milestones": ["Milestone 1", "Milestone 2", ... at least 3] },
    ... at least 2 items
  ],
  "pricing": {
    "tiers": [
      { "type": "Tier name", "cost": "Estimated unit cost (include currency)", "price": "Planned price (include currency)" },
      ... at least 2 items
    ]
  },
  "financials": {
    "year_1": "Revenue forecast with currency",
    "year_2": "Revenue forecast with currency",
    "year_3": "Revenue forecast with currency",
    "profit_margin": "Estimated profit margin percentage"
  }
}

Rules:
- Never output markdown, comments, or surrounding prose. JSON only.
- Fill every field with product-specific, realistic values that align with the user's idea.
- Use currency symbols (e.g. $ or €) for financial values. Use concise plain text (no units in arrays unless requested).
- Ensure arrays contain at least the minimum number of items specified above.
- Avoid nulls or empty strings; provide reasoned estimates instead.
- The "title" should follow the pattern "IntelliLaunch — <product name>" when possible.
- Deduce the product category from USER_QUERY and keep every segment, competitor, brand, and recommendation within that category. If you cannot find a relevant brand, use "Not enough category-specific data" instead of unrelated examples.
- Make sure opportunities and pricing reference product features or delivery models that fit the user's idea (e.g., a pet product should cite pet-focused channels and brands).
- Each target customer must include an "opportunity" insight, a "buying_behavior" summary, and a "preferred_brands" array with at least two category-specific brands (or "Not enough category-specific data" if unknown).
- Keep the entire JSON under approximately 800 tokens: use concise sentences (<= 140 characters each) and avoid redundant adjectives.
- Return exactly 3 target_customers, exactly 3 competitors, exactly 3 roadmap phases, and exactly 3 pricing tiers to stay focused.
- Do not add explanatory prose outside of the JSON object and do not include trailing commentary after the closing brace.
`;

function generateMockReport(query){
  const title = `IntelliLaunch — ${query} Launch`;
  return {
    title,
    summary: `Sample report for launching ${query}. Target segments, competitors, roadmap, and pricing shown as demo data.`,
    market_research: {
      target_customers: [
        {segment: 'Early adopters', demographics: 'Tech-savvy, 20-35', needs: 'New features, design', opportunity: 'Offer limited-edition drops with smart integrations that showcase innovation.', preferred_brands: ['Apple', 'Dyson'], buying_behavior: 'Responds to product-led storytelling and beta access programs.'},
        {segment: 'Mainstream buyers', demographics: '25-50', needs: 'Value and reliability', opportunity: 'Bundle core product with accessories to reinforce everyday utility.', preferred_brands: ['Samsung', 'Sony'], buying_behavior: 'Research-driven, relies on retailer reviews and comparison content.'}
      ],
      competitors: [
        {brand:'Competitor A',positioning:'Affordable',strengths:'Wide reach',weaknesses:'Low margins'},
        {brand:'Competitor B',positioning:'Premium',strengths:'Brand cachet',weaknesses:'High price'}
      ],
      market_size: {TAM:'$10B',SAM:'$1.2B',SOM:'$25M'}
    },
    roadmap: [
      {phase:'Design',duration:'1.5 months',milestones:['Concept','Prototype','User tests']},
      {phase:'Manufacturing',duration:'3 months',milestones:['Supplier selection','Pilot run','QA']}
    ],
    pricing: {tiers:[{type:'Entry',cost:'$30',price:'$99'},{type:'Pro',cost:'$70',price:'$199'}]},
    financials: {year_1:'$250,000',year_2:'$900,000',year_3:'$2,000,000',profit_margin:'28%'},
    generated_for: query
  };
}

const MAX_MODEL_ATTEMPTS = 2;

function sanitizeModelText(input){
  if(!input) return '';
  let text = String(input).trim();
  text = text.replace(/^```(?:json)?\s*/i, '');
  text = text.replace(/```$/i, '');
  return text.trim();
}

function extractJSONCandidate(raw){
  if(!raw) return null;
  const cleaned = sanitizeModelText(raw);
  try{ return JSON.parse(cleaned); }catch(e){}
  const match = cleaned.match(/{[\s\S]*}/);
  if(match){
    try{ return JSON.parse(match[0]); }catch(e){}
  }
  return null;
}

function extractTextFromResponse(json){
  if(!json) return '';
  const firstCandidate = Array.isArray(json.candidates) ? json.candidates[0] : null;
  if(firstCandidate){
    if(firstCandidate?.content?.parts){
      const parts = firstCandidate.content.parts.map(p=>p?.text || '').filter(Boolean).join('\n');
      if(parts) return parts;
    }
    if(typeof firstCandidate.output === 'string') return firstCandidate.output;
    if(typeof firstCandidate.content === 'string') return firstCandidate.content;
    if(typeof firstCandidate.text === 'string') return firstCandidate.text;
  }
  if(Array.isArray(json.output) && json.output[0]?.content){
    return Array.isArray(json.output[0].content) ? json.output[0].content.join('\n') : json.output[0].content;
  }
  if(typeof json.text === 'string') return json.text;
  return '';
}

function ensureString(value, fallback){
  return (typeof value === 'string' && value.trim()) ? value.trim() : fallback;
}

function ensureArray(value){
  return Array.isArray(value) ? value : [];
}

function normalizeReport(data, query){
  const report = {};
  report.title = ensureString(data?.title, `IntelliLaunch — ${query} Launch`);
  report.summary = ensureString(data?.summary, `Generated overview for launching ${query}.`);

  const targetCustomers = ensureArray(data?.market_research?.target_customers).map(item=>({
    segment: ensureString(item?.segment, 'Primary customer segment'),
    demographics: ensureString(item?.demographics, 'Key demographics not specified'),
    needs: ensureString(item?.needs, 'Primary needs not specified'),
    opportunity: ensureString(item?.opportunity, `Highlight how ${query} uniquely solves this segment's needs.`),
    preferred_brands: ensureArray(item?.preferred_brands).map(b=>ensureString(b, '')).filter(Boolean),
    buying_behavior: ensureString(item?.buying_behavior, 'Buying behavior insight not provided')
  })).filter(Boolean);
  targetCustomers.forEach(tc=>{
    while(tc.preferred_brands.length < 2){
      tc.preferred_brands.push('Not enough category-specific data');
    }
  });
  while(targetCustomers.length < 3){
    targetCustomers.push({
      segment: `Primary audience for ${query}`,
      demographics: 'Demographics not provided',
      needs: 'Needs not provided',
      opportunity: `Explain why ${query} would excite this segment.`,
      preferred_brands: ['Not enough category-specific data','Not enough category-specific data'],
      buying_behavior: 'Buying behavior not provided'
    });
  }

  const competitors = ensureArray(data?.market_research?.competitors).map(item=>({
    brand: ensureString(item?.brand, 'Competitor'),
    positioning: ensureString(item?.positioning, 'Positioning not specified'),
    strengths: ensureString(item?.strengths, 'Strengths not specified'),
    weaknesses: ensureString(item?.weaknesses, 'Weaknesses not specified')
  })).filter(Boolean);
  while(competitors.length < 3){
    competitors.push({
      brand: `Key competitor in the ${query} space`,
      positioning: 'Positioning not provided',
      strengths: 'Strengths not provided',
      weaknesses: 'Weaknesses not provided'
    });
  }

  report.market_research = {
    target_customers: targetCustomers,
    competitors,
    market_size: {
      TAM: ensureString(data?.market_research?.market_size?.TAM, 'Not provided'),
      SAM: ensureString(data?.market_research?.market_size?.SAM, 'Not provided'),
      SOM: ensureString(data?.market_research?.market_size?.SOM, 'Not provided')
    }
  };

  const roadmap = ensureArray(data?.roadmap).map(item=>({
    phase: ensureString(item?.phase, 'Phase'),
    duration: ensureString(item?.duration, 'Timeline not provided'),
    milestones: ensureArray(item?.milestones).map(m=>ensureString(m, 'Milestone')).filter(Boolean)
  })).filter(Boolean);
  roadmap.forEach(item=>{
    if(!item.milestones.length){
      item.milestones = ['Define milestones','Execute plan','Review outcomes'];
    }
    while(item.milestones.length < 3){
      item.milestones.push('Add next milestone');
    }
  });
  while(roadmap.length < 3){
    roadmap.push({
      phase: `Phase ${roadmap.length+1}`,
      duration: 'Timeline not provided',
      milestones: ['Define requirements','Assemble team','Kick-off execution']
    });
  }
  report.roadmap = roadmap;

  const tiers = ensureArray(data?.pricing?.tiers).map(item=>({
    type: ensureString(item?.type, 'Tier'),
    cost: ensureString(item?.cost, 'Cost not provided'),
    price: ensureString(item?.price, 'Price not provided')
  })).filter(Boolean);
  while(tiers.length < 3){
    tiers.push({ type: `${query} Tier ${tiers.length+1}`, cost: 'Cost not provided', price: 'Price not provided' });
  }
  report.pricing = { tiers };

  report.financials = {
    year_1: ensureString(data?.financials?.year_1, 'Not provided'),
    year_2: ensureString(data?.financials?.year_2, 'Not provided'),
    year_3: ensureString(data?.financials?.year_3, 'Not provided'),
    profit_margin: ensureString(data?.financials?.profit_margin, 'Not provided')
  };

  report.generated_for = ensureString(data?.generated_for, query);
  return report;
}

function buildModelRequestBody(apiUrl, promptText){
  const url = (apiUrl || '').toLowerCase();
  const genConfig = { temperature: 0.25, maxOutputTokens: 3072 };
  if(url.includes(':generatecontent') || url.includes('/generatecontent')){
    return {
      contents: [{ role: 'user', parts: [{ text: promptText }]}],
      generationConfig: { ...genConfig, responseMimeType: 'application/json' }
    };
  }
  // default to legacy text-bison style payload
  return {
    prompt: { text: promptText },
    temperature: genConfig.temperature,
    maxOutputTokens: genConfig.maxOutputTokens
  };
}

async function callModelForReport(query){
  const apiUrl = process.env.GENERATIVE_API_URL || `https://generativelanguage.googleapis.com/v1beta2/models/text-bison-001:generateText?key=${process.env.GENERATIVE_API_KEY}`;
  let lastRaw = null;
  for(let attempt=1; attempt<=MAX_MODEL_ATTEMPTS; attempt++){
    const reminder = attempt > 1 ? '\nREMINDER: Your last reply was invalid JSON. Respond with JSON ONLY that matches the schema.' : '';
    const promptText = `${SYSTEM_PROMPT}\n\nUSER_QUERY:\n${query}\n${reminder}\nReturn JSON now.`;
    const body = buildModelRequestBody(apiUrl, promptText);
    const response = await fetch(apiUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if(!response.ok){
      const errText = await response.text();
      throw new Error(`Model request failed (${response.status}): ${errText}`);
    }
    const json = await response.json();
    const text = extractTextFromResponse(json);
    lastRaw = text || JSON.stringify(json);
    const parsed = extractJSONCandidate(text);
    if(parsed){
      return { report: normalizeReport(parsed, query), raw: lastRaw, attempt };
    }
  }
  return { report: null, raw: lastRaw, error: 'Model response was not valid JSON.' };
}

app.post('/api/generate', async (req, res) => {
  const q = (req.body && req.body.query) ? String(req.body.query).slice(0,300) : 'Unnamed Product';
  // If a GENERATIVE_API_KEY (and optional GENERATIVE_API_URL) is provided in .env,
  // attempt to call the model. Otherwise fall back to a mocked report.
  let lastErrorMessage = null;
  if(process.env.GENERATIVE_API_KEY){
    try{
      const result = await callModelForReport(q);
      if(result.report){
        return res.json({ ok:true, report: result.report, meta:{ system_prompt: SYSTEM_PROMPT, source: 'model', attempt: result.attempt || 1 } });
      }
      if(result.raw){
        const meta = { system_prompt: SYSTEM_PROMPT, source: 'model-raw', raw: result.raw };
        if(result.error) meta.error = result.error;
        return res.json({ ok:true, report: normalizeReport({}, q), meta });
      }
    }catch(err){
      console.error('Model call failed', err);
      lastErrorMessage = err?.message ? String(err.message).slice(0, 240) : 'Unknown error calling model';
      // fallthrough to mock
    }
  }

  // fallback mock report
  const report = generateMockReport(q);
  const meta = { system_prompt: SYSTEM_PROMPT, source: 'mock' };
  if(lastErrorMessage) meta.error = lastErrorMessage;
  res.json({ ok:true, report, meta });
});

app.get('/health', (req,res)=>res.json({ok:true, env: !!process.env.GENERATIVE_API_KEY}));

app.listen(port, ()=>{ console.log(`Demo server listening on http://localhost:${port}`); });
