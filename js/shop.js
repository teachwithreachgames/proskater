/* =========================================================================
   shop.js — the skate shop screen: pick a deck, a truck colour and a wheel
   colour, see it on a real board, and pay for what you don't own yet.
   Money and what you own live in career.js; prices are MONEY.parts there.
   ========================================================================= */
'use strict';
const SHOP={open:false,spin:0};
(function(){
const PARTS=[['deck','Deck'],['trucks','Trucks'],['wheels','Wheels']];
const $$=n=>'$'+n, minus=n=>'−$'+n;
/* ---------------- Donny, who works here ---------------- */
const DONNY={gender:'m',skin:'#d9a07a',hair:'buzz',hairColor:'#3f2a1e',beard:false,moustache:true,friendly:true,hat:'beanie',hatColor:'#17171a',top:'#2a9c93',pants:'#26262b',shoes:'#eeeae2'};
const LIKES={fox:'The fox! That one flies off the wall.',whale:'A whale in space. Good eye.',circuit:'Circuit Tree. Look at those roots!',koi:'Golden Koi. That’s my favourite.'};
let donny=null, sayT=0; const head=new V3();
function hire(){ if(donny) return; const C=LEVEL.clerk; donny={rig:null}; CHAR.extra('m').then(async r=>{ await r.setLook(DONNY); r.group.position.y=-r.L.sole; C.group.add(r.group); const c=r.clips.Idle_Loop; if(c) r.mixer.clipAction(c).play(); donny.rig=r; }).catch(e=>{ donny=null; console.error(e); }); }
function say(text){ const b=$('shSay'); b.lastElementChild.textContent=text; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); sayT=6; }
function placeDonny(dt){
  const C=LEVEL.clerk, side=innerWidth>900, b=$('shSay'), r=donny&&donny.rig, x=side?0.86:0.5, z=side?-0.75:-1.0;
  C.desk.position.set(x,0,z+0.45); sayT-=dt; b.hidden=!r||sayT<=0; if(!r) return;
  r.group.position.x=x; r.group.position.z=z; r.group.rotation.y=-0.32; r.mixer.update(dt);
  if(b.hidden) return; r.group.updateMatrixWorld(true); r.bones.Head.getWorldPosition(head); head.y+=side?0.33:-0.06; b.classList.toggle('below',!side);   // on a phone it sits under his chin
  head.project(camera);
  const w=b.offsetWidth/2+10; b.style.left=clamp((head.x+1)/2*innerWidth,w,innerWidth-w)+'px'; const y=(1-head.y)/2*innerHeight; b.style.top=(side?Math.max(b.offsetHeight+18,y):y+b.offsetHeight)+'px';
}

let sel=null, show=null, leave=null, note='', t=0, a=0;
const nameOf=(k,v)=>k==='deck'?(BOARD.DECKS.find(d=>d.id===v)||{name:'Deck'}).name:((k==='trucks'?BOARD.TRUCKS:BOARD.WHEELS).find(c=>c[1]===v)||['Colour'])[0];
function el(tag,cls,text){ const e=document.createElement(tag); if(cls) e.className=cls; if(text!=null) e.textContent=text; return e; }

/* ---------------- opening and leaving ---------------- */
SHOP.enter=function(then){
  leave=then; note=''; SHOP.spin=0; a=0; t=0;
  const now=CAREER.board(); sel=now.deck==='borrowed'?{deck:BOARD.DECKS[0].id,trucks:BOARD.TRUCKS[0][1],wheels:BOARD.WHEELS[0][1]}:Object.assign({},now);
  GAME.loadLevel('shop'); GAME.toScreen('shop');
  if(!show){ show=BOARD.make(); show.group.position.set(0,1.3,0); const tilt=new THREE.Group(); tilt.add(show.group); show.group.position.set(0,0,0); show.group.rotation.x=-Math.PI/2; tilt.position.set(0,1.36,0); show.turn=tilt; }
  scene.add(show.turn); show.set(sel); SHOP.open=true; hire();
  say(CAREER.hasBoard()?'Welcome back! How’s the board riding?':'Hey, I’m Donny! Pick your parts and I’ll build your board.');
  build(); paint(); $('shop').querySelector('.panel').scrollTop=0; const f=$('shBody').querySelector('[aria-checked="true"]'); if(f) f.focus({preventScroll:true});
};
SHOP.back=function(){ if(!SHOP.open) return false; SHOP.open=false; scene.remove(show.turn); leave(); return true; };

/* ---------------- the choices ---------------- */
function build(){
  const body=$('shBody'); body.innerHTML='';
  for(const [k,label] of PARTS){
    const g=el('div','cr-group'), h=el('div','lbl',label), v=el('span','cr-val'), p=el('span','sh-price'); v.id='shN-'+k; p.id='shP-'+k; h.append(' ',v,p);
    const row=el('div',k==='deck'?'sh-decks':'cr-row'); row.setAttribute('role','radiogroup'); row.setAttribute('aria-label',label);
    for(const o of k==='deck'?BOARD.DECKS.map(d=>[d.name,d.id]):k==='trucks'?BOARD.TRUCKS:BOARD.WHEELS){
      const b=el('button',k==='deck'?'sh-deck':'swatch'); b.type='button'; b.setAttribute('role','radio'); b.dataset.k=k; b.dataset.v=o[1]; b.title=o[0];
      if(k==='deck'){ const w=el('span','sh-art'), i=el('img'); i.alt=''; w.append(i); b.append(w,el('span','sh-dn',o[0])); BOARD.image(o[1]).then(s=>{ i.src=s; }).catch(e=>console.error(e)); }
      else b.style.setProperty('--c',o[1]);
      b.onclick=()=>{ sel[k]=o[1]; note=''; show.set(sel); paint(); if(k==='deck'&&LIKES[o[1]]) say(LIKES[o[1]]); };
      row.append(b);
    }
    g.append(h,row); body.append(g);
  }
}

/* ---------------- the bill ---------------- */
const same=()=>{ const n=CAREER.board(); return PARTS.every(([k])=>n[k]===sel[k]); };
function paint(){
  const B=CAREER.bill(sel);
  for(const b of $('shBody').querySelectorAll('button')){ const {k,v}=b.dataset, own=CAREER.owns(k,v), on=sel[k]===v; b.setAttribute('aria-checked',String(on)); b.classList.toggle('own',own); b.setAttribute('aria-label',b.title+(own?', you own this':'')); }
  for(const [k] of PARTS){ $('shN-'+k).textContent=nameOf(k,sel[k]); $('shP-'+k).textContent=CAREER.owns(k,sel[k])?'You own this':B.free?'Paid for':$$(CAREER.MONEY.parts[k]); }
  const s=$('shBill'); s.innerHTML=''; const line=(x,y,c)=>s.append(el('dt',c,x),el('dd',c,y));
  line('Money you have',$$(B.have)); if(B.total){ line('This order',minus(B.total)); if(B.left>=0) line('Money left',$$(B.left),'tot'); }
  const n=$('shNote'); n.className='sh-note'; let m=note;
  if(!m){
    if(!CAREER.started()&&B.left<0) m='Look around all you like. You earn money for parts in Career.';
    else if(B.free) m='You already paid for your new board. Pick the parts you want.';
    else if(B.left<0){ m='You need '+$$(-B.left)+' more. '+(CAREER.hasBoard()?'Pick fewer new parts, or come back after another week of work.':'Come back after another week of work.'); n.classList.add('warn'); }
    else if(B.total&&B.entry&&B.left<B.entry){ m='Careful! The contest costs '+$$(B.entry)+'. If you buy this, you’ll have to work another week to pay for it.'; n.classList.add('warn'); }
    else if(!B.total&&!same()) m='You own all of these parts, so switching is free.';
  }
  n.textContent=m; n.hidden=!m;
  const go=$('shBuy'), done=!B.items.length&&same(); go.disabled=B.left<0; go.textContent=done?'Leave the shop':B.total?'Buy for '+$$(B.total):B.free?'Get this board':'Use this setup';
  $('shLeave').hidden=done;
}
$('shBuy').onclick=()=>{
  const B=CAREER.bill(sel); if(!B.items.length&&same()){ SHOP.back(); return; }
  if(!CAREER.buy(sel)) return; GAME.blip('chime'); a=0; SHOP.spin+=Math.PI*2;
  note=B.items.length?(B.first?'It’s yours! Your new board is ready to ride.':'Done! Your new parts are on your board.'):'Done! Your board is set up.'; paint(); if(B.items.length) say(B.first?'All built. Go have fun out there!':'Nice pick. I’ll put that on for you.'); $('shBuy').focus({preventScroll:true});
};
$('shLeave').onclick=()=>SHOP.back();
addEventListener('keydown',e=>{ if(e.code==='Escape'&&SHOP.open){ e.stopImmediatePropagation(); SHOP.back(); } },true);

/* ---------------- the board on show: turns by itself, drag to spin it ---------------- */
SHOP.frame=function(dt){
  t+=dt; SHOP.spin+=PAD.look*2.6*dt; a+=(SHOP.spin-a)*(1-Math.exp(-5*dt));
  show.turn.rotation.y=-0.32+Math.sin(t*0.6)*0.42+a; show.turn.position.y=1.36+Math.sin(t*1.3)*0.012;
  placeDonny(dt);
};
let drag=null; const area=$('shop');
area.addEventListener('pointerdown',e=>{ if(e.target!==area) return; drag=e.clientX; area.setPointerCapture(e.pointerId); });
area.addEventListener('pointermove',e=>{ if(drag===null) return; SHOP.spin+=(e.clientX-drag)*0.012; drag=e.clientX; });
for(const n of ['pointerup','pointercancel']) area.addEventListener(n,()=>{ drag=null; });
{ const p=HOOK.back; HOOK.back=()=>SHOP.back()||(p?p():false); }
})();
