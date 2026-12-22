const siteUrl = 'https://mini-firebase-auth.vercel.app/';
const key = process.env.BING_WEBMASTER_API_KEY;
if (!key) throw new Error('Bing API key is missing');
async function api(method, body) {
  const url = new URL('https://ssl.bing.com/webmaster/api.svc/json/'+method);
  url.searchParams.set('apikey', key);
  let response;
  try { response = await fetch(url, {method: body ? 'POST' : 'GET', headers: {'Content-Type':'application/json; charset=utf-8'}, ...(body ? {body: JSON.stringify(body)} : {}), signal: AbortSignal.timeout(30000)}); }
  catch { throw new Error(method + ' network request failed'); }
  if (!response.ok) throw new Error(method+' returned HTTP '+response.status);
  return (await response.json()).d;
}
const find = async () => (await api('GetUserSites')).find(s=>s.Url.replace(/\/$/,'')===siteUrl.replace(/\/$/,''));
let site = await find();
if (!site) { await api('AddSite',{siteUrl}); site = await find(); }
if (!site) throw new Error('Target site not found after adding it');
console.log('Bing property registered: '+siteUrl);
if (!site.IsVerified) {
  const token = site.AuthenticationCode;
  if (!/^[a-f0-9]{32}$/i.test(token)) throw new Error('Unexpected verification code format');
  console.log('Public HTML verification code: '+token);
  const html=await fetch(siteUrl,{signal: AbortSignal.timeout(30000)}).then(r=>r.text());
  if (!html.includes(token)) { console.log('Awaiting site verification tag deployment'); process.exit(0); }
  if (!(await api('VerifySite',{siteUrl}))) throw new Error('Bing verification returned false');
}
site=await find();
if (!site?.IsVerified) throw new Error('Bing property not verified');
console.log('Bing property verified');
const feedUrl = siteUrl+'sitemap.xml';
await api('SubmitFeed',{siteUrl,feedUrl});
console.log('Bing sitemap submission accepted: '+feedUrl);
