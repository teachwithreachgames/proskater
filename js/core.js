/* =========================================================================
   core.js — shared helpers, renderer/scene/camera, procedural textures and
   geometry builders used by every level. Loaded as a classic script, so the
   top-level names below are visible to the other game files.
   ========================================================================= */
'use strict';
const $=id=>document.getElementById(id);
if(typeof THREE==='undefined'){ $('loadErr').hidden=false; $('menu').hidden=true; throw new Error('three.js failed to load'); }

/* ---------------- math helpers ---------------- */
const V3=THREE.Vector3;
const col=h=>new THREE.Color(h).convertSRGBToLinear();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=a=>{a=(a+Math.PI)%(2*Math.PI); if(a<0)a+=2*Math.PI; return a-Math.PI;};
const lerpAngle=(a,b,t)=>a+wrap(b-a)*t;
const fmt=n=>Math.round(n).toLocaleString('en-US');
const TAU=Math.PI*2;
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const UP=new V3(0,1,0), DOWN=new V3(0,-1,0);

/* ---------------- physics constants ---------------- */
const G=14, STEP=0.45, SPIN=7.4;

/* ---------------- level registry ----------------
   Each file in js/levels/ adds one entry to LEVELS. A level provides:
     id, name, tag, eyebrow, lede     – menu text
     H(x,z)                           – ground height (30 = solid wall)
     rails[]                          – grindable segments {id,a,b,...}; reach = how far away it catches (default 0.8 m)
     letters[]                        – S-K-A-T-E positions
     goals {hs,pro,combo,rail:{label,ids}}
     spawn [x,z], spawnYaw, bounds {x,z}, ceiling (optional)
     optional: ceilingAt(x,z)         – roof height that varies (Infinity = open sky)
               rough(x,z)             – extra rolling drag, e.g. grass
               box {x0,x1,z0,z1}      – camera limits when the level isn't centred
               tape {p:[x,y,z]}       – hidden camcorder tape; adds a "find it" goal
               npc                    – someone to talk to (see sidequest.js)
               lessons[]              – step-by-step lessons shown in free skate (see culdesac.js)
               stamp                  – camcorder-style date in the corner
               hidden                 – leave it out of the free-skate list (career only)
               job                    – a job run by career.js (see route.js)
               innerWalls             – keep the camera from passing through walls
     env {fog:[color,near,far], background, exposure}
     build(group) → {sky?, update?(dt,now,pos)} – adds meshes/lights to the group  */
const LEVELS={};
const LEVEL_ORDER=[];
function registerLevel(L){ prepRails(L.rails); LEVELS[L.id]=L; LEVEL_ORDER.push(L.id); }
const HOOK={};  // career.js fills these in; game.js calls them
let LEVEL=null; // the level currently loaded; set by game.js

function H(x,z){ return LEVEL.H(x,z); }
function ceilAt(x,z){ return LEVEL.ceilingAt?LEVEL.ceilingAt(x,z):(LEVEL.ceiling||Infinity); }
function normalAt(x,z,out){
  const e=0.04,h=H(x,z);
  const a=(H(x+e,z)-h)/e, b=(h-H(x-e,z))/e, c=(H(x,z+e)-h)/e, d=(h-H(x,z-e))/e;
  const gx=Math.abs(a)<Math.abs(b)?a:b, gz=Math.abs(c)<Math.abs(d)?c:d;
  return out.set(-gx,1,-gz).normalize();
}
function wallNormal(x,z,out){
  // thin walls (rink boards) can sit entirely between the two samples, so look closer if nothing shows up
  for(const e of [0.3,0.14,0.06]){ out.set(H(x+e,z)-H(x-e,z),0,H(x,z+e)-H(x,z-e)); if(out.lengthSq()>1e-6) return out.normalize(); }
  return out.set(0,0,0);
}
function reflect(v,wn,e){ const d=v.x*wn.x+v.z*wn.z; if(d>0){ v.x-=(1+e)*d*wn.x; v.z-=(1+e)*d*wn.z; } }

/* Quarter-pipe profile: height at distance d from where the curve starts. */
function makeQP(R,DMAX){ const HTOP=R-Math.sqrt(R*R-DMAX*DMAX); const f=d=>{ if(d<=0) return 0; if(d<DMAX) return R-Math.sqrt(R*R-d*d); return HTOP; }; f.HTOP=HTOP; f.R=R; f.DMAX=DMAX; return f; }

function prepRails(rails){ for(const r of rails){ r.A=new V3(...r.a); r.Bv=new V3(...r.b); r.d=r.Bv.clone().sub(r.A); r.len=r.d.length(); r.d.normalize(); if(r.inward) r.inw=new V3(...r.inward); }
  // rails sharing a "chain" name are joined end to end, so a grind carries on through bends and kinks
  for(const r of rails) if(r.chain) for(const q of rails) if(q!==r&&q.chain===r.chain&&r.Bv.distanceTo(q.A)<0.01){ r.next=q; q.prev=r; } }

