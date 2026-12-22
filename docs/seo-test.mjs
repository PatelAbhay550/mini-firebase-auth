import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
const base='https://example.com';
const root='docs/dist';
const build=env=>execFileSync(process.execPath,['docs/build.mjs'],{env:{...process.env,DOCS_ORIGIN:base,...env}});
const pages=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(x=>x.isDirectory()?pages(join(dir,x.name)):x.name==='index.html'?[join(dir,x.name)]:[]);
build({VERCEL_ENV:'production'}); const titles=new Set(),descriptions=new Set(),images=new Set();
for(const file of pages(root)){
 const html=readFileSync(file,'utf8'),url=base+'/'+file.slice(root.length+1).replace(/index\.html$/,'');
 const title=html.match(/<title>(.*?)<\/title>/)?.[1],desc=html.match(/<meta name="description" content="([^"]+)"/ )?.[1];
 assert.ok(title&&desc,file);assert.ok(!titles.has(title),title);assert.ok(!descriptions.has(desc),desc);titles.add(title);descriptions.add(desc);
 assert.ok(html.includes(`<link rel="canonical" href="${url}">`),url);assert.ok(html.includes('name="robots" content="index,follow"'));
 assert.ok(html.includes('property="og:title"'));assert.ok(html.includes('name="twitter:description"'));
 const image=html.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
 assert.ok(image?.startsWith(base+'/og/'),file);assert.ok(!images.has(image),image);images.add(image);
 assert.ok(html.includes('name="twitter:card" content="summary_large_image"'));assert.ok(html.includes('name="twitter:image" content="'+image+'"'));
 assert.ok(html.includes('property="og:image:width" content="1200"'));assert.ok(html.includes('property="og:image:height" content="630"'));
 const png=readFileSync(join(root,new URL(image).pathname.slice(1)));assert.equal(png.readUInt32BE(16),1200);assert.equal(png.readUInt32BE(20),630);
 const json=html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)?.[1];assert.ok(json,file);JSON.parse(json);
 assert.ok(readFileSync(join(root,'sitemap.xml'),'utf8').includes(`<loc>${url}</loc>`),url);
}
assert.equal(titles.size,18);assert.equal(images.size,18);
build({VERCEL_ENV:'preview'});for(const file of pages(root))assert.ok(readFileSync(file,'utf8').includes('name="robots" content="noindex,follow"'),file);
console.log('SEO checks passed: 18 unique titles/descriptions, canonical URLs, sitemap, social metadata, structured data and preview noindex.');
