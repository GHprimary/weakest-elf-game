/* Christmas-light borders + lobby snow. Lights are pure SVG/CSS (animated with CSS only);
   this script only injects one <svg class="xl"> into each matching box and toggles the snow layer. */
(()=>{
const GROUPS=[ // [selector, class on the svg]
 ['.panel.optw','xl s'],
 ['.panel:not(.optw):not(.opts), .q, .rcard','xl'],
 ['.explain .exp','xl in'],
 ['.opt','xl m'],
 ['.ans','xl m in'],
 ['.qc','xl m'],
 ['.pc, .vc','xl s'],
 ['.vb','xl s in']
];
const INSIDE='.panel.tal,.panel.vfeed,.panel.flist,.panel.vg,.explain .exp,.ans';
const COLORS=['r','y','g','b','o','w'];
const SVG='<svg class="@C" aria-hidden="true"><rect class="wire" width="100%" height="100%"/>'+
 [0,1,2].map(p=>'<g class="ph'+p+'">'+[p,p+3].map(i=>'<rect class="h b'+i+' c'+COLORS[i]+'" width="100%" height="100%"/><rect class="d b'+i+' c'+COLORS[i]+'" width="100%" height="100%"/>').join('')+'</g>').join('')+'</svg>';
let pend=false;
function pass(){pend=false;
 for(const [sel,cls] of GROUPS){document.querySelectorAll(sel).forEach(e=>{if(e.__xl&&e.__xl.isConnected&&e.__xl.parentNode===e)return;
  if(e.matches('.opts')||e.closest('.xl'))return;
  const t=document.createElement('div');t.innerHTML=SVG.replace('@C',cls+(!/ in/.test(cls)&&e.matches(INSIDE)?' in':''));const s=t.firstChild;e.appendChild(s);e.__xl=s})}
 snow()}
function queue(){if(!pend){pend=true;requestAnimationFrame(pass)}}
// ---- lobby snow (behind content, above the diamond background) ----
let snowOn=false;
function snow(){const want=!!document.querySelector('.body.lob, .lobbyp');if(want===snowOn)return;snowOn=want;let s=document.getElementById('wsnow');
 if(!want){if(s)s.remove();return}
 s=document.createElement('div');s.id='wsnow';s.setAttribute('aria-hidden','true');
 const tv=document.body.classList.contains('tv'),n=tv?80:34;let h='';
 for(let i=0;i<n;i++){const r=k=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)};
  const sz=(tv?5:4)+r(1)*(tv?15:9),dur=(tv?9:8)+r(2)*(tv?11:9)+(14-sz)*.3,dl=-r(3)*dur,dr=(r(4)-.5)*(tv?160:70),sw=(tv?14:8)+r(5)*(tv?30:14);
  h+=`<i style="left:${(r(6)*100).toFixed(1)}%;width:${sz.toFixed(1)}px;height:${sz.toFixed(1)}px;opacity:${(.55+r(7)*.45).toFixed(2)};--dr:${dr.toFixed(0)}px;--sw:${sw.toFixed(0)}px;animation-duration:${dur.toFixed(1)}s;animation-delay:${dl.toFixed(1)}s"><b style="animation-duration:${(2.5+r(8)*3).toFixed(1)}s;animation-delay:${(-r(9)*5).toFixed(1)}s"></b></i>`}
 s.innerHTML=h;document.body.prepend(s)}
new MutationObserver(queue).observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener('DOMContentLoaded',queue);queue();
})();