/* ---------------- renderer & scene ---------------- */
const canvas=$('game');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputEncoding=THREE.sRGBEncoding;
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.08;
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(68,1,0.1,1200);
const MAXANI=renderer.capabilities.getMaxAnisotropy();
function resize(){ const w=innerWidth,h=innerHeight; renderer.setSize(w,h,false); camera.aspect=w/h; camera.fov=w/h<1?82:66; camera.updateProjectionMatrix(); }
addEventListener('resize',resize); resize();

function mat(hex,o){ return new THREE.MeshStandardMaterial(Object.assign({color:col(hex),roughness:0.8,metalness:0},o||{})); }
function mesh(g,m,shadow=true){ const x=new THREE.Mesh(g,m); x.castShadow=shadow; x.receiveShadow=true; return x; }
function canvasTex(c,repeat){ const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=MAXANI; t.encoding=THREE.sRGBEncoding; if(repeat) t.repeat.set(repeat[0],repeat[1]); return t; }
function boxUV(g,w,h,d,s=0.25){ const uv=g.attributes.uv; const dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]]; for(let f=0;f<6;f++) for(let i=0;i<4;i++){ const j=f*4+i; uv.setXY(j,uv.getX(j)*dims[f][0]*s,uv.getY(j)*dims[f][1]*s);} uv.needsUpdate=true; return g; }
function scaleUV(g,s){ const uv=g.attributes.uv; for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*s,uv.getY(i)*s); uv.needsUpdate=true; return g; }

/* ---------------- shared procedural textures ---------------- */
function makeConcrete(base,joints,seed){
  const s=512,c=document.createElement('canvas'); c.width=c.height=s; const x=c.getContext('2d'); const r=rng(seed);
  x.fillStyle=base; x.fillRect(0,0,s,s);
  const img=x.getImageData(0,0,s,s), d=img.data;
  for(let i=0;i<d.length;i+=4){ const n=(r()-0.5)*26; d[i]+=n; d[i+1]+=n; d[i+2]+=n; }
  x.putImageData(img,0,0);
  for(let i=0;i<14;i++){ const px=r()*s,py=r()*s,rad=30+r()*110; const g=x.createRadialGradient(px,py,0,px,py,rad); const dark=r()<0.7; g.addColorStop(0,dark?'rgba(30,20,20,.10)':'rgba(255,250,240,.08)'); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(0,0,s,s); }
  x.strokeStyle='rgba(40,30,30,.35)'; x.lineWidth=1;
  for(let i=0;i<4;i++){ let px=r()*s,py=r()*s; x.beginPath(); x.moveTo(px,py); for(let k=0;k<7;k++){ px+=(r()-0.5)*50; py+=(r()-0.5)*50; x.lineTo(px,py);} x.stroke(); }
  if(joints){ x.fillStyle='rgba(38,30,28,.55)'; x.fillRect(0,0,s,3); x.fillRect(0,0,3,s); x.fillStyle='rgba(255,255,255,.08)'; x.fillRect(0,3,s,1); x.fillRect(3,0,1,s); }
  return canvasTex(c);
}
function makeWood(seed=7){
  const c=document.createElement('canvas'); c.width=c.height=256; const x=c.getContext('2d'); const r=rng(seed);
  for(let i=0;i<8;i++){ const y=i*32; const t=r(); x.fillStyle=`rgb(${168+t*30|0},${118+t*24|0},${72+t*18|0})`; x.fillRect(0,y,256,32);
    x.strokeStyle='rgba(90,55,30,.25)'; for(let k=0;k<5;k++){ x.beginPath(); const yy=y+4+r()*24; x.moveTo(0,yy); for(let px=0;px<=256;px+=32) x.lineTo(px,yy+(r()-0.5)*3); x.stroke(); }
    x.fillStyle='rgba(50,30,20,.55)'; x.fillRect(0,y,256,2);
    x.fillStyle='rgba(60,60,70,.8)'; for(const px of [14,128,242]){ x.beginPath(); x.arc(px,y+9,1.6,0,TAU); x.arc(px,y+23,1.6,0,TAU); x.fill(); } }
  return canvasTex(c);
}
function makeLetter(ch){
  const c=document.createElement('canvas'); c.width=c.height=256; const x=c.getContext('2d');
  x.font='190px Bungee, Impact, sans-serif'; x.textAlign='center'; x.textBaseline='middle';
  x.lineJoin='round'; x.lineWidth=26; x.strokeStyle='#1d1430'; x.strokeText(ch,128,140);
  const g=x.createLinearGradient(0,40,0,230); g.addColorStop(0,'#fff3a6'); g.addColorStop(1,'#ffb020'); x.fillStyle=g; x.fillText(ch,128,140);
  const t=new THREE.CanvasTexture(c); t.encoding=THREE.sRGBEncoding; return t;
}

