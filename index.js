#!/usr/bin/env node
import { readFileSync, writeFileSync, mkdirSync, existsSync, lstatSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { parseArgs } from 'node:util';
import { all, methods, envTemplate, firebaseTemplate, componentTemplate } from './lib-cli/templates.js';

const version = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version;
const help = `mini-firebase-auth ${version}

Usage:
  npx mini-firebase-auth init [--yes] [--framework next-app|next-pages|vite]
  npx mini-firebase-auth add <component...> [--language js|ts] [--style tailwind|plain]
  npx mini-firebase-auth add all
  npx mini-firebase-auth list

Options:
  --framework   Next.js App Router, Next.js Pages Router or React + Vite
  --language    js or ts
  --style       tailwind or plain (no CSS dependency)
  --components  Comma-separated list for init
  --yes, -y     Skip interactive prompts
  --dry-run     Preview file changes without writing
  --cwd         Project directory (default: current directory)
  --help, -h    Show this help
  --version, -v Show version

Components: ${[...all,'firebaseconfig','env'].join(', ')}
Existing files are never overwritten.`;
const defaults = ['emailsignup','emailsignin','googlesignin','forgotpassword','emailverification','signout','authprovider','protectedroute'];
const valid = { framework:['next-app','next-pages','vite'], language:['js','ts'], style:['tailwind','plain'] };
const configFile = 'mini-firebase-auth.json';
function readJson(path, fallback) { return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : fallback; }
function detect(root, pkg) {
  const deps = {...pkg.dependencies,...pkg.devDependencies};
  const app = ['app','src/app'].some(p=>existsSync(join(root,p)));
  const pages = ['pages','src/pages'].some(p=>existsSync(join(root,p)));
  return {framework:deps.next ? (app || !pages ? 'next-app':'next-pages') : deps.vite || deps.react ? 'vite':'next-app', language:existsSync(join(root,'tsconfig.json'))?'ts':'js', style:deps.tailwindcss?'tailwind':'plain'};
}
function selectKeys(values) {
  if (values.length === 1 && values[0] === 'all') return [...all,'firebaseconfig','env'];
  const bad = values.filter(k=>!all.includes(k) && !['firebaseconfig','env'].includes(k));
  if (bad.length) throw new Error(`Unknown component: ${bad.join(', ')}. Run list to see available components.`);
  return [...new Set(values)];
}
function assertChoices(o) {
  for(const k of Object.keys(valid)) if(!valid[k].includes(o[k])) throw new Error(`Invalid ${k}: ${o[k]}. Choose ${valid[k].join(', ')}.`);
}
async function choose(rl,label,options,initial) {
  console.log(`\n${label}`); options.forEach((v,i)=>console.log(`  ${i+1}. ${v}${v===initial?' (default)':''}`));
  while(true){const value=(await rl.question('Choose a number or press Enter: ')).trim(); if(!value)return initial; if(options[Number(value)-1])return options[Number(value)-1]; console.log('Choose a listed number.');}
}
async function interactive(o, keys) {
  const rl = createInterface({ input:process.stdin, output:process.stdout });
  try {
    o.framework = await choose(rl,'Framework',valid.framework,o.framework);
    o.language = await choose(rl,'Language',valid.language,o.language);
    o.style = await choose(rl,'Styling',valid.style,o.style);
    console.log('\nComponents (choose numbers separated by commas):');
    all.forEach((k,i)=>console.log(`  ${i+1}. ${methods[k]}${keys.includes(k)?' (default)':''}`));
    while(true){const answer=(await rl.question('Enter for defaults, or type all: ')).trim(); if(!answer)break; if(answer==='all'){keys=[...all];break;} const nums=answer.split(',').map(x=>Number(x.trim())); if(nums.every(n=>Number.isInteger(n)&&n>=1&&n<=all.length)){keys=nums.map(n=>all[n-1]);break;} console.log('Choose valid component numbers.');}
    if(!['y','yes',''].includes((await rl.question('Generate these files? [Y/n] ')).trim().toLowerCase())) return null;
    return keys;
  } finally { rl.close(); }
}
// Reject symlinked output directories, so generation stays in the chosen project.
function safeTarget(root, relative) {
  let target = root;
  for (const part of relative.split('/')) {
    target = join(target, part);
    if (existsSync(target) && lstatSync(target).isSymbolicLink()) throw new Error(`Refusing symlink: ${target}`);
  }
  return target;
}
function generate(root, o, components, { dryRun=false, init=false }={}) {
  const ext=o.language==='ts'?'tsx':'js', libExt=o.language==='ts'?'ts':'js';
  const files=new Map();
  const desired=new Set(components);
  if(init || [...desired].some(k=>all.includes(k))) desired.add('firebaseconfig');
  if(desired.has('accountsettings') || desired.has('protectedroute')) desired.add('authprovider');
  if(init) desired.add('env');
  // Do not mix generated language variants at the same destination.
  for (const k of desired) {
    if(k==='firebaseconfig') files.set(`lib/firebase.${libExt}`,firebaseTemplate(o));
    else if(k==='env') {files.set('.env.local',envTemplate(o)); if(init)files.set('.env.example',envTemplate(o));}
    else files.set(`src/components/${methods[k]}.${ext}`,componentTemplate(k,o));
  }
  if(init) files.set(configFile,JSON.stringify(o,null,2)+'\n');
  // Validate all output paths before writing any files.
  for(const relative of files.keys()) {
    safeTarget(root,relative);
    if(relative.startsWith('lib/') || relative.startsWith('src/components/')) {
      const stem=relative.replace(/\.(js|jsx|ts|tsx)$/,'');
      for(const variant of ['js','jsx','ts','tsx']) {
        const name=`${stem}.${variant}`;
        if(name!==relative && existsSync(safeTarget(root,name))) throw new Error(`Conflicting existing file: ${name}. Use the matching language or move it manually.`);
      }
    }
  }
  let created=0, skipped=0;
  for(const [relative,content] of files) {
    const target=safeTarget(root,relative);
    if(existsSync(target)) {console.log(`Skipped  ${relative} (already exists)`); skipped++; continue;}
    if(!dryRun) {
      mkdirSync(dirname(target),{recursive:true});
      try {writeFileSync(target,content,{flag:'wx',mode:relative==='.env.local'?0o600:0o644});}
      catch(e){if(e.code==='EEXIST'){console.log(`Skipped  ${relative} (already exists)`);skipped++;continue;}throw e;}
    }
    console.log(`${dryRun?'Would create':'Created'}  ${relative}`);created++;
  }
  console.log(`\n${created} ${dryRun?'planned':'created'}, ${skipped} skipped.`);
}
async function main() {
  const { values, positionals }=parseArgs({allowPositionals:true,options:{framework:{type:'string'},language:{type:'string'},style:{type:'string'},components:{type:'string'},yes:{type:'boolean',short:'y'},'dry-run':{type:'boolean'},cwd:{type:'string'},help:{type:'boolean',short:'h'},version:{type:'boolean',short:'v'}}});
  const [command,...args]=positionals;
  if(values.version){console.log(version);return;}
  if(values.help || command==='help' || !command){console.log(help);return;}
  if(command==='list'){console.log([...all,'firebaseconfig','env'].join('\n'));return;}
  if(!['init','add'].includes(command))throw new Error(`Unknown command: ${command}. Run --help.`);
  const root=resolve(values.cwd||process.cwd());
  const pkg=readJson(join(root,'package.json'),null);
  if(!pkg)throw new Error('Run inside an existing React or Next.js project (package.json is required).');
  const saved=readJson(join(root,configFile),null);
  const detected=detect(root,pkg);
  // Legacy add calls still default to Tailwind and JS in unrecognised projects.
  if(command==='add' && !saved && !pkg.dependencies?.react && !pkg.dependencies?.next && !pkg.devDependencies?.vite) detected.style='tailwind';
  const o={...detected,...(saved||{})};
  for(const k of Object.keys(valid))if(values[k])o[k]=values[k];
  assertChoices(o);
  if(saved && Object.keys(valid).some(k=>saved[k]!==o[k]))throw new Error('Project options are already saved. Edit mini-firebase-auth.json only after migrating existing generated files.');
  let keys;
  if(command==='init'){
    if(args.length)throw new Error('Use --components to select components during init.');
    keys=values.components?selectKeys(values.components.split(',').map(s=>s.trim())):defaults;
    if(!values.yes && process.stdin.isTTY && process.stdout.isTTY && !values['dry-run'] && !saved) {keys=await interactive(o,keys);if(!keys){console.log('Cancelled. No files changed.');return;}}
  } else {
    if(values.components)throw new Error('Use positional component names with add.');
    if(!args.length)throw new Error('Specify at least one component. Run list.');
    keys=selectKeys(args);
  }
  console.log(`\nmini-firebase-auth ${version} · ${o.framework} · ${o.language} · ${o.style}\n`);
  generate(root,o,keys,{dryRun:values['dry-run'],init:command==='init'});
  console.log('\nNext steps:');
  if(!pkg.dependencies?.firebase && !pkg.devDependencies?.firebase)console.log('  Install Firebase: npm install firebase');
  if(o.style==='tailwind' && !pkg.dependencies?.tailwindcss && !pkg.devDependencies?.tailwindcss)console.log('  Set up Tailwind CSS in your project.');
  console.log('  Add your Firebase web configuration to .env.local and keep it out of Git.');
  console.log('  Enable your sign-in providers in the Firebase console.');
  console.log('  Import your generated components. AuthProvider must wrap account settings and protected routes.');
  console.log('  Configure Firebase Security Rules and backend authorization separately.');
}
main().catch(error=>{console.error(`mini-firebase-auth: ${error.message}`);process.exitCode=1;});
