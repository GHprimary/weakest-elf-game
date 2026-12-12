const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=h=>{const keep={};document.querySelectorAll('#app [id]').forEach(e=>{if('value' in e&&e.value)keep[e.id]=e.value});const f=document.activeElement&&document.activeElement.id;
 document.getElementById('app').innerHTML=h;for(const k in keep){const e=document.getElementById(k);if(e&&'value' in e&&!e.value)e.value=keep[k]}if(f){const e=document.getElementById(f);e&&e.focus()}};
const S=['▲','◆','●','■'];let SKEW=0;
const cd=v=>{SKEW=Date.now()-v.now;return `<div class="timer cd" data-end="${v.endsAt}">${Math.max(0,Math.ceil((v.endsAt-v.now)/1000))}</div>`};
setInterval(()=>document.querySelectorAll('.cd').forEach(e=>e.textContent=Math.max(0,Math.ceil((+e.dataset.end+SKEW-Date.now())/1000))),250);
function toast(m){const d=document.createElement('div');d.className='toast';d.textContent=m;document.body.appendChild(d);setTimeout(()=>d.remove(),3000)}
const wsUrl=()=>(location.protocol==='https:'?'wss://':'ws://')+location.host;
const NAME_MAX=12,_SEG=window.Intl&&Intl.Segmenter?new Intl.Segmenter('en',{granularity:'grapheme'}):null;
function clipName(s,max=NAME_MAX){s=String(s||'').trim();const g=_SEG?[..._SEG.segment(s)].map(x=>x.segment):[...s];return g.slice(0,max).join('').trim()}
// (sound effects: see sfx.js / music.js)
// ---- Santa with a pointing stick (illustrated SVG, points right at the explanation) ----
function santaSVG(h=300){return `<svg class=santa viewBox="0 0 200 300" width="${h*2/3}" height="${h}" aria-hidden="true">
 <ellipse cx="90" cy="292" rx="60" ry="7" fill="#0004"/>
 <g class=sbody>
  <rect x="58" y="240" width="22" height="44" rx="6" fill="#b3001b"/><rect x="96" y="240" width="22" height="44" rx="6" fill="#b3001b"/>
  <path d="M50 284 h34 v10 h-38 q-4 0 4 -10Z M92 284 h34 q8 10 4 10 h-38Z" fill="#2b1608"/>
  <path d="M40 150 Q40 120 88 118 Q136 120 136 150 L144 250 Q88 262 32 250Z" fill="#d90429"/>
  <path d="M32 246 Q88 258 144 246 L145 258 Q88 270 31 258Z" fill="#fff"/>
  <rect x="83" y="128" width="10" height="122" fill="#fff"/>
  <rect x="34" y="200" width="108" height="14" fill="#2b1608"/><rect x="78" y="197" width="20" height="20" rx="3" fill="#f4c430"/><rect x="83" y="202" width="10" height="10" fill="#2b1608"/>
  <path d="M42 150 Q22 190 36 226" stroke="#d90429" stroke-width="20" fill="none" stroke-linecap="round"/><circle cx="36" cy="230" r="10" fill="#1b1b1b"/>
  <circle cx="88" cy="88" r="34" fill="#f6c7a4"/>
  <path d="M54 92 Q56 150 88 156 Q120 150 122 92 Q112 112 88 112 Q64 112 54 92Z" fill="#fff"/>
  <path d="M70 108 Q88 98 106 108 Q96 116 88 112 Q80 116 70 108Z" fill="#f2f2f2" stroke="#ddd"/>
  <circle cx="76" cy="84" r="4" fill="#222"/><circle cx="100" cy="84" r="4" fill="#222"/><circle cx="77" cy="82.5" r="1.3" fill="#fff"/><circle cx="101" cy="82.5" r="1.3" fill="#fff"/>
  <circle cx="88" cy="96" r="6" fill="#e8858a"/><circle cx="68" cy="96" r="5" fill="#f4a3a8" opacity=".6"/><circle cx="108" cy="96" r="5" fill="#f4a3a8" opacity=".6"/>
  <path d="M68 74 q8 -6 16 0 M92 74 q8 -6 16 0" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>
  <path d="M52 66 Q60 22 100 26 Q140 34 150 70 L136 64 Q120 40 100 44 Q80 46 74 60Z" fill="#d90429"/><circle cx="150" cy="72" r="10" fill="#fff"/>
  <rect x="50" y="58" width="78" height="16" rx="8" fill="#fff"/>
 </g>
 <g class=sarm>
  <path d="M132 150 Q160 150 170 128" stroke="#d90429" stroke-width="20" fill="none" stroke-linecap="round"/>
  <path d="M168 124 L198 40" stroke="#8b5a2b" stroke-width="5" stroke-linecap="round"/><circle cx="198" cy="40" r="4" fill="#f4c430"/>
  <circle cx="170" cy="126" r="10" fill="#1b1b1b"/>
 </g></svg>`}
