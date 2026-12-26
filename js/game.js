/* =========================================================================
   game.js — game state, physics, tricks & scoring, animation, camera, audio,
   HUD, menus, input, level loading and the main loop.
   ========================================================================= */
(function(){
'use strict';
if(typeof THREE==='undefined') return;

/* ---------------- trick tables ---------------- */
const FLIPS={
  n:{name:'Kickflip',base:100,dur:0.42,rot:q=>[0,0,TAU*q]},
  r:{name:'Heelflip',base:100,dur:0.42,rot:q=>[0,0,-TAU*q]},
  d:{name:'Pop Shove-It',base:100,dur:0.38,rot:q=>[0,Math.PI*q,0]},
  u:{name:'Impossible',base:200,dur:0.48,rot:q=>[TAU*q,0,0]},
  l:{name:'Varial Kickflip',base:250,dur:0.48,rot:q=>[0,Math.PI*q,TAU*q]},
  ul:{name:'360 Flip',base:350,dur:0.56,rot:q=>[0,TAU*q,TAU*q]},
  ur:{name:'Hardflip',base:300,dur:0.5,rot:q=>[Math.PI*q,0,TAU*q]},
  dl:{name:'Double Kickflip',base:300,dur:0.6,rot:q=>[0,0,2*TAU*q]},
  dr:{name:'Double Heelflip',base:300,dur:0.6,rot:q=>[0,0,-2*TAU*q]},
};
const GRABS={
  n:{name:'Method',base:250,arm:'f',pt:[-0.1,0,0.05],rot:[0,0,-0.6]},
  r:{name:'Indy',base:200,arm:'b',pt:[0.1,0,-0.05],rot:[0,0,0.35]},
  l:{name:'Melon',base:200,arm:'f',pt:[-0.1,0,-0.05],rot:[0,0,-0.35]},
  u:{name:'Nosegrab',base:200,arm:'f',pt:[0,0,0.36],rot:[-0.45,0,0]},
  d:{name:'Tailgrab',base:200,arm:'b',pt:[0,0,-0.36],rot:[0.45,0,0]},
  ul:{name:'Japan Air',base:300,arm:'f',pt:[0.1,0,0.12],rot:[-0.3,0,0.6]},
  ur:{name:'Stalefish',base:300,arm:'b',pt:[-0.1,0,-0.1],rot:[0,0,-0.5]},
  dl:{name:'Crossbone',base:300,arm:'f',pt:[0.1,0,0.2],rot:[-0.55,0,0.2]},
  dr:{name:'Rocket Air',base:350,arm:'both',pt:[0,0,0.34],rot:[-0.95,0,0]},
};

/* ---------------- goals (built from the current level's numbers) ---------------- */
function goalList(L=LEVEL){
  const g=L.goals;
  return [
    ...(g.door?[{id:'door', label:g.door}]:[]),
    {id:'hs', label:'Score '+fmt(g.hs)},
    ...(g.pro?[{id:'pro', label:'Score '+fmt(g.pro)}]:[]),
    {id:'skate', label:'Collect S‑K‑A‑T‑E'},
    {id:'combo', label:'Land a '+fmt(g.combo)+' combo'},
    {id:'rail', label:g.rail.label},
    ...(g.air||[]).map(a=>({id:a.id, label:a.label})),
    ...(L.tape?[{id:'tape', label:'Find the hidden tape'}]:[]),
  ];
}

/* ---------------- game state ---------------- */
const S={pos:new V3(),vel:new V3(),yaw:0,state:'ground',upVis:new V3(0,1,0),manual:false,bal:0,balV:0,manT:0,charging:false,charge:0,flip:null,grab:null,spin:0,airT:0,rail:null,gt:0,gu:0,gpose:'fifty',grindT:0,grindEntry:null,manualEntry:null,bailT:0,landT:0,lPress:-9,vert:false,push:0,pushing:false,square:false};
let combo={tricks:[],counts:{}};
let mode='menu', paused=false, score=0, best=0, bestCombo=0, timeLeft=120, timeUp=false, now=0, shake=0;
const goalsDone={};
const held={up:false,down:false,left:false,right:false,ollie:false,flip:false,grab:false,grind:false};
const playing=()=>(mode==='run'||mode==='free')&&!paused;
const inputTurn=()=>PAD.active&&PAD.turn?PAD.turn:(held.left?1:0)-(held.right?1:0);
const inputPitch=()=>PAD.active&&PAD.balance?PAD.balance:(held.up?1:0)-(held.down?1:0);
let skater=null;         // the created skater's look
function dirKey(){ const u=held.up,d=held.down,l=held.left,r=held.right; if(u&&l)return'ul'; if(u&&r)return'ur'; if(d&&l)return'dl'; if(d&&r)return'dr'; if(u)return'u'; if(d)return'd'; if(l)return'l'; if(r)return'r'; return'n'; }

/* per-level best scores (Dusk Yard keeps its original storage key) */
const bestKey=L=>L.bestKey||('proskater.best.'+L.id);
function loadBest(L){ try{ return +localStorage.getItem(bestKey(L))||0; }catch(e){ return 0; } }
function saveBest(L,v){ try{ localStorage.setItem(bestKey(L),String(v)); }catch(e){} }

const n=new V3(), n2=new V3(), f=new V3(), side=new V3(), tA=new V3(), tB=new V3(), tC=new V3();
function fwdFromYaw(yaw,nrm,out){ out.set(Math.sin(yaw),0,Math.cos(yaw)); out.addScaledVector(nrm,-out.dot(nrm)); if(out.lengthSq()<1e-6) out.set(Math.sin(yaw),0,Math.cos(yaw)); return out.normalize(); }

/* ---------------- level loading ---------------- */
const built={};          // id -> {group, sky, update, letters}
let cur=null;            // built entry for LEVEL
let letterObjs=[];
function buildLetters(L,group){
  const out=[];
  for(const p of L.letters){
    const g=new THREE.Group(); g.position.set(...p.p);
    const m=new THREE.Mesh(new THREE.PlaneGeometry(1.3,1.3),new THREE.MeshBasicMaterial({map:makeLetter(p.ch),transparent:true,side:THREE.DoubleSide,depthWrite:false,fog:false}));
    g.add(m);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(0.85,0.04,8,40),new THREE.MeshBasicMaterial({color:col('#ffd23f'),transparent:true,opacity:0.7,fog:false}));
    g.add(ring); group.add(g); out.push({g,ring,m,base:p.p[1],got:false,ch:p.ch});
  }
  return out;
}
/* The hidden tape: a camcorder floating somewhere you have to look for. */
function buildTape(L,group){
  if(!L.tape) return null; const g=new THREE.Group(), cam=makeCamcorder(); g.position.set(...L.tape.p); g.add(cam); cam.rotation.x=0.12;
  const ring=new THREE.Mesh(new THREE.TorusGeometry(0.85,0.03,8,40),new THREE.MeshBasicMaterial({color:col('#7fd0ff'),transparent:true,opacity:0.7,fog:false})); g.add(ring); group.add(g); return {g,cam,ring,y:L.tape.p[1]};
}
function takeTape(){ const T=cur.tape; T.g.visible=false; goalDone('tape'); const v=$('vcr'); v.hidden=false; v.classList.remove('go'); void v.offsetWidth; v.classList.add('go'); clearTimeout(takeTape.t); takeTape.t=setTimeout(()=>{ v.hidden=true; },3600); }
function loadLevel(id){
  const L=LEVELS[id]||LEVELS[LEVEL_ORDER[0]];
  if(cur) scene.remove(cur.group);
  LEVEL=L;
  if(!built[L.id]){
    const group=new THREE.Group();
    const res=L.build(group)||{};
    built[L.id]={group, sky:res.sky||null, update:res.update||null, letters:buildLetters(L,group), tape:buildTape(L,group)};
  }
  cur=built[L.id]; scene.add(cur.group);
  letterObjs=cur.letters;
  const e=L.env;
  scene.fog=new THREE.Fog(col(e.fog[0]),e.fog[1],e.fog[2]);
  scene.background=e.background?col(e.background):null;
  renderer.toneMappingExposure=e.exposure||1.08;
  best=loadBest(L);
  if(!L.hidden) try{ localStorage.setItem('proskater.level',L.id); }catch(e){}
  resetSkater(); renderGoals();
}

/* ---------------- combo & scoring ---------------- */
let hudComboDirty=true;
function addTrick(name,base){ const c=combo.counts[name]||0; combo.counts[name]=c+1; const m=Math.max(0.25,1-0.3*c); const e={name,pts:base*m,m}; combo.tricks.push(e); hudComboDirty=true; return e; }
function comboTotal(){ let s=0; for(const t of combo.tricks) s+=t.pts; return s; }
function bank(){
  if(!combo.tricks.length) return;
  const tot=Math.round(comboTotal())*combo.tricks.length; score+=tot; bestCombo=Math.max(bestCombo,tot);
  const word=tot>=10000?'Insane':tot>=4000?'Sick':tot>=1200?'Nice':'Landed';
  flash(`${word} +${fmt(tot)}`, tot>=4000?'big':'landed'); blip('bank',Math.min(1,tot/4000));
  const g=LEVEL.goals;
  if(tot>=g.combo) goalDone('combo');
  if(score>=g.hs) goalDone('hs'); if(g.pro&&score>=g.pro) goalDone('pro');
  if(lessonNeed('combo')&&combo.tricks.length>=lesson().need.combo) lessonDone();
  combo={tricks:[],counts:{}}; hudComboDirty=true;
}
function loseCombo(){ combo={tricks:[],counts:{}}; hudComboDirty=true; }
function spinTrick(){ const deg=Math.abs(S.spin)*180/Math.PI; if(deg>=150){ const r=Math.round(deg/180)*180; addTrick((S.spin*SK.F>0?'BS ':'FS ')+r, r/180*120); } S.spin=0; }
function goalDone(id){
  if(goalsDone[id]||(HOOK.noGoals&&HOOK.noGoals())) return; goalsDone[id]=true;
  const g=goalList().find(g=>g.id===id); toast('Goal complete: '+g.label.replace(/‑/g,'-')); blip('chime'); if(HOOK.goal) HOOK.goal(id); renderGoals();
}

/* ---------------- state transitions ---------------- */
/* Rolling backwards: the board is symmetrical, so the skater simply rides switch.
   The body stays put in the world, looks over the other shoulder, and what was the
   tail becomes the nose. From here on "forward" is always the way you're moving. */
function switchStance(){ S.yaw=wrap(S.yaw+Math.PI); SK.flipStance(); P.brx*=-1; P.brz*=-1; P.leanX*=-1; P.tilt*=-1; }
function climbingQuarter(){
  return LEVEL.rails.some(r=>{ if(!r.coping||!r.inw) return false; const t=(S.pos.x-r.A.x)*r.d.x+(S.pos.z-r.A.z)*r.d.z; if(t<0||t>r.len) return false; const d=-((r.A.x-S.pos.x)*r.inw.x+(r.A.z-S.pos.z)*r.inw.z), out=-(S.vel.x*r.inw.x+S.vel.z*r.inw.z); return d>-0.3&&d<5.5&&out>0.5; });
}
/* Leaving a ramp lip: turn the climb into height instead of flying onto the deck. */
function vertLaunch(nrm){
  const v=S.vel, l=Math.hypot(nrm.x,nrm.z)||1, hx=-nrm.x/l, hz=-nrm.z/l, d=v.x*hx+v.z*hz;
  if(d>0){ v.x-=d*hx; v.z-=d*hz; if(v.y>0) v.y=Math.hypot(v.y,d*0.75); }
  v.x-=hx*0.4; v.z-=hz*0.4;
}
let usedPress=false;     // this press of the grind button already did something else (threw a paper, started a talk)
function enterAir(vert){ S.airAt=now; S.air={flips:[],grab:false,ollie:false,from:[S.pos.x,S.pos.z]}; S.pushing=false; S.square=false; S.state='air'; S.airT=0; S.spin=0; S.vert=vert; S.manual=false; S.rail=null; if(S.charging&&!held.ollie) S.charging=false; }
function doOllie(power){
  if(S.state==='ground'){ normalAt(S.pos.x,S.pos.z,n); S.pos.addScaledVector(n,0.03);
    const steep=n.y<0.93&&S.vel.y>0.5&&climbingQuarter(); // popping while climbing a quarter pipe goes up, not out
    if(steep){ vertLaunch(n); S.vel.y+=power*0.4; } else S.vel.addScaledVector(tA.copy(n).lerp(UP,0.7).normalize(),power);   // mostly up, so kickers keep their forward speed
    enterAir(steep); S.air.ollie=true; blip('pop'); }
  else if(S.state==='grind'){ const r=S.rail; S.vel.copy(r.d).multiplyScalar(S.gu); S.vel.y+=power*0.95; if(r.inw) S.vel.addScaledVector(r.inw,2.6); S.pos.y+=0.06; const sq=S.gpose==='slide'; enterAir(false); S.square=sq; blip('pop'); }
}
function startFlip(){ if(S.flip||S.grab) return; const d=FLIPS[dirKey()]; S.flip={d,t:0}; if(S.air) S.air.flips.push(d.name); addTrick(d.name,d.base); blip('flick'); }
function startGrab(){ if(S.grab||S.flip) return; const d=GRABS[dirKey()]; S.grab={d,t:0,entry:addTrick(d.name,d.base)}; }
function startManual(){ S.manual=true; S.bal=0; S.balV=(Math.random()-0.5)*0.6; S.manT=0; S.manualEntry=addTrick('Manual',50); }
function bail(){
  if(S.state==='grind'&&S.rail){ S.vel.copy(S.rail.d).multiplyScalar(S.gu*0.5); }
  S.state='bail'; S.bailT=0; S.manual=false; S.flip=null; S.grab=null; S.rail=null; S.charging=false;
  S.vel.multiplyScalar(0.6); loseCombo(); flash('Bail','bail'); if(HOOK.bail) HOOK.bail(); blip('bail'); shake=0.45; PAD.rumble(1,0.6,280);
}
function lockRail(r,t){
  spinTrick(); S.flip=null; S.grab=null;
  let u=S.vel.dot(r.d); if(Math.abs(u)<3.5) u=(u>=0?1:-1)*3.5;
  S.state='grind'; S.rail=r; S.gt=t; S.gu=u; S.manual=false; S.charging=false;
  const ry=Math.atan2(r.d.x,r.d.z)+(u<0?Math.PI:0);
  const dy=wrap(S.yaw-ry), align=Math.abs(Math.cos(dy));
  let name;
  if(held.up){name='Nosegrind';S.gpose='nose';}
  else if(held.down){name='5-0 Grind';S.gpose='five';}
  else if(align>0.55){name='50-50 Grind';S.gpose='fifty';}
  else {name='Boardslide';S.gpose='slide';}
  if(r.coping&&S.gpose==='slide') name='Lipslide';
  if(r.ledge&&S.gpose==='fifty') name='Ledge Grind';
  if(S.gpose==='slide') S.yaw=ry+(dy>0?Math.PI/2:-Math.PI/2); else if(Math.cos(dy)>=0) S.yaw=ry; else { S.yaw=ry+Math.PI; switchStance(); }
  S.grindEntry=addTrick(name,100); S.grindRate={fifty:110,slide:150,nose:140,five:130}[S.gpose];
  S.bal=0; S.balV=(Math.random()-0.5)*0.8; S.grindT=0;
  if(LEVEL.goals.rail.ids.includes(r.id)) goalDone('rail');
  blip('clank'); PAD.rumble(0.15,0.5,120);
}
function tryGrind(){
  if(!(held.grind||now-S.lPress<0.35)) return false;
  for(const r of LEVEL.rails){
    tA.subVectors(S.pos,r.A); const t=tA.dot(r.d);
    if(t<(r.prev?0:0.25)||t>r.len-(r.next?0:0.25)) continue;
    tB.copy(r.A).addScaledVector(r.d,t);
    const dh=Math.hypot(S.pos.x-tB.x,S.pos.z-tB.z), dy=S.pos.y-tB.y;
    if(dh<(r.reach||0.8)&&dy>-0.5&&dy<1.1&&(S.state!=='air'||S.vel.y<3)){ lockRail(r,t); return true; }
  }
  return false;
}
function land(hN){
  const p=S.pos,v=S.vel; p.y=hN; normalAt(p.x,p.z,n);
  const vn=v.dot(n); v.addScaledVector(n,-vn);
  const spun=Math.abs(S.spin)*180/Math.PI; spinTrick();
  let bad=!!(S.flip&&S.flip.t<S.flip.d.dur-0.07);
  const hs=Math.hypot(v.x,v.z);
  if(!bad&&hs>2.2){ const vy=Math.atan2(v.x,v.z), d=wrap(S.yaw-vy); if(Math.abs(d)<0.95) S.yaw=vy; else if(Math.abs(d)>Math.PI-0.95){ S.yaw=vy+Math.PI; switchStance(); } else bad=true; }
  S.flip=null; S.grab=null; resetBoardSpin=true;
  if(bad){ bail(); return; }
  S.state='ground'; S.landT=0.22; S.vert=false; blip('land',clamp(-vn/12,0.25,1)); PAD.rumble(clamp(-vn/14,0.1,0.7),0.2,90);
  lessonLand();
  if(S.air&&LEVEL.goals.air){ const a={x:S.air.from[0],z:S.air.from[1],flips:S.air.flips,grab:S.air.grab,spin:spun,time:S.airT}; for(const g of LEVEL.goals.air) if(!goalsDone[g.id]&&g.ok(a)) goalDone(g.id); }
  if(held.grind&&!usedPress&&S.lPress>=S.airAt) startManual(); else bank();     // press grind in the air and hold it to land in a manual
}

/* ---------------- physics steps ---------------- */
function stepGround(dt){
  const p=S.pos,v=S.vel;
  normalAt(p.x,p.z,n);
  v.y-=G*dt; v.addScaledVector(n,-v.dot(n));
  fwdFromYaw(S.yaw,n,f); side.crossVectors(n,f).normalize();
  let vf=v.dot(f), vs=v.dot(side);
  if(vf<-0.6&&Math.abs(vf)>Math.abs(vs)){ switchStance(); fwdFromYaw(S.yaw,n,f); side.crossVectors(n,f).normalize(); vf=v.dot(f); vs=v.dot(side); }
  S.yaw+=inputTurn()*(S.manual?2.2:2.8)*dt;
  fwdFromYaw(S.yaw,n,f); side.crossVectors(n,f).normalize();
  vs*=Math.exp(-14*dt);
  if(!S.manual){
    if(S.pushing){ if(vf<PUSH.top) vf+=(S.push<PUSH.stroke?PUSH.kick:PUSH.glide)*dt; }
    else if(S.charging&&vf>1.5&&vf<PUSH.top) vf+=3*dt;    // tucking keeps building speed
    if(held.down) vf*=Math.exp(-3*dt);
  }
  if(!S.charging) vf*=Math.exp(-0.05*dt);
  if(LEVEL.rough) vf*=Math.exp(-LEVEL.rough(p.x,p.z)*dt);
  v.copy(f).multiplyScalar(vf).addScaledVector(side,vs);
  const ox=p.x,oz=p.z,oy=p.y;
  p.addScaledVector(v,dt);
  const hN=H(p.x,p.z);
  if(hN-p.y>STEP){
    wallNormal(p.x,p.z,tA); p.set(ox,oy,oz); reflect(v,tA,0.3);
    if(Math.hypot(v.x,v.z)>8) shake=Math.max(shake,0.2);
    return;
  }
  normalAt(p.x,p.z,n2);
  const vn=v.dot(n2);
  if(p.y>hN+0.25||(vn>1.2&&p.y>=hN-0.05)){
    const slope=Math.sqrt(Math.max(0,1-n.y*n.y))/n.y;
    const vert=slope>1.5; if(vert) vertLaunch(n);
    enterAir(vert);
  } else {
    p.y=hN; const sp=v.length(); v.addScaledVector(n2,-vn); const l=v.length(); if(l>1e-4) v.multiplyScalar(sp/l);
  }
}
function stepAir(dt){
  const p=S.pos,v=S.vel, ox=p.x,oz=p.z,oy=p.y;
  v.y-=G*dt; p.addScaledVector(v,dt);
  // Indoor levels have a roof: bonk off it instead of flying through.
  const roof=ceilAt(p.x,p.z)-1.6;
  if(p.y>roof){
    if(ceilAt(ox,oz)-1.6>roof+0.5){ if(ceilAt(ox,p.z)-1.6<=roof+0.5) v.z*=-0.25; else v.x*=-0.25; p.x=ox; p.z=oz; }   // hit the wall above a doorway
    else { p.y=roof; if(v.y>0) v.y=-v.y*0.2; }
  }
  const sp=inputTurn()*SPIN*dt; S.yaw+=sp; S.spin+=sp;
  // coming off a boardslide the board is sideways: square it up unless the player is spinning
  if(S.square){ if(sp) S.square=false; else { const d=wrap(S.yaw-Math.atan2(v.x,v.z)), e=Math.abs(d)>Math.PI/2+0.001?wrap(d-Math.PI):d; S.yaw-=clamp(e,-10*dt,10*dt); } }
  if(tryGrind()) return;
  const hN=H(p.x,p.z);
  if(p.y<=hN){
    if(oy>=hN-0.12) land(hN);
    else { wallNormal(p.x,p.z,tA); p.x=ox; p.z=oz; reflect(v,tA,0.25); }
  }
}
function stepGrind(dt){
  let r=S.rail;
  S.gu+=-G*r.d.y*dt; S.gu*=Math.exp(-0.1*dt);
  S.gt+=S.gu*dt;
  const to=S.gt>r.len?r.next:S.gt<0?r.prev:null;
  if(to){ S.gt=S.gt<0?to.len+S.gt:S.gt-r.len; S.yaw+=wrap(Math.atan2(to.d.x,to.d.z)-Math.atan2(r.d.x,r.d.z)); S.rail=r=to; if(LEVEL.goals.rail.ids.includes(r.id)) goalDone('rail'); }
  S.pos.copy(r.A).addScaledVector(r.d,S.gt);
  if(LEVEL.grindTick&&LEVEL.grindTick(r,S.gt)){ blip('door'); shake=Math.max(shake,0.25); PAD.rumble(0.6,0.3,900); if(!(HOOK.inCareer&&HOOK.inCareer())) try{ localStorage.setItem('proskater.door.'+LEVEL.id,'1'); }catch(e){} goalDone('door'); flash('The door is open!','big'); }
  if(S.gt<0||S.gt>r.len||(Math.abs(S.gu)<1&&Math.abs(r.d.y)<0.05)){ S.vel.copy(r.d).multiplyScalar(S.gu); S.vel.y+=0.6; const sq=S.gpose==='slide'; enterAir(false); S.square=sq; }
}
function stepBail(dt){
  const p=S.pos,v=S.vel, ox=p.x,oz=p.z,oy=p.y;
  v.y-=G*dt; p.addScaledVector(v,dt);
  const hN=H(p.x,p.z);
  if(p.y<=hN+0.02){
    if(oy>=hN-0.15){ p.y=hN; normalAt(p.x,p.z,n); const vn=v.dot(n); if(vn<0) v.addScaledVector(n,-vn); v.multiplyScalar(Math.exp(-3.2*dt)); }
    else { wallNormal(p.x,p.z,tA); p.x=ox; p.z=oz; reflect(v,tA,0.2); }
  }
}

/* Pushing comes in strokes: the foot is on the ground for the first part of each cycle. */
const PUSH={cycle:0.82,stroke:0.46,kick:12.5,glide:2.5,top:12.5,again:11.2};
function updatePush(dt){
  const sp=S.vel.length(), can=S.state==='ground'&&!S.manual&&!S.charging&&!held.down&&held.up&&S.upVis.y>0.93;
  if(!S.pushing){ if(can&&sp<PUSH.again){ S.pushing=true; S.push=0; blip('push'); } return; }
  if(S.state!=='ground'||S.manual||S.charging||held.down){ S.pushing=false; return; }
  S.push+=dt/PUSH.cycle;
  if(!can&&S.push>PUSH.stroke) S.pushing=false;           // let go mid-stroke: finish it, then step back on
  else if(S.push>=1){ if(sp<PUSH.top-0.4){ S.push-=1; blip('push'); } else S.pushing=false; }
}

function update(dt){
  if(S.charging) S.charge+=dt;
  updatePush(dt);
  const N=Math.ceil(dt*240), h=dt/N;
  for(let i=0;i<N;i++){
    switch(S.state){ case 'ground':stepGround(h);break; case 'air':stepAir(h);break; case 'grind':stepGrind(h);break; case 'bail':stepBail(h);break; }
  }
  if(S.flip){ S.flip.t+=dt; if(S.flip.t>=S.flip.d.dur){ S.flip=null; resetBoardSpin=true; } }
  if(S.grab){ S.grab.t+=dt; if(S.grab.t>0.12&&S.air) S.air.grab=true; if(S.grab.t>0.25){ S.grab.entry.pts+=250*S.grab.entry.m*dt; } }
  if(S.state==='air') S.airT+=dt;
  if(S.landT>0) S.landT-=dt;
  if(S.state==='grind'){
    S.grindT+=dt; const diff=1+S.grindT*0.35;
    S.balV+=(S.bal*2.6+(Math.random()-0.5)*3.2*diff)*dt;
    S.balV+=-inputTurn()*4.4*dt; S.balV*=Math.exp(-0.6*dt); S.bal+=S.balV*dt;
    S.grindEntry.pts+=S.grindRate*S.grindEntry.m*dt;
    if(Math.random()<0.9) emitSpark();
    if(Math.abs(S.bal)>1) bail();
  }
  if(S.state==='ground'&&S.manual){
    S.manT+=dt; const diff=1+S.manT*0.3;
    S.balV+=(S.bal*2.2+(Math.random()-0.5)*2.8*diff)*dt;
    S.balV+=inputPitch()*4.2*dt; S.balV*=Math.exp(-0.6*dt); S.bal+=S.balV*dt;
    S.manualEntry.pts+=90*S.manualEntry.m*dt;
    if(Math.abs(S.bal)>1) bail();
  }
  if(S.state==='bail'){
    S.bailT+=dt;
    const onG=S.pos.y-H(S.pos.x,S.pos.z)<0.05;
    if((S.bailT>1.4&&onG&&S.vel.length()<2.2)||S.bailT>5){ S.state='ground'; S.vel.set(0,0,0); S.pos.y=H(S.pos.x,S.pos.z); resetBoardSpin=true; }
  }
  if(mode==='run'&&!timeUp){ timeLeft-=dt; if(timeLeft<=0){ timeLeft=0; timeUp=true; flash("Time's up",'landed'); } }
  if(timeUp&&S.state==='ground'&&!S.manual) endRun();
  lessonTick(dt); if(HOOK.tick) HOOK.tick(dt);
  // letters
  for(const L of letterObjs){ if(L.got) continue; tA.copy(S.pos); tA.y+=0.9; if(tA.distanceTo(L.g.position)<1.4){ L.got=true; L.g.visible=false; blip('chime'); toast(`${L.ch} collected`); renderGoals(); if(letterObjs.every(l=>l.got)) goalDone('skate'); } }
  if(cur.tape&&cur.tape.g.visible){ tA.copy(S.pos); tA.y+=0.9; if(tA.distanceTo(cur.tape.g.position)<1.4) takeTape(); }
  if(!isFinite(S.pos.x+S.pos.y+S.pos.z)||S.pos.y<-5){ resetSkater(); }
}

/* ---------------- lessons (free skate, on levels that have them) ----------------
   One card at a time; each lesson's "need" says what counts as doing it. */
const LS={on:false,i:0,wait:0,turn:0,far:0,sig:''};
const lessonKey=()=>'proskater.lessons.'+LEVEL.id;
const lesson=()=>LEVEL.lessons[LS.i];
const lessonNeed=k=>LS.on&&!LS.wait&&lesson()&&lesson().need[k]!==undefined;
function lessonSave(){ try{ localStorage.setItem(lessonKey(),String(LS.i)); }catch(e){} }
function lessonStart(m){ let i=0; try{ i=+localStorage.getItem(lessonKey())||0; }catch(e){} LS.i=i; LS.wait=0; LS.turn=0; LS.far=0; LS.sig=''; LS.on=m==='free'&&!!LEVEL.lessons&&i<LEVEL.lessons.length; $('lesson').classList.remove('ok'); renderLesson(); }
function lessonDone(){ LS.wait=1.3; blip('chime'); $('lesson').classList.add('ok'); }
function lessonLand(){
  if(!S.air||!LS.on||LS.wait) return; const a=S.air;
  if(lessonNeed('ollie')&&a.ollie&&S.airT>0.3) lessonDone();
  else if(lessonNeed('flip')&&a.flips.includes(lesson().need.flip)) lessonDone();
  else if(lessonNeed('grab')&&a.grab) lessonDone();
  else if(lessonNeed('launch')){ const k=lesson().need.launch, dx=a.from[0]-k.x, dz=a.from[1]-k.z, X=dx*k.c-dz*k.s, Z=dx*k.s+dz*k.c; if(Math.abs(X)<k.hw+0.3&&Z>0&&Z<k.hd+0.8) lessonDone(); }
}
function lessonTick(dt){
  if(!LS.on) return;
  if(LS.wait){ LS.wait-=dt; if(LS.wait<=0){ LS.wait=0; LS.i++; LS.sig=''; lessonSave(); $('lesson').classList.remove('ok'); if(LS.i>=LEVEL.lessons.length){ LS.on=false; toast('Lessons done. The street is yours.'); } renderLesson(); if(!LS.on&&HOOK.lessonsDone) HOOK.lessonsDone(); } return; }
  if(lessonNeed('move')&&S.state==='ground'){ const v=S.vel.length(); if(v>2){ LS.far+=v*dt; LS.turn+=Math.abs(inputTurn())*dt; } if(LS.far>8&&LS.turn>0.35) lessonDone(); }
  else if(lessonNeed('grind')&&S.state==='grind'&&lesson().need.grind.includes(S.rail.id)&&S.grindT>(lesson().need.time||0.3)) lessonDone();
  else if(lessonNeed('manual')&&S.manual&&S.state==='ground'&&S.manT>lesson().need.manual) lessonDone();
}
// button names follow whatever is in your hands: keyboard, controller or touch
const KEYN={ollie:'Space',flip:'J',grab:'K',grind:'L',up:'↑',turn:'← →',pitch:'↑ ↓'}, PADB={ollie:0,grab:1,flip:2,grind:3}, PADN={up:'left stick up',turn:'left stick',pitch:'left stick up or down'}, TOUCHN={ollie:'Ollie',flip:'Flip',grab:'Grab',grind:'Grind',up:'▲',turn:'◀ ▶',pitch:'▲ ▼'};
function btnName(k){ return PAD.active?(k in PADB?PAD.label(PADB[k]):PADN[k]):isTouch?TOUCHN[k]:KEYN[k]; }
function renderLesson(){
  const box=$('lesson'); el.goals.hidden=LS.on; box.hidden=!LS.on; if(!LS.on) return;
  const sig=LS.i+'|'+btnName('ollie')+btnName('up'); if(sig===LS.sig) return; LS.sig=sig;
  const l=lesson(); $('lessonN').textContent='Lesson '+(LS.i+1)+' of '+LEVEL.lessons.length; $('lessonT').textContent=l.title;
  const p=$('lessonP'); p.textContent=''; l.text.split(/\{(\w+)\}/).forEach((s,i)=>{ if(i%2){ const k=document.createElement('kbd'); k.textContent=btnName(s); p.append(k); } else p.append(s); });
}
// arrow that bounces over the thing to skate next
const arrow=new THREE.Group(); { const m=new THREE.MeshBasicMaterial({color:col('#ffd23f'),fog:false}), c=new THREE.Mesh(new THREE.ConeGeometry(0.34,0.55,4),m), s=new THREE.Mesh(new THREE.BoxGeometry(0.2,0.55,0.2),m); c.rotation.x=Math.PI; c.position.y=0.27; s.position.y=0.8; arrow.add(c,s); arrow.visible=false; scene.add(arrow); }
function updateArrow(){ const a=playing()&&((HOOK.arrow&&HOOK.arrow())||(LS.on&&!LS.wait&&lesson()&&lesson().at)); arrow.visible=!!a&&Math.hypot(a[0]-camera.position.x,a[2]-camera.position.z)>9; if(a){ arrow.position.set(a[0],a[1]+0.18*Math.sin(now*4),a[2]); arrow.rotation.y=now*1.5; } }

/* ---------------- animation ---------------- */
const P={crouch:0.12,lift:0,hip:0.9,lean:0.1,leanX:0,brx:0,bry:0,brz:0,bodyRz:0,boardOff:0,boardSpin:0,tilt:0};
let resetBoardSpin=false;
const qA=new THREE.Quaternion(), qB=new THREE.Quaternion(), ZAX=new V3(0,0,1), mtx=new THREE.Matrix4(), xAx=new V3();
function animateSkater(dt){
  SK.root.visible=mode!=='shop'; if(mode==='shop'){ SHOP.frame(dt); return; }
  if(mode==='create'){ SK.root.position.copy(S.pos); SK.root.rotation.set(0,S.yaw,0); SK.updateIdle(dt); return; }
  const k=1-Math.exp(-16*dt);
  let crouch=0.12, lift=0, lean=0.12, leanX=0, brx=0, bry=0, brz=0, bodyRz=0, arm='idle', push=0, gd=null, flipLift=0, tilt=0, direct=false;
  if(S.state==='ground'){
    crouch=S.charging?0.5+0.4*Math.min(S.charge/0.45,1):0.12+Math.max(0,S.landT)*2.4;
    if(held.down&&!S.manual&&playing()) crouch=Math.max(crouch,0.35);
    if(S.manual){ brx=-0.26; lift=0.06; leanX=-0.16-S.bal*0.25; crouch=Math.max(crouch,0.25); arm='manual'; }
    lean=0.1+crouch*0.45;
    if(S.pushing){ push=1; crouch=Math.max(crouch,0.34); lean=0.34; }
  } else if(S.state==='air'){
    crouch=0.4; lean=0.3; arm='air';
    if(S.grab){ gd=S.grab.d; const e=Math.min(1,S.grab.t/0.12); lift=0.4*e; brx=gd.rot[0]*e; brz=gd.rot[2]*e*SK.F; crouch=0.4+0.5*e; lean=0.3+0.35*e; arm='grab'; }
    if(S.flip){ const q=S.flip.t/S.flip.d.dur, r=S.flip.d.rot(q); brx=r[0]; bry=r[1]*SK.F; brz=r[2]*SK.F; lift=0.24*Math.sin(Math.PI*q); flipLift=0.16*Math.sin(Math.PI*q); direct=true; }
  } else if(S.state==='grind'){
    crouch=0.42; lean=0.22; arm='grind';
    if(S.gpose==='nose') brx=0.22; if(S.gpose==='five') brx=-0.22;
    tilt=-S.bal*0.45;
  } else if(S.state==='bail'){ bodyRz=-1.45; crouch=0.12; lean=0.02; arm='bail'; }
  if(resetBoardSpin){ P.brx=wrap(P.brx); P.bry=0; P.brz=wrap(P.brz); resetBoardSpin=false; }
  P.crouch+=(crouch-P.crouch)*k; P.lift+=(lift-P.lift)*k; P.lean+=(lean-P.lean)*k; P.leanX+=(leanX-P.leanX)*k; P.tilt+=(tilt-P.tilt)*k;
  if(direct){ P.brx=brx; P.bry=bry; P.brz=brz; } else { P.brx+=(brx-P.brx)*k; P.bry+=(bry-P.bry)*k; P.brz+=(brz-P.brz)*k; }
  P.bodyRz+=(bodyRz-P.bodyRz)*(1-Math.exp(-7*dt));
  if(S.state==='bail'){ P.boardOff=Math.min(1,P.boardOff+dt*2.2); P.boardSpin+=dt*9*(1-P.boardOff*0.8); } else { P.boardOff*=Math.exp(-10*dt); P.boardSpin*=Math.exp(-10*dt); }

  // root transform
  let upT=UP;
  if(S.state==='ground'||S.state==='bail'||mode==='menu'||mode==='over'){ upT=normalAt(S.pos.x,S.pos.z,tC); }
  else if(S.state==='grind'){ const d=S.rail.d; upT=tC.copy(UP).addScaledVector(d,-UP.dot(d)).normalize(); }
  S.upVis.lerp(upT,1-Math.exp(-14*dt)).normalize();
  fwdFromYaw(S.yaw,S.upVis,f); xAx.crossVectors(S.upVis,f).normalize(); tA.crossVectors(xAx,S.upVis);
  mtx.makeBasis(xAx,S.upVis,tA); SK.root.quaternion.setFromRotationMatrix(mtx);
  SK.root.position.copy(S.pos); if(S.state==='grind') SK.root.position.y-=S.gpose==='slide'?0.06:0.022;   // deck or trucks resting on the rail

  // board
  SK.bp.position.set(0,BOARD.RIDE+P.lift+P.boardOff*0.25,P.boardOff*0.9);
  SK.bp.rotation.set(P.brx+P.boardSpin,P.bry,P.brz+P.boardSpin*0.6);
  // body: posed on the skeleton in skater.js
  SK.body.rotation.set(0,0,P.bodyRz*SK.F); SK.body.position.set(0,-P.bodyRz*0.1,0);
  SK.pose({crouch:P.crouch,lean:P.lean,leanX:P.leanX,tilt:P.tilt,lift:P.lift,flipLift,arm,push,phase:S.push,stroke:PUSH.stroke,grab:gd,flipping:direct,bail:S.state==='bail',dt});
}

/* ---------------- camera ---------------- */
let camYaw=0; const camPos=new V3(0,4,-20), camTgt=new V3(), cr={a:0,d:2.7,y:0.95};
// soft fill so the skater reads clearly in the creator (intensity 0 elsewhere, so materials never recompile)
const crLight=new THREE.PointLight(col('#fff0dc'),0,9,2); scene.add(crLight);
function snapCamera(){ camYaw=S.yaw; camPos.set(S.pos.x-Math.sin(camYaw)*5.6,S.pos.y+2.3,S.pos.z-Math.cos(camYaw)*5.6); }
function updateCamera(dt){
  const sky=cur&&cur.sky; crLight.intensity=mode==='create'?(LEVEL.ceiling?1.5:0.3):0;
  if(mode==='shop'){   // the board fills the space beside the panel (above it on a phone)
    const w=innerWidth,h=innerHeight,side=w>900; if(side) camera.setViewOffset(w,h,-w*0.2,0,w,h); else camera.setViewOffset(w,h,0,h*0.27,w,h);
    camera.position.set(0,1.42,side?1.22:w/h<1?1.5:1.9); camera.lookAt(0,1.36,0); return; }
  if(mode==='create'){
    // full body for steps 1 and 3, closer on the head for step 2
    const w=innerWidth,h=innerHeight,side=w>900,k=1-Math.exp(-7*dt); if(side) camera.setViewOffset(w,h,-w*0.2,0,w,h); else camera.setViewOffset(w,h,0,h*0.26,w,h);
    CREATOR.spin+=PAD.look*2.6*dt; cr.a+=(CREATOR.spin-cr.a)*k;
    const near=CREATOR.step===1; cr.d+=((near?0.8:side?2.5:3.7)-cr.d)*k; cr.y+=((near?(skater&&CREATOR.look.gender==='f'?1.62:1.66):0.95)-cr.y)*k;
    const a=S.yaw+0.3-cr.a; crLight.position.set(S.pos.x+Math.sin(a+0.5)*2.6,S.pos.y+2.5,S.pos.z+Math.cos(a+0.5)*2.6); camera.position.set(S.pos.x+Math.sin(a)*cr.d,S.pos.y+cr.y+0.12*cr.d,S.pos.z+Math.cos(a)*cr.d); camera.lookAt(S.pos.x,S.pos.y+cr.y,S.pos.z); if(sky) sky.position.copy(camera.position); return; }
  if(mode==='menu'||mode==='over'){
    const w=innerWidth,h=innerHeight; if(w>900) camera.setViewOffset(w,h,-w*0.2,0,w,h); else if(camera.view&&camera.view.enabled) camera.clearViewOffset();
    const a=S.yaw+SK.F*(0.75+Math.sin(now*0.35)*0.6), d=w/h<1?4.4:3.4;
    camera.position.set(S.pos.x+Math.sin(a)*d,S.pos.y+1.55,S.pos.z+Math.cos(a)*d); camera.lookAt(S.pos.x,S.pos.y+1.0,S.pos.z); if(sky) sky.position.copy(camera.position); return; }
  if(camera.view&&camera.view.enabled) camera.clearViewOffset();
  const v=S.vel, hs=Math.hypot(v.x,v.z); let target=camYaw, rate=3;
  if(S.state==='grind'){ const s=Math.sign(S.gu)||1; target=Math.atan2(S.rail.d.x*s,S.rail.d.z*s); }
  else if((S.state==='ground'||S.state==='bail')&&hs>1.0) target=Math.atan2(v.x,v.z);
  else if(S.state==='air') rate=0.5;
  camYaw=lerpAngle(camYaw,target,1-Math.exp(-rate*dt));
  const cx0=Math.sin(camYaw), cz0=Math.cos(camYaw);
  const b=LEVEL.box||{x0:-LEVEL.bounds.x,x1:LEVEL.bounds.x,z0:-LEVEL.bounds.z,z1:LEVEL.bounds.z};
  let back=5.6;
  if(LEVEL.innerWalls) for(let s=0.5;s<=6;s+=0.25) if(H(S.pos.x-cx0*s,S.pos.z-cz0*s)>20){ back=Math.max(0.9,s-0.6); break; }
  let cx=clamp(S.pos.x-cx0*back,b.x0+0.8,b.x1-0.8), cz=clamp(S.pos.z-cz0*back,b.z0+0.8,b.z1-0.8), cy=S.pos.y+2.3+(5.6-back)*0.25;
  cy=Math.max(cy,H(cx,cz)+1.1);
  cy=Math.min(cy,ceilAt(cx,cz)-0.7);
  camTgt.set(cx,cy,cz); camPos.lerp(camTgt,1-Math.exp(-7*dt));
  camera.position.copy(camPos);
  if(shake>0){ camera.position.x+=(Math.random()-0.5)*shake; camera.position.y+=(Math.random()-0.5)*shake; shake=Math.max(0,shake-dt*1.4); }
  camera.lookAt(S.pos.x+cx0*1.2,S.pos.y+0.9,S.pos.z+cz0*1.2);
  if(sky) sky.position.copy(camera.position);
}

/* ---------------- fx ---------------- */
let sparks;
function buildSparks(){
  const N=160, pos=new Float32Array(N*3).fill(-100), vel=new Float32Array(N*3), life=new Float32Array(N);
  const sg=new THREE.BufferGeometry(); sg.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const pts=new THREE.Points(sg,new THREE.PointsMaterial({color:col('#ffc46b'),size:0.09,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  pts.frustumCulled=false; scene.add(pts); sparks={N,pos,vel,life,geo:sg,i:0};
}
function emitSpark(){
  const s=sparks, i=s.i++%s.N;
  s.pos[i*3]=S.pos.x+(Math.random()-0.5)*0.2; s.pos[i*3+1]=S.pos.y-0.02; s.pos[i*3+2]=S.pos.z+(Math.random()-0.5)*0.2;
  const d=S.rail?S.rail.d:UP, sg=-Math.sign(S.gu||1);
  s.vel[i*3]=d.x*sg*2+(Math.random()-0.5)*2.5; s.vel[i*3+1]=Math.random()*2.6; s.vel[i*3+2]=d.z*sg*2+(Math.random()-0.5)*2.5;
  s.life[i]=0.25+Math.random()*0.25;
}
function updateSparks(dt){
  const s=sparks;
  for(let i=0;i<s.N;i++){ if(s.life[i]<=0) continue; s.life[i]-=dt; if(s.life[i]<=0){ s.pos[i*3+1]=-100; continue; } s.vel[i*3+1]-=12*dt; s.pos[i*3]+=s.vel[i*3]*dt; s.pos[i*3+1]+=s.vel[i*3+1]*dt; s.pos[i*3+2]+=s.vel[i*3+2]*dt; }
  s.geo.attributes.position.needsUpdate=true;
}
function updateLetters(dt){ for(const L of letterObjs){ if(L.got) continue; L.g.rotation.y+=dt*1.6; L.g.position.y=L.base+Math.sin(now*2+L.base)*0.15; L.ring.rotation.z+=dt; } const T=cur&&cur.tape; if(T&&T.g.visible){ T.cam.rotation.y+=dt*1.3; T.g.position.y=T.y+Math.sin(now*2)*0.1; T.ring.rotation.y-=dt*0.9; T.cam.userData.led.visible=now%1<0.6; } }

/* ---------------- audio ---------------- */
let AC=null, rollG=null, grindG=null, muted=false;
function initAudio(){
  if(AC) { if(AC.state==='suspended') AC.resume(); return; }
  try{
    AC=new (window.AudioContext||window.webkitAudioContext)();
    const buf=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate), d=buf.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
    const mk=(type,freq,q)=>{ const s=AC.createBufferSource(); s.buffer=buf; s.loop=true; const fl=AC.createBiquadFilter(); fl.type=type; fl.frequency.value=freq; if(q) fl.Q.value=q; const g=AC.createGain(); g.gain.value=0; s.connect(fl).connect(g).connect(AC.destination); s.start(); return g; };
    rollG=mk('lowpass',520); grindG=mk('bandpass',3200,3);
    AC._noise=buf;
  }catch(e){ AC=null; }
}
function tone(freq,dur,type,vol,to){ if(!AC||muted) return; const o=AC.createOscillator(), g=AC.createGain(), t=AC.currentTime; o.type=type; o.frequency.setValueAtTime(freq,t); if(to) o.frequency.exponentialRampToValueAtTime(to,t+dur); g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.0001,t+dur); o.connect(g).connect(AC.destination); o.start(t); o.stop(t+dur+0.02); }
function noise(dur,freq,vol,type){ if(!AC||muted) return; const s=AC.createBufferSource(); s.buffer=AC._noise; const f=AC.createBiquadFilter(); f.type=type||'highpass'; f.frequency.value=freq; const g=AC.createGain(), t=AC.currentTime; g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.0001,t+dur); s.connect(f).connect(g).connect(AC.destination); s.start(t); s.stop(t+dur+0.02); }
function blip(kind,amt=1){
  switch(kind){
    case 'pop': noise(0.06,1800,0.35); tone(220,0.08,'triangle',0.2,90); break;
    case 'push': noise(0.16,700,0.13,'bandpass'); break;
    case 'flick': noise(0.05,3000,0.12); break;
    case 'land': tone(110,0.18,'sine',0.35*amt,45); noise(0.1,400,0.25*amt,'lowpass'); break;
    case 'clank': tone(1400,0.12,'square',0.05,900); noise(0.08,2500,0.2); break;
    case 'bail': noise(0.4,300,0.5,'lowpass'); tone(160,0.3,'sawtooth',0.08,60); break;
    case 'door': for(let i=0;i<3;i++) setTimeout(()=>tone(310,0.2,'square',0.07,300),i*300); setTimeout(()=>noise(1.5,260,0.4,'lowpass'),500); break;
    case 'chime': tone(880,0.18,'sine',0.18); setTimeout(()=>tone(1320,0.3,'sine',0.16),90); break;
    case 'bank': tone(523,0.12,'triangle',0.12*amt+0.04); setTimeout(()=>tone(784,0.2,'triangle',0.12*amt+0.04),70); break;
  }
}
function updateAudio(){
  if(!AC||!rollG) return; const t=AC.currentTime;
  const sp=Math.hypot(S.vel.x,S.vel.z);
  const roll=(!muted&&playing()&&S.state==='ground')?Math.min(sp/13,1)*0.16:0;
  const gr=(!muted&&playing()&&S.state==='grind')?0.09:0;
  rollG.gain.setTargetAtTime(roll,t,0.05); grindG.gain.setTargetAtTime(gr,t,0.04);
}

/* ---------------- HUD ---------------- */
const el={score:$('score'),best:$('best'),timer:$('timer'),modeLbl:$('modeLbl'),combo:$('combo'),ct:$('comboTricks'),cp:$('comboPts'),bal:$('balance'),needle:$('balNeedle'),flash:$('flash'),toast:$('toast'),goals:$('goals')};
function flash(text,cls){ const f=el.flash; f.className='shadowed'; void f.offsetWidth; f.textContent=text; f.className='shadowed go '+cls; }
let toastTimer=0;
function toast(t){ el.toast.textContent=t; el.toast.classList.add('show'); clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.toast.classList.remove('show'),2200); }
function renderGoals(){
  el.goals.innerHTML='';
  for(const g of goalList()){
    const li=document.createElement('li'); if(goalsDone[g.id]) li.className='done';
    const b=document.createElement('span'); b.className='box'; li.appendChild(b);
    const t=document.createElement('span');
    if(g.id==='skate'){ t.append('Letters '); for(const L of letterObjs){ const s=document.createElement('span'); s.className='ltr'+(L.got?' got':''); s.textContent=L.ch; t.append(s); } }
    else t.textContent=g.label;
    if(HOOK.goalNote) t.append(HOOK.goalNote(g.id));
    li.appendChild(t); el.goals.appendChild(li);
  }
}
let lastScore=-1, lastTime=-1;
function renderHUD(){
  if(LS.on) renderLesson();
  if(score!==lastScore){ el.score.textContent=fmt(score); lastScore=score; }
  el.best.textContent=fmt(best);
  if(mode==='run'){ const s=Math.ceil(timeLeft); if(s!==lastTime){ el.timer.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); el.timer.classList.toggle('low',s<=10); lastTime=s; } }
  if(combo.tricks.length){
    el.combo.hidden=false;
    if(hudComboDirty){ const list=combo.tricks.slice(-5).map(t=>t.name); el.ct.textContent=(combo.tricks.length>5?'… + ':'')+list.join(' + '); hudComboDirty=false; }
    el.cp.textContent=fmt(comboTotal())+' × '+combo.tricks.length;
  } else el.combo.hidden=true;
  const showBal=(S.state==='grind')||(S.state==='ground'&&S.manual);
  el.bal.hidden=!showBal;
  if(showBal){ const vert=S.state!=='grind'; el.bal.classList.toggle('vert',vert); const pct=50+clamp(S.bal,-1,1)*50; if(vert){ el.needle.style.top=(100-pct)+'%'; el.needle.style.left=''; } else { el.needle.style.left=pct+'%'; el.needle.style.top=''; } }
}

