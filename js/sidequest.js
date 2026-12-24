/* =========================================================================
   sidequest.js — people you can talk to. Right now that's Mr. Tornado, who
   lives in the second house from the corner of the cul-de-sac and needs his
   dog walked. In career mode it pays, once a week (amounts are in career.js).

   The walk: the dog follows on a leash. Stop at each sniffing spot, then bring
   him home. Pull too hard and he loses a heart; each heart left is a $1 tip.
   ========================================================================= */
'use strict';
const QUEST={};
(function(){
const NAME='Mr. Tornado', DOG='Twister', LEASH=6, RUN=7.6, NEAR=3.8, SNIFF=1.8, HEARTS=3;
// where the dog wants to stop: [x, z, what it is]
const STOPS=[[-6.9,-31,'the fire hydrant'],[7.4,-40.3,'the garbage cans'],[-13.6,-80.4,'a tree in the circle'],[7.2,-61.2,'the lamp post']];
const LOOK={gender:'m',skin:'#e8b796',hair:'none',hairColor:'#6b452b',beard:false,top:'#2f5fae',pants:'#ab9068',shoes:'#6e4a30'};
const W={on:false,i:0,hearts:HEARTS,tug:0,sniff:0,cool:0,at:null}; QUEST.walk=W;
const dogP=new V3(), tmp=new V3(), hand=new V3(), neck=new V3();
let rig=null, lvl=null, bubble=null, leash=[], dogYaw=0, talking=false, trot=0, told=false;
const npc=()=>LEVEL&&LEVEL.npc;
QUEST.talking=()=>talking;

/* ---------------- Mr. Tornado himself ---------------- */
function makeBubble(){ const c=document.createElement('canvas'); c.width=c.height=128; const x=c.getContext('2d'); x.fillStyle='#ffd23f'; x.beginPath(); x.arc(64,56,46,0,TAU); x.fill(); x.beginPath(); x.moveTo(46,92); x.lineTo(64,124); x.lineTo(82,92); x.fill(); x.fillStyle='#1a1026'; x.font='80px Bungee, Impact, sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('!',64,62); const t=new THREE.CanvasTexture(c); t.encoding=THREE.sRGBEncoding; const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,fog:false,depthTest:false})); s.scale.set(0.75,0.75,1); return s; }
function setup(){
  const N=npc(); if(!N||lvl===N) return; lvl=N; const y=H(N.x+0.6*Math.sin(N.r),N.z+0.6*Math.cos(N.r));
  N.y=y; bubble=makeBubble(); bubble.position.set(N.x,y+2.35,N.z); N.group.add(bubble);
  const m=mat('#d8262c',{roughness:0.7}); for(let i=0;i<12;i++){ const q=new THREE.Mesh(new THREE.CylinderGeometry(0.014,0.014,1,5),m); q.castShadow=true; q.visible=false; N.group.add(q); leash.push(q); }
  home();
  CHAR.extra('m').then(async r=>{ await r.setLook(LOOK); r.group.position.set(N.x,y-r.L.sole,N.z); r.group.rotation.y=N.r; N.group.add(r.group); const c=r.clips.Idle_Loop; if(c) r.mixer.clipAction(c).play(); rig=r; QUEST.rig=r; }).catch(e=>console.error(e));
}
function home(){ const N=lvl, f=N.r, s=N.r+Math.PI/2; dogP.set(N.x+Math.sin(f)*0.35+Math.sin(s)*0.8,0,N.z+Math.cos(f)*0.35+Math.cos(s)*0.8); dogYaw=N.r; }

/* ---------------- talking ---------------- */
const canTalk=()=>{ const N=npc(), S=GAME.S; return !!N&&!!rig&&GAME.playing()&&!W.on&&S.state==='ground'&&!S.manual&&Math.hypot(S.pos.x-N.x,S.pos.z-N.z)<NEAR; };
function say(lines,buttons){
  talking=true; GAME.hold(true); $('talkN').textContent=NAME; const b=$('talkB'); b.innerHTML=''; for(const l of [].concat(lines)){ const p=document.createElement('p'); p.textContent=l; b.append(p); }
  const r=$('talkR'); r.innerHTML=''; buttons.forEach(([t,f],i)=>{ const q=document.createElement('button'); q.type='button'; q.className='cta'+(i?' alt':''); if(!i) q.dataset.first=''; q.textContent=t; q.onclick=()=>{ close(); if(f) f(); }; r.append(q); });
  $('talk').hidden=false; r.firstChild.focus({preventScroll:true});
}
function close(){ if(!talking) return; talking=false; $('talk').hidden=true; GAME.hold(false); }
QUEST.close=close;
const dollars=n=>'$'+n;
function talk(){
  const c=CAREER.dog(), M=CAREER.MONEY.dog;                       // 'pay' | 'done' | 'later' | 'fun'
  if(GAME.lessonOn()||c==='later') return say('Hey, neighbour! Finish learning your tricks first. Then come back and see me. I might have a job for you.',[['Okay']]);
  if(c==='done') return say(DOG+' is all worn out. Come back next week and you can walk him again.',[['See you']]);
  const how='Keep the leash loose, and stop when he wants to sniff something.';
  if(c==='pay') return say(['Hey, neighbour! I’m Mr. Tornado, and this is '+DOG+'. He’s fast. My knees are not.','Could you take him around the street? I’ll pay you '+dollars(M.base)+', plus a tip of up to '+dollars(M.heart*HEARTS)+' if he comes home happy. '+how],[['Sure, I’ll walk him',begin],['Not right now']]);
  say(['Hey, neighbour! I’m Mr. Tornado, and this is '+DOG+'. He’s fast. My knees are not.','Want to take him around the street? '+how],[['Sure, I’ll walk him',begin],['Not right now']]);
}

/* ---------------- the walk ---------------- */
function begin(){ Object.assign(W,{on:true,i:0,hearts:HEARTS,tug:0,sniff:0,cool:0}); CAREER.met(); document.body.classList.add('quest'); $('quest').hidden=false; aim(); hud(); GAME.toast('Follow the arrow'); }
function stop(){ W.on=false; W.at=null; document.body.classList.remove('quest'); $('quest').hidden=true; for(const q of leash) q.visible=false; if(lvl) home(); }
function aim(){ const N=lvl, s=STOPS[W.i]; W.at=s?[s[0],1.9,s[1]]:[N.x,2.9,N.z]; }
function hud(){ const s=STOPS[W.i], h=$('questH'); $('questN').textContent='Walk '+DOG; h.textContent=''; for(let i=0;i<HEARTS;i++){ const e=document.createElement('i'); e.className=i<W.hearts?'on':''; e.textContent='♥'; h.append(e); } h.setAttribute('aria-label',W.hearts+' of '+HEARTS+' hearts');
  $('questT').textContent=W.sniff>0?'Good spot. Wait for him…':s?'Take '+DOG+' to '+s[2]+'. '+W.i+' of '+STOPS.length+' stops done.':'All done! Take '+DOG+' home to Mr. Tornado.'; }
function lose(why){ if(W.cool>0) return; W.cool=2.2; if(W.hearts>0) W.hearts--; GAME.toast(why); GAME.blip('clank'); hud(); }
function finish(){ const h=W.hearts, c=CAREER.dog(), pay=c==='pay'?CAREER.payDog(h):0; stop(); GAME.blip('chime');
  const mood=h===HEARTS?'He had a great time!':h>0?'He had a pretty good time.':'He looks a little grumpy, but he’s home.';
  say(pay?[mood+' Thanks for the help.','Here’s '+dollars(CAREER.MONEY.dog.base)+(h?', plus a '+dollars(CAREER.MONEY.dog.heart*h)+' tip':'')+'. Come back next week!']:[mood+' Thanks for the help.'],[[pay?'Take the '+dollars(pay):'Bye, '+DOG]]); }
function tick(dt){
  const S=GAME.S; if(!W.on||!lvl) return; if(W.cool>0) W.cool-=dt;
  if(S.state==='bail'&&!W.fell){ W.fell=true; lose('You scared '+DOG); } else if(S.state!=='bail') W.fell=false;
  const s=STOPS[W.i], dx=S.pos.x-dogP.x, dz=S.pos.z-dogP.z, d=Math.hypot(dx,dz);
  // he heads for the next smell when it's close and the leash allows it, otherwise he trots beside you
  let tx, tz, go=false; if(s){ const q=Math.hypot(s[0]-dogP.x,s[1]-dogP.z), p=Math.hypot(s[0]-S.pos.x,s[1]-S.pos.z); go=q<8&&p<LEASH+1.2; if(go&&q<1&&d<LEASH+0.5){ if(!W.sniff) W.sniff=SNIFF; } else if(W.sniff&&(q>1.4||p>LEASH+1.5)) { W.sniff=0; hud(); } }
  if(W.sniff>0){ const was=W.sniff; W.sniff-=dt; if(was===SNIFF) hud(); if(W.sniff<=0){ W.sniff=0; W.i++; W.tug=0; GAME.blip('chime'); GAME.flash('Good dog','landed'); aim(); hud(); } }
  if(go){ tx=s[0]+0.45*Math.sign(S.pos.x-s[0]||1); tz=s[1]; } else { const a=S.yaw; tx=S.pos.x-Math.sin(a)*0.5+Math.cos(a)*1.15; tz=S.pos.z-Math.cos(a)*0.5-Math.sin(a)*1.15; }
  const ex=tx-dogP.x, ez=tz-dogP.z, l=Math.hypot(ex,ez); trot=0;
  if(l>0.3&&!(W.sniff>0)){ const m=Math.min(l,RUN*Math.min(1,0.35+l/3)*dt), nx=ex/l*m, nz=ez/l*m; move(nx,nz); trot=m/dt; dogYaw=lerpAngle(dogYaw,Math.atan2(ex,ez),1-Math.exp(-9*dt)); } else if(W.sniff>0) dogYaw=lerpAngle(dogYaw,Math.atan2(s[0]-dogP.x,s[1]-dogP.z),1-Math.exp(-6*dt));
  // a tight leash slows you down and drags him along
  const ux=S.pos.x-dogP.x, uz=S.pos.z-dogP.z, u=Math.hypot(ux,uz);
  if(u>LEASH){ const o=(S.vel.x*ux+S.vel.z*uz)/u; if(o>0&&S.state==='ground'){ const k=1-Math.exp(-3.2*dt); S.vel.x-=ux/u*o*k*0.6; S.vel.z-=uz/u*o*k*0.6; } W.tug+=dt; if(u>LEASH+0.4) move(ux/u*(u-LEASH-0.4),uz/u*(u-LEASH-0.4)); if(W.tug>0.9){ W.tug=0; lose('Easy! Don’t pull '+DOG); } }
  else W.tug=Math.max(0,W.tug-dt*1.5);
  if(u>LEASH+5){ dogP.x=S.pos.x-Math.sin(S.yaw)*1.5; dogP.z=S.pos.z-Math.cos(S.yaw)*1.5; }                 // never left behind
  if(!s&&Math.hypot(S.pos.x-lvl.x,S.pos.z-lvl.z)<NEAR&&S.state==='ground') finish();
}
function move(x,z){ const ok=(a,c)=>{ const h=H(a,c), h0=H(dogP.x,dogP.z); return h<1&&Math.abs(h-h0)<0.6; }; if(ok(dogP.x+x,dogP.z+z)){ dogP.x+=x; dogP.z+=z; } else if(ok(dogP.x+x,dogP.z)) dogP.x+=x; else if(ok(dogP.x,dogP.z+z)) dogP.z+=z; }

/* ---------------- every frame ---------------- */
let clock=0;
function frame(dt){
  setup(); const N=npc(); if(!N||lvl!==N) return; clock+=dt;
  if(rig){ rig.mixer.update(dt); const P0=GAME.S.pos, near=Math.hypot(P0.x-N.x,P0.z-N.z)<7; rig.group.rotation.y=lerpAngle(rig.group.rotation.y,near?Math.atan2(P0.x-N.x,P0.z-N.z):N.r,1-Math.exp(-4*dt)); }
  const c=CAREER.dog(), D=N.dog, y=H(dogP.x,dogP.z), t=clock;
  bubble.visible=!W.on&&c!=='done'&&!!rig; { const k=clamp(camera.position.distanceTo(bubble.position)*0.055,0.75,3); bubble.scale.set(k,k,1); bubble.position.y=N.y+2+k*0.5+Math.sin(t*3)*0.06; }   // stays readable from far away, even behind a tree
  if(bubble.visible&&!told&&c!=='later'&&GAME.playing()&&!GAME.lessonOn()){ told=true; GAME.toast(NAME+' wants to talk to you. Look for the !'); }
  D.o.position.set(dogP.x,(y<1.2?y:N.y)+(trot>1?Math.abs(Math.sin(t*12))*0.05:0),dogP.z); D.o.rotation.set(W.sniff>0?0.3:0,dogYaw,0);
  D.legs.forEach((l,i)=>{ l.rotation.x=trot>0.6?Math.sin(t*(8+trot*1.2)+(i%3?Math.PI:0))*0.65:0; }); D.tail.rotation.set(0.5,Math.sin(t*(W.on?15:6))*0.55,0);
  if(W.on) drawLeash();
  const on=canTalk(), h=$('talkHint'); if(h.hidden===on){ h.hidden=!on; if(on){ h.innerHTML=''; const k=document.createElement('kbd'); k.textContent=GAME.key('grind'); h.append(k,' Talk'); } }
}
function drawLeash(){
  const b=SK.rig&&SK.rig.bones.hand_r; if(b) b.getWorldPosition(hand); else hand.copy(GAME.S.pos).setY(GAME.S.pos.y+1);
  neck.set(0,0.56,0.22); lvl.dog.o.updateMatrixWorld(); lvl.dog.o.localToWorld(neck); const d=hand.distanceTo(neck), sag=clamp((LEASH-d)*0.16,0,0.75), n=leash.length, at=(k,o)=>{ const q=k/n; o.lerpVectors(hand,neck,q); o.y=Math.max(o.y-Math.sin(Math.PI*q)*sag,Math.min(hand.y,neck.y)*0.25+GAME.S.pos.y*0.75); return o; };
  const a=new V3(), e=new V3(); leash.forEach((q,k)=>{ at(k,a); at(k+1,e); q.visible=true; const l=a.distanceTo(e)||0.001; q.position.copy(a).add(e).multiplyScalar(0.5); q.scale.set(1,l,1); q.quaternion.setFromUnitVectors(UP,tmp.copy(e).sub(a).divideScalar(l)); });
}

/* ---------------- joining in with game.js and career.js ---------------- */
const chain=(k,f)=>{ const p=HOOK[k]; HOOK[k]=p?(...a)=>{ const r=p(...a), s=f(...a); return r||s; }:f; };
chain('tick',tick); chain('frame',frame); chain('start',()=>{ close(); if(W.on) stop(); $('talkHint').hidden=true; told=false; });
{ const p=HOOK.grind; HOOK.grind=()=>{ if(p&&p()) return true; if(canTalk()){ talk(); return true; } return false; }; }
{ const p=HOOK.arrow; HOOK.arrow=()=>W.on?W.at:p?p():null; }
HOOK.talking=()=>talking;
})();
