export const methods = {
  emailsignup: 'Signup', emailsignin: 'Signin', googlesignin: 'GoogleSignin',
  githubsignin: 'GithubSignin', phoneauth: 'PhoneAuth', forgotpassword: 'ForgotPassword',
  emailverification: 'EmailVerification', signout: 'Signout', authprovider: 'AuthProvider',
  protectedroute: 'ProtectedRoute', accountsettings: 'AccountSettings',
};
export const all = Object.keys(methods);
const firebaseKeys = ['API_KEY','AUTH_DOMAIN','PROJECT_ID','STORAGE_BUCKET','MESSAGING_SENDER_ID','APP_ID'];
const configKeys = ['apiKey','authDomain','projectId','storageBucket','messagingSenderId','appId'];
export function envTemplate(o) {
  return firebaseKeys.map(k => `${o.framework === 'vite' ? 'VITE_' : 'NEXT_PUBLIC_'}FIREBASE_${k}=`).join('\n') + '\n';
}
export function firebaseTemplate(o) {
  const entries = configKeys.map((k,i) => `  ${k}: ${o.framework === 'vite' ? 'import.meta.env.VITE_' : 'process.env.NEXT_PUBLIC_'}FIREBASE_${firebaseKeys[i]},`).join('\n');
  return `import { initializeApp, getApp, getApps } from 'firebase/app';\nimport { getAuth } from 'firebase/auth';\n\nconst config = {\n${entries}\n};\nconst app = getApps().some(app => app.name === '[DEFAULT]') ? getApp() : initializeApp(config);\nexport const auth = getAuth(app);\nexport default app;\n`;
}
const header = o => o.framework === 'next-app' ? '"use client";\n' : '';
const formClasses = { panel:'mx-auto w-full max-w-sm space-y-4 rounded-xl border border-gray-200 p-6', label:'block text-sm font-medium', input:'mt-1 block w-full rounded-md border border-gray-300 px-3 py-2', button:'w-full rounded-md bg-blue-600 px-4 py-2 font-medium text-white disabled:opacity-50', error:'text-sm text-red-600', status:'text-sm text-gray-600', title:'text-xl font-semibold' };
const cls = (o,k) => o.style === 'tailwind' ? ` className="${formClasses[k]}"` : '';
const type = (o,t) => o.language === 'ts' ? `: ${t}` : '';
const err = `setError('Unable to complete the request. Please try again.');`;
function nav(o) {
  if(o.framework === 'next-app') return { imp:"import { useRouter } from 'next/navigation';", init:'const router = useRouter();', go:'router.push(redirectTo);' };
  if(o.framework === 'next-pages') return { imp:"import { useRouter } from 'next/router';", init:'const router = useRouter();', go:'void router.push(redirectTo);' };
  return {imp:'',init:'',go:'window.location.assign(redirectTo);'};
}
const redirectProps = o => `{ redirectTo = '/' }${type(o,"{ redirectTo?: string }")}`;
const input = (o, name, title, t, ac) => `<label${cls(o,'label')}>${title}<input${cls(o,'input')} type="${t}" autoComplete="${ac}" value={${name}} onChange={e => set${name[0].toUpperCase()+name.slice(1)}(e.target.value)} required /></label>`;
const button = (o,label,props='') => `<button${cls(o,'button')} ${props} disabled={loading}>{loading ? 'Please wait…' : '${label}'}</button>`;
const alerts = o => `<p role="alert"${cls(o,'error')}>{error}</p><p role="status"${cls(o,'status')}>{message}</p>`;
function form(o, name, title, fields, operation, imports, {navigate=false, description=''}={}) {
  const n = nav(o);
  const declarations = fields.map(([key])=>`  const [${key}, set${key[0].toUpperCase()+key.slice(1)}] = useState('');`).join('\n');
  return `${header(o)}import React, { useState${o.language==='ts'?', type FormEvent':''} } from 'react';
import { ${imports} } from 'firebase/auth';
import { auth } from '../../lib/firebase';
${navigate?n.imp:''}
export default function ${name}(${navigate?redirectProps(o):''}) {
${navigate?n.init:''}
${declarations}
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  async function submit(e${type(o,'FormEvent<HTMLFormElement>')}) {
    e.preventDefault(); if (loading) return;
    setLoading(true); setError(''); setMessage('');
    try { ${operation} ${navigate?n.go:''} } catch { ${err} } finally { setLoading(false); }
  }
  return <form${cls(o,'panel')} onSubmit={submit}>
    <h2${cls(o,'title')}>${title}</h2>${description?`<p>${description}</p>`:''}
    ${fields.map(f=>input(o,...f)).join('\n    ')}
    ${button(o,title,'type="submit"')}
    ${alerts(o)}
  </form>;
}
`;
}
const email = ['email','Email','email','email'];
const password = ['password','Password','password','current-password'];
const newPassword = ['password','Password','password','new-password'];
function action(o,name,title,imports,operation,navigate=false) {
  const n=nav(o);
  return `${header(o)}import React, { useState } from 'react';
import { ${imports} } from 'firebase/auth';
import { auth } from '../../lib/firebase';
${navigate?n.imp:''}
export default function ${name}(${navigate?redirectProps(o):''}) {
  ${navigate?n.init:''}
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  async function run() {
    if (loading) return;
    setLoading(true); setError(''); setMessage('');
    try { ${operation} ${navigate?n.go:''} } catch { ${err} } finally { setLoading(false); }
  }
  return <div${cls(o,'panel')}>${button(o,title,'type="button" onClick={run}')} ${alerts(o)}</div>;
}
`;
}
function phone(o){const n=nav(o); return `${header(o)}import React, { useEffect, useId, useRef, useState${o.language==='ts'?', type FormEvent':''} } from 'react';
import { RecaptchaVerifier, signInWithPhoneNumber${o.language==='ts'?', type ConfirmationResult':''} } from 'firebase/auth';
import { auth } from '../../lib/firebase';
${n.imp}
export default function PhoneAuth(${redirectProps(o)}) {
  ${n.init}
  const containerId = useId();
  const verifier = useRef${o.language==='ts'?'<RecaptchaVerifier | null>':''}(null);
  const [confirmation, setConfirmation] = useState${o.language==='ts'?'<ConfirmationResult | null>':''}(null);
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => () => { verifier.current?.clear(); verifier.current = null; }, []);
  async function submit(e${type(o,'FormEvent<HTMLFormElement>')}) {
    e.preventDefault(); if (loading) return;
    setLoading(true); setError('');
    try {
      if (confirmation) { await confirmation.confirm(code); ${n.go} }
      else {
        if (!/^\\+[1-9]\\d{7,14}$/.test(phone)) { setError('Enter your phone number with country code.'); return; }
        verifier.current?.clear();
        verifier.current = new RecaptchaVerifier(auth, containerId, { size: 'invisible' });
        setConfirmation(await signInWithPhoneNumber(auth, phone, verifier.current));
      }
    } catch { verifier.current?.clear(); verifier.current = null; ${err} } finally { setLoading(false); }
  }
  return <form${cls(o,'panel')} onSubmit={submit}>
    <h2${cls(o,'title')}>Phone sign in</h2>
    {confirmation ? ${input(o,'code','Verification code','text','one-time-code')} : ${input(o,'phone','Phone number (+country code)','tel','tel')}}
    <button${cls(o,'button')} type="submit" disabled={loading}>{loading?'Please wait…':confirmation?'Verify code':'Send code'}</button>
    {confirmation && <button type="button" disabled={loading} onClick={() => { setConfirmation(null); setCode(''); setError(''); }}>Use another number / resend</button>}
    <p role="alert"${cls(o,'error')}>{error}</p><div id={containerId} />
  </form>;
}
`;}
function provider(o){return `${header(o)}import React, { createContext, useContext, useEffect, useState${o.language==='ts'?', type ReactNode':''} } from 'react';
import { onAuthStateChanged${o.language==='ts'?', type User':''} } from 'firebase/auth';
import { auth } from '../../lib/firebase';
${o.language==='ts'?'type AuthState = { user: User | null; loading: boolean; error: boolean };':''}
const AuthContext = createContext${o.language==='ts'?'<AuthState | undefined>':''}(undefined);
export function AuthProvider({ children }${type(o,'{ children: ReactNode }')}) {
  const [user, setUser] = useState${o.language==='ts'?'<User | null>':''}(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  useEffect(() => onAuthStateChanged(auth, value => { setUser(value); setLoading(false); setError(false); }, () => { setUser(null); setLoading(false); setError(true); }), []);
  return <AuthContext.Provider value={{ user, loading, error }}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('Wrap your application in AuthProvider.');
  return value;
}
export default AuthProvider;
`;}
function protectedRoute(o){return `${header(o)}import React${o.language==='ts'?', { type ReactNode }':''} from 'react';
import { useAuth } from './AuthProvider';
// UI gate only: enforce authorization on your backend and Firebase Security Rules.
export default function ProtectedRoute({ children, fallback = <p>Sign in to continue.</p> }${type(o,'{ children: ReactNode; fallback?: ReactNode }')}) {
  const { user, loading, error } = useAuth();
  if (loading) return <p role="status">Checking your session…</p>;
  if (error || !user) return <>{fallback}</>;
  return <>{children}</>;
}
`;}
function account(o){return `${header(o)}import React, { useState${o.language==='ts'?', type FormEvent':''} } from 'react';
import { updateProfile } from 'firebase/auth';
import { useAuth } from './AuthProvider';
export default function AccountSettings() {
  const { user, loading: checking } = useAuth();
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  async function submit(e${type(o,'FormEvent<HTMLFormElement>')}) {
    e.preventDefault(); if (!user || loading) return;
    setLoading(true); setError(''); setMessage('');
    try { await updateProfile(user, { displayName: name.trim() }); setMessage('Profile updated.'); }
    catch { ${err} } finally { setLoading(false); }
  }
  if (checking) return <p role="status">Loading account…</p>;
  if (!user) return <p>Sign in to manage your account.</p>;
  return <form${cls(o,'panel')} onSubmit={submit}><h2${cls(o,'title')}>Account settings</h2>
    <p>{user.email || user.phoneNumber}</p>${input(o,'name','New display name','text','name')}
    ${button(o,'Save profile','type="submit"')}${alerts(o)}</form>;
}
`;}
export function componentTemplate(key,o) {
  switch(key){
    case 'emailsignup':return form(o,'Signup','Sign up',[email,newPassword],'await createUserWithEmailAndPassword(auth, email, password);','createUserWithEmailAndPassword',{navigate:true});
    case 'emailsignin':return form(o,'Signin','Sign in',[email,password],'await signInWithEmailAndPassword(auth, email, password);','signInWithEmailAndPassword',{navigate:true});
    case 'forgotpassword':return form(o,'ForgotPassword','Reset password',[email],"await sendPasswordResetEmail(auth, email); setMessage('If the account exists, a reset email will arrive.');",'sendPasswordResetEmail');
    case 'googlesignin':return action(o,'GoogleSignin','Continue with Google','GoogleAuthProvider, signInWithPopup','await signInWithPopup(auth, new GoogleAuthProvider());',true);
    case 'githubsignin':return action(o,'GithubSignin','Continue with GitHub','GithubAuthProvider, signInWithPopup','await signInWithPopup(auth, new GithubAuthProvider());',true);
    case 'signout':return action(o,'Signout','Sign out','signOut','await signOut(auth);',true);
    case 'emailverification':return action(o,'EmailVerification','Send verification email','sendEmailVerification',"if (!auth.currentUser) { setError('Sign in first.'); return; } if (auth.currentUser.emailVerified) { setMessage('Already verified.'); return; } await sendEmailVerification(auth.currentUser); setMessage('Check your inbox.');");
    case 'phoneauth':return phone(o);
    case 'authprovider':return provider(o);
    case 'protectedroute':return protectedRoute(o);
    case 'accountsettings':return account(o);
    default:throw new Error(`Unknown component: ${key}`);
  }
}
