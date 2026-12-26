/* =========================================================================
   contest.js — the Delaney Skate Jam: one 2-minute run, judged against seven
   local skaters. career.js handles the entry fee, the prizes and the results.
   Everything you might want to tune is in RULES and RIVALS.
   ========================================================================= */
'use strict';
const CONTEST={on:false};
(function(){
const RULES={bail:1500, idle:500, idleAfter:5};            // points off for a bail, and for standing still this many seconds
// everybody else has already skated; scores move up or down a little each time you enter
const RIVALS=[['Tess R.',35000],['Kenji T.',18000],['Moose',9000],['Jaz P.',7000],['Dev S.',5200],['Freckles',3800],['Ollie Oats',2200]];
CONTEST.RULES=RULES;
let field=[], done=null, still=0, off=0, sig='';
const name=()=>GAME.skaterName()||'You';

CONTEST.start=function(tries,cb){
  const r=rng(tries*97+11); field=RIVALS.map(([n,s])=>({n,s:Math.round(s*(0.94+r()*0.12)/10)*10}));
  done=cb; still=-3; off=0; sig='';
  GAME.loadLevel('delaney'); GAME.startGame('run'); CONTEST.on=true; LEVEL.door.set(true,true); LEVEL.expo(true); GAME.noItems();
  document.body.classList.add('contest'); $('tour').hidden=false; $('modeLbl').textContent='Delaney Skate Jam'; draw();
};
/* the whole field with you in it, best first */
function board(score){ return [...field,{n:name(),s:score,you:true}].sort((a,b)=>b.s-a.s||(a.you?1:-1)); }
function draw(){
  const s=GAME.score; if(sig===String(s)) return; sig=String(s);
  const b=board(s), me=b.findIndex(x=>x.you), ol=$('tourL'); ol.innerHTML='';
  b.forEach((x,i)=>{ const li=document.createElement('li'); li.className=(x.you?'you':'')+(i<3?' top':''); const n=document.createElement('span'), v=document.createElement('b'); n.textContent=(i+1)+'  '+x.n; v.textContent=GAME.fmt(x.s); li.append(n,v); ol.append(li); });
  $('tourN').textContent=me===0?'You’re in the lead!':GAME.fmt(b[me-1].s-s+10)+' more to pass '+b[me-1].n;
}
function take(n,why){ off+=Math.min(n,GAME.score); GAME.addScore(-n); GAME.toast(why+': −'+GAME.fmt(n)); }

const chain=(k,f)=>{ const p=HOOK[k]; HOOK[k]=p?(...a)=>{ const r=p(...a), s=f(...a); return r||s; }:f; };
chain('start',()=>{ if(!CONTEST.on) return; CONTEST.on=false; document.body.classList.remove('contest'); $('tour').hidden=true; LEVELS.delaney.expo(false); });
chain('noGoals',()=>CONTEST.on);
chain('bail',()=>{ if(CONTEST.on) take(RULES.bail,'Bail'); });
chain('tick',dt=>{ if(!CONTEST.on) return; const S=GAME.S; if(S.state==='ground'&&S.vel.length()<0.7) still+=dt; else still=Math.min(still,0); if(still>RULES.idleAfter){ still=0; take(RULES.idle,'Keep moving'); } draw(); });
chain('over',score=>{ if(!CONTEST.on) return false; const b=board(score), cb=done; cb({score,off,board:b,place:b.findIndex(x=>x.you)+1}); return true; });
})();
