// Weakest Elf — Christmas Weakest-Link-style party game. TV = /host, phones = /join
const express=require('express'),http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const {WebSocketServer}=require('ws');const AVA=require('./public/avatar.js');const QR=require('qrcode');
const PORT=+(process.env.PORT||3100),MAXP=24,LEAVE_MS=+(process.env.LEAVE_MS||45000);
const QBANKS={real:JSON.parse(fs.readFileSync(path.join(__dirname,'questions.json'),'utf8')),silly:JSON.parse(fs.readFileSync(path.join(__dirname,'questions-silly.json'),'utf8'))};
const QBANK=QBANKS.real;
// narrator clip lengths (public/narr/manifest.json, made by tools/gen-narrator.py): the server waits for the round-intro cutscene so no line is cut off
let NARR={};try{NARR=JSON.parse(fs.readFileSync(path.join(__dirname,'public/narr/manifest.json'),'utf8'))}catch{}
const nd=k=>(NARR[k]&&NARR[k].dur)||2.5;
function introPlan(round,naughty){const keys=['round'+(round+1)];if(round>0)keys.push('lowestFirst');if(naughty)keys.push('naughtyHalf');const lead=round===3?2.0:1.2;const gap=.35;
 return{keys,lead,text:keys.map(k=>(NARR[k]&&NARR[k].text)||''),ms:Math.round((Math.max(0,lead+keys.reduce((a,k)=>a+nd(k),0)+gap*(keys.length-1)+.8))*1000)}}
// QSET=silly (env) makes the silly TEST pack the default; /host?qset=silly or /host?qset=real overrides it per game. Real questions are the default.
const DEFAULT_QSET=process.env.QSET==='silly'?'silly':'real';
const LADDERS=[[10,50,100,150,200,250,300,350,400,450],[100,200,300,400,500,600,700,800,900,1000],[1000,1500,2000,2500,3000,3500,4000,4500,5000,5500],[5000,10000,15000,20000,25000,30000,35000,40000,45000,50000]];
const TIERS=['easy','medium','hard','expert'];
// difficulty per round (row) and rung (col): 0 easy .. 3 expert
const DIFF=[[0,0,0,0,1,1,1,2,2,2],[0,0,1,1,1,2,2,2,3,3],[0,1,1,2,2,2,3,3,3,3],[1,1,2,2,2,3,3,3,3,3]];
const ROUND_NAMES=['Round 1','Round 2','Round 3','The Final'];
const CHARS=['🧝','🧝‍♀️','🤶','🎅','⛄','🦌','🐧','🐻‍❄️','👼','🧸','🦊','🐻','🐱','🐶','🦉','🐿️','🍪','🎄','🎁','🍭','❄️','🔔','🥶','🐰'];
const app=express();app.use(express.static(path.join(__dirname,'public')));
app.get('/host',(q,r)=>r.sendFile(path.join(__dirname,'public/host.html')));
app.get(['/','/join'],(q,r)=>r.sendFile(path.join(__dirname,'public/play.html')));
app.get('/health',(q,r)=>r.json({ok:true,games:games.size,questions:QBANKS[DEFAULT_QSET].length,qset:DEFAULT_QSET}));
const server=http.createServer(app);const wss=new WebSocketServer({server});const games=new Map();
// QR/join address: env PUBLIC_URL wins, then Render's own RENDER_EXTERNAL_URL, then public_url.txt (local use), then localhost.
const publicUrl=()=>{const e=(process.env.PUBLIC_URL||process.env.RENDER_EXTERNAL_URL||'').trim().replace(/\/+$/,'');if(e)return e;try{const f=fs.readFileSync(path.join(__dirname,'public_url.txt'),'utf8').trim();if(f)return f}catch{}return `http://localhost:${PORT}`};
const send=(ws,m)=>{if(ws&&ws.readyState===1)ws.send(JSON.stringify(m))};
const isOn=p=>!!(p.ws&&p.ws.readyState===1);
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const NAME_MAX=12,SEG=new Intl.Segmenter('en',{granularity:'grapheme'});
const clipName=(s,max=NAME_MAX)=>{s=String(s||'').replace(/[\u0000-\u001f\u007f<>]/g,'').trim();return [...SEG.segment(s)].map(x=>x.segment).slice(0,max).join('').trim()};