/* ---------------- menu: level picker ---------------- */
function renderLevelPicker(){
  const wrapEl=$('levels'); wrapEl.innerHTML='';
  for(const id of LEVEL_ORDER){
    const L=LEVELS[id]; if(L.hidden) continue;
    const b=document.createElement('button'); b.type='button'; b.className='lvl'; b.setAttribute('role','radio'); b.setAttribute('aria-checked',String(L===LEVEL)); b.dataset.level=id;
    b.innerHTML='<span class="lvl-tag"></span><span class="lvl-name"></span><span class="lvl-best"></span>';
    b.querySelector('.lvl-tag').textContent=L.tag; b.querySelector('.lvl-name').textContent=L.name; b.querySelector('.lvl-best').textContent='Best '+fmt(loadBest(L));
    b.onclick=()=>{ if(L!==LEVEL){ loadLevel(id); } showMenuText(); };
    wrapEl.appendChild(b);
  }
}
function showMenuText(){
  $('lvlEyebrow').textContent=LEVEL.eyebrow; $('lvlTitle').textContent=LEVEL.name; $('lvlLede').textContent=LEVEL.lede;
  { let left=0; try{ left=LEVEL.lessons&&(+localStorage.getItem(lessonKey())||0)<LEVEL.lessons.length; }catch(e){ left=!!LEVEL.lessons; } $('startFree').textContent=left?'Free skate + lessons':'Free skate'; }
  renderLevelPicker();
  $('skName').textContent=skater&&skater.name?'Skating as '+skater.name:'Your skater';
}

