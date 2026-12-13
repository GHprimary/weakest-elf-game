/* Big centered answer countdown (TV + phones). Driven by server stageEnds (+clock skew), updated every animation frame. */
function bcd(v,cls,tick){const rem=Math.max(0,left(v.stageEnds));return `<div class="bcd ${cls||''} ${rem<=2?'low':''}" data-end="${v.stageEnds}" data-secs="${v.stageSecs}" data-n=""${tick?' data-tick="1"':''}>`+
 `<svg viewBox="0 0 100 100" aria-hidden="true"><circle class=trk cx="50" cy="50" r="42" pathLength="100"/><circle class=prg cx="50" cy="50" r="42" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${(100*(1-Math.min(1,rem/v.stageSecs))).toFixed(2)}"/></svg>`+
 `<b>${Math.ceil(rem)}</b><small>SEC</small></div>`}
(()=>{const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;let lastTick=null,lastKey='';
 function frame(){const els=document.querySelectorAll('.bcd');const paused=typeof V!=='undefined'&&V&&V.paused;
  if(els.length&&!paused){for(const e of els){const secs=+e.dataset.secs||8;const rem=Math.max(0,(+e.dataset.end+SKEW-Date.now())/1000);
    const frac=Math.min(1,rem/secs);e.querySelector('.prg').setAttribute('stroke-dashoffset',(100*(1-frac)).toFixed(2));
    const n=Math.ceil(rem);if(e.dataset.n!==String(n)){e.dataset.n=n;e.querySelector('b').textContent=n;if(!reduce){e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop')}}
    e.classList.toggle('low',rem<=2&&rem>0);
    if(e.dataset.tick&&n!==+e.dataset.ticked){e.dataset.ticked=n;if(n<=3&&n>=1&&e.dataset.tickseen){try{SFX.play('tick')}catch{}}e.dataset.tickseen=1}}}
  requestAnimationFrame(frame)}
 requestAnimationFrame(frame)})();