/* ---------------- shared geometry builders ---------------- */
// Extrudes a 2D profile (x,y points) along z from 0 to L. Used for ramps and decks.
function ribbon(pts,L){
  const pos=[],nor=[],uv=[],idx=[]; let s=0;
  for(let i=0;i<pts.length;i++){
    if(i>0) s+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
    const a=pts[Math.max(0,i-1)], b=pts[Math.min(pts.length-1,i+1)];
    let tx=b[0]-a[0], ty=b[1]-a[1]; const l=Math.hypot(tx,ty)||1; tx/=l; ty/=l;
    for(const z of [0,L]){ pos.push(pts[i][0],pts[i][1],z); nor.push(-ty,tx,0); uv.push(s/4,z/4); }
  }
  for(let i=0;i<pts.length-1;i++){ const a=i*2,b=a+1,c=a+2,d=a+3; idx.push(a,b,c,b,d,c); }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(idx); return g;
}
function cyl(a,b,r,m,seg=10){ const A=new V3(...a),Bq=new V3(...b); const len=A.distanceTo(Bq); const me=mesh(new THREE.CylinderGeometry(r,r,len,seg),m); me.position.copy(A).add(Bq).multiplyScalar(0.5); me.quaternion.setFromUnitVectors(UP,Bq.clone().sub(A).normalize()); return me; }
// Wedge-shaped kicker: rises 0→h over length 4 along local +x, width w along +z.
function kickerGeo(h,w){ const ks=new THREE.Shape(); ks.moveTo(0,0); for(let i=1;i<=14;i++){ const s=4*i/14; ks.lineTo(s,h*(s/4)*(s/4)); } ks.lineTo(4,0); ks.closePath(); return scaleUV(new THREE.ExtrudeGeometry(ks,{depth:w,bevelEnabled:false}),0.25); }
// Chunky little early-2000s handheld camcorder: the hidden tape. About 0.9 m long so it reads from a distance.
function makeCamcorder(){
  const o=new THREE.Group(), sil=mat('#b9bdc4',{metalness:0.55,roughness:0.35}), dk=mat('#26282e',{roughness:0.55}), bk=mat('#0e0f12',{roughness:0.25});
  const bx=(w,h,d,x,y,z,m)=>{ const q=mesh(new THREE.BoxGeometry(w,h,d),m); q.position.set(x,y,z); o.add(q); return q; }, rd=(r0,r1,l,x,y,z,m)=>{ const q=mesh(new THREE.CylinderGeometry(r0,r1,l,24),m); q.rotation.x=Math.PI/2; q.position.set(x,y,z); o.add(q); return q; };
  bx(0.26,0.34,0.56,0,0,0,sil); bx(0.265,0.1,0.565,0,-0.1,0,dk); bx(0.2,0.12,0.34,0,0.21,-0.06,sil);
  rd(0.135,0.135,0.2,0,0.02,0.36,dk); rd(0.15,0.15,0.05,0,0.02,0.46,sil); rd(0.11,0.11,0.01,0,0.02,0.487,mat('#27405f',{metalness:0.6,roughness:0.08}));
  rd(0.055,0.065,0.2,0,0.22,-0.32,dk); bx(0.1,0.03,0.03,0,0.3,0.06,bk);                                      // eyepiece, zoom switch
  const f=new THREE.Group(); f.position.set(0.14,0.05,0.2); f.rotation.y=-1.15; const s=mesh(new THREE.BoxGeometry(0.03,0.26,0.36),dk); s.position.z=-0.18; f.add(s); const p=new THREE.Mesh(new THREE.BoxGeometry(0.034,0.2,0.28),new THREE.MeshBasicMaterial({color:col('#7fd0ff')})); p.position.z=-0.18; f.add(p); o.add(f);   // flip-out screen
  const st=mesh(new THREE.TorusGeometry(0.2,0.025,8,20,Math.PI),dk); st.rotation.set(0,Math.PI/2,-Math.PI/2); st.scale.set(1.15,1,1); st.position.set(-0.13,-0.02,0); st.rotation.set(0,0,0); st.rotation.set(Math.PI/2,0,Math.PI/2); o.add(st);                 // hand strap
  const led=new THREE.Mesh(new THREE.SphereGeometry(0.024,10,8),new THREE.MeshBasicMaterial({color:col('#ff2a2a')})); led.position.set(0.07,0.13,0.29); o.add(led); o.userData.led=led;
  return o;
}
// Standard grindable rail with support posts, drawn from a rail definition.
function addRailMesh(group,r,m,posts){
  group.add(cyl(r.a,r.b,r.r||0.035,m));
  const p=new V3();
  for(let i=0;i<posts;i++){ const t=clamp(posts===1?0.5:i/(posts-1),0.03,0.97); p.copy(r.A).lerp(r.Bv,t); group.add(cyl([p.x,H(p.x,p.z),p.z],[p.x,p.y,p.z],0.03,m,8)); }
}
