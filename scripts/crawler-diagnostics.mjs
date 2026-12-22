const site='https://mini-firebase-auth.vercel.app/';
const key=process.env.BING_WEBMASTER_API_KEY;
if(!key)throw Error('Missing Bing API key');
async function api(method,params={}){
 const u=new URL('https://ssl.bing.com/webmaster/api.svc/json/'+method);
 u.searchParams.set('siteUrl',site);u.searchParams.set('apikey',key);
 for(const [k,v] of Object.entries(params))u.searchParams.set(k,v);
 try{const r=await fetch(u,{signal:AbortSignal.timeout(30000),headers:{'Content-Type':'application/json; charset=utf-8'}});if(!r.ok){console.log(method+' HTTP '+r.status);return null;}return (await r.json()).d;}catch{console.log(method+' request failed');return null;}
}
async function get(url,agent){const r=await fetch(url,{redirect:'manual',headers:{'User-Agent':agent},signal:AbortSignal.timeout(20000)});return {status:r.status,robots:r.headers.get('x-robots-tag'),mitigation:r.headers.get('x-vercel-mitigated'),location:r.headers.get('location'),type:r.headers.get('content-type'),body:await r.text()};}
const bing='Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)';
const google='Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';
for(const [label,agent] of [['Bingbot UA',bing],['Googlebot UA',google]]){
 const robots=await get(site+'robots.txt',agent),sitemap=await get(site+'sitemap.xml',agent);
 console.log(label+' robots: '+JSON.stringify({status:robots.status,body:robots.body.slice(0,500),mitigation:robots.mitigation,location:robots.location}));
 console.log(label+' sitemap: '+JSON.stringify({status:sitemap.status,type:sitemap.type,robots:sitemap.robots,mitigation:sitemap.mitigation,location:sitemap.location}));
 const pages=[...sitemap.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]).filter(u=>u.startsWith(site));
 for(const url of pages){
  const r=await get(url,agent);
  console.log(label+' '+url+' '+JSON.stringify({status:r.status,canonical:r.body.includes('rel="canonical" href="'+url+'"'),htmlIndexable:r.body.includes('name="robots" content="index,follow"'),headerRobots:r.robots,mitigation:r.mitigation,location:r.location}));
 }
}
const issues=await api('GetCrawlIssues');
console.log('Bing crawl issues: '+JSON.stringify(Array.isArray(issues)?issues.filter(x=>x.Url?.startsWith(site)).map(x=>({url:x.Url,http:x.HttpCode,issues:x.Issues,inLinks:x.InLinks})):null));
for(const url of [site,site+'docs/troubleshooting/',site+'playground/']){
 const info=await api('GetUrlInfo',{url}) ?? await api('GetUrlInfo',{url:JSON.stringify(url)});
 console.log('Bing URL info '+url+' '+JSON.stringify(info?{discovered:info.DiscoveryDate,crawled:info.LastCrawledDate,http:info.HttpStatus,isPage:info.IsPage,bytes:info.DocumentSize}:null));
}
