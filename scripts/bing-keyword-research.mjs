import { writeFileSync, appendFileSync } from 'node:fs';
const key = process.env.BING_WEBMASTER_API_KEY;
if (!key) { console.error('Missing BING_WEBMASTER_API_KEY repository secret.'); process.exit(1); }
const markets = {
  us: ['en-US', 'United States'],
  in: ['en-IN', 'India'],
  gb: ['en-GB', 'United Kingdom']
};
const selected = process.env.BING_MARKET || 'us';
const targets = selected === 'us-in' ? ['us','in'] : [selected];
if (targets.some(c => !markets[c])) { console.error('Invalid market.'); process.exit(1); }
const keywords = [
  'firebase',
  'firebase auth',
  'firebase authentication',
  'react firebase',
  'nextjs firebase',
  'react authentication',
  'firebase authentication react',
  'next js firebase authentication',
  'firebase auth nextjs app router',
  'firebase authentication vite',
  'firebase authentication components',
  'firebase email password authentication',
  'firebase google sign in react',
  'firebase phone authentication react',
  'firebase password reset react',
  'firebase email verification react',
  'firebase auth context react',
  'firebase protected routes react',
  'firebase github authentication react',
  'firebase authentication typescript'
];
const results = [];
const csv = value => '"' + String(value ?? '').replaceAll('"','""') + '"';
function normalizeDate(value) {
  const match = /^\/Date\((-?\d+)(?:[+-]\d{4})?\)\/$/.exec(String(value));
  const date = new Date(match ? Number(match[1]) : value);
  return Number.isFinite(date.getTime()) ? date.toISOString().slice(0,10) : null;
}
for (const country of targets) {
  const [language, label] = markets[country];
  for (const keyword of keywords) {
    const url = new URL('https://ssl.bing.com/webmaster/api.svc/json/GetKeywordStats');
    url.search = new URLSearchParams({ q:keyword, country, language, apikey:key }).toString();
    let result;
    try {
      const res = await fetch(url, { redirect:'error', signal:AbortSignal.timeout(25000), headers:{Accept:'application/json'} });
      if (!res.ok) {
        result = { market:label, keyword, status:'HTTP '+res.status };
        if (res.status === 401 || res.status === 403 || res.status === 429) {
          console.error('Bing returned HTTP '+res.status+'; check authentication or quota. No key or response body was logged.');
          results.push(result);
          break;
        }
      } else {
        const data = await res.json();
        const records = Array.isArray(data) ? data : data.d;
        if (!Array.isArray(records)) result = {market:label,keyword,status:'Unexpected response schema'};
        else {
          const weeks = records.map(r=>({date:normalizeDate(r.Date),impressions:r.Impressions,broad:r.BroadImpressions})).filter(r=>r.date && typeof r.impressions==='number' && Number.isFinite(r.impressions) && r.impressions>=0).sort((a,b)=>b.date.localeCompare(a.date));
          const distinct = [...new Map(weeks.map(w=>[w.date,w])).values()].slice(0,4);
          result = distinct.length ? {market:label,keyword,status:'OK',weeks:distinct.length,from:distinct.at(-1).date,to:distinct[0].date,impressions:distinct.reduce((s,r)=>s+r.impressions,0),broad:distinct.every(r=>typeof r.broad==='number'&&Number.isFinite(r.broad)&&r.broad>=0)?distinct.reduce((s,r)=>s+r.broad,0):null} : {market:label,keyword,status:records.length?'No valid weekly records':'Insufficient data'};
        }
      }
    } catch {
      result = {market:label,keyword,status:'Request or response error'};
    }
    results.push(result);
    await new Promise(r=>setTimeout(r,300));
  }
}
const lines = ['# Bing keyword research', '', 'Strict and broad impressions summed over the latest **up to four available weekly records** per keyword, not Google monthly search volume. Empty/unavailable data is not zero.', '', '| Market | Keyword | Weeks | First week | Last week | Strict impressions | Broad impressions | Status |','|---|---|---:|---|---|---:|---:|---|'];
const sorted = results.sort((a,b)=>a.market.localeCompare(b.market)||(b.impressions??-1)-(a.impressions??-1));
for (const r of sorted) lines.push('| '+[r.market,r.keyword,r.weeks??'—',r.from??'—',r.to??'—',r.impressions??'—',r.broad??'—',r.status].join(' | ')+' |');
const report=lines.join('\n')+'\n';
console.log(report);
if(process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY,report);
writeFileSync('bing-keywords.csv',['Market,Keyword,Weeks,First week,Last week,Strict impressions,Broad impressions,Status',...sorted.map(r=>[r.market,r.keyword,r.weeks,r.from,r.to,r.impressions,r.broad,r.status].map(csv).join(','))].join('\n')+'\n');
if(!results.some(r=>r.status==='OK'||r.status==='Insufficient data')) process.exitCode=1;
