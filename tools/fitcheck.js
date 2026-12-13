// QA sheets: every base x many hats, and every base x every top  -> ../catalogue/qa-*.png (dev aid)
const {chromium}=require('playwright-core');const A=require('../public/avatar.js');const OUT=__dirname+'/../catalogue';
const BASESEL=process.env.BASES?process.env.BASES.split(','):null;const grid=(rows,cols,mk,cw=118)=>`<!doctype html><body style="margin:0;background:#cfe9fb;font:11px sans-serif"><table style="border-collapse:collapse">${rows.map(r=>`<tr><td style="width:70px;font-weight:700">${r.name||''}</td>${cols.map(c=>`<td style="width:${cw}px;height:${cw}px;border:1px solid #9bc">${mk(r,c)}</td>`).join('')}</tr>`).join('')}</table><style>svg{width:100%;height:100%}</style>`;
(async()=>{const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await br.newPage({viewport:{width:1600,height:200}});
 const hats=process.env.HATS?process.env.HATS.split(','):['santa_red','tophat','cap','antlers','earmuffs','crown','afro','cowboy','chef','beanie','elfhat','tree'];
 await p.setContent(grid(A.BASES.filter(b=>!BASESEL||BASESEL.includes(b.id)),hats,(b,h)=>A.svg({b:b.id,h,e:'none',t:'none'}),+(process.env.CW||118)));await p.waitForTimeout(300);await p.screenshot({path:OUT+'/qa-hats.png',fullPage:true});
 await p.setContent(grid(A.BASES.filter(b=>!BASESEL||BASESEL.includes(b.id)),A.TOPS.map(t=>t.id),(b,t)=>A.svg({b:b.id,h:'none',e:'none',t}),150));await p.waitForTimeout(300);await p.screenshot({path:OUT+'/qa-tops.png',fullPage:true});
 await br.close()})();
