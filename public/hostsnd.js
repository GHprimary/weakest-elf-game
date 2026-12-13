// TV sound cues: watches the host view and plays a sound for every big event (see sfx.js for the sounds).
let PV=null;
function hostSounds(v){const p=PV;PV=v;if(!p||(typeof MUTED!=='undefined'&&MUTED))return;
 const S=(k,a,d)=>d?setTimeout(()=>SFX.play(k,a),d):SFX.play(k,a),ph=v.phase,N=(k,o)=>NARR.say(k,o);
 if(v.paused!==p.paused){MUSIC.pause(v.paused);S(v.paused?'pause':'resume')}
 if(ph!==p.phase){
  if(ph==='rules')S('rules');
  else if(ph==='roundIntro'){S(v.round===3?'finalStart':'roundStart');(v.introKeys||[]).forEach((k,i)=>N(k,{interrupt:i===0,delay:i===0?(v.introLead||1.2)*1000:350}))}  // the server waits for these lines before the round starts
  else if(ph==='play'){S('roundGo');S('turn',0,900)}
  else if(ph==='timeup'){S('timeup');N('timeUp',{interrupt:true,delay:450})}
  else if(ph==='vote'){S('voteOpen');N('voteOpen',{interrupt:true,delay:1000})}
  else if(ph==='voteReveal'){S('voteClose');N('votesIn',{interrupt:true,delay:700})}
  else if(ph==='naughty'){const dl=500;N('weakest',{interrupt:true,delay:dl});setTimeout(()=>{if(PV&&PV.phase==='naughty')SFX.play('womp')},dl+NARR.dur('weakest')*1000+450)}  // "You are the Weakest Elf… goodbye!" first, THEN the womp womp
  else if(ph==='final'){S('finalIntro');N('finalIntro',{interrupt:true,delay:700})}}
 else if(ph==='lobby'){if(v.players.some(x=>!p.players.some(y=>y.id===x.id)))S('drop')}  // a new elf drops in from the sky (see lobbyDrops in hostui.js)
 else if(ph==='play'){
  if(v.cur&&(!p.cur||p.cur.id!==v.cur.id||(p.stage==='reveal'&&v.stage!=='reveal')))S('turn');
  if(!p.banked&&v.banked)S('bank');
  if(p.stage!=='reveal'&&v.stage==='reveal'&&v.result){if(v.result.ok){S('correct');S(v.rung>=9?'top':'climb',v.rung,550)}else S('wrong')}
  if(!p.clockOut&&v.clockOut){S('lastCall');N('lastCall',{delay:1300})}}
 else if(ph==='vote'){if(v.voted.length>p.voted.length)S('pop',v.voted.length)}
 else if(ph==='voteReveal'){if(v.shown.length>p.shown.length)S('pop',v.shown.length)}
 if(ph==='final'){const n=v.standings.length,sh=v.standings.filter(s=>s.shown).length,wasFinal=p.phase==='final',psh=wasFinal?p.standings.filter(s=>s.shown).length:-1;
  if(sh!==psh){
   let delay=0;
   if(wasFinal&&sh>psh){const idx=n-sh;   // index (0 = winner) of the elf just revealed
    if(v.done){SFX.stop('drum');MUSIC.hushFor(.3);S('winner');MUSIC.cue('celebrate');N('winnerTa',{interrupt:true,delay:3300})}
    else if(idx<=2){S('place',idx);delay=1300}
    else S('pop',sh)}
   else if(!wasFinal)delay=1100;
   const u=n-sh;
   if(!v.done&&u>=1&&u<=3&&v.stageEnds){const dur=Math.max(1,(v.stageEnds-v.now)/1000-delay/1000);
    setTimeout(()=>{if(PV&&PV.phase==='final'&&!PV.done){SFX.play('drum',dur);if(u===1){MUSIC.hushFor(dur+.1);N('winnerLead',{interrupt:true,delay:500})}}},delay)}}}
}
