// Screenshots for the narrator / join-drop / curtain / 8 s timer work (own server on :3198). Output: screenshots/narr-*.png
const {chromium}=require('playwright-core');const AVA=require('../public/avatar.js');const WebSocket=require('ws');const {spawn}=require('child_process');
const PORT=3198,B='http://localhost:'+PORT,OUT='/workspace/chain-game/screenshots';const sleep=ms=>new Promise(r=>setTimeout(r,ms));
require('fs').mkdirSync(OUT,{recursive:true});
async function joinBot(code,name){const w=new WebSocket('ws://localhost:'+PORT);await new Promise(r=>w.on('open',r));w.on('message',d=>{const m=JSON.parse(d);if(m.t==='joined')w.pid=m.pid});w.send(JSON.stringify({t:'join',code,name,outfit:AVA.random()}));return w}
(async()=>{const srv=spawn('node',['server.js'],{cwd:'/workspace/chain-game',env:{...process.env,PORT,WE_DEBUG:'1',QSET:'silly'},stdio:'ignore'});await sleep(900);
 const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const mk=async(w,h,mobile)=>{const p=await (await br.newContext({viewport:{width:w,height:h},isMobile:!!mobile,hasTouch:!!mobile})).newPage();p.on('pageerror',e=>console.log('PAGEERR',e.message));return p};
 // ---------- game A: 16-player lobby, join drop, curtain, round cutscene ----------
 const tv=await mk(1920,1080);await tv.goto(B+'/host');await sleep(1200);const code=await tv.evaluate(()=>JSON.parse(sessionStorage.weHost).code);
 await tv.mouse.click(960,540);const bots=[];
 for(let i=0;i<14;i++){bots.push(await joinBot(code,'Elf'+(i+1)));await sleep(120)}
 await sleep(2500);
 const probe=await tv.evaluate(()=>({drops:Object.keys(DROPS).length,ghosts:document.querySelectorAll('.pcg').length,n:V.players.length}));console.log('before 15th join',JSON.stringify(probe));
 bots.push(await joinBot(code,'Sky Elf'));
 for(const [ms,f] of [[250,'narr-01-join-drop-a'],[500,'narr-01-join-drop-b'],[900,'narr-01-join-drop-c']]){await sleep(ms-(f.endsWith('a')?0:f.endsWith('b')?250:500)-(f.endsWith('a')?0:140));await tv.screenshot({path:OUT+'/'+f+'.png'});console.log(f,JSON.stringify(await tv.evaluate(()=>({ghosts:document.querySelectorAll('.pcg').length,hidden:document.querySelectorAll('.pc.dropping').length}))))}
 await sleep(1500);console.log('after landing',JSON.stringify(await tv.evaluate(()=>({ghosts:document.querySelectorAll('.pcg').length,hidden:document.querySelectorAll('.pc.dropping').length,drops:Object.keys(DROPS).length}))));
 bots.push(await joinBot(code,'Elf16'));await sleep(1900);await tv.screenshot({path:OUT+'/narr-02-lobby-16-landed.png'});
 await tv.evaluate(()=>startParty());
 await sleep(1000);await tv.screenshot({path:OUT+'/narr-03-curtain-closed.png'});
 await sleep(2300);await tv.screenshot({path:OUT+'/narr-04-curtain-mid-open.png'});
 await sleep(1400);await tv.screenshot({path:OUT+'/narr-04b-curtain-wider.png'});
 await sleep(5600);await tv.screenshot({path:OUT+'/narr-05-rules-narrated.png'});
 console.log('narr log',JSON.stringify(await tv.evaluate(()=>NARR_LOG.map(l=>l.k+'@'+l.t))));
 await tv.evaluate(()=>go('host:next'));await sleep(3200);await tv.screenshot({path:OUT+'/narr-06-round-cutscene.png'});
 // ---------- game B: 8 second timer on TV and phones ----------
 const tv2=await mk(1920,1080);await tv2.goto(B+'/host?qset=silly');await sleep(1200);const code2=await tv2.evaluate(()=>JSON.parse(sessionStorage.weHost).code);
 const ph=[];for(const n of ['Gage','Mom']){const p=await mk(390,844,true);await p.goto(B+'/join?code='+code2);await sleep(600);await p.fill('#n',n);await p.evaluate(()=>next1());await sleep(300);await p.evaluate(n=>{DRAFT=n==='Gage'?{b:'elf',h:'santa_red',e:'pitviper',t:'jersey'}:{b:'mrsclaus',h:'santa_pink',e:'glasses',t:'dress'};CAT=0;picker('join')},n);await sleep(300);await p.evaluate(()=>pickDone('join'));await sleep(500);ph.push(p)}
 await tv2.evaluate(()=>go('host:next'));await sleep(300);await tv2.evaluate(()=>go('host:next'));await sleep(300);await tv2.evaluate(()=>go('host:next'));await sleep(700);
 const v=await tv2.evaluate(()=>({phase:V.phase,stage:V.stage,secs:V.stageSecs}));console.log('TV B',JSON.stringify(v));
 await sleep(200);await tv2.screenshot({path:OUT+'/narr-07-timer-tv.png'});
 const scr=await Promise.all(ph.map(p=>p.evaluate(()=>V.screen)));console.log('phone screens',scr);
 for(let i=0;i<2;i++)await ph[i].screenshot({path:OUT+'/narr-08-timer-phone-'+scr[i]+'.png'});
 console.log('countdown text TV',await tv2.evaluate(()=>document.querySelector('.bcd b').textContent),'phones',await Promise.all(ph.map(p=>p.evaluate(()=>{const e=document.querySelector('.bcd b');return e?e.textContent:null}))));
 await br.close();srv.kill();for(const b of bots)b.close();process.exit(0)})();
