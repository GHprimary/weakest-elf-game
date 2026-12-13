// extra screenshots: "Are we ready…" overlay, round-2 cutscene with Naughty List, weakest reveal. Output screenshots/narr2-*.png (own server :3195)
const {chromium}=require('playwright-core');const AVA=require('../public/avatar.js');const WebSocket=require('ws');const {spawn}=require('child_process');
const PORT=3195,OUT='/workspace/chain-game/screenshots';const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const srv=spawn('node',['server.js'],{cwd:'/workspace/chain-game',env:{...process.env,PORT,WE_DEBUG:'1',QSET:'silly'},stdio:'ignore'});await sleep(900);
 const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});const pg=await br.newPage({viewport:{width:1920,height:1080}});pg.on('pageerror',e=>console.log('PAGEERR',e.message));
 await pg.goto('http://localhost:'+PORT+'/host');await sleep(1200);const code=await pg.evaluate(()=>JSON.parse(sessionStorage.weHost).code);
 await pg.evaluate(()=>go('host:settings',{cfg:{roundSecs:[5,5,5,5],bankSecs:1,qSecs:1.5,revealMs:500,voteSecs:6,voteStepMs:600}}));
 const bots=[];for(let i=0;i<4;i++){const b={};bots.push(b);b.ws=new WebSocket('ws://localhost:'+PORT);b.ws.on('open',()=>b.ws.send(JSON.stringify({t:'join',code,name:'Bot'+i,outfit:AVA.random()})));
  b.ws.on('message',async d=>{const m=JSON.parse(d);if(m.t!=='view')return;const v=m.v;if(v.screen==='turn'&&v.stage==='bank'&&b.lb!==v.stageEnds){b.lb=v.stageEnds;b.ws.send(JSON.stringify({t:'go'}))}
   if(v.screen==='turn'&&v.stage==='question'&&b.lq!==v.stageEnds){b.lq=v.stageEnds;await pg.evaluate(()=>go('host:debug'));await sleep(50);const c=await pg.evaluate(()=>window.DBG&&DBG.correct);b.ws.send(JSON.stringify({t:'answer',i:Math.random()<.7?c:(c+1)%4}))}
   if(v.screen==='vote'&&!v.voted&&b.lv!==v.round){b.lv=v.round;b.ws.send(JSON.stringify({t:'vote',target:v.choices[0].id}))}})}
 await sleep(1500);await pg.mouse.click(960,540);await pg.evaluate(()=>go('host:next'));await sleep(2500);
 await pg.evaluate(()=>{NARR.stop();RN={i:-2,ready:2};hiliteRule()});await sleep(900);await pg.screenshot({path:OUT+'/narr2-01-ready-overlay.png'});
 await pg.evaluate(()=>{endRules();go('host:next')});await sleep(500);await pg.evaluate(()=>go('host:next'));
 let shotA=0,shotB=0;const t0=Date.now();
 while(Date.now()-t0<120000){await sleep(250);const v=await pg.evaluate(()=>({p:V.phase,r:V.round}));if(v.p!==global.__lp){global.__lp=v.p;console.log(Math.round((Date.now()-t0)/1000)+'s',v.p,v.r)}
  if(v.p==='roundIntro'&&v.r===1&&!shotA){shotA=1;await sleep(3000);await pg.screenshot({path:OUT+'/narr2-02-round2-cutscene-naughty.png'})}
  if(v.p==='naughty'&&!shotB){shotB=1;await sleep(1500);await pg.screenshot({path:OUT+'/narr2-03-weakest-reveal.png'});await pg.evaluate(()=>go('host:next'))}
  if(shotA&&shotB)break}
 await br.close();srv.kill();for(const b of bots)b.ws.close();process.exit(0)})();
