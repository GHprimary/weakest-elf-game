// Stage screenshots with 3, 8, 16 players (own server :3193). Output screenshots/stage-*.png
const {chromium}=require('playwright-core');const AVA=require('../public/avatar.js');const WebSocket=require('ws');const {spawn}=require('child_process');
const PORT=3193,OUT='/workspace/chain-game/screenshots';const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function joinBot(code,name){const w=new WebSocket('ws://localhost:'+PORT);await new Promise(r=>w.on('open',r));w.on('message',d=>{const m=JSON.parse(d);if(m.t==='joined')w.pid=m.pid;if(m.t==='view')w.v=m.v});w.send(JSON.stringify({t:'join',code,name,outfit:AVA.random()}));return w}
(async()=>{const srv=spawn('node',['server.js'],{cwd:'/workspace/chain-game',env:{...process.env,PORT,QSET:'silly'},stdio:'ignore'});await sleep(900);
 const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 for(const n of [3,8,16]){
  const tv=await br.newPage({viewport:{width:1920,height:1080}});tv.on('pageerror',e=>console.log('PAGEERR',e.message));
  await tv.goto('http://localhost:'+PORT+'/host');await sleep(1000);const code=await tv.evaluate(()=>JSON.parse(sessionStorage.weHost).code);
  const names=['Gage','Mom','Pop','Leo','Dad','Nana','Uncle Bob','Tia','Kim','Jo','Al','Bea','Cy','Max','Sam','Eve'];const bots=[];
  for(let i=0;i<n;i++)bots.push(await joinBot(code,names[i]));
  await sleep(2200);await tv.evaluate(()=>go('host:next'));await sleep(300);await tv.evaluate(()=>go('host:next'));await sleep(300);await tv.evaluate(()=>go('host:next'));await sleep(1500);
  if(n===8){bots[3].close();await sleep(800)}
  const info=await tv.evaluate(()=>{const st=document.querySelector('.stage').getBoundingClientRect();const L=[...document.querySelectorAll('.lec')].map(e=>e.getBoundingClientRect());
   const q=document.querySelector('.q').getBoundingClientRect(),up=document.querySelector('.up').getBoundingClientRect(),lad=document.querySelector('.ladder').getBoundingClientRect(),bc=document.querySelector('.bankchip').getBoundingClientRect();
   const out=[];for(const r of L){if(r.left<st.left-1||r.right>st.right+1||r.top<st.top-1||r.bottom>st.bottom+1)out.push('lectern outside stage');if(r.bottom>q.top+1)out.push('lectern overlaps question')}
   for(let i=1;i<L.length;i++)if(L[i].left<L[i-1].right-1)out.push('lecterns overlap '+(i));
   for(const r of L)if(!(bc.right<r.left||bc.left>r.right||bc.bottom<r.top||bc.top>r.bottom))out.push('bank chip overlaps a lectern');
   return {phase:V.phase,stage:V.stage,n:L.length,issues:[...new Set(out)],stageBox:[st.width|0,st.height|0],up:[up.width|0,up.height|0],lad:[lad.width|0]}});
  console.log(n,JSON.stringify(info));
  await tv.screenshot({path:OUT+'/stage-'+String(n).padStart(2,'0')+'-players.png'});
  for(const b of bots)try{b.close()}catch{}
  await tv.close()}
 await br.close();srv.kill();process.exit(0)})();
