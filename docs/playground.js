const defaults={color:'#245cd4',radius:12,spacing:'regular',theme:'light'};
const base={
 panel:'mx-auto w-full max-w-sm space-y-4 rounded-xl border border-gray-200 p-6',
 label:'block text-sm font-medium',input:'mt-1 block w-full rounded-md border border-gray-300 px-3 py-2',
 button:'w-full rounded-md bg-blue-600 px-4 py-2 font-medium text-white disabled:opacity-50',
 error:'text-sm text-red-600',status:'text-sm text-gray-600',title:'text-xl font-semibold'
};
const spacing={compact:{pad:16,gap:10,field:8},regular:{pad:24,gap:16,field:10},relaxed:{pad:32,gap:22,field:13}};
export function appearance(settings){
 const color=/^#[0-9a-f]{6}$/i.test(settings.color)?settings.color:defaults.color;
 const radius=Number.isFinite(Number(settings.radius))?Math.max(0,Math.min(24,Math.round(Number(settings.radius)))):12;
 const dark=settings.theme==='dark',sp=spacing[settings.spacing]||spacing.regular;
 const rgb=color.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 const fg=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722>.179?'#101828':'#ffffff';
 return {color,radius,...sp,fg,bg:dark?'#111827':'#ffffff',text:dark?'#f3f4f6':'#111827',muted:dark?'#b9c4d5':'#526071',border:dark?'#41516b':'#d1d5db',input:dark?'#1f2937':'#ffffff',error:dark?'#fca5a5':'#b91c1c'};
}
export function customise(source,settings,mode){
 const a=appearance(settings),r=Math.min(a.radius,12);
 const t={
 panel:`mx-auto flex w-full max-w-sm flex-col gap-[${a.gap}px] rounded-[${a.radius}px] border border-[${a.border}] bg-[${a.bg}] p-[${a.pad}px] text-[${a.text}]`,
 label:'flex flex-col gap-1 text-sm font-medium',
 input:`block w-full rounded-[${r}px] border border-[${a.border}] bg-[${a.input}] px-3 py-[${a.field}px] text-[${a.text}]`,
 button:`w-full rounded-[${r}px] bg-[${a.color}] px-4 py-[${a.field}px] font-medium text-[${a.fg}] disabled:opacity-50`,
 error:`text-sm text-[${a.error}]`,status:`text-sm text-[${a.muted}]`,title:'text-xl font-semibold'
 };
 const s={
 panel:{boxSizing:'border-box',margin:'0 auto',width:'100%',maxWidth:384,display:'flex',flexDirection:'column',gap:a.gap,borderRadius:a.radius,border:'1px solid '+a.border,background:a.bg,padding:a.pad,color:a.text},
 label:{display:'flex',flexDirection:'column',gap:4,fontSize:14,fontWeight:500},
 input:{boxSizing:'border-box',width:'100%',borderRadius:r,border:'1px solid '+a.border,background:a.input,color:a.text,padding:a.field+'px 12px',font:'inherit'},
 button:{width:'100%',border:0,borderRadius:r,background:a.color,color:a.fg,padding:a.field+'px 16px',font:'inherit',fontWeight:500,cursor:'pointer'},
 error:{fontSize:14,color:a.error},status:{fontSize:14,color:a.muted},title:{fontSize:20,fontWeight:600,margin:0}
 };
 for(const key of Object.keys(base))source=source.replaceAll('className="'+base[key]+'"',mode==='inline'?'style={'+JSON.stringify(s[key])+'}':'className="'+t[key]+'"');
 return source;
}
if(typeof document!=='undefined') {
const root=document.getElementById('playground');
if(root){
 const $=id=>document.getElementById('pg-'+id),data=JSON.parse($('data').textContent);
 const fieldIds=['component','framework','language','style','color','radius','spacing','theme'];
 let currentCode='',filename='',command='',previewKey='';
 const formState={phone:false,signedIn:false};
 function resetAppearance(){for(const id of ['color','radius','spacing','theme'])$(id).value=defaults[id];}
 const field=(title,type,placeholder,autocomplete)=>`<label>${title}<input required type="${type}" placeholder="${placeholder}" autocomplete="${autocomplete}"></label>`;
 const button=title=>`<button type="submit">${title}</button>`;
 function preview(kind){
  const email=field('Email','email','you@example.com','email'),password=field('Password','password','••••••••','off');
  const h=title=>'<h3>'+title+'</h3>';
  let html='';
  switch(kind){
   case 'email':html=h('Sign in')+email+password+button('Sign in');break;
   case 'signup':html=h('Sign up')+email+password+button('Sign up');break;
   case 'google':html=button('Continue with Google');break;
   case 'github':html=button('Continue with GitHub');break;
   case 'phone':html=h('Phone sign in')+(formState.phone?field('Verification code','text','123456','off')+button('Verify code')+'<button type="button" id="pg-phone-reset" class="pg-plain">Use another number</button>':field('Phone number (+country code)','tel','+1 555 010 1000','tel')+button('Send code'));break;
   case 'reset':html=h('Reset password')+email+button('Reset password');break;
   case 'verify':html=button('Send verification email');break;
   case 'signout':html=button('Sign out');break;
   case 'account':html=h('Account settings')+'<p>demo@example.com</p>'+field('New display name','text','Demo user','off')+button('Save profile');break;
   case 'provider':html=h('AuthProvider')+'<p>Demo session: '+(formState.signedIn?'Signed in':'Signed out')+'</p>'+button('Toggle demo session');break;
   case 'protected':html=h('Protected route')+'<p>'+(formState.signedIn?'Protected content is visible.':'Sign in to continue.')+'</p>'+button('Toggle demo session');break;
  }
  $('preview').innerHTML='<form class="pg-demo">'+html+'<p class="pg-demo-feedback" role="status"></p></form>';
  const form=$('preview').querySelector('form');
  form.addEventListener('submit',e=>{e.preventDefault();if(kind==='phone'&&!formState.phone){formState.phone=true;preview(kind);$('preview').querySelector('[role=status]').textContent='Demo only: no SMS sent.';return;}if(kind==='provider'||kind==='protected'){formState.signedIn=!formState.signedIn;preview(kind);return;}form.querySelector('[role=status]').textContent='Demo complete. No request was sent.';});
  $('phone-reset')?.addEventListener('click',()=>{formState.phone=false;preview(kind);});
 }
 function update(){
  const key=$('component').value, item=data[key],framework=$('framework').value,language=$('language').value,mode=$('style').value;
  const settings=Object.fromEntries(['color','radius','spacing','theme'].map(id=>[id,$(id).value]));
  const logic=['provider','protected'].includes(item.kind);
  $('design').disabled=logic;$('reset').disabled=logic;$('logic').hidden=!logic;
  const a=appearance(logic?defaults:settings);
  for(const [key,value] of Object.entries(a))$('preview').style.setProperty('--pg-'+key,typeof value==='number'?value+'px':value);
  $('radius-value').textContent=settings.radius+'px';
  currentCode=customise(item.code[framework+':'+language],settings,mode);
  filename=item.name+(language==='ts'?'.tsx':framework==='vite'?'.jsx':'.js');
  command='npx mini-firebase-auth add '+key+' --framework '+framework+' --language '+language+' --style '+(mode==='inline'?'plain':'tailwind');
  $('filename').textContent=filename;$('code').textContent=currentCode;$('command').textContent=command;
  $('docs').href='/components/'+key+'/';
  $('export-note').textContent=logic?'Original session template':mode==='inline'?'Customised inline styles':'Customised Tailwind classes';
  $('feedback').textContent='';
  if(previewKey!==key){formState.phone=false;formState.signedIn=false;preview(item.kind);previewKey=key;}
 }
 fieldIds.forEach(id=>$(id).addEventListener('input',update));
 $('reset').addEventListener('click',()=>{resetAppearance();update();});
 async function copy(value){try{await navigator.clipboard.writeText(value);$('feedback').textContent='Copied to clipboard.';}catch{$('feedback').textContent='Clipboard unavailable. Select the code to copy.';}}
 $('copy').addEventListener('click',()=>copy(currentCode));
 $('copy-command').addEventListener('click',()=>copy(command));
 $('download').addEventListener('click',()=>{const url=URL.createObjectURL(new Blob([currentCode],{type:'text/plain'}));const a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);$('feedback').textContent='Download started.';});
 try{const key=new URL(location.href).searchParams.get('component');if(Object.hasOwn(data,key))$('component').value=key;}catch{}
 update();
}
}