class Game{
 constructor(host,qset){this.qset=QBANKS[qset]?qset:DEFAULT_QSET;this.code=newCode();this.hostKey=crypto.randomUUID();this.host=host;this.players=new Map();this.banned=new Set();this.phase='lobby';
  this.cfg={roundSecs:[180,160,140,180],bankSecs:6,qSecs:8,introMs:0,revealMs:3200,voteSecs:40,voteStepMs:2300,timeupMs:3500};
  this.round=-1;this.used=new Set();this.naughty=null;this.lastNaughty=null;this.history=[];this.paused=false;this.log=[];
  this.joinUrl=`${publicUrl()}/join?code=${this.code}`}
 active(){return [...this.players.values()].filter(p=>!p.left)}
 // ---------- flow ----------
 start(){if(this.phase!=='lobby'||!this.active().length)return;this.phase='rules';this.broadcast()}
 roundIntro(){this.round++;this.phase='roundIntro';this.naughty=this.nextNaughty??null;this.nextNaughty=null;
  // cutscene: the TV narrator explains the round; the server starts the round by itself when the lines are done (cfg.introMs overrides, for tests)
  this.intro=introPlan(this.round,!!this.naughty);this.stageEnds=Date.now()+(this.cfg.introMs||Math.max(6500,this.intro.ms));this.introSecs=(this.stageEnds-Date.now())/1000;this.broadcast()}
 startRound(){const ps=this.active();if(!ps.length)return;this.phase='play';this.rung=0;this.bankLost=0;
  // fair turn order: round 1 is random; rounds 2, 3 and the Final go from the lowest total points to the highest
  // (ties: fewest points in the previous round, then random). The order stays fixed for the whole round, lap after lap.
  if(this.round===0||!this.order){this.order=shuffle(ps.map(p=>p.id))}
  else{this.prevPts={};for(const p of this.players.values())this.prevPts[p.id]=p.roundPts||0;this.order=ps.map(p=>p.id).map(id=>({id,r:Math.random()})).sort((a,b)=>this.players.get(a.id).score-this.players.get(b.id).score||(this.prevPts[a.id]||0)-(this.prevPts[b.id]||0)||a.r-b.r).map(x=>x.id)}
  this.startScores=Object.fromEntries([...this.players.values()].map(p=>[p.id,p.score]));this.ti=-1;this.played=new Set();this.lap=[];this.lapPos=0;this.turns={};this.roundPts={};for(const p of ps){p.roundPts=0;p.roundCorrect=0}
  this.roundEndsAt=Date.now()+this.cfg.roundSecs[this.round]*1000;this.clockOut=false;this.qNo=0;this.nextTurn()}
 eligible(id){const p=this.players.get(id);return p&&!p.left&&isOn(p)}
 // a lap = every player who is in the game when the lap starts gets one turn; kicked/banned/left players and players who are offline
 // drop out of the lap; players who join or come back mid-lap join the NEXT lap (no extra turns for others)
 newLap(){this.lap=this.order.filter(id=>{const p=this.players.get(id);return p&&!p.left});this.lapPos=0;this.lapNo=(this.lapNo||0)+1}
 lapRest(){return this.lap.slice(this.lapPos).filter(id=>this.eligible(id))}
 nextTurn(){if(this.phase!=='play')return;
  if(this.forceEnd){this.forceEnd=false;return this.endRound()}if(Date.now()>=this.roundEndsAt)this.clockOut=true;
  if(!this.lap.length||this.lapPos>=this.lap.length){   // lap finished
   if(this.clockOut)return this.endRound();
   if(!this.order.some(id=>this.eligible(id)))return this.endRound();
   this.newLap();if(!this.lapRest().length)return this.endRound()}
  while(this.lapPos<this.lap.length&&!this.eligible(this.lap[this.lapPos]))this.lapPos++;
  if(this.lapPos>=this.lap.length)return this.nextTurn();
  const nx=this.lap[this.lapPos++];this.ti=this.order.indexOf(nx);
  this.turns[nx]=(this.turns[nx]||0)+1;
  this.cur=this.order[this.ti];this.banked=null;this.guesses={};this.answer=null;
  if(this.bank()>0){this.stage='bank';this.stageEnds=Date.now()+this.cfg.bankSecs*1000}else this.askQuestion();
  this.broadcast()}
 bank(){return this.rung>0?LADDERS[this.round][this.rung-1]:0}
 rungVal(){return LADDERS[this.round][this.rung]}
 doBank(){if(this.stage!=='bank')return;const p=this.players.get(this.cur),amt=this.bank();p.score+=amt;p.roundPts+=amt;this.banked=amt;this.rung=0;this.log.push({r:this.round,t:'bank',p:p.id,amt});this.askQuestion();this.broadcast()}
 askQuestion(){this.stage='question';this.q=this.pickQ(DIFF[this.round][this.rung]);this.qNo++;this.stageEnds=Date.now()+this.cfg.qSecs*1000}
 pickQ(tier){for(const d of [0,1,-1,2,-2,3,-3]){const t=tier+d;if(t<0||t>3)continue;const pool=QBANKS[this.qset].filter(q=>q.difficulty===TIERS[t]&&!this.used.has(q.id));if(pool.length){const q=pool[Math.floor(Math.random()*pool.length)];this.used.add(q.id);const opts=shuffle([q.answer,...q.wrong]);return{id:q.id,q:q.q,cat:q.category,diff:q.difficulty,opts,correct:opts.indexOf(q.answer)}}}
  this.used.clear();return this.pickQ(tier)}
 answerQ(choice){if(this.stage!=='question')return;clearTimeout(this.t);const p=this.players.get(this.cur),q=this.q;this.answer=choice;
  const ok=choice===q.correct,val=this.rungVal();
  if(ok){const earn=this.naughty===p.id?Math.floor(val/2):val;p.score+=earn;p.roundPts+=earn;p.roundCorrect++;this.result={ok:true,earn,val,half:this.naughty===p.id,top:this.rung===9};if(this.rung<9)this.rung++}
  else{this.result={ok:false,lost:this.bank(),timeout:choice==null};this.rung=0}
  this.log.push({r:this.round,t:ok?'right':'wrong',p:p.id,earn:ok?this.result.earn:0,qid:q.id});
  this.stage='reveal';this.stageEnds=Date.now()+this.cfg.revealMs;this.broadcast()}
 skipQ(){if(this.phase!=='play')return;if(this.stage==='question'||this.stage==='bank'){this.used.add(this.q?.id);this.askQuestion();this.broadcast()}}
 endRound(){this.phase='timeup';this.stage=null;this.lostAtEnd=this.bank();this.stageEnds=Date.now()+this.cfg.timeupMs;this.broadcast()}
 afterTimeup(){if(this.round<3){this.phase='vote';this.votes={};this.stageEnds=Date.now()+this.cfg.voteSecs*1000}else this.finalReveal();this.broadcast()}
 vote(p,target){if(this.phase!=='vote'||target===p.id||!this.players.get(target)||this.players.get(target).left)return;this.votes[p.id]=target;
  const voters=this.active().filter(isOn);if(voters.every(v=>this.votes[v.id]))this.closeVote();else this.broadcast()}
 closeVote(){if(this.phase!=='vote')return;const ps=this.active();const tally={};for(const p of ps)tally[p.id]=0;for(const t of Object.values(this.votes))if(t in tally)tally[t]++;
  const rank=ps.map(p=>({id:p.id,v:tally[p.id],rp:p.roundPts,tot:p.score,r:Math.random()})).sort((a,b)=>b.v-a.v||a.rp-b.rp||a.tot-b.tot||a.r-b.r);
  let pick=rank.find(x=>x.id!==this.naughty)||rank[0];const top=rank[0];
  const tiedTop=rank.filter(x=>x.v===top.v);const reason=pick.id!==top.id?'repeat':(tiedTop.length>1?'tie':'votes');
  this.reveal={order:shuffle(Object.entries(this.votes).map(([from,to])=>({from,to}))),tally,pick:pick.id,reason,tied:tiedTop.map(x=>x.id),skipped:reason==='repeat'?top.id:null};
  this.nextNaughty=pick.id;this.history.push({round:this.round,naughty:pick.id,tally:{...tally},reason,rp:Object.fromEntries(ps.map(p=>[p.id,p.roundPts]))});
  this.phase='voteReveal';this.revealIdx=0;this.stageEnds=Date.now()+this.cfg.voteStepMs;this.broadcast()}
 stepReveal(){if(this.revealIdx<this.reveal.order.length){this.revealIdx++;this.stageEnds=Date.now()+(this.revealIdx>=this.reveal.order.length?this.cfg.voteStepMs*1.3:this.cfg.voteStepMs)}else{this.phase='naughty';this.stageEnds=null}this.broadcast()}
 finalReveal(){this.phase='final';this.standings=this.active().sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name)).map((p,i,a)=>({id:p.id,name:p.name,avatar:p.avatar,score:p.score,place:a.findIndex(x=>x.score===p.score)+1}));this.finalIdx=0;this.stageEnds=Date.now()+(this.standings.length===1?6500:3200)}
 stepFinal(){const n=this.standings.length;if(this.finalIdx<n){this.finalIdx++;const left=n-this.finalIdx;this.stageEnds=this.finalIdx>=n?null:Date.now()+(left<2?7000:left<3?4200:left<4?3200:1600)}this.broadcast()}
 hostNext(){if(this.phase==='lobby')this.start();else if(this.phase==='rules')this.roundIntro();else if(this.phase==='roundIntro')this.startRound();else if(this.phase==='naughty')this.roundIntro();else if(this.phase==='voteReveal'){this.revealIdx=this.reveal.order.length;this.phase='naughty';this.stageEnds=null;this.broadcast()}else if(this.phase==='vote')this.closeVote();else if(this.phase==='timeup')this.afterTimeup();else if(this.phase==='final'&&this.finalIdx<this.standings.length){this.finalIdx=this.standings.length;this.stageEnds=null;this.broadcast()}}
 endRoundEarly(){if(this.phase!=='play')return;this.forceEnd=true;this.clockOut=true;this.roundEndsAt=Date.now();if(this.stage!=='reveal'){this.forceEnd=false;this.endRound()}}
 togglePause(){if(this.paused){const d=Date.now()-this.pausedAt;if(this.roundEndsAt)this.roundEndsAt+=d;if(this.stageEnds)this.stageEnds+=d;this.paused=false}else{this.paused=true;this.pausedAt=Date.now()}this.broadcast()}
 tick(){if(this.paused)return;const now=Date.now();
  if(this.phase==='play'){if(now>=this.roundEndsAt&&!this.clockOut){this.clockOut=true;this.broadcast()}
   if(this.stage==='bank'&&!this.eligible(this.cur))this.stageEnds=0;
   if(this.stageEnds&&now>=this.stageEnds){if(this.stage==='bank')this.askQuestion(),this.broadcast();else if(this.stage==='question')this.answerQ(null);else if(this.stage==='reveal')this.nextTurn()}}
  else if(this.phase==='roundIntro'&&this.stageEnds&&now>=this.stageEnds){this.stageEnds=null;this.startRound()}
  else if(this.phase==='timeup'&&now>=this.stageEnds)this.afterTimeup();
  else if(this.phase==='vote'&&now>=this.stageEnds)this.closeVote();
  else if(this.phase==='voteReveal'&&now>=this.stageEnds)this.stepReveal();
  else if(this.phase==='final'&&this.stageEnds&&now>=this.stageEnds)this.stepFinal()}
 // slot a mid-game joiner / returning kicked player into the round order: round 1 keeps its random order (append);
 // later rounds insert by total points (ties: previous-round points, then before equals)
 slotIn(id){if(!this.order)return;if(this.order.includes(id))return;
  if(this.round<=0){this.order.push(id);return}
  const key=x=>[x.score,(this.prevPts&&this.prevPts[x.id])||0];const a=key(this.players.get(id));
  let i=this.order.findIndex(x=>{const b=key(this.players.get(x));return b[0]>a[0]||(b[0]===a[0]&&b[1]>a[1])});if(i<0)i=this.order.length;
  this.order.splice(i,0,id);
  if(this.lap&&this.phase==='play'){   // joins the current lap only if its place is still ahead in this lap
   const before=this.order.slice(0,i).reverse().find(x=>this.lap.includes(x));const at=before?this.lap.indexOf(before)+1:0;
   if(at>=this.lapPos)this.lap.splice(at,0,id)}}
 // ---------- views ----------
 mini(p){return p&&{id:p.id,name:p.name,avatar:p.avatar,connected:isOn(p)}}
 lapSeq(){const seq=[this.cur,...this.lapRest()];if(!this.clockOut){for(const id of this.order){const p=this.players.get(id);if(p&&!p.left)seq.push(id)}}return seq}
 upNext(){if(this.phase!=='play')return[];const out=[];for(const id of this.lapSeq()){if(out.length>=Math.min(this.order.length,8))break;if(this.eligible(id)||id===this.cur)out.push({...this.mini(this.players.get(id)),k:out.length})}return out}
 turnsUntil(id){if(this.phase!=='play')return null;let c=0;for(const x of this.lapSeq()){if(x===id)return c;if(this.eligible(x))c++}return null}
 common(){return{qset:this.qset,qSecs:this.cfg.qSecs,phase:this.phase,paused:this.paused,now:Date.now(),round:this.round,roundName:ROUND_NAMES[this.round],ladder:LADDERS[this.round]||null,ladders:LADDERS,naughty:this.mini(this.players.get(this.naughty))}}
 playView(forId){const p=this.players.get(this.cur),q=this.q,showQ=this.stage!=='bank';
  return{stage:this.stage,cur:this.mini(p),rung:this.rung,rungVal:this.rungVal(),bank:this.bank(),roundEndsAt:this.roundEndsAt,roundSecs:this.cfg.roundSecs[this.round],clockOut:this.clockOut,stageEnds:this.stageEnds,stageSecs:this.stage==='bank'?this.cfg.bankSecs:this.stage==='question'?this.cfg.qSecs:this.cfg.revealMs/1000,
   q:showQ&&q?{q:q.q,opts:q.opts,diff:q.diff,cat:q.cat,no:this.qNo,correct:this.stage==='reveal'?q.correct:undefined}:null,banked:this.banked,answer:this.stage==='reveal'?this.answer:undefined,result:this.stage==='reveal'?this.result:null,upNext:this.upNext(),
   remaining:this.clockOut?this.lapRest().length:null,isNaughtyTurn:this.naughty===this.cur}}
 hostView(){const c=this.common(),ps=this.active();const roster=ps.map(p=>({...this.mini(p)}));
  if(this.phase==='lobby')return{...c,code:this.code,joinUrl:this.joinUrl,players:roster,cfg:this.cfg};
  if(this.phase==='play')return{...c,roster,...this.playView()};
  if(this.phase==='roundIntro')return{...c,roster,roundSecs:this.cfg.roundSecs[this.round],players:roster.length,stageEnds:this.stageEnds,stageSecs:this.introSecs,introKeys:this.intro.keys,introLead:this.intro.lead,introText:this.intro.text};
  if(this.phase==='timeup')return{...c,roster,lost:this.lostAtEnd};
  if(this.phase==='vote')return{...c,roster,stageEnds:this.stageEnds,voted:Object.keys(this.votes),voters:roster.filter(p=>p.connected)};
  if(this.phase==='voteReveal'||this.phase==='naughty'){const R=this.reveal,shown=R.order.slice(0,this.revealIdx);const tally={};for(const x of shown)tally[x.to]=(tally[x.to]||0)+1;
   return{...c,roster,shown:shown.map(x=>({from:this.mini(this.players.get(x.from)),to:this.mini(this.players.get(x.to))})),total:R.order.length,tally,pick:this.mini(this.players.get(R.pick)),reason:R.reason,skipped:this.mini(this.players.get(R.skipped)),tied:R.tied.map(id=>this.mini(this.players.get(id))),votesFor:R.tally[R.pick],nextRound:ROUND_NAMES[this.round+1]}}
  if(this.phase==='final'){const n=this.standings.length;return{...c,roster,standings:this.standings.map((s,i)=>({...s,shown:i>=n-this.finalIdx})),done:this.finalIdx>=n,stageEnds:this.finalIdx>=n?null:this.stageEnds}}
  return{...c,roster}}
 playerView(p){const c={...this.common(),me:{id:p.id,name:p.name,avatar:p.avatar,score:p.score,naughty:this.naughty===p.id}};
  if(!p.avatar)return{...c,screen:'avatar'};
  if(this.phase==='play'){const v=this.playView();return{...c,...v,screen:this.cur===p.id?'turn':'watch',turnsUntil:this.turnsUntil(p.id),myGuess:this.guesses[p.id]}}
  if(this.phase==='vote')return{...c,screen:'vote',stageEnds:this.stageEnds,voted:this.votes[p.id]||null,choices:this.active().filter(x=>x.id!==p.id).map(x=>this.mini(x))};
  if(this.phase==='naughty'||this.phase==='voteReveal')return{...c,screen:this.phase,pick:this.phase==='naughty'?this.mini(this.players.get(this.reveal.pick)):null,nextRound:ROUND_NAMES[this.round+1]};
  if(this.phase==='final'){const s=this.standings.find(x=>x.id===p.id),done=this.finalIdx>=this.standings.length;return{...c,screen:'final',done,place:done?s?.place:null,of:this.standings.length,top:done?this.standings.slice(0,3):[]}}
  if(this.phase==='roundIntro')return{...c,screen:'roundIntro',turnsUntil:null};
  if(this.phase==='timeup')return{...c,screen:'timeup',lost:this.lostAtEnd};
  return{...c,screen:this.phase}}
 broadcast(){send(this.host,{t:'view',v:this.hostView()});for(const p of this.players.values())if(!p.left)send(p.ws,{t:'view',v:this.playerView(p)})}
 leave(p){if(p.left)return;if(this.phase==='lobby')this.players.delete(p.id);else p.left=true;
  if(this.phase==='play'&&this.cur===p.id&&this.stage!=='reveal'){if(this.stage==='bank')this.stageEnds=0;else this.answerQ(null)}
  if(this.phase==='vote'){delete this.votes[p.id];for(const k in this.votes)if(this.votes[k]===p.id)delete this.votes[k]}this.broadcast()}
}
function newCode(){let c;do{c=String(Math.floor(1000+Math.random()*9000))}while(games.has(c));return c}
setInterval(()=>{for(const g of games.values())try{g.tick()}catch(e){console.error(e)}},100);
async function created(ws,g){send(ws,{t:'created',code:g.code,hostKey:g.hostKey,joinUrl:g.joinUrl,qr:await QR.toDataURL(g.joinUrl,{width:600,margin:1})});send(ws,{t:'view',v:g.hostView()})}
wss.on('connection',ws=>{
 ws.on('message',async raw=>{let m;try{m=JSON.parse(raw)}catch{return}try{await handle(ws,m)}catch(e){console.error(e);send(ws,{t:'error',msg:'Server error'})}});
 ws.on('close',()=>{const g=games.get(ws.code);if(!g||ws.role!=='player')return;const p=g.players.get(ws.pid);if(!p||p.ws!==ws)return;
  clearTimeout(p.leaveTimer);p.leaveTimer=setTimeout(()=>{if(!isOn(p))g.leave(p)},g.phase==='lobby'?Math.min(LEAVE_MS,10000):LEAVE_MS);g.broadcast()})});
