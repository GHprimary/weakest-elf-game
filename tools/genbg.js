// Deterministic faceted "diamond" backgrounds -> public/bg-tv.svg, public/bg-phone.svg
const fs=require('fs');
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const toHex=c=>'#'+c.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
// palette from near-black navy to icy blue
const PAL=['#06122e','#0a1f4a','#0e2d63','#143f80','#1d58a3','#2f7cc4','#5db3e6','#a9e4ff'].map(hex);
function pal(t){t=Math.max(0,Math.min(.999,t))*(PAL.length-1);const i=Math.floor(t);return mix(PAL[i],PAL[i+1],t-i)}
function gen(W,H,cell,seed,depthMax,nStars){
 const R=rng(seed);const pts=new Map();
 const key=(x,y)=>x+','+y;
 const cols=Math.ceil(W/cell)+1,rows=Math.ceil(H/cell)+1;
 const P=[];for(let j=0;j<=rows;j++){P[j]=[];for(let i=0;i<=cols;i++){const edge=i===0||j===0;const jx=(R()-.5)*cell*.7,jy=(R()-.5)*cell*.7;P[j][i]=[i*cell+(edge?0:jx)-cell*.15,j*cell+(edge?0:jy)-cell*.15]}}
 const tris=[];
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=P[j][i],b=P[j][i+1],c=P[j+1][i+1],d=P[j+1][i];
  if(R()<.5){tris.push([a,b,c,0],[a,c,d,0])}else{tris.push([a,b,d,0],[b,c,d,0])}}
 // shared midpoint cache so subdivided neighbours agree
 const mids=new Map();const mid=(p,q)=>{const k=[p,q].map(v=>v[0].toFixed(1)+':'+v[1].toFixed(1)).sort().join('|');if(!mids.has(k)){const t=.38+R()*.24;mids.set(k,[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}return mids.get(k)};
 const out=[];
 const split=(t)=>{const [a,b,c,d]=t;const cx=(a[0]+b[0]+c[0])/3/W,cy=(a[1]+b[1]+c[1])/3/H;
  const p=[.55,.5,.35][d]*(d===0?1:1);
  if(d<depthMax&&R()<p){const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);
   if(R()<.5){[[a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]].forEach(x=>split([...x,d+1]))}
   else{const g=[(a[0]+b[0]+c[0])/3+(R()-.5)*8,(a[1]+b[1]+c[1])/3+(R()-.5)*8];[[a,b,g],[b,c,g],[c,a,g]].forEach(x=>split([...x,d+1]))}
  }else out.push(t)};
 tris.forEach(split);
 let svg='';const lines=[];
 // light field: brightest around upper-centre / left, dim at corners
 const field=(x,y)=>{const dx=(x/W-.42),dy=(y/H-.3);return Math.max(0,1-Math.hypot(dx*1.1,dy*1.5)*1.25)};
 for(const [a,b,c] of out){
  const cx=(a[0]+b[0]+c[0])/3,cy=(a[1]+b[1]+c[1])/3;
  // facet "normal": angle of triangle drives which way it catches light
  const e1=[b[0]-a[0],b[1]-a[1]],e2=[c[0]-a[0],c[1]-a[1]];const ang=Math.atan2(e1[1]+e2[1],e1[0]+e2[0]);
  const facing=(Math.cos(ang-.9)+1)/2;
  let t=.08+field(cx,cy)*.38+facing*.12+(R()-.5)*.22;
  if(R()<.10)t+=.2;                // a few brighter gem facets
  t=Math.max(.02,Math.min(.66,t));
  const col=toHex(pal(t));const op=(.55+R()*.4).toFixed(2);
  const f=n=>n.toFixed(1);
  svg+=`<polygon points="${f(a[0])},${f(a[1])} ${f(b[0])},${f(b[1])} ${f(c[0])},${f(c[1])}" fill="${col}" fill-opacity="${op}" stroke="${col}" stroke-opacity="${op}" stroke-width=".8" stroke-linejoin="round"/>`;
  if(t>.3&&R()<.5)lines.push(`<path d="M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}" stroke="#bfeaff" stroke-opacity="${(.06+R()*.12).toFixed(2)}" stroke-width="1"/>`);
 }
 // sparkle glints
 let stars='';const S=Math.min(W,H)/1080;
 for(let k=0;k<nStars;k++){const x=W*(.06+R()*.88),y=H*(.06+R()*.88);const r=(5+R()*11)*Math.max(.6,S*1.6);const o=(.35+R()*.45).toFixed(2);
  stars+=`<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)})" opacity="${o}"><circle r="${(r*1.4).toFixed(1)}" fill="url(#gl)"/><path d="M0 ${-r.toFixed(1)}Q0 0 ${r.toFixed(1)} 0Q0 0 0 ${r.toFixed(1)}Q0 0 ${-r.toFixed(1)} 0Q0 0 0 ${-r.toFixed(1)}Z" fill="#fff"/></g>`}
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="gl"><stop offset="0" stop-color="#d8f6ff" stop-opacity=".8"/><stop offset="1" stop-color="#8fe3ff" stop-opacity="0"/></radialGradient><radialGradient id="vg" cx=".42" cy=".3" r=".9"><stop offset="0" stop-color="#0b2a66" stop-opacity=".0"/><stop offset="1" stop-color="#02060f" stop-opacity=".6"/></radialGradient></defs><rect width="${W}" height="${H}" fill="#06122e"/>${svg}${lines.join('')}<rect width="${W}" height="${H}" fill="url(#vg)"/>${stars}</svg>`;
}
fs.writeFileSync(__dirname+'/../public/bg-tv.svg',gen(1920,1080,260,7,2,16));
fs.writeFileSync(__dirname+'/../public/bg-phone.svg',gen(390,844,120,11,2,9));
console.log('ok');
