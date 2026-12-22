import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, existsSync, mkdirSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { all, methods } from '../lib-cli/templates.js';
const cli=fileURLToPath(new URL('../index.js',import.meta.url));
function fixture(t, deps={react:'19.0.0',vite:'6.0.0'}) {
  const root=mkdtempSync(join(tmpdir(),'mini-auth-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  writeFileSync(join(root,'package.json'),JSON.stringify({dependencies:deps}));
  return root;
}
const run=(root,...args)=>spawnSync(process.execPath,[cli,...args,'--cwd',root],{encoding:'utf8'});
const read=(root,p)=>readFileSync(join(root,p),'utf8');
for(const framework of ['next-app','next-pages','vite']) for(const language of ['js','ts']) for(const style of ['plain','tailwind']) {
  test(`generates all: ${framework} ${language} ${style}`,t=>{
    const root=fixture(t); const r=run(root,'init','--yes','--components','all','--framework',framework,'--language',language,'--style',style);
    assert.equal(r.status,0,r.stderr); const ext=language==='ts'?'tsx':'js';
    for(const name of Object.values(methods))assert.ok(existsSync(join(root,`src/components/${name}.${ext}`)),name);
    const firebase=read(root,`lib/firebase.${language==='ts'?'ts':'js'}`);
    assert.match(firebase,framework==='vite'?/import\.meta\.env\.VITE_FIREBASE_API_KEY/:/process\.env\.NEXT_PUBLIC_FIREBASE_API_KEY/);
    const login=read(root,`src/components/Signin.${ext}`);
    assert.ok(!login.includes('redirect("/"'));
    assert.equal(login.includes('"use client"'),framework==='next-app');
    assert.equal(login.includes('next/navigation'),framework==='next-app');
    assert.equal(login.includes('next/router'),framework==='next-pages');
    assert.equal(login.includes('className='),style==='tailwind');
    assert.equal(login.includes('FormEvent<HTMLFormElement>'),language==='ts');
    assert.match(read(root,`src/components/PhoneAuth.${ext}`),/new RecaptchaVerifier\(auth, containerId/);
    assert.match(read(root,`src/components/ProtectedRoute.${ext}`),/UI gate only/);
    assert.ok(existsSync(join(root,'.env.example')));
    assert.equal(JSON.parse(read(root,'mini-firebase-auth.json')).framework,framework);
  });
}
test('legacy commands and dependent provider',t=>{
  const root=fixture(t); assert.equal(run(root,'add','emailsignin','phoneauth','env','protectedroute').status,0);
  for (const f of ['src/components/Signin.js','src/components/PhoneAuth.js','src/components/ProtectedRoute.js','src/components/AuthProvider.js','lib/firebase.js','.env.local']) assert.ok(existsSync(join(root,f)),f);
});
test('does not overwrite existing source or env',t=>{
  const root=fixture(t); assert.equal(run(root,'init','--yes').status,0);
  writeFileSync(join(root,'.env.local'),'EXISTING=yes'); writeFileSync(join(root,'src/components/Signin.js'),'custom');
  assert.equal(run(root,'init','--yes').status,0); assert.equal(read(root,'.env.local'),'EXISTING=yes'); assert.equal(read(root,'src/components/Signin.js'),'custom');
});
test('dry run does not create anything',t=>{const root=fixture(t);const r=run(root,'init','--yes','--dry-run');assert.equal(r.status,0);assert.match(r.stdout,/Would create/);assert.ok(!existsSync(join(root,'src')));assert.ok(!existsSync(join(root,'.env.local')));});
test('invalid component fails before writing',t=>{const root=fixture(t);assert.equal(run(root,'add','emailsignin','bad').status,1);assert.ok(!existsSync(join(root,'src')));});
test('saved config prevents accidental format changes',t=>{const root=fixture(t);assert.equal(run(root,'init','--yes').status,0);assert.equal(run(root,'add','phoneauth','--language','ts').status,1);});
test('language conflict does not create parallel file',t=>{const root=fixture(t);mkdirSync(join(root,'lib'));writeFileSync(join(root,'lib/firebase.js'),'custom');assert.equal(run(root,'init','--yes','--language','ts').status,1);assert.ok(!existsSync(join(root,'lib/firebase.ts')));});
test('auto detects Next Pages Router and TypeScript',t=>{const root=fixture(t,{next:'15',react:'19',tailwindcss:'4'});mkdirSync(join(root,'pages'));writeFileSync(join(root,'tsconfig.json'),'{}');assert.equal(run(root,'init','--yes').status,0);assert.match(read(root,'src/components/Signin.tsx'),/next\/router/);});
test('reject symlinked output directories',t=>{const root=fixture(t);const other=fixture(t);symlinkSync(other,join(root,'lib'),'dir');assert.equal(run(root,'add','firebaseconfig').status,1);assert.ok(!existsSync(join(other,'firebase.js')));});
test('version, list, help, missing command argument',t=>{const root=fixture(t);assert.equal(run(root,'--version').stdout.trim(),'2.0.0');assert.match(run(root,'list').stdout,/accountsettings/);assert.match(run(root,'--help').stdout,/mini-firebase-auth/);assert.equal(run(root,'add').status,1);});
