// TV sound cues: watches the host view and plays a sound for every big event (see sfx.js for the sounds).
let PV=null;
function hostSounds(v){const p=PV;PV=v;if(!p||(typeof MUTED!=='undefined'&&MUTED))return;
 const S=(k,a,d)=>d?setTimeout(()=>SFX.play(k,a),d):SFX.play(k,a),ph=v.phase;
 if(v.paused!==p.paused){MUSIC.pause(v.paused);S(v.paused?'pause':'resume')}
 if(ph!==p.phase){
  if(ph==='rules')S('rules');
  else if(ph==='roundIntro')S(v.round===3?'finalStart':'roundStart');
  else if(ph==='play'){S('roundGo');S('turn',0,900)}
  else if(ph==='timeup')S('timeup');
  else if(ph==='vote')S('voteOpen');
  else if(ph==='voteReveal')S('voteClose');
  else if(ph==='naughty')S('womp');
  else if(ph==='final')S('finalIntro')}
 else if(ph==='lobby'){if(v.players.length>p.players.length)S('join')}
 else if(ph==='play'){
  if(v.cur&&(!p.cur||p.cur.id!==v.cur.id||(p.stage==='reveal'&&v.stage!=='reveal')))S('turn');
  if(!p.banked&&v.banked)S('bank');
  if(p.stage!=='reveal'&&v.stage==='reveal'&&v.result){if(v.result.ok){S('correct');S(v.rung>=9?'top':'climb',v.rung,550)}else S('wrong')}
  if(!p.clockOut&&v.clockOut)S('lastCall')}
 else if(ph==='vote'){if(v.voted.length>p.voted.length)S('pop',v.voted.length)}
 else if(ph==='voteReveal'){if(v.shown.length>p.shown.length)S('pop',v.shown.length)}
 if(ph==='final'){const n=v.standings.length,sh=v.standings.filter(s=>s.shown).length,wasFinal=p.phase==='final',psh=wasFinal?p.standings.filter(s=>s.shown).length:-1;
  if(sh!==psh){
   let delay=0;
   if(wasFinal&&sh>psh){const idx=n-sh;   // index (0 = winner) of the elf just revealed
    if(v.done){SFX.stop('drum');MUSIC.hushFor(.3);S('winner');MUSIC.cue('celebrate')}
    else if(idx<=2){S('place',idx);delay=1300}
    else S('pop',sh)}
   else if(!wasFinal)delay=1100;
   const u=n-sh;
   if(!v.done&&u>=1&&u<=3&&v.stageEnds){const dur=Math.max(1,(v.stageEnds-v.now)/1000-delay/1000);
    setTimeout(()=>{if(PV&&PV.phase==='final'&&!PV.done){SFX.play('drum',dur);if(u===1)MUSIC.hushFor(dur+.1)}},delay)}}}
}
