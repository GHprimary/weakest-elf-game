// Builds catalogue PNGs: node tools/catalogue.js  -> ../catalogue/*.png
const {chromium}=require('playwright-core');const A=require('../public/avatar.js');const fs=require('fs');const OUT=__dirname+'/../catalogue';
const card=(o,label)=>`<div class=c><div class=a>${A.svg(o)}</div><b>${label}</b></div>`;
const page=(title,sub,cards,cols)=>`<!doctype html><html><head><link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@700;800&family=Mountains+of+Christmas:wght@700&display=swap" rel=stylesheet><style>
html{background:#0b1f3a}body{margin:0;min-height:100%;background:radial-gradient(circle at 50% 0,#1d4e7a,#0b1f3a 70%);font-family:'Baloo 2',sans-serif;color:#fff;padding:36px 40px 44px;width:${cols*236+80}px;box-sizing:border-box}
h1{font-family:'Mountains of Christmas',cursive;font-size:64px;margin:0;color:#ffe27a;text-shadow:0 0 18px #9fe6ff}p{margin:0 0 22px;font-size:22px;color:#bfe8ff}
.g{display:grid;grid-template-columns:repeat(${cols},220px);gap:16px}.c{background:#fffaf0;border-radius:22px;border:4px solid #8fe3ff;box-shadow:0 0 14px #5ec8ff88;padding:8px 6px 10px;text-align:center;color:#2b1a12}
.a{width:204px;height:204px;margin:auto;background:radial-gradient(circle at 50% 40%,#fff,#e6f6ff)}.a svg{width:100%;height:100%}b{font-size:21px;line-height:1.1;display:block;margin-top:4px}</style></head><body><h1>${title}</h1><p>${sub}</p><div class=g>${cards.join('')}</div></body></html>`;
(async()=>{fs.mkdirSync(OUT,{recursive:true});const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await br.newPage({viewport:{width:1200,height:100},deviceScaleFactor:1});
 const EL={b:'elf',h:'none',e:'none',t:'none'};
 const sheets={bases:page('Base Characters',`${A.BASES.length} characters (shown with no headwear, eyewear or top: their classic look)`,A.BASES.map(b=>card({b:b.id},b.name)),6),
  headwear:page('Headwear',`${A.HEADWEAR.length} options, shown on the Elf`,A.HEADWEAR.map(h=>card({...EL,h:h.id},h.name)),6),
  eyewear:page('Eyewear',`${A.EYEWEAR.length} options, shown on the Elf`,A.EYEWEAR.map(e=>card({...EL,e:e.id},e.name)),5),
  tops:page('Tops',`${A.TOPS.length} options, shown on the Elf ("Classic" = the character's own outfit)`,A.TOPS.map(t=>card({...EL,t:t.id},t.name)),4)};
 const C=process.env.COMBOS?JSON.parse(process.env.COMBOS):[{b:'santa',h:'santa_red',e:'glasses',t:'santasuit'},{b:'grinch',h:'santa_gold',e:'pitviper',t:'jersey'},{b:'snowman',h:'tophat',e:'monocle',t:'tuxedo'},{b:'gnome',h:'none',e:'googly',t:'coat'},{b:'reindeer',h:'cowboy',e:'shutter',t:'jersey'},{b:'babydeer',h:'earmuffs',e:'round',t:'dress'},{b:'polarbear',h:'afro',e:'disguise',t:'tee'},{b:'nutcracker',h:'crown',e:'square',t:'tuxedo'},{b:'mrsclaus',h:'santa_purple',e:'glasses',t:'dress'},{b:'gingerbread',h:'chef',e:'disguise',t:'none'},{b:'gnome',h:'tophat',e:'pitviper',t:'santasuit'},{b:'elf',h:'antlers',e:'googly',t:'jersey'}];
 const nm=o=>A.BASES.find(x=>x.id===o.b).name;
 sheets.combos=page('Fun Combos','Random mixes across different characters: every layer lines up on every base',C.map(o=>card(o,nm(o))),6);
 for(const [k,h] of Object.entries(sheets)){const w=+(h.match(/width:(\d+)px;box-sizing/)||[0,1200])[1];await p.setViewportSize({width:w,height:100});await p.setContent(h);await p.waitForTimeout(700);await p.screenshot({path:`${OUT}/${k}.png`,fullPage:true});console.log(k)}
 await br.close()})();
