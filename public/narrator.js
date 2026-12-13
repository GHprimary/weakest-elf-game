// Weakest Elf narrator (TV only). Plays pre-generated neural-TTS clips (public/narr/*.mp3, made offline with Piper, see tools/gen-narrator.py).
// say(key,{delay,interrupt,group,onStart,onEnd}) queues a clip: clips never overlap each other, the music ducks deep under the voice and the sound effects dip a little.
// The 🎵 mute button silences it too. Every clip that starts is logged in window.NARR_LOG (used by tools/e2e-narrator.js).
const NARR=(()=>{
 const LOG=window.NARR_LOG=[];let man={},bufs={},loading={},q=[],cur=null,ng=null,sbBase=null,rel=null;
 const muted=()=>typeof MUTED!=='undefined'&&MUTED;
 const ctx=()=>{try{return SFX.lib.get()}catch(e){return null}};
 const dur=k=>(man[k]&&man[k].dur)||2.5;
 function load(k){const c=ctx();if(!c||!man[k]||bufs[k])return Promise.resolve();if(loading[k])return loading[k];
  return loading[k]=fetch('/narr/'+man[k].file).then(r=>r.arrayBuffer()).then(ab=>new Promise((ok,no)=>{const p=c.decodeAudioData(ab,ok,no);if(p&&p.catch)p.catch(no)})).then(b=>{bufs[k]=b}).catch(()=>{delete loading[k]})}
 const preload=()=>Object.keys(man).forEach(load);
 fetch('/narr/manifest.json').then(r=>r.json()).then(m=>{man=m;preload()}).catch(()=>{});
 addEventListener('click',()=>{if(Object.keys(man).length)preload()},{capture:true,once:true});
 const bus=c=>{if(!ng||ng.context!==c){ng=c.createGain();ng.gain.value=1;ng.connect(c.destination)}return ng};
 function duck(ms){try{MUSIC.duck(ms,true)}catch(e){}try{const c=ctx(),sb=SFX.lib.sb;if(c&&sb){if(sbBase==null)sbBase=sb.gain.value;sb.gain.setTargetAtTime(sbBase*.5,c.currentTime,.06)}}catch(e){}clearTimeout(rel)}
 function release(){clearTimeout(rel);rel=setTimeout(()=>{try{const c=ctx(),sb=SFX.lib.sb;if(c&&sb&&sbBase!=null){sb.gain.setTargetAtTime(sbBase,c.currentTime,.25);sbBase=null}}catch(e){}},350)}
 function startAudio(it){const c=ctx(),b=bufs[it.key];const go=()=>{if(cur!==it||it.src||!c)return;const bf=bufs[it.key];if(!bf)return;const s=c.createBufferSource(),g=c.createGain();s.buffer=bf;g.gain.value=1;s.connect(g);g.connect(bus(c));s.start(c.currentTime+.03);it.src=s;it.g=g};
  if(b)go();else load(it.key).then(go)}
 function stopCur(){const it=cur;if(!it)return;clearTimeout(it.tm);clearTimeout(it.end);cur=null;try{if(it.g){const c=ctx();it.g.gain.setTargetAtTime(0,c.currentTime,.04);it.src.stop(c.currentTime+.25)}}catch(e){}}
 function pump(){if(cur||!q.length)return;const it=q.shift();cur=it;
  it.tm=setTimeout(()=>{if(cur!==it)return;if(muted()){cur=null;q.length=0;return}
   const d=dur(it.key);LOG.push({k:it.key,t:+(performance.now()/1000).toFixed(2),dur:d,ph:typeof V!=='undefined'&&V?V.phase:''});
   startAudio(it);duck(d*1000+500);if(it.onStart)try{it.onStart()}catch(e){console.warn(e)}
   it.end=setTimeout(()=>{if(cur!==it)return;cur=null;if(it.onEnd)try{it.onEnd()}catch(e){console.warn(e)}if(q.length)pump();else release()},(d+.22)*1000)},it.delay||0)}
 return{
  say(key,o={}){if(muted())return false;if(o.interrupt){q.length=0;stopCur()}q.push({key,...o});pump();return true},
  stop(){q.length=0;stopCur();release()},
  cancelGroup(g){for(let i=q.length-1;i>=0;i--)if(q[i].group===g)q.splice(i,1);if(cur&&cur.group===g){stopCur();pump()}},
  dur,text:k=>man[k]?man[k].text:'',get ready(){return Object.keys(man).length>0&&Object.keys(man).every(k=>bufs[k])},get busy(){return !!(cur||q.length)},get playing(){return cur?cur.key:null},LOG}})();
