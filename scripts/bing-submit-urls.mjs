import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const siteUrl='https://mini-firebase-auth.vercel.app/';
const origin=new URL(siteUrl).origin;
const stateFile='.bing-url-submission-state.json';
const key=process.env.BING_WEBMASTER_API_KEY;
if(!key) throw new Error('Bing API key is missing');
const normalize=s=>s.replace(/\r\n/g,'\n').trim();
const hash=s=>createHash('sha256').update(normalize(s)).digest('hex');
const urls=s=>[...s.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1].replaceAll('&amp;','&'));
async function get(url){
  const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(15000),headers:{'Cache-Control':'no-cache'}});
  if(!r.ok) throw new Error('Website HTTP '+r.status+' for '+url);
  return r.text();
}
async function api(method,body){
  const u=new URL('https://ssl.bing.com/webmaster/api.svc/json/'+method);
  u.searchParams.set('apikey',key);
  if(!body) u.searchParams.set('siteUrl',siteUrl);
  let r;
  try {r=await fetch(u,{method:body?'POST':'GET',headers:{'Content-Type':'application/json; charset=utf-8'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(30000)});}
  catch {throw new Error(method+' network request failed');}
  if(!r.ok) throw new Error(method+' HTTP '+r.status);
  const data=await r.json();
  if(!Object.hasOwn(data,'d')) throw new Error(method+' unexpected response');
  return data.d;
}
const localMap=await readFile('docs/dist/sitemap.xml','utf8');
const expected=Object.create(null);
for(const url of new Set(urls(localMap))){
  const u=new URL(url);
  if(u.origin!==origin || u.search || u.hash || !/^\/(?:[a-z0-9-]+\/)*$/.test(u.pathname)) throw new Error('Unsafe sitemap URL');
  const html=await readFile(join('docs/dist',u.pathname.slice(1),'index.html'),'utf8');
  if(!html.includes('content="index,follow"') || !html.includes('rel="canonical" href="'+url+'"')) throw new Error('Non-indexable URL '+url);
  expected[url]=hash(html);
}
if(!Object.keys(expected).length) throw new Error('Empty sitemap');
let ready=false;
for(let i=0;i<18;i++){
  try {
    const sitemap=await get(siteUrl+'sitemap.xml');
    const liveUrls=urls(sitemap).sort();
    if(JSON.stringify(liveUrls)!==JSON.stringify(Object.keys(expected).sort())) throw new Error('Sitemap not yet deployed');
    const checks=await Promise.all(Object.entries(expected).map(async ([url,digest])=>hash(await get(url))===digest));
    if(!checks.every(Boolean)) throw new Error('Production HTML differs from this build');
    ready=true; break;
  } catch(e) {console.log('Waiting for matching production build: '+e.message); await new Promise(r=>setTimeout(r,10000));}
}
if(!ready) throw new Error('Production build did not match; no URLs submitted');
let previous={};
try{previous=JSON.parse(await readFile(stateFile,'utf8'));}catch(e){if(e.code!=='ENOENT') throw e;}
const pending=Object.keys(expected).filter(url=>previous[url]!==expected[url]);
console.log('Verified production pages: '+Object.keys(expected).length+'; new or changed: '+pending.length);
if(!pending.length){console.log('No changed pages; no Bing quota consumed');process.exit(0);}
const quota=await api('GetUrlSubmissionQuota');
if(!Number.isFinite(quota?.DailyQuota)) throw new Error('Unexpected quota response');
const count=Math.max(0,Math.min(pending.length,quota.DailyQuota,500));
if(!count){console.log('No quota remaining; next scheduled run will retry');process.exit(0);}
const urlList=pending.slice(0,count);
await api('SubmitUrlbatch',{siteUrl,urlList});
const next={};
for(const url of Object.keys(expected)) if(previous[url]) next[url]=previous[url];
for(const url of urlList) next[url]=expected[url];
await writeFile(stateFile,JSON.stringify(next,null,2)+'\n');
console.log('Bing accepted '+urlList.length+' URLs; '+(pending.length-urlList.length)+' awaiting quota');
for(const url of urlList) console.log('Submitted: '+url);
