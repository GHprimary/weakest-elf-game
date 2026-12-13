// Checks the join-drop sound is triggered once per NEW lobby join (not on reconnect / page reload) and that drop/curtain/dramatic synthesize without errors. Own server :3194
const {chromium}=require('playwright-core');const AVA=require('../public/avatar.js');const WebSocket=require('ws');const {spawn}=require('child_process');
const PORT=3194,sleep=ms=>new Promise(r=>setTimeout(r,ms));let fails=0;const ok=(c,m)=>{console.log((c?'  ✔ ':'  ✖ FAIL ')+m);if(!c)fails++};
(async()=>{const srv=spawn('node',['server.js'],{cwd:'/workspace/chain-game',env:{...process.env,PORT},stdio:'ignore'});await sleep(900);
 const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});const pg=await br.newPage({viewport:{width:1920,height:1080}});pg.on('pageerror',e=>{console.log('PAGEERR',e.message);fails++});
 await pg.addInitScript(()=>{window.SL=[];const iv=setInterval(()=>{if(typeof SFX!=='undefined'&&!SFX._h){SFX._h=1;const o=SFX.play;SFX.play=(k,a)=>{SL.push(k);o(k,a)}}},20)});
 await pg.goto('http://localhost:'+PORT+'/host');await sleep(1200);const code=await pg.evaluate(()=>JSON.parse(sessionStorage.weHost).code);
 const ws=[];for(let i=0;i<3;i++){const w=new WebSocket('ws://localhost:'+PORT);await new Promise(r=>w.on('open',r));w.on('message',d=>{const m=JSON.parse(d);if(m.t==='joined')w.pid=m.pid});w.send(JSON.stringify({t:'join',code,name:'E'+i,outfit:AVA.random()}));ws.push(w);await sleep(500)}
 await sleep(500);ok(await pg.evaluate(()=>SL.filter(k=>k==='drop').length)===3,'3 joins → 3 drop sounds');
 // phone reconnect (same pid) must not drop again
 ws[1].close();await sleep(400);const w=new WebSocket('ws://localhost:'+PORT);await new Promise(r=>w.on('open',r));w.send(JSON.stringify({t:'join',code,pid:ws[1].pid}));await sleep(800);
 ok(await pg.evaluate(()=>SL.filter(k=>k==='drop').length)===3,'reconnecting phone → no extra drop');
 ok(await pg.evaluate(()=>document.querySelectorAll('.pcg').length)===0,'no ghosts left over');
 // TV page reload with players already in the lobby → nobody drops
 await pg.reload();await sleep(1500);ok(await pg.evaluate(()=>V.players.length)===3&&await pg.evaluate(()=>SL.filter(k=>k==='drop').length)===0&&await pg.evaluate(()=>document.querySelectorAll('.pcg').length)===0,'TV reload → everyone just stands there (no drop)');
 // synth check
 const res=await pg.evaluate(async()=>{const out={};for(const k of ['drop','curtain','dramatic']){const sr=44100,c=new OfflineAudioContext(1,sr*7,sr);SFX._test(c);const d=SFX._P[k]();const b=await c.startRendering();const x=b.getChannelData(0);let pk=0;for(const v of x)pk=Math.max(pk,Math.abs(v));out[k]={len:+d.toFixed(2),peak:+pk.toFixed(3)}}return out});console.log('synth',JSON.stringify(res));
 ok(res.drop.peak>.05&&res.curtain.peak>.1&&res.dramatic.peak>.1,'drop / curtain / dramatic produce sound');ok(res.curtain.len>=5.5,'curtain sound stretched to the slower opening ('+res.curtain.len+' s)');
 await br.close();srv.kill();console.log(fails?'❌ '+fails:'✅ ok');process.exit(fails?1:0)})();
