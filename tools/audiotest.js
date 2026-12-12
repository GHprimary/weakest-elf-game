const {chromium}=require('playwright-core');const {spawn}=require('child_process');const fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const OUT='/workspace/chain-game/logs/audio';fs.mkdirSync(OUT,{recursive:true});
function wav(f32,sr){const n=f32.length,b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);for(let i=0;i<n;i++)b.writeInt16LE(Math.max(-32768,Math.min(32767,Math.round(f32[i]*32767))),44+i*2);return b}
(async()=>{const srv=spawn('node',['server.js'],{cwd:'/workspace/chain-game',env:{...process.env,PORT:3197},stdio:'ignore'});await sleep(900);
 const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});const pg=await br.newPage();pg.on('pageerror',e=>console.log('PAGEERR',e.message));pg.on('console',m=>{if(m.type()==='warning'||m.type()==='error')console.log('CONSOLE',m.text())});
 await pg.goto('http://localhost:3197/host');await sleep(800);
 const names=await pg.evaluate(()=>SFX.names);const res={};
 const render=async(label,body,secs)=>{const r=await pg.evaluate(async([body,secs])=>{const sr=44100,c=new OfflineAudioContext(1,Math.ceil(sr*secs),sr);SFX._test(c);const fn=new Function('SFX','MUSIC','return ('+body+')');fn(SFX,MUSIC)();const b=await c.startRendering();const d=b.getChannelData(0);let pk=0,ss=0;for(const x of d){pk=Math.max(pk,Math.abs(x));ss+=x*x}
   const u=new Uint8Array(d.buffer.slice(0));let bin='';for(let i=0;i<u.length;i+=8192)bin+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return {pk,rms:Math.sqrt(ss/d.length),b64:btoa(bin)}},[body,secs]);
  const f=new Float32Array(Buffer.from(r.b64,'base64').buffer.slice(0));fs.writeFileSync(OUT+'/'+label+'.wav',wav(f,44100));res[label]={peak:+r.pk.toFixed(3),rms:+r.rms.toFixed(3),dBpk:+(20*Math.log10(r.pk||1e-9)).toFixed(1)}};
 for(const k of names){const secs=k==='drum'?7:k==='winner'?7:k==='womp'?4.2:4;await render('sfx-'+k,'()=>SFX._P.'+k+(k==='drum'?'(6)':k==='climb'?'(5)':k==='place'?'(1)':'()'),secs)}
 for(const s of ['jingle','deck','wewish']){await render('music-'+s,'()=>{const L=SFX.lib;const sg=MUSIC.SONGS.'+s+';let T=0.05;for(let i=0;i<sg.bars.length;i++)T+=MUSIC.bar(T,sg,i,0)}',28)}
 console.log(JSON.stringify(res));fs.writeFileSync(OUT+'/stats.json',JSON.stringify(res,null,1));await br.close();srv.kill()})();
