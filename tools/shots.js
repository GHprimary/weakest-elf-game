const {chromium}=require('playwright-core');const AVA=require('../public/avatar.js');const WebSocket=require('ws');const {spawn}=require('child_process');
const PORT=3198,B='http://localhost:'+PORT,OUT='/workspace/chain-game/screenshots';const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const fit=p=>p.evaluate(()=>{const W=innerWidth,H=innerHeight,bad=[];for(const e of document.querySelectorAll('#app *, #stage *')){const r=e.getBoundingClientRect();if(!r.width||e instanceof SVGElement||e.closest('.lights,#dock,#decor,.dia,.banner,.opts,.av,.av2'))continue;if(r.right>W+2||r.bottom>H+2)bad.push((e.className||e.tagName)+'@'+(r.right|0)+','+(r.bottom|0));
 if(e.scrollHeight>e.clientHeight+3&&e.clientHeight&&getComputedStyle(e).overflowY!=='visible'&&!e.classList.contains('pgrid'))bad.push('clipY:'+e.className);}return [...new Set(bad)].slice(0,6)});
(async()=>{const srv=spawn('node',['server.js'],{cwd:'/workspace/chain-game',env:{...process.env,PORT,WE_DEBUG:'1'},stdio:'ignore'});await sleep(900);
 const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const tv=await (await br.newContext({viewport:{width:1920,height:1080}})).newPage();tv.on('pageerror',e=>console.log('TVERR',e.message));
 await tv.goto(B+'/host');await sleep(1200);const code=await tv.evaluate(()=>JSON.parse(sessionStorage.weHost).code);
 await tv.evaluate(()=>go('host:settings',{cfg:{roundSecs:[160,160,140,180],bankSecs:120,qSecs:120,revealMs:2500,voteSecs:120,voteStepMs:1800,timeupMs:1200}}));
 const shot0=async(p,f)=>{await sleep(300);const b=await fit(p);console.log(f,b.length?'ISSUES '+b.join(' | '):'fits');await p.screenshot({path:OUT+'/'+f+'.png'})};
 const ph=[];for(const n of ['Gage','Mom']){const p=await (await br.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})).newPage();p.on('pageerror',e=>console.log('PERR',e.message));await p.goto(B+'/join?code='+code);await sleep(600);await p.fill('#n',n);await p.evaluate(()=>next1());await sleep(300);await p.evaluate(n=>{DRAFT=n==='Gage'?{b:'elf',h:'santa_red',e:'pitviper',t:'jersey'}:{b:'mrsclaus',h:'santa_pink',e:'glasses',t:'dress'};CAT=n==='Gage'?1:0;picker('join')},n);await sleep(300);if(n==='Gage'){await shot0(p,'00-phone-picker');await p.evaluate(()=>{CAT=2;picker('join')});await shot0(p,'00b-phone-picker-eyewear')}await p.evaluate(()=>pickDone('join'));await sleep(500);ph.push({p,n})}
 const bots={};for(const [n,a] of [['Pop',{b:'grinch',h:'santa_gold',e:'shutter',t:'dress'}],['Leo',{b:'snowman',h:'tophat',e:'monocle',t:'tuxedo'}],['Dad',{b:'santa',h:'santa_red',e:'none',t:'santasuit'}],['Nana',{b:'gnome',h:'none',e:'googly',t:'coat'}],['Uncle Bob',{b:'polarbear',h:'afro',e:'disguise',t:'tee'}],['Tia',{b:'babydeer',h:'earmuffs',e:'round',t:'none'}]]){const w=new WebSocket('ws://localhost:'+PORT);await new Promise(r=>w.on('open',r));w.on('message',d=>{const m=JSON.parse(d);if(m.t==='joined'){w.pid=m.pid}if(m.t==='view')w.v=m.v});w.send(JSON.stringify({t:'join',code,name:n,outfit:a}));bots[n]=w}
 await sleep(800);const shot=async(p,f)=>{await sleep(350);const b=await fit(p);console.log(f,b.length?'ISSUES '+b.join(' | '):'fits');await p.screenshot({path:OUT+'/'+f+'.png'})};
 await shot(tv,'01-tv-lobby');await shot(ph[0].p,'01b-phone-lobby');
 await tv.evaluate(()=>startParty());await sleep(5500);await shot(tv,'02-tv-rules');
 await tv.evaluate(()=>go('host:next'));await sleep(500);await shot(tv,'03-tv-round-intro');await tv.evaluate(()=>go('host:next'));await sleep(400);
 const V=()=>tv.evaluate(()=>V);const dbg=async()=>{await tv.evaluate(()=>{window.DBG=null;go('host:debug')});for(let i=0;i<40;i++){const d=await tv.evaluate(()=>window.DBG);if(d)return d;await sleep(25)}};
 const pidOf=async p=>p.evaluate(()=>ses.pid);const pids=[await pidOf(ph[0].p),await pidOf(ph[1].p)];const done={};
 const act=async(v,correct=true)=>{const cur=v.cur.id,i=pids.indexOf(cur);const d=await dbg();const ans=correct?d.correct:(d.correct+1)%4;
  if(v.stage==='bank'){if(i>=0)await ph[i].p.evaluate(()=>send({t:'go'}));else Object.values(bots).find(b=>b.pid===cur).send(JSON.stringify({t:'go'}))}
  else if(v.stage==='question'){if(i>=0)await ph[i].p.evaluate(a=>send({t:'answer',i:a}),ans);else Object.values(bots).find(b=>b.pid===cur).send(JSON.stringify({t:'answer',i:ans}))}};
 for(let k=0;k<60&&!(done.bank&&done.ans&&done.tv);k++){const v=await V();if(v.phase!=='play')break;if(v.stage==='reveal'){await sleep(300);continue}
  const i=pids.indexOf(v.cur.id);
  if(v.stage==='bank'&&i>=0&&v.rung>=2&&!done.bank){await shot(ph[i].p,'05-phone-bank-decision');await shot(ph[1-i].p,'07-phone-watching-decision');await shot(tv,'04b-tv-bank-decision');done.bank=1}
  if(v.stage==='question'&&v.rung>=3&&!done.tv){await ph[i>=0?1-i:1].p.evaluate(()=>send({t:'guess',i:2}));await shot(tv,'04-tv-mid-turn');await shot(ph[i>=0?1-i:1].p,'07-phone-watching');done.tv=1}
  if(v.stage==='question'&&i>=0&&v.rung>=2&&!done.ans){await shot(ph[i].p,'06-phone-answering');done.ans=1}
  await act(v,true);await sleep(250)}
 // one reveal screenshot
 for(let k=0;k<30;k++){const v=await V();if(v.stage==='question'){await act(v,false);await sleep(300);await shot(tv,'04c-tv-reveal-miss');break}if(v.stage==='bank')await act(v);await sleep(200)}
 await tv.evaluate(()=>go('host:endRound'));for(let k=0;k<60&&(await V()).phase!=='vote';k++)await sleep(200);let v=await V();console.log('phase',v.phase);
 await shot(tv,'08a-tv-vote');for(const b of Object.values(bots))b.send(JSON.stringify({t:'vote',target:pids[0]}));await ph[0].p.evaluate(p=>send({t:'vote',target:p}),pids[1]);await shot(ph[0].p,'08b-phone-vote-locked');
 await sleep(1500);await ph[1].p.screenshot({path:OUT+'/08c-phone-vote.png'});await ph[1].p.evaluate(p=>send({t:'vote',target:p}),pids[0]);
 await sleep(1800*4);await shot(tv,'09-tv-vote-reveal');for(let k=0;k<40&&(await V()).phase!=='naughty';k++)await sleep(250);await shot(tv,'10-tv-naughty-list');await shot(ph[0].p,'10b-phone-naughty');
 // rounds 2-4 quickly
 for(let r=1;r<4;r++){await tv.evaluate(()=>go('host:next'));await sleep(400);if(r===1)await shot(tv,'03b-tv-round2-intro-naughty');await tv.evaluate(()=>go('host:next'));await sleep(500);
  for(let k=0;k<6;k++){v=await V();if(v.phase!=='play')break;if(v.stage!=='reveal')await act(v,Math.random()<.7);await sleep(2700)}
  if(r===1){v=await V();if(v.phase==='play'&&v.stage!=='reveal'){} }
  await tv.evaluate(()=>go('host:endRound'));for(let k=0;k<60&&!['vote','final'].includes((await V()).phase);k++)await sleep(200);await sleep(300);if(r<3){for(const b of Object.values(bots)){const c=b.v.choices;if(c)b.send(JSON.stringify({t:'vote',target:c[0].id}))}for(const x of ph){await x.p.evaluate(()=>{if(V.choices)send({t:'vote',target:V.choices[0].id})})}
   for(let k=0;k<80&&(await V()).phase!=='naughty';k++)await sleep(250)}}
 for(let k=0;k<20&&(await V()).phase!=='final';k++)await sleep(250);await sleep(6000);await shot(tv,'11a-tv-final-countdown');
 for(let k=0;k<80&&!(await V()).done;k++)await sleep(250);await sleep(1200);await shot(tv,'11-tv-final-standings');await shot(ph[0].p,'11b-phone-final');
 await br.close();srv.kill();process.exit(0)})().catch(e=>{console.log(e);process.exit(1)});
