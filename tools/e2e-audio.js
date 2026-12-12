// End-to-end audio/event smoke test: real TV page in headless Chrome + bot phones over WebSocket; logs every sound cue.
const {chromium}=require('playwright-core');const {spawn}=require('child_process');const WebSocket=require('ws');const AVA=require('../public/avatar.js');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const PORT=3197,N=+(process.argv[2]||5);
(async()=>{const srv=spawn('node',['server.js'],{cwd:'/workspace/chain-game',env:{...process.env,PORT,WE_DEBUG:'1',QSET:process.env.QSET||''},stdio:'ignore'});await sleep(900);
 const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});const pg=await br.newPage({viewport:{width:1920,height:1080}});
 pg.on('pageerror',e=>console.log('PAGEERR',e.message));
 await pg.addInitScript(()=>{window.SLOG=[];window.__t0=performance.now();const iv=setInterval(()=>{if(typeof SFX!=='undefined'&&!SFX._hooked){SFX._hooked=1;const o=SFX.play;SFX.play=(k,a)=>{const d=0;SLOG.push([+((performance.now()-__t0)/1000).toFixed(1),k,a===undefined?'':a,+(d||0).toFixed(1),'ph:'+(typeof V!=='undefined'&&V?V.phase+(V.stage?'/'+V.stage:''):'-')]);o(k,a)}}},50)});
 await pg.goto('http://localhost:'+PORT+'/host'+(process.env.QS?'?qset='+process.env.QS:''));await sleep(1200);const code=await pg.evaluate(()=>JSON.parse(sessionStorage.weHost).code);
 await pg.evaluate(()=>go('host:settings',{cfg:{roundSecs:[9,9,9,9],bankSecs:1.5,qSecs:1.2,revealMs:600,voteSecs:5,voteStepMs:500,timeupMs:1500}}));
 const bots=[];for(let i=0;i<N;i++){const b={i};bots.push(b);b.ws=new WebSocket('ws://localhost:'+PORT);b.ws.on('open',()=>b.ws.send(JSON.stringify({t:'join',code,name:'Bot'+i,outfit:AVA.random()})));
  b.ws.on('message',async d=>{const m=JSON.parse(d);if(m.t!=='view')return;const v=m.v;b.v=v;if(v.screen==='turn'&&v.stage==='bank'&&b.lb!==v.stageEnds){b.lb=v.stageEnds;b.ws.send(JSON.stringify({t:Math.random()<.4?'bank':'go'}))}
   if(v.screen==='turn'&&v.stage==='question'&&b.lq!==v.stageEnds){b.lq=v.stageEnds;await pg.evaluate(()=>go('host:debug'));await sleep(50);const c=await pg.evaluate(()=>window.DBG&&DBG.correct);b.ws.send(JSON.stringify({t:'answer',i:Math.random()<.7?c:(c+1)%4}))}
   if(v.screen==='vote'&&!v.voted&&b.lv!==v.round){b.lv=v.round;b.ws.send(JSON.stringify({t:'vote',target:v.choices[Math.floor(Math.random()*v.choices.length)].id}))}}) }
 await sleep(1000);await pg.mouse.click(960,540);await sleep(300);
 console.log('music playing after click:',await pg.evaluate(()=>MUSIC.playing),'song:',await pg.evaluate(()=>MUSIC.song));
 await pg.screenshot({path:'/workspace/chain-game/logs/audio/lobby.png'});await pg.evaluate(()=>startParty());let shot=0;const t0=Date.now();let last='';let doneAt=0;
 while(Date.now()-t0<150000){await sleep(250);const v=await pg.evaluate(()=>typeof V!=='undefined'&&V?{p:V.phase,done:V.done}:null);if(!v)continue;if(['rules','roundIntro','naughty'].includes(v.p)&&last!==v.p+Date.now()%1){await pg.evaluate(()=>go('host:next'));await sleep(400)}
  if(v.p==='play'&&!shot){shot=1;await sleep(900);await pg.screenshot({path:'/workspace/chain-game/logs/audio/play.png'})}
  if(v.p==='final'&&v.done){doneAt=Date.now();break}}
 await sleep(7000);
 const log=await pg.evaluate(()=>SLOG);console.log('sound cues logged:',log.length,'distinct:',[...new Set(log.map(l=>l[1]))].join(','));
 const ph=await br.newPage({viewport:{width:390,height:800}});ph.on('pageerror',e=>console.log('PHONEERR',e.message));await ph.goto('http://localhost:'+PORT+'/join');await sleep(600);console.log('phone sfx names ok:',await ph.evaluate(()=>{try{['turn','correct','wrong','bank','climb','top','womp','winnerPhone','score'].forEach(k=>SFX._P[k]);return typeof MUTED==='undefined'}catch(e){return String(e)}}));
 console.log('final winner shown:',doneAt>0,'music still playing:',await pg.evaluate(()=>MUSIC.playing),'now playing:',await pg.evaluate(()=>MUSIC.song));
 await pg.screenshot({path:'/workspace/chain-game/logs/audio/final.png'});
 await br.close();srv.kill();for(const b of bots)b.ws.close()})();
