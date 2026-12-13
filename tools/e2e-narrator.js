// Narrator end-to-end: real TV page in headless Chrome (real timing, nothing skipped: the narrator reads the rules, says "Are we ready…", the game auto-starts, cutscenes run on the server timer)
// + 12 bot phones. Logs every narrator clip, checks order/overlap, ducking of music + SFX, womp-after-weakest, cutscene length, mute. Takes ~4 min.
const {chromium}=require('playwright-core');const {spawn}=require('child_process');const WebSocket=require('ws');const AVA=require('../public/avatar.js');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const PORT=3196;let fails=0;const ok=(c,m)=>{console.log((c?'  ✔ ':'  ✖ FAIL ')+m);if(!c)fails++};
(async()=>{const srv=spawn('node',['server.js'],{cwd:'/workspace/chain-game',env:{...process.env,PORT,WE_DEBUG:'1',QSET:'silly'},stdio:'ignore'});await sleep(900);
 const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});const pg=await br.newPage({viewport:{width:1920,height:1080}});
 pg.on('pageerror',e=>{console.log('PAGEERR',e.message);fails++});
 await pg.addInitScript(()=>{window.SLOG=[];window.GS=[];const t0=performance.now();const iv=setInterval(()=>{if(typeof SFX!=='undefined'&&!SFX._hooked){SFX._hooked=1;const o=SFX.play;SFX.play=(k,a)=>{SLOG.push([+((performance.now())/1000).toFixed(2),k]);o(k,a)}}},30);
  setInterval(()=>{try{const c=SFX.lib.get();GS.push({t:+(performance.now()/1000).toFixed(2),mus:+SFX.lib.mb.gain.value.toFixed(3),sfx:+SFX.lib.sb.gain.value.toFixed(3),n:NARR.playing,ph:V&&V.phase,st:c.state})}catch(e){}},100)});
 await pg.goto('http://localhost:'+PORT+'/host');await sleep(1200);const code=await pg.evaluate(()=>JSON.parse(sessionStorage.weHost).code);
 await pg.evaluate(()=>go('host:settings',{cfg:{roundSecs:[5,5,5,5],bankSecs:1.5,qSecs:1.5,revealMs:600,voteSecs:5,voteStepMs:500}}));
 const bots=[];for(let i=0;i<12;i++){const b={i};bots.push(b);b.ws=new WebSocket('ws://localhost:'+PORT);b.ws.on('open',()=>b.ws.send(JSON.stringify({t:'join',code,name:'Bot'+i,outfit:AVA.random()})));
  b.ws.on('message',async d=>{const m=JSON.parse(d);if(m.t!=='view')return;const v=m.v;if(v.screen==='turn'&&v.stage==='bank'&&b.lb!==v.stageEnds){b.lb=v.stageEnds;b.ws.send(JSON.stringify({t:Math.random()<.4?'bank':'go'}))}
   if(v.screen==='turn'&&v.stage==='question'&&b.lq!==v.stageEnds){b.lq=v.stageEnds;await pg.evaluate(()=>go('host:debug'));await sleep(50);const c=await pg.evaluate(()=>window.DBG&&DBG.correct);b.ws.send(JSON.stringify({t:'answer',i:Math.random()<.7?c:(c+1)%4}))}
   if(v.screen==='vote'&&!v.voted&&b.lv!==v.round){b.lv=v.round;await sleep(2500+i*30);b.ws.send(JSON.stringify({t:'vote',target:v.choices[Math.floor(Math.random()*v.choices.length)].id}))}})}
 await sleep(1000);await pg.mouse.click(960,540);await sleep(300);await pg.evaluate(()=>startParty());
 const t0=Date.now();let done=0,nauSeen={};
 while(Date.now()-t0<600000){await sleep(300);const v=await pg.evaluate(()=>({p:V.phase,d:V.done,r:V.round}));
  if(v.p==='naughty'&&!nauSeen[v.r]){nauSeen[v.r]=1;await sleep(8500);await pg.evaluate(()=>go('host:next'))}   // let the narrator + womp finish, then continue
  if(v.p==='final'&&v.d){done=1;break}}
 await sleep(16000);
 const L=await pg.evaluate(()=>NARR_LOG),S=await pg.evaluate(()=>SLOG),G=await pg.evaluate(()=>GS);
 console.log('narrator clips:',L.map(l=>l.k+'@'+l.t).join(' '));
 ok(done===1,'game reached the winner reveal on its own (rules → ready → rounds → final)');
 const keys=L.map(l=>l.k);const need=['welcome','rules1','rules2','rules3','rules4','rules5','rules6','rules7','readyA','readyB','round1','round2','round3','round4','naughtyHalf','lastCall','timeUp','voteOpen','votesIn','weakest','finalIntro','winnerLead','winnerTa'];
 for(const k of need)ok(keys.includes(k),'played: '+k);
 ok(keys.filter(k=>k==='naughtyHalf').length===3,'naughty-list line before rounds 2, 3 and the final');ok(keys.filter(k=>k==='weakest').length===3,'Weakest Elf line after each of 3 votes');
 let ov=0;for(let i=1;i<L.length;i++)if(L[i].t<L[i-1].t+L[i-1].dur-.05)ov++;ok(ov===0,'narrator clips never overlap each other ('+ov+' overlaps)');
 // order checks
 const idx=k=>keys.indexOf(k);ok(idx('welcome')<idx('rules1')&&idx('rules7')<idx('readyA')&&idx('readyA')<idx('readyB')&&idx('readyB')<idx('round1'),'order: welcome → rules 1-7 → ready → round 1');
 const rb=L.find(l=>l.k==='readyB'),r1=L.find(l=>l.k==='round1');const goAt=S.find(s=>s[1]==='roundGo');
 ok(goAt&&goAt[0]>=L.find(l=>l.k==='round1').t+L.find(l=>l.k==='round1').dur,'round 1 starts only after its intro line finished (roundGo sfx at '+(goAt&&goAt[0])+' vs line end '+(r1.t+r1.dur).toFixed(2)+')');
 const gos=S.filter(s=>s[1]==='roundGo');for(const rn of [1,2,3,4]){const ls=L.filter(l=>l.k==='round'+rn||(l.k==='naughtyHalf'&&L.findIndex(x=>x===l)>L.findIndex(x=>x.k==='round'+rn)&&L.findIndex(x=>x===l)<=L.findIndex(x=>x.k==='round'+rn)+1));const end=Math.max(...ls.map(l=>l.t+l.dur));const g=gos[rn-1];ok(g&&g[0]>=end,'round '+rn+' cutscene: round starts '+(g?(g[0]-end).toFixed(2):'?')+' s after the last intro line ends');
  const cs=L.find(l=>l.k==='round'+rn);const dur=g?g[0]-cs.t:0;ok(dur>=5&&dur<=11.5,'  cutscene length (first line → round start) '+dur.toFixed(1)+' s')}
 for(const w of L.filter(l=>l.k==='weakest')){const wm=S.find(s=>s[1]==='womp'&&s[0]>=w.t);ok(wm&&wm[0]>=w.t+w.dur,'womp womp comes after the Weakest Elf line ('+(wm?(wm[0]-w.t-w.dur).toFixed(2):'?')+' s after it ends)')}
 const wl=L.find(l=>l.k==='winnerLead'),wt=L.find(l=>l.k==='winnerTa'),win=S.find(s=>s[1]==='winner');ok(wl&&wt&&win&&wl.t<win[0]&&wt.t>win[0],'winner: "…is…" before the fanfare, "Our champion!" after it starts');
 // ducking
 const during=G.filter(g=>g.n&&g.st==='running');const outside=G.filter(g=>!g.n&&g.st==='running'&&g.ph==='rules');
 const midClip=during.filter(g=>L.some(l=>g.t>l.t+.8&&g.t<l.t+l.dur-.1));
 const med=a=>{const s=a.map(x=>x).sort((x,y)=>x-y);return s[s.length>>1]};
 console.log('samples while narrating:',midClip.length,'music gain median',med(midClip.map(g=>g.mus)),'sfx bus median',med(midClip.map(g=>g.sfx)),'| music gain with no narrator (median)',outside.length?med(outside.map(g=>g.mus)):'n/a');
 ok(midClip.length>20&&med(midClip.map(g=>g.mus))<.12,'music ducks deeply under the narrator (gain '+med(midClip.map(g=>g.mus))+' vs normal .42)');
 ok(med(midClip.map(g=>g.sfx))<.8,'sound effects dip under the narrator (bus '+med(midClip.map(g=>g.sfx))+')');
 const late=G.filter(g=>g.t>L[L.length-1].t+L[L.length-1].dur+3);console.log('after last clip: music',late.length?late[late.length-1].mus:'?','sfx',late.length?late[late.length-1].sfx:'?');
 ok(late.length&&late[late.length-1].sfx>.9,'sfx bus restored after narration');
 // mute silences the narrator
 const n0=(await pg.evaluate(()=>NARR_LOG.length));await pg.evaluate(()=>{toggleMute();NARR.say('timeUp')});await sleep(600);const n1=await pg.evaluate(()=>NARR_LOG.length);ok(n1===n0,'🎵 mute button silences the narrator');
 await br.close();srv.kill();for(const b of bots)b.ws.close();console.log(fails?'❌ '+fails+' failures':'✅ narrator e2e passed');process.exit(fails?1:0)})();