const explainBox=(html,cls='')=>`<div class="explain ${cls}">${santaSVG()}<div class="card exp">${html}</div></div>`;
// ---- candy-cane progression buttons (Next / Continue / Begin / Start / Join / Submit …) ----
(()=>{const HOST=/\/host/.test(location.pathname);
 const isProg=b=>{if(b.classList.contains('cane')||b.classList.contains('ginger')||b.classList.contains('o')||b.classList.contains('ans')||b.classList.contains('kick')||b.classList.contains('ban')||b.classList.contains('pw')||b.classList.contains('gmute')||b.classList.contains('rbtn')||b.classList.contains('mute')||b.closest('.rpanel,.ctabs,.slot,.kb'))return false;
  const oc=b.getAttribute('onclick')||'',t=b.textContent;
  if(HOST)return /go\(|startParty|location\.reload|CA\.p|xNext/.test(oc);
  return /Join|Rejoin|Done|Submit|Begin|Continue|Next|Start/i.test(t)};
 const mark=r=>{(r.querySelectorAll?r:document).querySelectorAll('button').forEach(b=>{if(isProg(b)){b.classList.add('cane');if(!b.querySelector('.cg'))b.innerHTML=`<span class=cg>${b.innerHTML}</span>`}})};
 new MutationObserver(ms=>{for(const m of ms)m.addedNodes.forEach(n=>{if(n.nodeType===1)mark(n.tagName==='BUTTON'?n.parentNode:n)})}).observe(document.documentElement,{childList:true,subtree:true})})();
// ---- gingerbread house (Begin button) ----
function gingerSVG(){return `<svg viewBox="0 0 240 200" width="240" height="200" aria-hidden="true">
 <rect x="150" y="20" width="22" height="46" fill="#a0522d" stroke="#6b3410" stroke-width="3"/><rect x="146" y="14" width="30" height="10" rx="4" fill="#fff"/>
 <path d="M20 100 L120 18 L220 100Z" fill="#a0522d" stroke="#6b3410" stroke-width="4" stroke-linejoin="round"/>
 <path d="M12 104 L120 14 L228 104" stroke="#fff" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
 <path d="M12 104 L120 14 L228 104" stroke="#e01e37" stroke-width="12" fill="none" stroke-dasharray="10 12" stroke-linecap="butt"/>
 <rect x="34" y="96" width="172" height="96" rx="6" fill="#c46a2c" stroke="#6b3410" stroke-width="4"/>
 <path d="M34 112 q10 10 20 0 q10 10 20 0 q10 10 20 0 q10 10 20 0 q10 10 20 0 q10 10 20 0 q10 10 20 0 q10 10 20 0 q10 10 12 0" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>
 <path d="M98 192 V156 Q120 136 142 156 V192Z" fill="#6b3410"/><circle cx="134" cy="172" r="3" fill="#f4c430"/>
 <rect x="48" y="134" width="34" height="30" rx="4" fill="#ffe680" stroke="#fff" stroke-width="4"/><rect x="158" y="134" width="34" height="30" rx="4" fill="#ffe680" stroke="#fff" stroke-width="4"/>
 ${['#e01e37','#2a9d3a','#f4c430','#2a6fdb','#ff4fa0'].map((c,i)=>`<circle cx="${48+i*36}" cy="186" r="5" fill="${c}"/>`).join('')}
 <circle cx="120" cy="66" r="9" fill="#e01e37" stroke="#fff" stroke-width="3"/><path d="M60 80 l6 -6 M176 80 l-6 -6" stroke="#2a9d3a" stroke-width="5" stroke-linecap="round"/>
</svg>`}
// ---- light Christmas decoration layer (always BEHIND content; never clickable) ----
function setDecor(mode){let d=document.getElementById('decor');if(!d){d=document.createElement('div');d.id='decor';document.body.prepend(d)}if(d.dataset.mode===mode)return;d.dataset.mode=mode;document.body.dataset.decor=mode;
 if(mode==='none'){d.innerHTML='';return}
 const flakes=Array.from({length:mode==='lobby'?36:22},(_,i)=>`<i style="left:${(i*37)%100}%;animation-duration:${9+(i*7)%9}s;animation-delay:-${(i*13)%17}s;font-size:${10+(i*5)%14}px">❄</i>`).join('');
 const tree=(cls)=>`<svg class="dtree ${cls}" viewBox="0 0 100 140"><path d="M50 4 L90 70 H70 L95 112 H5 L30 70 H10Z" fill="#1b7a3a" stroke="#0f5132" stroke-width="3"/><rect x="42" y="112" width="16" height="22" fill="#6b3d1e"/><path d="M50 0 l4 9 h10 l-8 6 3 10 -9 -6 -9 6 3 -10 -8 -6 h10Z" fill="#f4c430"/>${[[38,50,'#e01e37'],[62,60,'#f4c430'],[30,92,'#2a6fdb'],[66,96,'#e01e37'],[50,80,'#fff']].map(([x,y,c])=>`<circle cx="${x}" cy="${y}" r="5" fill="${c}"/>`).join('')}</svg>`;
 const gift=(c,r)=>`<svg class=dgift viewBox="0 0 60 56"><rect x="4" y="18" width="52" height="36" rx="3" fill="${c}"/><rect x="2" y="12" width="56" height="10" rx="2" fill="${c}" stroke="#0002"/><rect x="26" y="12" width="8" height="42" fill="${r}"/><path d="M30 12 q-16 -16 -20 -2 q6 4 20 2 q16 -16 20 -2 q-6 4 -20 2" fill="${r}"/></svg>`;
 const garland=mode==='lobby'?`<svg class=dgarland viewBox="0 0 1000 60" preserveAspectRatio="none"><path d="M0 8 Q125 58 250 8 T500 8 T750 8 T1000 8" stroke="#1b7a3a" stroke-width="14" fill="none"/><path d="M0 8 Q125 58 250 8 T500 8 T750 8 T1000 8" stroke="#2a9d3a" stroke-width="5" stroke-dasharray="3 9" fill="none"/>${Array.from({length:20},(_,i)=>{const x=25+i*50,ph=(x%250)/250,y=8+50*Math.sin(Math.PI*ph)*.5*2*.5+25*Math.sin(Math.PI*ph);return `<circle cx="${x}" cy="${Math.min(52,y).toFixed(0)}" r="6" fill="${['#e01e37','#f4c430','#2a6fdb','#fff'][i%4]}"/>`}).join('')}</svg>`:'';
 d.innerHTML=`<div class=dsnow>${flakes}</div>${garland}<div class="dcorner l">${tree('t1')}${gift('#e01e37','#f4c430')}</div><div class="dcorner r">${gift('#2a6fdb','#fff')}${tree('t2')}</div>`}

const AV=(a,o)=>a&&typeof a==='object'&&window.AVA?AVA.svg(a,o):esc(a||'🎁');
