// Stage in round 2+ (Naughty List marker, bank decision) and last-call clock. Output screenshots/stage2-*.png (own server :3192)
const {chromium}=require('playwright-core');const AVA=require('../public/avatar.js');const WebSocket=require('ws');const {spawn}=require('child_process');
const PORT=3192,OUT='/workspace/chain-game/screenshots';const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const srv=spawn('node',['server.js'],{cwd:'/workspace/chain-game',env:{...process.env,PORT,WE_DEBUG:'1',QSET:'silly'},stdio:'ignore'});await sleep(900);
 const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});const pg=await br.newPage({viewport:{width:1920,height:1080}});pg.on('pageerror',e=>console.log('PAGEERR',e.message));
 await pg.goto('http://localhost:'+PORT+'/host');await sleep(1200);const code=await pg.evaluate(()=>JSON.parse(sessionStorage.weHost).code);
 await pg.evaluate(()=>go('host:settings',{cfg:{roundSecs:[6,40,40,40],introMs:1500,bankSecs:30}}));
 const bots=[];for(let i=0;i<8;i++){const b={};bots.push(b);b.ws=new WebSocket('ws://localhost:'+PORT);b.ws.on('open',()=>b.ws.send(JSON.stringify({t:'join',code,name:['Gage','Mom','Pop','Leo','Dad','Nana','Uncle Bob','Tia'][i],outfit:AVA.random()})));
  b.ws.on('message',async d=>{const m=JSON.parse(d);if(m.t!=='view')return;const v=m.v;if(v.screen==='turn'&&v.stage==='bank'&&b.lb!==v.stageEnds){b.lb=v.stageEnds;if(v.round===0)b.ws.send(JSON.stringify({t:'go'}))}
   if(v.screen==='turn'&&v.stage==='question'&&b.lq!==v.stageEnds){b.lq=v.stageEnds;await pg.evaluate(()=>go('host:debug'));await sleep(50);const c=await pg.evaluate(()=>window.DBG&&DBG.correct);b.ws.send(JSON.stringify({t:'answer',i:Math.random()<.7?c:(c+1)%4}))}
   if(v.screen==='vote'&&!v.voted&&b.lv!==v.round){b.lv=v.round;b.ws.send(JSON.stringify({t:'vote',target:v.choices[0].id}))}})}
 await sleep(1500);await pg.evaluate(()=>go('host:next'));await sleep(300);await pg.evaluate(()=>go('host:next'));
 let shotL=0,shotN=0,shotB=0;const t0=Date.now();
 while(Date.now()-t0<150000){await sleep(200);const v=await pg.evaluate(()=>({p:V.phase,r:V.round,st:V.stage,c:V.clockOut,bank:V.bank}));
  if(v.p==='play'&&v.r===0&&v.c&&!shotL){shotL=1;await sleep(300);await pg.screenshot({path:OUT+'/stage2-01-last-call.png'});console.log('last call',await pg.evaluate(()=>document.querySelector('.timer').innerText.replace(/\n/g,' ')))}
  if(v.p==='naughty'){await pg.evaluate(()=>go('host:next'))}
  if(v.p==='roundIntro'&&v.r===1){await sleep(300)}
  if(v.p==='play'&&v.r===1&&v.st==='question'&&!shotN){shotN=1;await sleep(500);await pg.screenshot({path:OUT+'/stage2-02-round2-naughty-marker.png'});console.log('naughty marker count',await pg.evaluate(()=>document.querySelectorAll('.nlm').length))}
  if(v.p==='play'&&v.r===1&&v.st==='bank'&&!shotB){shotB=1;await sleep(500);await pg.screenshot({path:OUT+'/stage2-03-bank-decision.png'});break}}
 await br.close();srv.kill();for(const b of bots)b.ws.close();process.exit(0)})();
