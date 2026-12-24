/* =========================================================================
   gamepad.js — controller support (Xbox, PlayStation, or any standard pad).
   Skating buttons feed the same press()/release() the keyboard uses; in menus
   the pad moves the highlight, A/Cross selects and B/Circle goes back.
   ========================================================================= */
'use strict';
const PAD={active:false,turn:0,balance:0,look:0};
(function(){
const PLAY={0:'ollie',2:'flip',1:'grab',3:'grind'};   // A, X, B, Y  /  Cross, Square, Circle, Triangle
const DEAD=0.22, DIR=0.42;
const NAMES={xbox:['A','B','X','Y','Menu'],ps:['✕','○','□','△','Options']};
let api=null, idx=-1, was={}, kind='xbox', navHeld='', navAt=0, lockUntil=0;
const isDown=(gp,i)=>!!(gp.buttons[i]&&(gp.buttons[i].pressed||gp.buttons[i].value>0.5));
const curve=x=>Math.abs(x)<DEAD?0:Math.sign(x)*(Math.abs(x)-DEAD)/(1-DEAD);
const list=()=>{ try{ return navigator.getGamepads?[...navigator.getGamepads()].filter(p=>p&&p.connected):[]; }catch(e){ return []; } };

function showNames(){
  const n=NAMES[kind]; document.querySelectorAll('[data-pad]').forEach(e=>{ e.textContent=n[+e.dataset.pad]; });
}
function setActive(on){ if(PAD.active===on) return; PAD.active=on; document.body.classList.toggle('pad',on); }
function use(gp){
  if(idx!==gp.index){ idx=gp.index; was={}; }
  const k=/054c|playstation|dualshock|dualsense|wireless controller/i.test(gp.id)&&!/xbox|045e/i.test(gp.id)?'ps':'xbox';
  if(k!==kind){ kind=k; showNames(); }
}
let badgeT=0;
function badge(t){ const b=$('padBadge'); b.textContent=t; b.classList.add('show'); clearTimeout(badgeT); badgeT=setTimeout(()=>b.classList.remove('show'),2600); }
addEventListener('gamepadconnected',e=>{ use(e.gamepad); badge('Controller connected'); });
addEventListener('gamepaddisconnected',e=>{
  if(e.gamepad.index!==idx) return; releaseAll(); idx=-1; was={}; setActive(false); badge('Controller disconnected');
  if(api&&api.playing()) api.pause();
});
addEventListener('keydown',()=>setActive(false)); addEventListener('pointerdown',()=>setActive(false));

function releaseAll(){ if(!api) return; for(const k in was) if(was[k]&&k[0]==='_') api.release(k.slice(1)); PAD.turn=PAD.balance=PAD.look=0; }
PAD.init=a=>{ api=a; showNames(); };
PAD.label=i=>NAMES[kind][i];
PAD.lockMenus=ms=>{ lockUntil=performance.now()+ms; };
PAD.rumble=(strong,weak,ms)=>{ if(!PAD.active) return; const gp=list().find(p=>p.index===idx), v=gp&&gp.vibrationActuator; if(v&&v.playEffect) try{ const r=v.playEffect('dual-rumble',{duration:ms,strongMagnitude:strong,weakMagnitude:weak}); if(r&&r.catch) r.catch(()=>{}); }catch(e){} };

/* ---------------- menus ---------------- */
function items(){ const o=api.overlay(); return o?[...o.querySelectorAll('button,input')].filter(e=>!e.disabled&&e.offsetParent!==null):[]; }
function focus(e){ if(!e) return; e.focus({preventScroll:true}); e.scrollIntoView({block:'nearest'}); }
function move(dx,dy){
  const all=items(), cur=document.activeElement; if(!all.length) return;
  if(!all.includes(cur)){ focus(api.overlay().querySelector('[data-first]')||all[0]); return; }
  const c=cur.getBoundingClientRect(), cx=c.left+c.width/2, cy=c.top+c.height/2; let best=null, bs=1e9;
  for(const e of all){ if(e===cur) continue; const r=e.getBoundingClientRect();
    const px=dx?(dx>0?r.left-c.right:c.left-r.right):(dy>0?r.top-c.bottom:c.top-r.bottom); if(px<-4) continue;
    // distance along the push, plus a penalty for being off to the side
    const off=dx?Math.max(0,r.top-cy,cy-r.bottom):Math.max(0,r.left-cx,cx-r.right); if(dx&&off>c.height*0.5) continue;
    const s=Math.max(0,px)+off*(dx?6:0.6); if(s<bs){ bs=s; best=e; } }
  focus(best);
}
/* ---------------- once per frame ---------------- */
PAD.poll=function(dt){
  if(!api) return; const pads=list(); if(!pads.length) return;
  // whichever pad was touched last is the one in use
  for(const p of pads) if(p.index!==idx&&(idx<0||p.buttons.some(b=>b.pressed))) use(p);
  const gp=pads.find(p=>p.index===idx)||pads[0]; if(gp.index!==idx) use(gp);
  const x=gp.axes[0]||0, y=gp.axes[1]||0, L=isDown(gp,14), R=isDown(gp,15), U=isDown(gp,12), D=isDown(gp,13);
  if(gp.buttons.some(b=>b.pressed)||Math.abs(x)>0.5||Math.abs(y)>0.5||Math.abs(gp.axes[2]||0)>0.5) setActive(true);
  if(!PAD.active) return;
  const hit=i=>{ const d=isDown(gp,i), k='b'+i, h=d&&!was[k]; was[k]=d; return h; };
  const start=hit(9), a=hit(0), b=hit(1), lb=hit(4), rb=hit(5); hit(2); hit(3);
  PAD.look=curve(gp.axes[2]||0);

  if(start&&api.inGame()){ api.pause(); }
  const now={up:U||y<-DIR,down:D||y>DIR,left:L||x<-DIR,right:R||x>DIR}; for(const i in PLAY) now[PLAY[i]]=isDown(gp,+i);
  // skating: send only changes, so keyboard and pad can both be plugged in
  if(api.playing()){
    PAD.turn=L||R?(L?1:0)-(R?1:0):-curve(x); PAD.balance=U||D?(U?1:0)-(D?1:0):-curve(y);
    for(const k in now){ const w='_'+k; if(now[k]&&!was[w]&&!(menuA&&k==='ollie')&&!(menuB&&k==='grab')){ was[w]=true; api.press(k); } else if(!now[k]&&was[w]){ was[w]=false; api.release(k); } }
    if(!now.ollie) menuA=false; if(!now.grab) menuB=false; navHeld=''; return;
  }
  for(const k in now) if(was['_'+k]){ was['_'+k]=false; api.release(k); }
  PAD.turn=PAD.balance=0; menuA=now.ollie; menuB=now.grab;
  const t=performance.now(); if(t<lockUntil) return;
  const dir=now.up?'u':now.down?'d':now.left?'l':now.right?'r':'';
  if(dir!==navHeld){ navHeld=dir; navAt=t+380; if(dir) nav(dir); } else if(dir&&t>navAt){ navAt=t+130; nav(dir); }
  if(a){ const e=document.activeElement; if(items().includes(e)){ if(e.tagName==='BUTTON') e.click(); } else move(0,1); }
  else if(b) api.back(); else if(lb) api.tab(-1); else if(rb) api.tab(1);
};
let menuA=false, menuB=false;   // a button still held from a menu must not trigger a trick
const nav=d=>move(d==='l'?-1:d==='r'?1:0,d==='u'?-1:d==='d'?1:0);
})();
