/* =========================================================================
   board.js — the skateboard: what you can put on it, and building one.
   The model is assets/board.glb. Deck graphics are assets/decks/*.jpg, lying
   on their side with the nose of the board to the right (1280 × 334).

   To add a deck: save the .jpg, run "node tools/pack-models.js", and add a
   line to DECKS. To add a truck or wheel colour, just add it to the list.
   ========================================================================= */
'use strict';
const DECK_DATA={};           // filled by js/decks/*.js
const BOARD={
  DECKS:[{id:'fox',name:'Crystal Fox'},{id:'whale',name:'Star Whale'},{id:'circuit',name:'Circuit Tree'},{id:'koi',name:'Golden Koi'}],
  TRUCKS:[['Silver','#c9ccd4'],['Black','#26272c'],['White','#f0eee8'],['Red','#c22230'],['Gold','#d9a534'],['Green','#2f9a55'],['Blue','#2a62cf'],['Purple','#7a44c4']],
  WHEELS:[['White','#f3efe4'],['Black','#26272c'],['Red','#d42a35'],['Orange','#f0792a'],['Yellow','#f5cf3a'],['Green','#4fc05c'],['Teal','#2ec4b6'],['Blue','#3478e0'],['Purple','#8a55d6'],['Pink','#f277ad']],
  BORROWED:{deck:'borrowed',trucks:'#c9ccd4',wheels:'#f3efe4'},      // what you ride until you buy your own
  RIDE:0.083,                 // how high the board's turning point sits above the ground
  TOP:-0.001,                 // where feet stand, measured from that point
};
(function(){
if(typeof THREE==='undefined') return;

/* ---------------- deck graphics ---------------- */
const files={}, maps={};
BOARD.image=id=>files[id]||(files[id]=new Promise((ok,no)=>{ const s=document.createElement('script'); s.src='js/decks/'+id+'.js'; s.onload=()=>ok(DECK_DATA[id]); s.onerror=()=>{ delete files[id]; s.remove(); no(new Error('Missing js/decks/'+id+'.js')); }; document.head.appendChild(s); }));
const graphic=id=>maps[id]||(maps[id]=BOARD.image(id).then(src=>new Promise((ok,no)=>{ const i=new Image(); i.onload=()=>{ const t=new THREE.Texture(i); t.encoding=THREE.sRGBEncoding; t.anisotropy=MAXANI; t.flipY=false; t.needsUpdate=true; ok(t); }; i.onerror=no; i.src=src; })).catch(e=>{ delete maps[id]; throw e; }));

/* ---------------- shared looks ---------------- */
function draw(w,h,f){ const c=document.createElement('canvas'); c.width=w; c.height=h; f(c.getContext('2d')); return c; }
let shared=null;
function looks(){
  if(shared) return shared;
  const r=rng(5), grip=canvasTex(draw(128,128,x=>{ for(let i=0;i<128;i++) for(let j=0;j<128;j++){ const v=22+r()*30|0; x.fillStyle=`rgb(${v},${v},${v+2})`; x.fillRect(i,j,1,1); } }));
  const ply=canvasTex(draw(8,70,x=>['#d6b384','#8a5a3c','#e0c094','#1e293b','#e0c094','#8a5a3c','#d6b384'].forEach((c,i)=>{ x.fillStyle=c; x.fillRect(0,i*10,8,10); })));
  // a soft room for metal to reflect, used by the board only
  const room=new THREE.CanvasTexture(draw(256,128,x=>{ const g=x.createLinearGradient(0,0,0,128); g.addColorStop(0,'#ffffff'); g.addColorStop(0.45,'#a9b4c4'); g.addColorStop(0.55,'#6b6660'); g.addColorStop(1,'#2a2724'); x.fillStyle=g; x.fillRect(0,0,256,128); x.fillStyle='#fff'; for(const p of [20,110,190]) x.fillRect(p,14,34,20); }));
  room.mapping=THREE.EquirectangularReflectionMapping; room.encoding=THREE.sRGBEncoding; const pm=new THREE.PMREMGenerator(renderer), env=pm.fromEquirectangular(room).texture; pm.dispose(); room.dispose();
  const M=o=>new THREE.MeshStandardMaterial(o);
  return shared={env,grip:M({map:grip,roughness:1}),edge:M({map:ply,roughness:0.65}),steel:M({vertexColors:true,metalness:0.9,roughness:0.28,envMap:env,envMapIntensity:0.9}),plastic:M({vertexColors:true,roughness:0.5})};
}

/* ---------------- one board ----------------
   Returns a group right away; the parts appear in it when the model has loaded.
   set({deck,trucks,wheels}) changes how it looks. "deckOnly" leaves off the trucks and wheels. */
BOARD.make=function(deckOnly){
  const L=looks(), group=new THREE.Group(), b={group}; let want='';
  const mats={graphic:new THREE.MeshStandardMaterial({color:col('#d9b98a'),roughness:0.42}),truck:new THREE.MeshStandardMaterial({metalness:0.55,roughness:0.36,envMap:L.env,envMapIntensity:0.8}),wheel:new THREE.MeshStandardMaterial({roughness:0.42}),grip:L.grip,edge:L.edge,steel:L.steel,plastic:L.plastic};
  b.set=function(o){
    mats.truck.color.copy(col(o.trucks||BOARD.BORROWED.trucks)); mats.wheel.color.copy(col(o.wheels||BOARD.BORROWED.wheels));
    if(want===o.deck) return; const id=want=o.deck;
    graphic(id).then(t=>{ if(want!==id) return; const first=!mats.graphic.map; mats.graphic.map=t; mats.graphic.color.setRGB(1,1,1); if(first) mats.graphic.needsUpdate=true; }).catch(e=>console.error(e));
  };
  b.ready=CHAR.loadModel('board').then(g=>{ g.scene.traverse(o=>{ if(!o.isMesh||!mats[o.material.name]) return; const n=o.material.name; if(deckOnly&&!['graphic','grip','edge'].includes(n)) return; const m=mesh(o.geometry,mats[n]); m.position.y=-BOARD.RIDE; group.add(m); }); });
  b.ready.catch(e=>console.error(e));
  return b;
};
})();
