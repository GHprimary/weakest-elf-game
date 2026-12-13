let AC=null,MUTED=localStorage.sbMute==='1';
function audio(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(AC&&AC.state==='suspended')AC.resume();return AC}
function whoosh(kind='up',dur=.5){if(MUTED)return;const c=audio();if(!c)return;const t=c.currentTime,len=Math.ceil(c.sampleRate*dur),buf=c.createBuffer(1,len,c.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
 const src=c.createBufferSource();src.buffer=buf;const bp=c.createBiquadFilter();bp.type='bandpass';bp.Q.value=1.2;const g=c.createGain();
 const up=kind!=='down';bp.frequency.setValueAtTime(up?350:2400,t);bp.frequency.exponentialRampToValueAtTime(up?2600:300,t+dur*.7);bp.frequency.exponentialRampToValueAtTime(up?900:180,t+dur);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.5,t+dur*.25);g.gain.exponentialRampToValueAtTime(.0001,t+dur);src.connect(bp).connect(g).connect(c.destination);src.start(t);src.stop(t+dur);
 const o=c.createOscillator(),og=c.createGain();o.type='sine';o.frequency.setValueAtTime(up?440:880,t);o.frequency.exponentialRampToValueAtTime(up?1320:220,t+dur*.8);og.gain.setValueAtTime(.0001,t);og.gain.exponentialRampToValueAtTime(.08,t+dur*.2);og.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(og).connect(c.destination);o.start(t);o.stop(t+dur)}
function toggleMute(){MUTED=!MUTED;localStorage.sbMute=MUTED?'1':'0';MUSIC.sync();if(MUTED)NARR.stop();document.querySelectorAll('.gmute').forEach(b=>b.textContent=MUTED?'🔇':'🎵');const b=document.getElementById('mute');if(b)b.textContent=MUTED?'🔇':'🔊';if(!MUTED)SFX.play('join')}
// ---- music starts on the host's first click (browser rule), loops all game; SFX duck it ----
document.addEventListener('click',()=>{audio();MUSIC.start()},{capture:true});
document.addEventListener('keydown',()=>MUSIC.start(),{capture:true});
SFX.onPlay=(k,d)=>{if(d>0)MUSIC.duck(d*900+200,d>=1.5)};
{const b=document.createElement('button');b.className='gmute';b.title='Music & sound on/off';b.textContent=MUTED?'🔇':'🎵';b.onclick=e=>{e.stopPropagation();toggleMute()};document.body.appendChild(b)}
// small hint until the browser lets audio play (needs one click on the TV page)
{const h=document.createElement('div');h.id='sndhint';h.textContent='🔊 Click anywhere to turn on the music';document.body.appendChild(h);
 setInterval(()=>{const off=!MUTED&&!MUSIC.playing;h.style.display=off?'block':'none'},700)}
// ---- candy-cane curtain opening (start of the game) ----
// Red velvet theatre curtain: closed at first, parts slowly (CURTAIN_OPEN_MS, ~1.8x the old speed) once the fanfare swells, then fades. The narrator welcomes everyone while it opens.
const CURTAIN_WAIT=1600,CURTAIN_OPEN_MS=5800;
function startParty(){MUSIC.start();const c=document.createElement('div');c.id='curtain';c.innerHTML='<div class=val></div><div class="cur l"></div><div class="cur r"></div><div class=curt><div class=curb>🎀</div>'+LOGO+' '+esc(document.title||'')+'<div class=cursub>Let the Christmas games begin!</div></div>';document.body.appendChild(c);
 SFX.play('curtain');NARR.say('welcome',{delay:3800,group:'welcome'});
 setTimeout(()=>c.classList.add('open'),CURTAIN_WAIT);setTimeout(()=>go('host:next'),1500);setTimeout(()=>c.classList.add('gone'),CURTAIN_WAIT+CURTAIN_OPEN_MS+300);setTimeout(()=>c.remove(),CURTAIN_WAIT+CURTAIN_OPEN_MS+1500)}
