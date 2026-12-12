// Weakest Elf background music: public-domain melodies (Jingle Bells, Deck the Halls, We Wish You a Merry Christmas)
// arranged as a fast, upbeat game-show loop and synthesized live with Web Audio (no recordings, nothing to license).
const MUSIC=(()=>{
 const L=SFX.lib,NOTE={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
 const pm=s=>{const m=/^([A-G])(#|b)?(\d)$/.exec(s);return 12*(+m[3]+1)+NOTE[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0)};
 const parse=str=>{let b=0;const out=[];for(const tk of str.trim().split(/\s+/)){const [n,d]=tk.split(':');if(n!=='r')out.push([b,pm(n),+d]);b+=+d}return out};
 // bass root (midi) + mid-range triad voicing per chord
 const CH={C:[48,[60,64,67]],F:[41,[60,65,69]],G:[43,[59,62,67]],Em:[40,[59,64,67]],Am:[45,[60,64,69]],Dm:[50,[62,65,69]]};
 const SONGS={
  jingle:{name:'Jingle Bells',bpm:178,bpb:4,reps:1,bars:[['E5:1 E5:1 E5:2','C'],['E5:1 E5:1 E5:2','C'],['E5:1 G5:1 C5:1.5 D5:.5','C'],['E5:4','C'],['F5:1 F5:1 F5:1.5 F5:.5','F'],['F5:1 E5:1 E5:1 E5:.5 E5:.5','C'],['E5:1 D5:1 D5:1 E5:1','G'],['D5:2 G5:2','G'],
   ['E5:1 E5:1 E5:2','C'],['E5:1 E5:1 E5:2','C'],['E5:1 G5:1 C5:1.5 D5:.5','C'],['E5:4','C'],['F5:1 F5:1 F5:1.5 F5:.5','F'],['F5:1 E5:1 E5:1 E5:.5 E5:.5','C'],['G5:1 G5:1 F5:1 D5:1','G'],['C5:3 r:1','C']]},
  deck:{name:'Deck the Halls',bpm:170,bpb:4,reps:1,bars:[['G5:1.5 F5:.5 E5:1 D5:1','C'],['C5:1 D5:1 E5:1 C5:1','C'],['D5:.5 E5:.5 F5:.5 D5:.5 E5:1 D5:1','G'],['C5:1 B4:1 C5:2','C'],
   ['G5:1.5 F5:.5 E5:1 D5:1','C'],['C5:1 D5:1 E5:1 C5:1','C'],['D5:.5 E5:.5 F5:.5 D5:.5 E5:1 D5:1','G'],['C5:1 B4:1 C5:2','C'],
   ['D5:1.5 E5:.5 F5:1 D5:1','G'],['E5:1.5 F5:.5 G5:1 D5:1','C'],['E5:.5 F5:.5 G5:1 E5:.5 F5:.5 G5:1','C'],['D5:.5 E5:.5 F5:.5 D5:.5 E5:1 D5:1','G'],['C5:1 B4:1 C5:2','C']]},
  wewish:{name:'We Wish You a Merry Christmas',bpm:172,bpb:3,reps:1,bars:[['r:2 G4:1','C'],['C5:1 C5:.5 D5:.5 C5:.5 B4:.5','C'],['A4:1 A4:1 A4:1','F'],['D5:1 D5:.5 E5:.5 D5:.5 C5:.5','G'],['B4:1 G4:1 G4:1','Em'],['E5:1 E5:.5 F5:.5 E5:.5 D5:.5','C'],['C5:1 A4:1 G4:.5 G4:.5','F'],['A4:1 D5:1 B4:1','G'],['C5:3','C'],
   ['r:2 G4:1','C'],['C5:1 C5:.5 D5:.5 C5:.5 B4:.5','C'],['A4:1 A4:1 A4:1','F'],['D5:1 D5:.5 E5:.5 D5:.5 C5:.5','G'],['B4:1 G4:1 G4:1','Em'],['E5:1 E5:.5 F5:.5 E5:.5 D5:.5','C'],['C5:1 A4:1 G4:.5 G4:.5','F'],['A4:1 D5:1 B4:1','G'],['C5:3','C']]}};
 for(const s of Object.values(SONGS))s.bars=s.bars.map(([n,c])=>({n:parse(n),c}));
 let on=false,iv=null,nextT=0,bi=0,sp=0,cycle=0,order=['jingle','deck','wewish'],cur='jingle',want=null,hush=false,paused=false,duckUntil=0,deepUntil=0,lastG=-1,level=1;
 // schedule one bar starting at T; returns its length in seconds
 function bar(T,song,idx,trans,lv){const D=L.mb,spb=60/song.bpm,B=song.bars[idx],bpb=song.bpb,mf=L.mf,sub=idx%4===3&&bpb===4;
  for(const [b,m,d] of B.n){const t=T+b*spb;L.tone(t,mf(m+trans),Math.max(.12,d*spb*.95),'triangle',.11,{a:.006,lp:3600,dest:D});L.tone(t,mf(m+trans),Math.max(.1,d*spb*.9),'square',.022,{a:.006,lp:2400,dest:D});if(d>=1)L.glock(t,mf(m+trans+12),.05,D)}
  const [root,tri]=CH[B.c];
  for(let k=1;k<bpb*2;k+=2)for(const x of tri)L.tone(T+k*spb/2,mf(x+trans),spb*.3,'square',.02,{a:.003,lp:1900,dest:D});            // off-beat chord chops
  for(let j=0;j<bpb;j++){const r=root+trans,m=(bpb===4?j%2===0:j===0)?r:r+7;L.tone(T+j*spb,mf(m),spb*.85,'triangle',.24,{a:.004,dest:D});L.tone(T+j*spb,mf(m+12),spb*.4,'sine',.05,{a:.004,dest:D})}   // oom-pah bass
  if(bpb===4){L.kick(T,.55,D);L.kick(T+2*spb,.5,D);if(idx%2)L.kick(T+3.5*spb,.3,D);L.snare(T+spb,.2,D);L.clap(T+spb,.1,D);L.snare(T+3*spb,.2,D);L.clap(T+3*spb,.1,D)}
  else{L.kick(T,.55,D);L.clap(T+spb,.14,D);L.clap(T+2*spb,.14,D)}
  for(let k=0;k<bpb*2;k++)L.hat(T+k*spb/2,k%2?.07:.04,D,k===bpb*2-1&&bpb===4);
  for(let k=0;k<bpb*4;k++)L.noise(T+k*spb/4,.05,{type:'bandpass',f:7500,q:5,v:k%4===0?.05:.022,dest:D,a:.002});               // sleigh-bell shaker
  if(sub)for(let k=0;k<4;k++)L.snare(T+(3+k*.25)*spb,.07+.04*k,D);                                                                 // drum fill every 4th bar
  return bpb*spb}
 function pump(){const c=L.run();if(!c||!on)return;gain(c);if(paused)return;if(nextT<c.currentTime+.02)nextT=c.currentTime+.08;
  while(nextT<c.currentTime+.7){const song=SONGS[cur];nextT+=bar(nextT,song,bi,(cycle%2)*2,level);bi++;
   if(want&&(bi%2===0||bi>=song.bars.length)){cur=want;want=null;bi=0}
   else if(bi>=song.bars.length){bi=0;sp=(sp+1)%order.length;if(sp===0){cycle++;order.sort(()=>Math.random()-.5)}cur=order[sp]}}}
 function gain(c){const t=hush||paused?.0001:(Date.now()<duckUntil?(Date.now()<deepUntil?.07:.2):.42);if(t!==lastG){lastG=t;L.mb.gain.setTargetAtTime(t,c.currentTime,t<.1?.05:.35)}}
 return{
  start(){if(on||(typeof MUTED!=='undefined'&&MUTED))return;if(!L.get())return;on=true;nextT=0;clearInterval(iv);iv=setInterval(pump,120);pump()},
  stop(){on=false;clearInterval(iv)},
  duck(ms=1500,deep){const n=Date.now()+ms;if(n>duckUntil)duckUntil=n;if(deep)deepUntil=Math.max(deepUntil,n)},
  hushFor(sec){hush=true;lastG=-1;setTimeout(()=>{hush=false;lastG=-1},sec*1000)},
  pause(p){paused=!!p;lastG=-1},
  cue(name){if(name==='celebrate')want='wewish'},
  sync(){const m=typeof MUTED!=='undefined'&&MUTED;if(m){this.stop();const c=L.run();if(c)L.mb.gain.setTargetAtTime(.0001,c.currentTime,.03);lastG=-1}else this.start()},
  get playing(){const c=L.run();return !!(on&&c&&c.state==='running')},
  get song(){return SONGS[cur].name},
  SONGS,bar,CH}})();
