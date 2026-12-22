import {componentTemplate,methods} from '../lib-cli/templates.js';
import {components} from './content.mjs';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function playground(){
 const variants={};
 for(const [key,title,desc,note,kind] of components){
   const code={};
   for(const framework of ['next-app','next-pages','vite']) for(const language of ['ts','js']) code[framework+':'+language]=componentTemplate(key,{framework,language,style:'tailwind'});
   variants[key]={title,desc,note,kind,name:methods[key],code};
 }
 return `<section class="pg-intro"><h1>Authentication playground</h1><p class="lead">Choose a Firebase authentication component, customise its appearance and export the source for your project.</p></section>
 <div class="pg-workspace" id="playground">
 <aside class="pg-controls" aria-label="Component settings">
 <label class="pg-label">Component<select id="pg-component">${components.map(([key,title])=>`<option value="${key}" ${key==='emailsignin'?'selected':''}>${esc(title)}</option>`).join('')}</select></label>
 <label class="pg-label">Framework<select id="pg-framework"><option value="next-app">Next.js App Router</option><option value="next-pages">Next.js Pages Router</option><option value="vite">React + Vite</option></select></label>
 <div class="pg-pair"><label class="pg-label">Language<select id="pg-language"><option value="ts">TypeScript</option><option value="js">JavaScript</option></select></label><label class="pg-label">Styling<select id="pg-style"><option value="tailwind">Tailwind CSS</option><option value="inline">Inline CSS</option></select></label></div>
 <fieldset id="pg-design"><legend>Appearance</legend>
 <label class="pg-label pg-color">Accent colour <input type="color" id="pg-color" value="#245cd4"></label>
 <label class="pg-label">Corner radius <span id="pg-radius-value">12px</span><input id="pg-radius" type="range" min="0" max="24" value="12"></label>
 <label class="pg-label">Spacing<select id="pg-spacing"><option value="compact">Compact</option><option value="regular" selected>Regular</option><option value="relaxed">Relaxed</option></select></label>
 <label class="pg-label">Appearance<select id="pg-theme"><option value="light">Light</option><option value="dark">Dark</option></select></label>
 </fieldset>
 <button type="button" class="pg-reset" id="pg-reset">Reset appearance</button>
 <p class="pg-help" id="pg-logic" hidden>Session components contain logic rather than a styled form.</p>
 </aside>
 <div class="pg-content">
 <section class="pg-panel"><div class="pg-panel-head"><h2>Preview</h2><span>Demo only</span></div><div id="pg-preview" class="pg-stage"></div><div class="pg-panel-foot"><span>No Firebase requests are sent.</span><a id="pg-docs" href="/components/emailsignin/">Component docs</a></div></section>
 <section class="pg-panel pg-source"><div class="pg-panel-head"><h2 id="pg-filename">Signin.tsx</h2><div class="pg-actions"><button type="button" class="pg-action" id="pg-copy">Copy code</button><button type="button" class="pg-action pg-primary" id="pg-download">Download</button></div></div><pre tabindex="0" aria-label="Generated component code"><code id="pg-code"></code></pre><div class="pg-panel-foot"><span id="pg-export-note">Customised template</span><span id="pg-feedback" role="status"></span></div></section>
 <section class="pg-panel pg-command"><div class="pg-panel-head"><h2>Set up your project</h2><button type="button" class="pg-action" id="pg-copy-command">Copy command</button></div><pre><code id="pg-command"></code></pre><p>Run the CLI first to install the matching component and required configuration, then replace the generated component with your downloaded file (for Vite JavaScript, remove the old .js file if switching to .jsx). <a href="/docs/getting-started/">Setup guide</a></p></section>
 </div></div><script type="application/json" id="pg-data">${JSON.stringify(variants).replaceAll('<','\\u003c')}</script><script type="module" src="/playground.js"></script>`;
}
