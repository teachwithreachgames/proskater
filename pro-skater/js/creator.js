/* =========================================================================
   creator.js — create-a-skater: 1 body, 2 look, 3 style. Opens on the first
   visit and from "Edit skater" on the main menu.
   ========================================================================= */
'use strict';
const CREATOR={open:false,step:0,spin:0,look:null};
(function(){
const STEPS=['Body','Look','Style'];
let done=null, canCancel=false, before=null; const drafts={};   // each body remembers its own choices while you switch

function el(tag,cls,text){ const e=document.createElement(tag); if(cls) e.className=cls; if(text!=null) e.textContent=text; return e; }
function apply(){ SK.setLook(Object.assign({},CREATOR.look)).then(()=>{ $('crWait').hidden=true; }).catch(e=>{ console.error(e); $('crWait').hidden=false; $('crWait').textContent='The skater model didn’t load. Check that the js/models folder is next to the game, then reload.'; }); }
function radio(group,label,value,make){
  const wrap=el('div','cr-group'), h=el('div','lbl',label), name=el('span','cr-val'); h.append(' ',name); wrap.append(h);
  const row=el('div','cr-row'); row.setAttribute('role','radiogroup'); row.setAttribute('aria-label',label); wrap.append(row);
  const paint=()=>{ row.querySelectorAll('button').forEach(b=>{ const on=b.dataset.v===String(CREATOR.look[value]); b.setAttribute('aria-checked',String(on)); if(on) name.textContent=group==='swatch'?b.title:''; }); };
  make((v,text,color)=>{ const b=el('button',group,color?null:text); b.type='button'; b.setAttribute('role','radio'); b.dataset.v=String(v); if(color){ b.style.setProperty('--c',color); b.title=text; b.setAttribute('aria-label',text); }
    b.onclick=()=>{ CREATOR.look[value]=v; paint(); apply(); }; row.append(b); });
  paint(); return wrap;
}
const swatches=(label,key,list)=>radio('swatch',label,key,add=>list.forEach(([n,c])=>add(c,n,c)));

function render(){
  const s=CREATOR.step, body=$('crBody'), l=CREATOR.look; body.innerHTML='';
  $('crTitle').textContent=['Create your skater','Pick a look','Pick your style'][s];
  $('crSteps').innerHTML=''; STEPS.forEach((n,i)=>{ const b=el('button','cr-step',(i+1)+' '+n); b.type='button'; if(i===s) b.setAttribute('aria-current','step'); b.onclick=()=>go(i); $('crSteps').append(b); });
  if(s===0){
    const g=el('div','cr-bodies'); g.setAttribute('role','radiogroup'); g.setAttribute('aria-label','Skater');
    for(const [v,n] of [['m','Male'],['f','Female']]){ const b=el('button','lvl cr-body'); b.type='button'; b.setAttribute('role','radio'); b.setAttribute('aria-checked',String(l.gender===v)); b.append(el('span','lvl-name',n));
      b.onclick=()=>{ if(CREATOR.look.gender!==v){ const old=CREATOR.look; drafts[old.gender]=old; CREATOR.look=Object.assign({},drafts[v]||CHAR.DEFAULTS[v],{name:old.name,stance:old.stance}); if(!drafts[v]) CREATOR.look.skin=old.skin; $('crWait').hidden=false; $('crWait').textContent='Loading…'; apply(); } g.querySelectorAll('button').forEach(x=>x.setAttribute('aria-checked',String(x===b))); };
      g.append(b); }
    body.append(g);
    body.append(radio('chip','Stance','stance',add=>{ add('regular','Regular (left foot forward)'); add('goofy','Goofy (right foot forward)'); }));
    const w=el('label','cr-group'); w.append(el('span','lbl','Name (optional)')); const i=el('input','cr-name'); i.maxLength=16; i.value=l.name; i.autocomplete='off'; i.spellcheck=false; i.oninput=()=>{ CREATOR.look.name=i.value; }; i.onkeydown=e=>{ if(e.key==='Enter') go(1); }; w.append(i); body.append(w);
  } else if(s===1){
    body.append(swatches('Skin','skin',CHAR.SKIN));
    body.append(radio('chip','Hair','hair',add=>CHAR.HAIR.forEach(h=>add(h.id,h.name))));
    if(l.gender==='m') body.append(radio('chip','Beard','beard',add=>{ add(false,'None'); add(true,'Full beard'); }));
    body.append(swatches('Hair colour','hairColor',CHAR.HAIR_COL));
  } else {
    body.append(swatches('T-shirt','top',CHAR.CLOTH)); body.append(swatches('Pants','pants',CHAR.PANTS)); body.append(swatches('Shoes','shoes',CHAR.CLOTH));
  }
  $('crNext').textContent=s<2?'Next: '+STEPS[s+1]:'Save skater';
  $('crBack').textContent=s?'Back':'Cancel'; $('crBack').hidden=!s&&!canCancel;
}
function go(i){
  if(i>2){ finish(); return; }
  if(i<0){ if(canCancel){ CREATOR.look=before; close(false); } return; }
  CREATOR.step=i; CREATOR.spin=0; render(); const f=$('crBody').querySelector('[aria-checked="true"]')||$('crNext'); f.focus({preventScroll:true}); $('crBody').parentElement.scrollTop=0;
}
function finish(){ CREATOR.look.name=CREATOR.look.name.trim(); CHAR.save(CREATOR.look); close(true); }
function close(saved){ CREATOR.open=false; $('creator').hidden=true; SK.setIdle(false); SK.setLook(CREATOR.look).catch(()=>{}); done(CREATOR.look,saved); }

CREATOR.start=function(look,cancel,cb){
  done=cb; canCancel=cancel; before=Object.assign({},look); CREATOR.look=Object.assign({},look); delete drafts.m; delete drafts.f;
  CREATOR.open=true; $('creator').hidden=false; $('crWait').hidden=!!SK.rig; $('crWait').textContent='Loading…'; SK.setIdle(true); go(0); apply();
};
CREATOR.back=()=>go(CREATOR.step-1);
CREATOR.tab=d=>{ const i=CREATOR.step+d; if(i>=0&&i<=2) go(i); };
$('crNext').onclick=()=>go(CREATOR.step+1);
$('crBack').onclick=CREATOR.back;

/* drag anywhere beside the panel to turn the skater around */
let drag=null; const area=$('creator');
area.addEventListener('pointerdown',e=>{ if(e.target!==area) return; drag=e.clientX; area.setPointerCapture(e.pointerId); });
area.addEventListener('pointermove',e=>{ if(drag===null) return; CREATOR.spin+=(e.clientX-drag)*0.01; drag=e.clientX; });
for(const n of ['pointerup','pointercancel']) area.addEventListener(n,()=>{ drag=null; });
})();