/* ---------------- flow ---------------- */
function resetSkater(){
  SK.naturalStance(); S.pushing=false; S.square=false;
  S.pos.set(LEVEL.spawn[0],0,LEVEL.spawn[1]); S.pos.y=H(S.pos.x,S.pos.z); S.vel.set(0,0,0); S.yaw=LEVEL.spawnYaw||0; S.state='ground'; S.manual=false; S.flip=null; S.grab=null; S.rail=null; S.charging=false; S.spin=0; S.upVis.set(0,1,0);
  loseCombo(); resetBoardSpin=true; P.bodyRz=0; P.boardOff=0; P.boardSpin=0;
}
function startGame(m){
  if(HOOK.start) HOOK.start(); $('home').hidden=true; $('career').hidden=true; initAudio(); mode=m; paused=false; score=0; bestCombo=0; timeLeft=120; timeUp=false; lastScore=-1; lastTime=-1;
  for(const k in goalsDone) delete goalsDone[k];
  if(LEVEL.expo) LEVEL.expo(false);
  if(LEVEL.door){ let o=false; try{ o=localStorage.getItem('proskater.door.'+LEVEL.id)==='1'; }catch(e){} LEVEL.door.set(o,true); if(o) goalsDone.door=true; }   // stays shut until somebody opens it
  for(const L of letterObjs){ L.got=false; L.g.visible=true; }
  if(cur.tape) cur.tape.g.visible=true; $('vcr').hidden=true;
  resetSkater(); snapCamera(); renderGoals(); lessonStart(m);
  $('stamp').textContent=LEVEL.stamp||'';
  $('menu').hidden=true; $('over').hidden=true; $('pause').hidden=true; $('hud').hidden=false;
  $('timer').textContent=m==='run'?'2:00':'Free'; $('timer').classList.remove('low'); el.modeLbl.textContent=(m==='run'?'2-minute run':'No clock')+' · '+LEVEL.name;
  $('touch').hidden=!isTouch; canvas.focus();
}
function endRun(){
  if(HOOK.over&&HOOK.over(score)){ timeUp=false; return; }
  mode='over'; timeUp=false;
  if(score>best){ best=score; saveBest(LEVEL,best); }
  const g=LEVEL.goals;
  $('overEyebrow').textContent='Session over · '+LEVEL.name;
  $('overTitle').textContent=g.pro&&score>=g.pro?'Pro run':score>=g.hs?'Solid session':"Time's up";
  $('overScore').textContent=fmt(score); $('overCombo').textContent=fmt(bestCombo); $('overBest').textContent=fmt(best);
  const ul=$('overGoals'); ul.innerHTML=''; for(const gl of goalList()){ const li=document.createElement('li'); li.textContent=gl.label; if(goalsDone[gl.id]) li.className='done'; ul.appendChild(li); }
  $('hud').hidden=true; $('touch').hidden=true; $('over').hidden=false; resetSkater(); $('again').focus(); PAD.lockMenus(900);
}
function openCreator(first,then){
  mode='create'; for(const id of ['menu','home','career']) $(id).hidden=true; cr.a=0; CREATOR.spin=0;
  CREATOR.start(skater,!first,(look,saved)=>{ skater=look; if(saved) made=true; if(then&&saved){ then(); return; } toHome(); });
}
$('editSkater').onclick=()=>openCreator(!made);
let made=false;          // has the player saved a skater yet?
// show one full-screen panel (home, menu or career) over the idle level
function toScreen(id){ if(HOOK.start) HOOK.start(); mode=id==='shop'?'shop':'menu'; paused=false; LS.on=false; for(const k of ['pause','over','hud','touch','menu','home','career','shop']) $(k).hidden=k!==id; resetSkater(); }
function toMenu(){ toScreen('menu'); showMenuText(); $('startFree').focus({preventScroll:true}); }
function toHome(){ if(LEVEL.hidden) loadLevel('culdesac'); toScreen('home'); const s=window.CAREER_SUMMARY?CAREER_SUMMARY():''; $('homeCareer').textContent=s?'Continue career':'Career'; $('homeNote').textContent=s; $('homeNote').hidden=!s; $('skName').textContent=made?(skater.name?'Skating as '+skater.name:'Your skater'):'No skater yet'; $('editSkater').textContent=made?'Edit skater':'Create skater'; $('homeCareer').focus({preventScroll:true}); }
$('homeCareer').onclick=()=>CAREER.open();
$('homeFree').onclick=toMenu;
$('menuBack').onclick=toHome;
function togglePause(){
  PAD.lockMenus(150);
  if((mode!=='run'&&mode!=='free')||(HOOK.talking&&HOOK.talking())) return;
  paused=!paused; $('pause').hidden=!paused; if(paused){ for(const k in held) held[k]=false; const lb=$('lessonBtn'), job=HOOK.inCareer&&HOOK.inCareer(); $('toMenu').textContent=job?(job==='route'?'Quit this shift':job==='contest'?'Leave the tournament':'Back to your week'):'Main menu'; $('restart').textContent=job==='route'?'Restart shift':'Restart'; $('restart').hidden=job==='contest'; $('pauseShop').hidden=job==='route'||job==='contest'; lb.hidden=!(LEVEL.lessons&&mode==='free'&&(LS.on||!job)); lb.textContent=LS.on?'Skip lessons':'Replay lessons'; $('resume').focus(); } else canvas.focus();
}
$('startRun').onclick=()=>startGame('run');
$('startFree').onclick=()=>startGame('free');
$('again').onclick=()=>startGame('run');
$('overFree').onclick=()=>startGame('free');
$('overMenu').onclick=toMenu;
$('resume').onclick=togglePause;
$('restart').onclick=()=>{ if(HOOK.restart&&HOOK.restart()) return; startGame(mode); };
$('toMenu').onclick=()=>{ if(!(HOOK.leave&&HOOK.leave())) toMenu(); };
$('lessonBtn').onclick=()=>{ const skip=LS.on; LS.i=skip?LEVEL.lessons.length:0; lessonSave(); lessonStart(mode); togglePause(); if(skip&&HOOK.lessonsDone) HOOK.lessonsDone(); };
$('touchPause').onclick=togglePause;
// the shop is always open: come back to the same place afterwards
$('pauseShop').onclick=()=>{ const id=LEVEL.id, m=mode; CAREER.visit(()=>{ loadLevel(id); if(m==='free') startGame('free'); else toMenu(); }); };
$('homeShop').onclick=()=>CAREER.visit(toHome);

