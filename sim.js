// Headless simulation: node sim.js [port]  (spawns its own server with WE_DEBUG=1)
const AVA=require('./public/avatar.js'),WebSocket=require('ws'),{spawn}=require('child_process');const PORT=+(process.argv[2]||3199),U='ws://localhost:'+PORT;
const L=[[10,50,100,150,200,250,300,350,400,450],[100,200,300,400,500,600,700,800,900,1000],[1000,1500,2000,2500,3000,3500,4000,4500,5000,5500],[5000,10000,15000,20000,25000,30000,35000,40000,45000,50000]];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('  ✖ FAIL',m)}return c};
async function game(N,opt={}){const host=new WebSocket(U);let hv=null,code,dbgQ=[];const checks={};
 host.on('message',d=>{const m=JSON.parse(d);if(m.t==='created')code=m.code;if(m.t==='view')hv=m.v;if(m.t==='debug')dbgQ.shift()?.(m)});
 await new Promise(r=>host.on('open',r));host.send(JSON.stringify({t:'host:create'}));while(!code)await sleep(10);
 const H=(t,x={})=>host.send(JSON.stringify({t,...x}));const debug=()=>new Promise(r=>{dbgQ.push(r);H('host:debug')});
 await sleep(100);ok(hv&&hv.cfg&&hv.cfg.qSecs===8&&hv.cfg.bankSecs===6,'default timers: 8 s to answer, 6 s bank decision');
 H('host:settings',{cfg:{roundSecs:[6,6,6,6],bankSecs:.4,qSecs:.8,revealMs:60,voteSecs:4,voteStepMs:20,timeupMs:40,...(opt.realIntro?{}:{introMs:40})}});
 const bots=[];const names=['Gage','Mom','Pop','Leo','Dad','Nana','Uncle Bob','Tia','🎅🎄🦌✨🎁🔔⛄🍪🎄🎄🎄🎄🎄','WWWWWWWWWWWWWWWW','Gage','Kim','Jo','Al','Bea','Cy'];
 function bot(i,pid){const b=bots[i]||{i,views:0};bots[i]=b;b.ws=new WebSocket(U);b.ws.on('open',()=>b.ws.send(JSON.stringify(pid?{t:'join',code,pid}:{t:'join',code,name:names[i%names.length],...(i%5===4?{}:{outfit:AVA.random()})})));
  b.ws.on('message',async d=>{const m=JSON.parse(d);if(m.t==='joined'){b.pid=m.pid;b.name=m.name}if(m.t==='kicked')b.kicked=true;if(m.t!=='view')return;const v=m.v;b.v=v;b.views++;
   if(v.screen==='avatar'){if(!b.sentAv){b.sentAv=1;b.ws.send(JSON.stringify({t:'avatar',avatar:AVA.random()}))}return}if(!b.outfit&&v.me.avatar)b.outfit=JSON.stringify(v.me.avatar);if(b.outfit&&v.me.avatar&&JSON.stringify(v.me.avatar)!==b.outfit)checks.outfitChanged=(checks.outfitChanged||'')+' bot'+i+':'+b.outfit+'->'+JSON.stringify(v.me.avatar)+' scr='+v.screen;
   if(v.screen==='watch'&&JSON.stringify(v).match(/"score":/g).length!==1)checks.leak=1;
   if(v.screen==='turn'&&v.stage==='bank'&&b.lastB!==v.stageEnds){b.lastB=v.stageEnds;if(Math.random()<(opt.bankP??.35))b.ws.send(JSON.stringify({t:'bank'}));else b.ws.send(JSON.stringify({t:'go'}))}
   if(v.screen==='turn'&&v.stage==='question'&&b.lastQ!==v.stageEnds){b.lastQ=v.stageEnds;if(Math.random()<(opt.skipP??.1))return;const dd=await debug();const right=Math.random()<(opt.acc??.65);b.ws.send(JSON.stringify({t:'answer',i:right?dd.correct:(dd.correct+1)%4}))}
   if(v.screen==='watch'&&v.stage==='question'&&v.myGuess==null&&Math.random()<.5)b.ws.send(JSON.stringify({t:'guess',i:1}));
   if(v.screen==='vote'&&!v.voted&&b.lastV!==v.round){b.lastV=v.round;const ch=v.choices;let t;if(opt.cycle){const all=[...bots].filter(x=>x&&!x.gone).sort((a,c)=>a.i-c.i);const k=all.findIndex(x=>x.i===i);t=all[(k+1)%all.length].pid}else t=ch[Math.floor(Math.random()*ch.length)].id;
    if(t===b.pid)checks.selfvote=1;b.ws.send(JSON.stringify({t:'vote',target:t}))}})}
 for(let i=0;i<N;i++)bot(i);while(bots.filter(b=>b.v&&b.v.me.avatar).length<N)await sleep(20);
 ok(hv.players.length===N,`${N} players in lobby`);ok(hv.players.every(p=>[...new Intl.Segmenter().segment(p.name)].length<=12),'names ≤12 graphemes');
 ok(new Set(hv.players.map(p=>p.name)).size===N,'duplicate names de-duped');
 H('host:next');for(let k=0;k<200&&hv.phase!=='rules';k++)await sleep(25);ok(hv.phase==='rules','rules screen');
 let kicked=false,rounds=0;const t0=Date.now();const TR=[];let lastPh='';
 while(hv.phase!=='final'||!hv.done){await sleep(25);{const k=hv.phase+'/'+hv.round+'/'+(hv.stage||'');if(k!==lastPh&&hv.phase!=='play'){lastPh=k;TR.push(((Date.now()-t0)/1000|0)+'s '+k)}}if(Date.now()-t0>300000){ok(false,'timeout in phase '+hv.phase+' '+JSON.stringify({round:hv.round,stage:hv.stage,cur:hv.cur&&hv.cur.name,done:hv.done,shown:hv.standings&&hv.standings.filter(x=>x.shown).length,of:hv.standings&&hv.standings.length,stageIn:hv.stageEnds&&hv.stageEnds-Date.now(),paused:hv.paused,trace:TR.slice(-12)}));break}
  if(['rules','roundIntro','naughty'].includes(hv.phase)){if(hv.phase==='roundIntro'){rounds++;if(opt.realIntro){const w=hv.stageEnds-hv.now;ok(w>=6000&&w<=12500&&hv.introKeys&&hv.introKeys[0]==='round'+(hv.round+1)&&(hv.round===0?hv.introKeys.length===1:hv.introKeys[1]==='lowestFirst'&&(hv.naughty?hv.introKeys[2]==='naughtyHalf':true)),'round cutscene: server waits 6-10.5 s for the narrator ('+w+' ms, '+JSON.stringify(hv.introKeys)+')');checks.intro=(checks.intro||0)+1;
    if(checks.intro===1){await sleep(900);}}}H('host:next');await sleep(60)}
  if(hv.phase==='play'&&checks['ord'+hv.round]==null&&(checks.seenq=checks.seenq||{},!checks.seenq[hv.round])){const dd=await debug();checks['ord'+hv.round]={order:[...dd.order],scores:dd.startScores}}
  if(hv.phase==='play'){if(JSON.stringify(hv).includes('"score"'))checks.hostLeak=1;if(hv.qNo>0)(checks.seenq=checks.seenq||{})[hv.round]=1;
  if(opt.chaos&&hv.phase==='play'&&hv.round===1&&!checks.chaos){checks.chaos=1;
   const dc=bots[5];dc.ws.close();setTimeout(()=>bot(5,dc.pid),2500);
   const bn=bots[7];H('host:ban',{pid:bn.pid});bn.gone=true;
   const nb={i:N};bots[N]=nb;nb.ws=new WebSocket(U);nb.ws.on('open',()=>nb.ws.send(JSON.stringify({t:'join',code,name:'LateElf',outfit:AVA.random()})));nb.ws.on('message',d=>{const m=JSON.parse(d);if(m.t==='joined'){nb.pid=m.pid}if(m.t==='view')nb.v=m.v});
   await sleep(300);ok(hv.roster.length===N,'banned player removed, late joiner added (roster '+hv.roster.length+')')}
   if(!kicked&&hv.round===0&&N>=6&&hv.stage==='question'){const tgt=bots[3];const dd=await debug();checks.preKick=dd.scores.find(s=>s.id===tgt.pid).score;kicked=true;H('host:kick',{pid:tgt.pid});await sleep(150);
    ok(tgt.kicked,'kicked player notified');ok(!hv.roster.find(r=>r.id===tgt.pid),'kicked player removed from roster');bot(3,tgt.pid);await sleep(200);const d2=await debug();
    ok(hv.roster.find(r=>r.id===tgt.pid),'kicked player rejoined');ok(d2.scores.find(s=>s.id===tgt.pid).score===checks.preKick,'score kept after rejoin');ok(d2.order.includes(tgt.pid),'rejoined player back in turn order')}
   if(opt.pause&&!checks.paused&&hv.round===1){H('host:pause');await sleep(400);const a=hv.stageEnds;await sleep(300);ok(hv.paused,'paused');H('host:pause');await sleep(30);ok(!hv.paused&&hv.stageEnds>=a+300,'pause extends timers');checks.paused=1}
   if(opt.skip&&!checks.skipped&&hv.stage==='question'&&hv.stageEnds-Date.now()>400){const q=hv.q.q;H('host:skip');await sleep(60);if(hv.stage==='question'||hv.stage==='bank'){ok(hv.q&&hv.q.q!==q,'skip question gives new question');checks.skipped=1}}}
  if(hv.phase==='vote'&&!checks['v'+hv.round]){checks['v'+hv.round]=(await debug()).scores}}
 const d=await debug();
 // replay the log to verify every scoring rule
 const exp={};const nl={};d.history.forEach(h=>nl[h.round+1]=h.naughty);let rung=0,lastR=-1,maxR=0,bankEv=0,missEv=0,halfEv=0;
 for(const e of d.log){if(e.r!==lastR){rung=0;lastR=e.r}exp[e.p]=exp[e.p]||0;
  if(e.t==='bank'){ok(rung>0&&e.amt===L[e.r][rung-1],`bank amount = last cleared rung (r${e.r} rung${rung} got ${e.amt})`);exp[e.p]+=e.amt;rung=0;bankEv++}
  else if(e.t==='right'){const full=L[e.r][rung],want=nl[e.r]===e.p?Math.floor(full/2):full;if(nl[e.r]===e.p)halfEv++;ok(e.earn===want,`correct earns rung value${nl[e.r]===e.p?' (halved)':''}: ${e.earn} vs ${want}`);exp[e.p]+=e.earn;if(rung===9)maxR++;rung=Math.min(9,rung+1)}
  else{ok(e.earn===0,'miss earns 0');rung=0;missEv++}}
 for(const s of d.scores)ok((exp[s.id]||0)===s.score,`total for ${s.name}: ${s.score} vs replay ${exp[s.id]||0}`);
 const q=d.log.filter(e=>e.qid).map(e=>e.qid);ok(new Set(q).size===q.length,'no repeated questions ('+q.length+' asked)');
 ok(new Set(d.log.map(e=>e.r)).size===4,'4 rounds played');ok(d.history.length===3,'3 votes (none after final)');
 for(let r=1;r<d.history.length;r++)ok(d.history[r].naughty!==d.history[r-1].naughty,'no naughty twice in a row');
 for(const h of d.history){const sc=checks['v'+h.round];const t=h.tally,mx=Math.max(...Object.values(t));const prev=d.history.find(x=>x.round===h.round-1)?.naughty;
  if(h.reason==='votes')ok(t[h.naughty]===mx,'naughty has most votes');
  if(h.reason==='tie'){const tied=Object.keys(t).filter(k=>t[k]===mx&&k!==prev);const rp=id=>h.rp[id];ok(tied.every(id=>rp(h.naughty)<=rp(id)),'tie broken by fewest round points');checks.tie=(checks.tie||0)+1}
  if(h.reason==='repeat')checks.repeat=(checks.repeat||0)+1}
 const S=hv.standings;ok(S.every((s,i)=>!i||S[i-1].score>=s.score),'final standings sorted');ok(S.length===N,'all players in final standings');ok(S[0].score===Math.max(...d.scores.map(s=>s.score)),'winner = most points');
 ok(!checks.outfitChanged,'outfit kept per player (incl. after kick + rejoin)'+(checks.outfitChanged||''));ok(hv.standings.every(s=>s.avatar&&AVA.BASES.some(b=>b.id===s.avatar.b)),'standings carry valid outfits');ok(!checks.leak,'watch phones never see other scores');ok(!checks.hostLeak,'TV play view has no scores');ok(!checks.selfvote,'no self votes');
 for(let r=1;r<4;r++){const o=checks['ord'+r];if(!ok(o,'round '+(r+1)+' order recorded'))continue;const sc=o.scores;let asc=true;for(let i=1;i<o.order.length;i++)if(sc[o.order[i]]<sc[o.order[i-1]])asc=false;
  ok(asc,'round '+(r+1)+' order is ascending by total points: '+o.order.map(id=>sc[id]).join(','))}
 if(!opt.chaos){const cnt={};for(const e of d.log)if(e.t!=='bank'){(cnt[e.r]=cnt[e.r]||{})[e.p]=((cnt[e.r]||{})[e.p]||0)+1}
  for(let r=0;r<4;r++){const c=cnt[r]||{};const ids=Object.keys(c).filter(id=>!(r===0&&N>=6&&id===bots[3].pid));const vals=ids.map(id=>c[id]);const mn=Math.min(...vals),mx=Math.max(...vals);
   ok(mx-mn<=0||(r===0&&N>=6&&mx-mn<=1),`round ${r+1}: equal turns for everyone (min ${mn}, max ${mx}, ${ids.length} players)`)}}
 else{ok(checks.chaos===1,'chaos: disconnect + ban + late join happened');const c={};for(const e of d.log)if(e.t!=='bank'&&e.r===1)c[e.p]=(c[e.p]||0)+1;console.log('  chaos round 2 turns:',JSON.stringify(Object.values(c)));ok(Object.keys(c).length>=N-1,'chaos: round kept going for the others')}
 const per={};d.log.filter(e=>e.t!=='bank').forEach(e=>{per[e.r]=per[e.r]||new Set();per[e.r].add(e.p)});ok([0,1,2,3].every(r=>per[r]&&per[r].size>=N-(r===0&&N>=6?1:0)),'everyone played every round');
 console.log('  trace',((Date.now()-t0)/1000|0)+'s total;',TR.join(' | '));console.log(`  ${N}p: ${q.length} questions, ${bankEv} banks, ${missEv} misses, ${maxR} top-rung answers, ${halfEv} naughty-halved, ties ${checks.tie||0}, repeat-skips ${checks.repeat||0}, winner ${S[0].name} ${S[0].score}`);
 // ban test
 const bb=bots[1];H('host:ban',{pid:bb.pid});await sleep(150);const w=new WebSocket(U);const got=await new Promise(r=>{w.on('open',()=>w.send(JSON.stringify({t:'join',code,pid:bb.pid})));w.on('message',d=>r(JSON.parse(d).t))});ok(got==='banned'||got==='error','banned account cannot rejoin');w.close();
 for(const b of bots)b.ws.close();host.close();return {maxR,tie:checks.tie||0}}
(async()=>{const srv=spawn('node',['server.js'],{env:{...process.env,PORT,WE_DEBUG:'1',LEAVE_MS:'1500'},stdio:['ignore','inherit','inherit']});await sleep(800);
 try{for(const [n,o] of [[3,{cycle:true,acc:1,bankP:0,skipP:0,realIntro:true}],[6,{pause:true,skip:true}],[10,{acc:.9,bankP:.1}],[16,{}],[10,{chaos:true}]].filter(([n])=>!process.env.SIZES||process.env.SIZES.split(',').includes(String(n)))){console.log(`▶ ${n} players`,JSON.stringify(o));const r=await game(n,o);if(n===3)ok(r.tie>0,'tie-break exercised');if(n===3)ok(r.maxR>0,'ladder cap (top rung answered) exercised')}}
 catch(e){console.log(e);fails++}srv.kill();console.log(fails?`❌ ${fails} failures`:'✅ ALL CHECKS PASSED');process.exit(fails?1:0)})();
