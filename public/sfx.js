// Weakest Elf sound engine. Every effect is synthesized with Web Audio (no samples, nothing to license).
// SFX.play(name,arg) -> short Christmas sound effects; SFX.lib exposes the instruments used by music.js.
const SFX=(()=>{
 let ac=null,sb=null,mb=null,nbuf=null,TEST=false,gest=false,ROLL=null;
 const HOSTP=/\/host/.test(location.pathname);
 function setup(c){ac=c;const comp=c.createDynamicsCompressor();comp.threshold.value=-12;comp.knee.value=10;comp.ratio.value=6;comp.attack.value=.003;comp.release.value=.25;
  const mst=c.createGain();mst.gain.value=.9;mst.connect(comp);comp.connect(c.destination);
  sb=c.createGain();sb.gain.value=HOSTP?1:.5;sb.connect(mst);mb=c.createGain();mb.gain.value=.5;mb.connect(mst)}
 const get=()=>{if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;setup(new A())}if(ac.state==='suspended'&&!TEST)ac.resume().catch(()=>{});return ac};
 // usable once the page has had a user gesture (browsers keep the context suspended until then)
 const run=()=>{get();return ac&&(ac.state==='running'||(gest&&!TEST)||TEST)?ac:null};
 const unlock=()=>{gest=true;const c=get();if(c&&c.state==='running'){const b=c.createBuffer(1,1,22050),s=c.createBufferSource();s.buffer=b;s.connect(c.destination);s.start(0)}};
 ['pointerdown','touchstart','keydown','click'].forEach(e=>addEventListener(e,unlock,{passive:true,capture:true}));
 const N=()=>{if(!nbuf){nbuf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}return nbuf};
 const mf=m=>440*Math.pow(2,(m-69)/12);
 // ---- instruments (T = absolute AudioContext time, D = destination bus) ----
 function tone(T,f,d,type='sine',v=.18,o={}){const c=ac,os=c.createOscillator(),g=c.createGain();os.type=type;os.frequency.setValueAtTime(f,T);if(o.to)os.frequency.exponentialRampToValueAtTime(o.to,T+d*(o.sl||1));if(o.det)os.detune.value=o.det;
  const a=o.a??.008;g.gain.setValueAtTime(.0001,T);g.gain.linearRampToValueAtTime(v,T+a);if(o.hold)g.gain.setValueAtTime(v,T+Math.max(a,o.hold));g.gain.exponentialRampToValueAtTime(.0004,T+d);
  let last=os;if(o.lp){const fl=c.createBiquadFilter();fl.type='lowpass';fl.Q.value=o.q||.8;fl.frequency.setValueAtTime(o.lp,T);if(o.lp2)fl.frequency.exponentialRampToValueAtTime(o.lp2,T+d*(o.lps||.6));os.connect(fl);last=fl}
  last.connect(g);g.connect(o.dest||sb);
  if(o.vib){const l=c.createOscillator(),lg=c.createGain();l.frequency.value=o.vib[0];lg.gain.setValueAtTime(.0001,T);lg.gain.linearRampToValueAtTime(o.vib[1],T+d*.8);l.connect(lg);lg.connect(os.frequency);l.start(T);l.stop(T+d+.05)}
  os.start(T);os.stop(T+d+.05)}
 function noise(T,d,o={}){const c=ac,s=c.createBufferSource(),g=c.createGain(),fl=c.createBiquadFilter();s.buffer=N();s.loop=true;fl.type=o.type||'bandpass';fl.frequency.setValueAtTime(o.f||4000,T);if(o.f2)fl.frequency.exponentialRampToValueAtTime(o.f2,T+d);fl.Q.value=o.q||1;
  g.gain.setValueAtTime(.0001,T);if(o.swell){g.gain.exponentialRampToValueAtTime(o.v||.2,T+d*.97);g.gain.linearRampToValueAtTime(.0001,T+d+.12)}else{g.gain.linearRampToValueAtTime(o.v||.2,T+(o.a??.003));g.gain.exponentialRampToValueAtTime(.0004,T+d)}
  s.connect(fl);fl.connect(g);g.connect(o.dest||sb);s.start(T,Math.random()*1.5);s.stop(T+d+.15)}
 const kick=(T,v=.5,D)=>{tone(T,150,.22,'sine',v,{to:42,sl:.35,dest:D,a:.002});noise(T,.03,{type:'lowpass',f:900,v:v*.4,dest:D})};
 const snare=(T,v=.3,D)=>{noise(T,.13,{type:'highpass',f:1800,v,dest:D});tone(T,190,.09,'triangle',v*.6,{dest:D,a:.002})};
 const clap=(T,v=.25,D)=>{for(let i=0;i<3;i++)noise(T+i*.012,.07,{type:'bandpass',f:1500,q:1.5,v,dest:D})};
 const hat=(T,v=.07,D,open)=>noise(T,open?.2:.04,{type:'highpass',f:7500,v,dest:D});
 const timp=(T,f=90,v=.6,D)=>{tone(T,f*1.7,.9,'sine',v,{to:f,sl:.15,dest:D,a:.003});noise(T,.06,{type:'lowpass',f:500,v:v*.5,dest:D})};
 const crash=(T,v=.3,d=2.2,D)=>{noise(T,d,{type:'highpass',f:5200,v,q:.5,dest:D,a:.002});noise(T,d*.6,{type:'bandpass',f:9000,q:.6,v:v*.6,dest:D})};
 const bell=(T,f,v=.14,D)=>{tone(T,f,1.1,'sine',v,{dest:D});tone(T,f*2.76,.5,'sine',v*.35,{dest:D});tone(T,f*5.4,.25,'sine',v*.15,{dest:D})};
 const glock=(T,f,v=.1,D)=>{tone(T,f,.45,'sine',v,{dest:D,a:.003});tone(T,f*4,.12,'sine',v*.3,{dest:D,a:.002})};
 const jingle=(T,n=6,gap=.07,v=.5,D)=>{for(let i=0;i<n;i++)noise(T+i*gap+Math.random()*.02,.09,{type:'bandpass',f:6000+Math.random()*3000,q:8,v:v*.5,dest:D,a:.002})};
 const brass=(T,f,d,v=.1,D)=>{for(const dt of [-8,8])tone(T,f,d,'sawtooth',v,{det:dt,a:.035,hold:d*.75,lp:500,lp2:3200,lps:.18,q:1.2,dest:D})};
 const trom=(T,f,d,v,o={})=>{tone(T,f*1.05,d,'sawtooth',v,{to:o.to||f*.99,sl:o.sl||.25,a:.03,hold:d*.55,lp:260,lp2:1800,lps:.3,q:3,vib:o.vib,dest:sb});tone(T,f*.5,d,'square',v*.4,{a:.03,hold:d*.55,lp:380,to:o.to?o.to*.5:undefined,sl:o.sl||.25,dest:sb})};
 const woodblock=(T,f=900,v=.2)=>{tone(T,f,.06,'square',v,{a:.001,lp:2200});tone(T,f*.5,.08,'sine',v*.8,{a:.001})};
 const PENT=[72,74,76,79,81,84,86,88,91,93,96];
 // ---- sound effect recipes: each returns its approximate length in seconds (music ducks for that long; 0 = no ducking) ----
 const P={
  tick(){const T=ac.currentTime;bell(T,1760,.09);return 0},
  pop(i=1){const T=ac.currentTime;glock(T,mf(72+Math.min(12,i)),.07);return 0},
  correct(){const T=ac.currentTime+.02;jingle(T,4);bell(T,1047);bell(T+.09,1319);bell(T+.18,1568);return .9},
  climb(r=1){const T=ac.currentTime+.02,i=Math.min(9,Math.max(0,r)),f=mf(PENT[i]);glock(T,f,.14);glock(T+.08,f*1.5,.1);tone(T,f/2,.18,'triangle',.07);return .5},
  top(){const T=ac.currentTime+.02;PENT.forEach((m,i)=>glock(T+i*.045,mf(m+12),.09));crash(T+.5,.14,1.6);brass(T+.5,mf(67),.22,.07);brass(T+.5,mf(72),.22,.07);brass(T+.72,mf(76),.5,.08);brass(T+.72,mf(84),.5,.05);bell(T+.72,mf(88),.14);jingle(T+.5,12,.05,.6);return 1.7},
  wrong(){const T=ac.currentTime+.02;tone(T,170,.4,'sawtooth',.22,{to:105,sl:1,lp:900,a:.01});tone(T,175,.4,'square',.1,{to:108,sl:1,lp:700});[1319,1175,988,784,659,523,392].forEach((f,i)=>glock(T+.35+i*.075,f,.14));return 1.1},
  bank(){const T=ac.currentTime+.02;[0,.06,.12].forEach((o,i)=>tone(T+o,2637+i*300,.12,'triangle',.1,{a:.001}));noise(T+.02,.08,{type:'bandpass',f:5200,q:4,v:.2});bell(T+.2,mf(84),.16);bell(T+.3,mf(91),.16);jingle(T+.15,10,.04,.6);return .9},
  turn(){const T=ac.currentTime+.02;jingle(T,3,.05,.4);glock(T+.03,mf(79),.12);glock(T+.13,mf(84),.12);return .5},
  score(){const T=ac.currentTime+.02;jingle(T,8);[784,880,988,1175].forEach((f,i)=>bell(T+i*.08,f,.1));return 1},
  big(){const T=ac.currentTime+.02;jingle(T,12);[523,659,784,1047,784,1047].forEach((f,i)=>bell(T+i*.12,f,.13));return 1.5},
  hoho(){const T=ac.currentTime+.02;[196,175,196].forEach((f,i)=>{tone(T+i*.28,f,.24,'sawtooth',.11,{lp:900,to:f*.9,sl:1});tone(T+i*.28,f*2,.22,'sine',.1)});jingle(T+.85,6);return 1.4},
  curtain(){const T=ac.currentTime+.02,k=1.8; // stretched ~1.8x to follow the slower velvet curtain (swoosh swells as it starts to part, fanfare lands as it is wide open)
   noise(T,.9*k,{type:'bandpass',f:400,f2:4200,q:1.2,v:.3,a:.3*k});jingle(T,16,.06*k,.7);[60,64,67,72,76,79,84].forEach((m,i)=>bell(T+(.2+i*.1)*k,mf(m+12),.12));[196,175,196].forEach((f,i)=>tone(T+(1.0+i*.28)*k,f,.3,'sawtooth',.07,{lp:900,to:f*.9,sl:1}));
   timp(T+.9*k,98,.5);crash(T+1.1*k,.2,2.4);brass(T+1.5*k,mf(67),1.1,.06);brass(T+1.5*k,mf(72),1.1,.06);brass(T+1.5*k,mf(76),1.1,.06);jingle(T+1.55*k,10,.06,.5);return 3.2*k},
  rules(){const T=ac.currentTime+.02;[72,76,79].forEach((m,i)=>glock(T+i*.1,mf(m+12),.09));jingle(T+.35,4,.06,.3);return .8},
  roundStart(){const T=ac.currentTime+.02;timp(T,98,.7);[[67,0,.15],[72,.17,.15],[76,.34,.15],[79,.52,.8]].forEach(([m,t,d])=>{brass(T+t,mf(m),d,.07);if(t>.5)brass(T+t,mf(m-12),d,.06)});bell(T+.52,mf(91),.13);jingle(T+.5,10,.05,.6);return 1.6},
  roundGo(){const T=ac.currentTime+.02;noise(T,.55,{type:'bandpass',f:350,f2:4500,q:1.4,v:.32,a:.2});jingle(T+.25,12,.045,.7);bell(T+.5,mf(96),.15);bell(T+.55,mf(84),.12);timp(T+.5,110,.5);return 1.2},
  finalStart(){const T=ac.currentTime+.02;[0,.4,.8].forEach((t,i)=>timp(T+t,i==2?73:65,.8));brass(T+1.2,mf(55),1,.07);brass(T+1.2,mf(62),1,.07);brass(T+1.2,mf(67),1,.07);brass(T+1.5,mf(72),1,.06);brass(T+1.8,mf(76),.9,.06);crash(T+1.5,.25,2.4);[72,76,79,84,88].forEach((m,i)=>bell(T+1.7+i*.08,mf(m+12),.12));jingle(T+1.6,16,.05,.7);return 3.4},
  lastCall(){const T=ac.currentTime+.02;for(let i=0;i<4;i++){jingle(T+i*.28,4,.025,1);tone(T+i*.28,1480,.2,'triangle',.2,{a:.003});tone(T+i*.28,1976,.16,'sine',.1,{a:.003})}woodblock(T+1.2,700,.2);return 1.5},
  timeup(){const T=ac.currentTime+.02;bell(T,196,.3);bell(T,98,.3);tone(T,98,2,'sine',.25,{a:.01});[1319,1047,784,523].forEach((f,i)=>bell(T+.35+i*.18,f,.12));crash(T,.12,1.4);return 2.2},
  voteOpen(){const T=ac.currentTime+.02;[69,72,76,81].forEach((m,i)=>glock(T+i*.13,mf(m+12),.1));tone(T,mf(45),1.2,'sine',.09,{a:.2});jingle(T+.5,5,.07,.3);return 1.2},
  voteClose(){const T=ac.currentTime+.02;woodblock(T,820,.25);woodblock(T+.17,820,.25);woodblock(T+.34,620,.3);noise(T+.34,.1,{type:'lowpass',f:400,v:.3});bell(T+.5,mf(91),.15);return 1},
  womp(){const T=ac.currentTime+.05;noise(T-.04,.1,{type:'lowpass',f:300,v:.2});[[233.08,0,.45],[220,.55,.45],[207.65,1.1,.45]].forEach(([f,t,d])=>trom(T+t,f,d,.34));trom(T+1.65,196,1.9,.38,{to:196*.7,sl:1,vib:[5.5,9]});return 3.7},
  drum(secs=3){const c=ac,T=c.currentTime+.02,d=Math.max(.8,secs-.05),rb=c.createGain();rb.gain.value=1;rb.connect(sb);ROLL=rb;
   let t=0;while(t<d){const p=t/d;snare(T+t,.07+.27*p*p,rb);t+=.115-.08*p}
   noise(T,d,{type:'highpass',f:3500,q:.5,v:.2,swell:true,dest:rb});tone(T,58,d,'sine',.0001,{dest:rb});
   for(let k=0;k*.5<d-.3;k++)timp(T+k*.5,72,.14+.32*(k*.5/d),rb);for(let k=0;k<4;k++)timp(T+d-.2+k*.02,78,.15,rb);return d},
  place(i=2){const T=ac.currentTime+.02,big=i<=1;timp(T,big?82:98,.7);brass(T,mf(60),.5,.07);brass(T,mf(67),.5,.07);brass(T,mf(72),.5,.06);if(big)brass(T,mf(76),.5,.06);bell(T,mf(big?88:84),.15);bell(T+.1,mf(big?91:88),.13);jingle(T,big?12:8,.05,.6);crash(T,big?.18:.1,1.2);return 1.6},
  finalIntro(){const T=ac.currentTime+.02;timp(T,73,.8);timp(T+.25,73,.6);noise(T,1,{type:'bandpass',f:300,f2:3800,q:1.2,v:.25,a:.5});[72,76,79,84].forEach((m,i)=>glock(T+.5+i*.1,mf(m+12),.1));return 1.4},
  winner(){const T=ac.currentTime+.03;
   crash(T,.38,3.4);timp(T,65,.95);timp(T+.03,98,.5);[48,60,64,67,72,76].forEach(m=>brass(T,mf(m),1.3,.075));[72,76,79,84,88].forEach((m,i)=>bell(T+i*.07,mf(m),.15));jingle(T,18,.05,.75);
   [[67,1.5,.17],[72,1.7,.17],[76,1.9,.17]].forEach(([m,t,d])=>{brass(T+t,mf(m),d,.08);brass(T+t,mf(m-12),d,.06)});
   [79,72,64,55,48].forEach(m=>brass(T+2.12,mf(m),1.6,.075));crash(T+2.12,.3,2.8);timp(T+2.12,65,.8);[79,84,88,91,96].forEach((m,i)=>bell(T+2.12+i*.06,mf(m),.14));jingle(T+2.12,16,.05,.75);
   PENT.forEach((m,i)=>glock(T+3.1+i*.07,mf(m),.1));bell(T+3.95,mf(96),.17);jingle(T+3.9,14,.04,.7);
   [196,175,196].forEach((f,i)=>{tone(T+4.2+i*.28,f,.25,'sawtooth',.07,{lp:900,to:f*.9,sl:1})});bell(T+5.1,mf(84),.12);bell(T+5.15,mf(91),.1);return 6},
  winnerPhone(){const T=ac.currentTime+.02;crash(T,.2,1.8);brass(T,mf(60),.9,.06);brass(T,mf(67),.9,.06);brass(T,mf(72),.9,.06);[72,76,79,84,88,91].forEach((m,i)=>bell(T+i*.07,mf(m+12),.12));jingle(T,12,.05,.6);return 2},
  drop(){const T=ac.currentTime+.02,F=.83; // join drop: falling whistle (0.83 s, matches the CSS fall) then a soft landing thump + a smaller bounce
   tone(T,2500,F,'sine',.07,{to:640,sl:1,a:.06,hold:F*.82,vib:[9,40]});tone(T,1250,F,'triangle',.025,{to:320,sl:1,a:.08,hold:F*.8});
   tone(T+F,150,.3,'sine',.4,{to:46,sl:.5,a:.003});noise(T+F,.12,{type:'lowpass',f:650,v:.2,a:.002});glock(T+F+.03,mf(88),.05);
   tone(T+1.34,130,.22,'sine',.2,{to:50,sl:.5,a:.003});noise(T+1.34,.08,{type:'lowpass',f:500,v:.08,a:.002});tone(T+1.5,110,.18,'sine',.08,{to:55,sl:.5,a:.003});return 0},
  dramatic(){const T=ac.currentTime+.02;timp(T,65,.9);timp(T+.02,98,.4);noise(T,1.2,{type:'bandpass',f:500,f2:6000,q:1,v:.18,a:.5});crash(T+.04,.14,1.8);[72,76,79,84].forEach((m,i)=>bell(T+.1+i*.06,mf(m+12),.1));return 1.8},
  join(){const T=ac.currentTime+.02;bell(T,mf(88),.07);glock(T+.07,mf(95),.06);return 0},
  pause(){const T=ac.currentTime+.02;glock(T,mf(84),.1);glock(T+.12,mf(77),.1);glock(T+.24,mf(72),.1);return .5},
  resume(){const T=ac.currentTime+.02;glock(T,mf(72),.1);glock(T+.1,mf(79),.1);glock(T+.2,mf(84),.12);jingle(T+.2,4,.04,.4);return .6}};
 const last={};
 const play=(k,a)=>{try{if(typeof MUTED!=='undefined'&&MUTED)return;const n=Date.now();if(last[k]&&n-last[k]<(k==='pop'?60:200))return;last[k]=n;if(!P[k]||!run())return;const d=P[k](a);if(SFX.onPlay)SFX.onPlay(k,d,a)}catch(e){console.warn('sfx',k,e)}};
 const stop=k=>{if(k==='drum'&&ROLL&&ac){const r=ROLL;ROLL=null;r.gain.cancelScheduledValues(ac.currentTime);r.gain.setTargetAtTime(0,ac.currentTime,.04)}};
 const lib={get:()=>get(),run,tone,noise,kick,snare,clap,hat,timp,crash,bell,glock,jingle,brass,mf,get mb(){get();return mb},get sb(){get();return sb}};
 return{play,stop,unlock,lib,names:Object.keys(P),_test(c){TEST=true;setup(c)},_P:P,onPlay:null}})();