/* ---------------- input ---------------- */
function press(k){
  held[k]=true; if(!playing()) return;
  if(k==='grind'){ usedPress=!!(HOOK.grind&&HOOK.grind()); if(usedPress) return; }
  if(k==='ollie'&&(S.state==='ground'||S.state==='grind')){ S.charging=true; S.charge=0; }
  if(k==='flip'&&S.state==='air') startFlip();
  if(k==='grab'&&S.state==='air') startGrab();
  if(k==='grind'){ S.lPress=now; if(S.state==='ground'&&!S.manual) startManual(); }
}
function release(k){
  held[k]=false; if(!playing()) return;
  if(k==='ollie'&&S.charging){ S.charging=false; if(S.state==='ground'||S.state==='grind') doOllie(5.0+1.8*Math.min(S.charge/0.45,1)); }
  if(k==='grab') S.grab=null;
  if(k==='grind'&&S.manual&&S.state==='ground'){ S.manual=false; bank(); }
}
const KEYMAP={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'ollie',KeyJ:'flip',KeyK:'grab',KeyL:'grind'};
addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT') return;
  if(e.code==='Escape'&&CREATOR.open){ CREATOR.back(); return; }
  if(HOOK.talking&&HOOK.talking()){ if(e.code==='Escape') QUEST.close(); return; }
  if(e.code==='Escape'||e.code==='KeyP'){ togglePause(); e.preventDefault(); return; }
  if(e.code==='KeyM'){ muted=!muted; toast(muted?'Sound off':'Sound on'); return; }
  const k=KEYMAP[e.code]; if(!k) return;
  if(mode==='run'||mode==='free'){ e.preventDefault(); }
  if(e.repeat) return; press(k);
});
addEventListener('keyup',e=>{ const k=KEYMAP[e.code]; if(k) release(k); });
addEventListener('blur',()=>{ for(const k in held) if(held[k]) release(k); });
const isTouch=matchMedia('(pointer: coarse)').matches;
if(isTouch) document.body.classList.add('touch');
document.querySelectorAll('#touch [data-k]').forEach(b=>{
  const k=b.dataset.k;
  const down=e=>{ e.preventDefault(); b.classList.add('on'); try{b.setPointerCapture(e.pointerId);}catch(_){} press(k); };
  const up=e=>{ e.preventDefault(); if(!b.classList.contains('on')) return; b.classList.remove('on'); release(k); };
  b.addEventListener('pointerdown',down); b.addEventListener('pointerup',up); b.addEventListener('pointercancel',up); b.addEventListener('lostpointercapture',up);
});

