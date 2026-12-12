const WebSocket=require('ws'),AVA=require('../public/avatar.js');const {chromium}=require('playwright-core');
const U=process.argv[2],W=U.replace(/^http/,'ws');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 for(const p of ['/host','/join','/health','/music.js','/sfx.js']){const r=await fetch(U+p);const t=await r.text();console.log(p,r.status,t.length,p==='/health'?t:'')}
 // real browser TV via public URL
 const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});const pg=await br.newPage({viewport:{width:1920,height:1080}});pg.on('pageerror',e=>console.log('PAGEERR',e.message));
 await pg.goto(U+'/host');await sleep(2500);const info=await pg.evaluate(()=>({code:V&&V.code,join:JOIN,qset:V&&V.qset,badge:!!document.querySelector('.testpack')}));console.log('TV page',JSON.stringify(info));
 // bot phones through the tunnel (websocket)
 const bots=[];let seen=0;for(let i=0;i<4;i++){const ws=new WebSocket(W);const b={ws,i};bots.push(b);ws.on('open',()=>ws.send(JSON.stringify({t:'join',code:info.code,name:'PubBot'+i,outfit:AVA.random()})));ws.on('message',d=>{const m=JSON.parse(d);if(m.t==='joined')b.joined=1;if(m.t==='view'){b.v=m.v;b.views=(b.views||0)+1}})}
 await sleep(3000);console.log('bots joined via public wss:',bots.filter(b=>b.joined).length,'/4; views each:',bots.map(b=>b.views).join(','));
 const n=await pg.evaluate(()=>V.players.length);console.log('TV sees players:',n);
 await pg.mouse.click(960,540);await pg.evaluate(()=>go('host:settings',{cfg:{roundSecs:[10,10,10,10],bankSecs:2,qSecs:2}}));await pg.evaluate(()=>startParty());await sleep(2500);
 await pg.evaluate(()=>go('host:next'));await sleep(500);await pg.evaluate(()=>go('host:next'));await sleep(2500);
 const st=await pg.evaluate(()=>({phase:V.phase,q:V.q&&V.q.q,qset:V.qset}));console.log('TV state',JSON.stringify(st));
 const bv=bots.map(b=>b.v&&b.v.screen).join(',');console.log('phone screens',bv);
 await pg.screenshot({path:'/workspace/chain-game/logs/public-test.png'});
 // polling fallback sanity: plain HTTP GETs through tunnel are enough here (app uses websockets only)
 const sil=require('../questions-silly.json');console.log('question is from silly pack:',sil.some(s=>s.q===st.q));
 for(const b of bots)b.ws.close();await br.close();process.exit(0)})();