async function handle(ws,m){if(!m||typeof m.t!=='string')return;
 if(m.t==='host:create'){const g=new Game(ws,m.qset);games.set(g.code,g);ws.code=g.code;ws.role='host';return created(ws,g)}
 if(m.t==='host:resume'){const g=games.get(m.code);if(!g||g.hostKey!==m.hostKey)return send(ws,{t:'error',msg:'nogame'});g.host=ws;ws.code=g.code;ws.role='host';return created(ws,g)}
 if(m.t.startsWith('host:')){const g=games.get(ws.code);if(!g||g.host!==ws)return;
  if(m.t==='host:next')g.hostNext();
  else if(m.t==='host:pause')g.togglePause();
  else if(m.t==='host:skip')g.skipQ();
  else if(m.t==='host:endRound')g.endRoundEarly();
  else if(m.t==='host:settings'&&g.phase==='lobby'){const s=m.cfg||{};if(Array.isArray(s.roundSecs)&&s.roundSecs.length===4)g.cfg.roundSecs=s.roundSecs.map(x=>Math.max(5,Math.min(900,+x||60)));
   for(const k of ['bankSecs','qSecs','introMs','revealMs','voteSecs','voteStepMs','timeupMs'])if(s[k]!=null&&+s[k]>0)g.cfg[k]=+s[k];g.broadcast()}
  else if(m.t==='host:kick'){const p=g.players.get(m.pid);if(p&&!p.left){send(p.ws,{t:'kicked'});g.leave(p)}}
  else if(m.t==='host:ban'){const p=g.players.get(m.pid);if(p){g.banned.add(p.id);send(p.ws,{t:'banned'});const w=p.ws;p.ws=null;g.leave(p);g.players.delete(p.id);if(g.order)g.order=g.order.filter(x=>x!==p.id);setTimeout(()=>{try{w&&w.close()}catch{}},300);g.broadcast()}}
  else if(m.t==='host:debug'&&process.env.WE_DEBUG)send(ws,{t:'debug',correct:g.q?.correct,cur:g.cur,scores:[...g.players.values()].map(p=>({id:p.id,name:p.name,score:p.score,roundPts:p.roundPts})),used:g.used.size,log:g.log,history:g.history,naughty:g.naughty,rung:g.rung,order:g.order,startScores:g.startScores,turns:g.turns,lapNo:g.lapNo,lap:g.lap,lapPos:g.lapPos});
  return}
 if(m.t==='join'){const g=games.get(String(m.code||'').trim());if(!g)return send(ws,{t:'error',msg:'Game not found. Check the code.'});
  if(m.pid&&g.banned.has(m.pid))return send(ws,{t:'banned'});
  let p=m.pid&&g.players.get(m.pid);
  if(p){if(p.ws&&p.ws!==ws)try{p.ws.close()}catch{};p.ws=ws;clearTimeout(p.leaveTimer);if(p.left){p.left=false;if(g.order&&!g.order.includes(p.id))g.slotIn(p.id)}}
  else{if(g.phase==='final')return send(ws,{t:'error',msg:'This game has ended.'});
   if(g.active().length>=MAXP)return send(ws,{t:'error',msg:`Game is full (${MAXP} players).`});
   let name=clipName(m.name);if(!name)return send(ws,{t:'error',msg:'Enter a nickname.'});
   const taken=new Set(g.active().map(x=>x.name.toLowerCase()));const base=name;let n=2;while(taken.has(name.toLowerCase()))name=`${clipName(base,NAME_MAX-String(n).length-1)} ${n++}`;
   p={id:crypto.randomUUID(),name,score:0,roundPts:0,ws,avatar:m.outfit&&typeof m.outfit==='object'?AVA.norm(m.outfit):null};g.players.set(p.id,p);if(g.order)g.slotIn(p.id)}
  ws.code=g.code;ws.role='player';ws.pid=p.id;send(ws,{t:'joined',pid:p.id,name:p.name,code:g.code});g.broadcast();return}
 const g=games.get(ws.code),p=g&&g.players.get(ws.pid);if(!p||p.left||p.ws!==ws)return;
 if(m.t==='avatar'){if(m.avatar&&typeof m.avatar==='object'){p.avatar=AVA.norm(m.avatar);g.broadcast()}return}
 
 if(m.t==='leave')return g.leave(p);
 if(g.phase==='play'&&!g.paused){
  if(m.t==='bank'&&g.cur===p.id)g.doBank();
  else if(m.t==='go'&&g.cur===p.id&&g.stage==='bank'){g.askQuestion();g.broadcast()}
  else if(m.t==='answer'&&g.cur===p.id&&Number.isInteger(m.i)&&m.i>=0&&m.i<4)g.answerQ(m.i);
  else if(m.t==='guess'&&g.cur!==p.id&&g.stage==='question'&&Number.isInteger(m.i)){g.guesses[p.id]=m.i;send(ws,{t:'view',v:g.playerView(p)})}}
 else if(m.t==='vote')g.vote(p,m.target)}
server.listen(PORT,'0.0.0.0',()=>console.log('Weakest Elf on',PORT,'| questions:',DEFAULT_QSET));
module.exports={games,LADDERS};