/* ---------------- controller ---------------- */
const visible=id=>!$(id).hidden;
PAD.init({
  press,release,playing,pause:togglePause,
  inGame:()=>mode==='run'||mode==='free',
  overlay:()=>{ const id=['creator','talk','pause','over','shop','career','home','menu'].find(visible); return id?$(id):null; },
  back:()=>{ if(CREATOR.open) CREATOR.back(); else if(HOOK.talking&&HOOK.talking()) QUEST.close(); else if(visible('pause')) togglePause(); else if(visible('over')) toMenu(); else if(HOOK.back&&HOOK.back()) return; else if(visible('menu')) toHome(); },
  tab:d=>{ if(CREATOR.open) CREATOR.tab(d); },
});

/* ---------------- boot ---------------- */
let last=performance.now();
function frame(t){
  requestAnimationFrame(frame);
  const dt=Math.min(0.05,Math.max(0,(t-last)/1000)); last=t; now+=dt;
  PAD.poll(dt);
  if(playing()) update(dt);
  animateSkater(dt); updateCamera(dt); updateLetters(dt); updateSparks(dt); updateArrow(); updateAudio();
  if(cur&&cur.update) cur.update(dt,now,S.pos);
  if(mode==='run'||mode==='free') renderHUD();
  if(HOOK.frame) HOOK.frame(dt);
  renderer.render(scene,camera);
}
const fontReady=document.fonts&&document.fonts.load?Promise.all([document.fonts.load('150px Bungee'),document.fonts.load('600 16px "Barlow Condensed"')]):Promise.resolve();
const pageReady=new Promise(r=>document.readyState==='loading'?addEventListener('DOMContentLoaded',()=>r()):r());   // career.js loads after this file
Promise.race([fontReady,new Promise(r=>setTimeout(r,1800))]).catch(()=>{}).then(()=>pageReady).then(()=>{
  SK.build(); SK.setBoard(CAREER.board()); buildSparks();
  let startId=null; try{ startId=localStorage.getItem('proskater.level'); }catch(e){}
  loadLevel(startId&&LEVELS[startId]&&!LEVELS[startId].hidden?startId:'culdesac');
  // A saved skater loads; otherwise a plain one stands in until the player makes their own.
  const saved=CHAR.loadSaved(); made=!!saved; skater=saved||CHAR.clean({});
  SK.setLook(skater).catch(e=>{ console.error(e); $('lvlLede').textContent='The skater model didn’t load. Check that the js/models folder is next to the game, then reload.'; });
  toHome();
  requestAnimationFrame(frame);
});

// What career.js needs from the game.
window.GAME={S,get score(){return score;},addScore:n=>{ score=Math.max(0,score+n); },goalList,fmt,mode:()=>mode,
  noItems:()=>{ for(const L of letterObjs){ L.got=true; L.g.visible=false; } if(cur.tape) cur.tape.g.visible=false; },
  bail,loadLevel,startGame,toast,flash,blip,toHome,toScreen,goalsDone,renderGoals,playing,key:btnName,creator:openCreator,hasSkater:()=>made,skaterName:()=>skater&&skater.name||'',
  lessonOn:()=>LS.on, hold:v=>{ paused=v; if(v){ for(const k in held) held[k]=false; S.charging=false; S.pushing=false; } else canvas.focus(); PAD.lockMenus(250); },
  lessonsLeft:()=>{ try{ return (+localStorage.getItem(lessonKey())||0)<LEVEL.lessons.length; }catch(e){ return true; } }, skipLessons:()=>{ LS.i=LEVEL.lessons.length; lessonSave(); }};
window.CAREER_SUMMARY=()=>CAREER.summary();

// Small hook for automated testing / debugging from the browser console.
window.__game={S,P,get cur(){return cur;},anim:animateSkater,goMenu:toMenu,get skater(){return skater;},frame:(dt)=>{ now+=dt; PAD.poll(dt); if(playing()) update(dt); animateSkater(dt); updateCamera(dt); updateArrow(); renderHUD(); if(HOOK.frame) HOOK.frame(dt); renderer.render(scene,camera); },held,press,release,loadLevel,startGame,get mode(){return mode;},get score(){return score;},goalsDone,
  sim(sec){ const n=Math.round(sec*60); for(let i=0;i<n;i++){ now+=1/60; update(1/60); } },
  get lesson(){ return LS.on?LS.i:-1; },
  get letters(){ return letterObjs.map(l=>l.ch+(l.got?'✓':'')).join(' '); }};
})();
