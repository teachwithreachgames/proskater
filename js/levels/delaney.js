/* =========================================================================
   Delaney — the skatepark behind Delaney Arena in Thunder Bay, with the arena
   itself. The garage door starts closed: grind the yellow pipe beside it into
   the green button and it rolls up, so you can skate the bare rink floor.

   Layout (top view, +x right/east, +z down the page, away from the arena):
     z = -66 … 0    the arena (x ±18); rink boards inside, vert half pipe at the far end
     z =   0 … 12   pavement in front of the garage door
     z =  12 … 67   the park (x ±21.8); pyramid and kicker line up with the door
     z =  67 … 93   grass landing behind the kicker
   Real layout, sizes estimated from photos and stretched about 30% for game speed.
   ========================================================================= */
(function(){
'use strict';
if(typeof THREE==='undefined') return;

/* ---------------- dimensions ---------------- */
const AW=18, AZ=-66, DOOR=3, DOORH=4.6, EAVE=9.5, PEAK=13.5;     // arena shell
const RX=13.2, RZ0=-62, RZ1=-6, RR=8, BOARD=1.07, GATE=2.6;       // rink boards
const PX=21.8, PZ0=12, PZ1=67;                                    // park pavement
const WX0=-34, WX1=44, WZ1=93, DROP=0.6;                          // edge of the playable grass; east side sits lower
const HP={z0:-57.6,z1:-43.6,flat:3,q:makeQP(4.2,4.14),deck:2};    // vert half pipe
const HC=HP.flat+HP.q.DMAX, HD=HC+HP.deck, HT=HP.q.HTOP;
const FB={x:3,z0:-38,z1:-26,w:2.4,h:0.7};                         // centre funbox
const PYR={z:37.6,r:5.6,t:1.8,h:1.2}, HILL={x:-15,z:51.2,rx:4.4,rz:6,h:1.5};
const TAPE=[7,1.2,-64];                                           // the dark gap behind the rink
const SUND=new V3(-0.62,0.72,0.42).normalize();

const ss=(a,b,x)=>{ x=clamp((x-a)/(b-a),0,1); return x*x*(3-2*x); };
const inBox=(x,z,x0,x1,z0,z1)=>x>=x0&&x<=x1&&z>=z0&&z<=z1;
const land=x=>-DROP*clamp((x-PX)/8.6,0,1);                        // the ground falls away towards the road
const ledgeTop=x=>0.55-0.8*clamp((x-24.8)/5.6,0,1);
function rink(x,z){ const cz=(RZ0+RZ1)/2, hx=RX-RR, hz=(RZ1-RZ0)/2-RR, dx=Math.abs(x)-hx, dz=Math.abs(z-cz)-hz; return Math.hypot(Math.max(dx,0),Math.max(dz,0))+Math.min(Math.max(dx,dz),0)-RR; }

/* ---------------- the garage door and the tournament dressing ----------------
   door.set(open, now) rolls the door; now=true skips the animation. js/game.js decides when it starts closed.
   expo(true) puts out the crowd, the judges and the banners for the tournament. */
const door={open:false,k:0,set(v,snap){ door.open=v; if(snap) door.k=v?1:0; }};
let show=false, stage=null;
const CROWD=[[-34,-28,15,64],[-19,19,87.5,93],[13.6,17.6,-61,-44.5],[-13,13,-65.6,-62.6]], JUDGE=[7.6,12.4,0,2.1];   // [x0,x1,z0,z1]

/* ---------------- physics height field ---------------- */
function indoors(x,z){
  const ax=Math.abs(x);
  if(show) for(const c of CROWD) if(inBox(x,z,...c)) return 30;
  if(z>-0.5) return ax<DOOR&&door.open?0:30;
  if(ax>=AW-0.4||z<=AZ+0.4) return 30;
  const s=rink(x,z);
  if(Math.abs(s)<0.13&&!(z>-7&&ax<GATE)) return BOARD;
  if(s>0){
    if(z>=-50&&z<=-20&&x<=-14.4) return x>-15.5?0.5:x>-16.6?1:1.5;                 // bleachers
    if(inBox(x,z,15,15.7,-42,-35)||inBox(x,z,15,15.7,-33,-26)) return 0.5;         // player benches
    return 0;
  }
  if(z>=HP.z0&&z<=HP.z1&&ax<=HD) return ax<=HP.flat?0:ax<HC?HP.q(ax-HP.flat):HT;   // half pipe
  if(ax<=FB.x&&z>=FB.z0&&z<=FB.z1) return FB.h*Math.min(1,(z-FB.z0)/FB.w,(FB.z1-z)/FB.w);
  if(inBox(x,z,7.8,10.2,-37.6,-26.8)) return 0.3;                                  // manual pad
  if(x>=-9.4&&x<=-5.8){
    if(z<=-11&&z>=-15){ const t=(-11-z)/4; return 1.5*t*t; }                       // kicker
    if(inBox(x,z,-8.9,-6.3,-21.4,-16.6)) return z<-19.6?1.3:1.9;                   // ice resurfacer
  }
  return 0;
}
function heightAt(x,z){
  if(z<0) return indoors(x,z);
  if(x<=WX0||x>=WX1||z>=WZ1) return 30;
  if(show){ for(const c of CROWD) if(inBox(x,z,...c)) return 30; if(inBox(x,z,...JUDGE)) return 30; }
  if(Math.abs(Math.abs(x)-3.9)<0.17&&Math.abs(z-0.9)<0.17) return 1;               // door bollards
  if(z<PZ0) return land(x);
  if(z>=PYR.z-PYR.r&&z<=PYR.z+PYR.r&&Math.abs(x)<=PYR.r) return PYR.h*Math.min(1,(PYR.r-Math.max(Math.abs(x),Math.abs(z-PYR.z)))/(PYR.r-PYR.t));
  if(inBox(x,z,-18.7,-17.3,17,23.5)) return 0.6;                                   // grind box
  if(z>=63&&z<=67&&Math.abs(x)<=2.6){ const t=(z-63)/4; return 1.8*t*t; }          // kicker ramp, open at the back
  const d=Math.hypot((x-HILL.x)/HILL.rx,(z-HILL.z)/HILL.rz); if(d<1) return HILL.h*(1-ss(0.22,1,d));
  if(x>=PX&&x<=30.4&&z>=25.4&&z<=26.8) return ledgeTop(x);                         // entrance ledge
  return land(x);
}
function roofAt(x,z){ if(z>=0) return Infinity; if(z>-0.5) return DOORH; return EAVE+(PEAK-EAVE)*(1-Math.abs(x)/AW)-0.4; }
function rough(x,z){
  if(z<PZ0) return z>=0&&Math.abs(x)>PX?1.15:0;
  if(z<=PZ1&&Math.abs(x)<=PX) return 0;
  if(x>=30.4&&x<=39.4&&z>=21&&z<=31.4) return 0;                                   // lower slab
  if(x>=PX&&x<=30.4&&z>=25.4&&z<=26.8) return 0;
  return 1.15;
}

/* ---------------- rails ---------------- */
const RAILS=[
  {id:'doorpipe', a:[-15.4,0.5,1.75], b:[-5.3,0.5,1.75], color:'#f2c21a', r:0.055, reach:1.1},
  {id:'hill1', chain:'hill', a:[-15,0.8,44.2],  b:[-15,2.2,49.4], color:'#4a4d55', r:0.04},
  {id:'hill2', chain:'hill', a:[-15,2.2,49.4],  b:[-15,2.2,54.6], color:'#4a4d55', r:0.04},
  {id:'flat1', chain:'flat', a:[17.2,0.5,39],   b:[17.2,0.45,42.4], color:'#4b3a34', r:0.035},
  {id:'flat2', chain:'flat', a:[17.2,0.45,42.4],b:[17.2,0.52,48], color:'#4b3a34', r:0.035},
  {id:'box1',  a:[-17.3,0.6,17], b:[-17.3,0.6,23.5], ledge:true},
  {id:'box2',  a:[-18.7,0.6,23.5], b:[-18.7,0.6,17], ledge:true},
  {id:'black', a:[22.6,0.6,22.6], b:[28.6,0.1,22.6], color:'#2b2c30', r:0.04},
  {id:'yel1', chain:'yel', a:[22.2,0.65,29.4], b:[25,0.65,29.4], color:'#d9a227', r:0.045},
  {id:'yel2', chain:'yel', a:[25,0.65,29.4], b:[29.8,0,29.4], color:'#d9a227', r:0.045},
  {id:'copE', a:[HC,HT,HP.z0], b:[HC,HT,HP.z1], coping:true, inward:[-1,0,0]},
  {id:'copW', a:[-HC,HT,HP.z1], b:[-HC,HT,HP.z0], coping:true, inward:[1,0,0]},
  {id:'frail', a:[-1.8,FB.h+0.42,-35], b:[-1.8,FB.h+0.42,-29], color:'#ff8a3d', r:0.035},
  {id:'fledge', a:[FB.x,FB.h,FB.z0+FB.w], b:[FB.x,FB.h,FB.z1-FB.w], ledge:true},
  {id:'irail', a:[-9.8,0.5,-37], b:[-9.8,0.5,-27], color:'#3fd6c4', r:0.035},
  {id:'pad1', a:[7.8,0.3,-37.6], b:[7.8,0.3,-26.8], ledge:true},
  {id:'bench1', a:[15,0.5,-42], b:[15,0.5,-35], ledge:true},
  {id:'bench2', a:[15,0.5,-33], b:[15,0.5,-26], ledge:true},
];
for(const [i,z] of [[1,25.4],[2,26.8]]) RAILS.push({id:'led'+i+'a',chain:'led'+i,a:[PX,0.55,z],b:[24.8,0.55,z],ledge:true},{id:'led'+i+'b',chain:'led'+i,a:[24.8,0.55,z],b:[30.4,-0.25,z],ledge:true});
for(let i=0;i<3;i++) RAILS.push({id:'row'+i,a:[-14.4-1.1*i,0.5*(i+1),-50],b:[-14.4-1.1*i,0.5*(i+1),-20],ledge:true});
// the tops of the boards, as one long chain from gate post to gate post
const BP=[[GATE,RZ1]];
{ const cx=RX-RR;
  const fwd=(x,z,a0)=>{ for(let i=0;i<=8;i++){ const a=a0-i/8*Math.PI/2; BP.push([x+Math.cos(a)*RR,z+Math.sin(a)*RR]); } };
  fwd(cx,RZ1-RR,Math.PI/2); fwd(cx,RZ0+RR,0); fwd(-cx,RZ0+RR,-Math.PI/2); fwd(-cx,RZ1-RR,-Math.PI); BP.push([-GATE,RZ1]); }
for(let i=0;i<BP.length-1;i++) RAILS.push({id:'boards',chain:'boards',a:[BP[i][0],BOARD,BP[i][1]],b:[BP[i+1][0],BOARD,BP[i+1][1]],ledge:true});

/* ---------------- textures ---------------- */
function cv(w,h){ const c=document.createElement('canvas'); c.width=w; c.height=h; return [c,c.getContext('2d')]; }
function flatTex(c){ const t=new THREE.CanvasTexture(c); t.encoding=THREE.sRGBEncoding; t.anisotropy=MAXANI; return t; }
function speckle(x,w,h,n,r,cols,a){ for(let i=0;i<n;i++){ x.fillStyle=cols[r()*cols.length|0]; x.globalAlpha=a*r(); x.fillRect(r()*w,r()*h,1+r()*2,1+r()*2); } x.globalAlpha=1; }
function crack(x,r,px,py,n,s){ let a=r()*TAU; x.beginPath(); x.moveTo(px,py); for(let i=0;i<n;i++){ a+=(r()-0.5)*0.9; px+=Math.cos(a)*s; py+=Math.sin(a)*s; x.lineTo(px,py); } x.stroke(); }
function makeAsphalt(base,seed){
  const [c,x]=cv(1024,1024), r=rng(seed); x.fillStyle=base; x.fillRect(0,0,1024,1024);
  for(let i=0;i<22;i++){ const px=r()*1024,py=r()*1024,q=60+r()*190,g=x.createRadialGradient(px,py,0,px,py,q); const d=r()<0.5; g.addColorStop(0,d?'rgba(20,20,24,.16)':'rgba(190,180,165,.12)'); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(0,0,1024,1024); }
  speckle(x,1024,1024,42000,r,['#16161a','#c9c2b6','#8d8880','#3a3a40'],0.55);
  x.strokeStyle='rgba(18,17,20,.75)'; x.lineWidth=2; for(let i=0;i<5;i++) crack(x,r,r()*1024,r()*1024,26,16);
  return canvasTex(c);
}
function makeGrass(){
  const [c,x]=cv(512,512), r=rng(8); x.fillStyle='#857a58'; x.fillRect(0,0,512,512);
  for(let i=0;i<16;i++){ const px=r()*512,py=r()*512,q=40+r()*110,g=x.createRadialGradient(px,py,0,px,py,q); g.addColorStop(0,r()<0.5?'rgba(98,120,58,.4)':'rgba(176,156,98,.35)'); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(0,0,512,512); }
  const cs=['#6a6f44','#9c8d64','#b3a47c','#5d6440','#7c7252']; x.lineWidth=1; for(let i=0;i<15000;i++){ x.strokeStyle=cs[r()*5|0]; x.globalAlpha=0.5; const px=r()*512,py=r()*512; x.beginPath(); x.moveTo(px,py); x.lineTo(px+(r()-0.5)*5,py-2-r()*5); x.stroke(); } x.globalAlpha=1;
  return canvasTex(c);
}
// Original tags in a chunky spray-paint style.
function tag(x,txt,px,py,size,fill,line,rot){ x.save(); x.translate(px,py); x.rotate(rot||0); x.font=`${size}px Bungee, Impact, sans-serif`; x.textAlign='center'; x.textBaseline='middle'; x.lineJoin='round'; x.lineWidth=size*0.2; x.strokeStyle=line; x.strokeText(txt,0,0); x.fillStyle=fill; x.fillText(txt,0,0); x.lineWidth=size*0.03; x.strokeStyle='rgba(255,255,255,.55)'; x.strokeText(txt,-size*0.03,-size*0.04); x.restore(); }
function scrawl(x,r,px,py,s,color){ x.strokeStyle=color; x.lineWidth=s*0.07; x.lineCap='round'; x.beginPath(); x.moveTo(px,py); for(let i=0;i<6;i++) x.quadraticCurveTo(px+s*(i*0.45+r()*0.3),py-s*(0.7+r()*0.4),px+s*(i*0.45+0.4),py+s*(r()-0.5)*0.5); x.stroke(); }
function makeTagged(base,seed,draw,w=1024,h=512){
  const [c,x]=cv(w,h), r=rng(seed); x.fillStyle=base; x.fillRect(0,0,w,h);
  for(let i=0;i<14;i++){ const px=r()*w,py=r()*h,q=40+r()*160,g=x.createRadialGradient(px,py,0,px,py,q); g.addColorStop(0,r()<0.6?'rgba(70,60,50,.14)':'rgba(255,248,232,.16)'); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(0,0,w,h); }
  draw(x,r,w,h); speckle(x,w,h,9000,r,['#5b5348','#fff6e6','#8a8072'],0.3); return flatTex(c);
}
function makeRinkFloor(){
  const W=1024,Hh=2172,[c,x]=cv(W,Hh), r=rng(61), k=W/(2*RX), X=m=>W/2+m*k, Z=m=>(m-RZ0)*k;
  x.fillStyle='#a5a7a8'; x.fillRect(0,0,W,Hh);
  for(let i=0;i<40;i++){ const px=r()*W,py=r()*Hh,q=60+r()*200,g=x.createRadialGradient(px,py,0,px,py,q); g.addColorStop(0,r()<0.6?'rgba(50,50,56,.13)':'rgba(255,255,255,.12)'); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(px-q,py-q,2*q,2*q); }
  x.globalAlpha=0.5;
  const line=(z,w,col)=>{ x.fillStyle=col; x.fillRect(0,Z(z)-w*k/2,W,w*k); }, ring=(px,z,q,col)=>{ x.strokeStyle=col; x.lineWidth=0.09*k; x.beginPath(); x.arc(X(px),Z(z),q*k,0,TAU); x.stroke(); };
  line(-34,0.32,'#b3262e'); line(-25.5,0.32,'#2456a6'); line(-42.5,0.32,'#2456a6'); line(-9.6,0.08,'#b3262e'); line(-58.4,0.08,'#b3262e');
  ring(0,-34,4.2,'#2456a6'); for(const z of [-16,-52]) for(const px of [-6.7,6.7]){ ring(px,z,4.2,'#b3262e'); x.fillStyle='#b3262e'; x.beginPath(); x.arc(X(px),Z(z),0.35*k,0,TAU); x.fill(); }
  x.globalAlpha=1; speckle(x,W,Hh,16000,r,['#5c5d60','#f0f0ee','#7f8082'],0.35);
  x.globalCompositeOperation='source-over'; x.strokeStyle='rgba(30,28,30,.3)'; x.lineWidth=5; for(let i=0;i<16;i++){ x.beginPath(); x.arc(r()*W,r()*Hh,80+r()*260,r()*TAU,r()*TAU+0.8); x.stroke(); }
  return flatTex(c);
}
function makeSiding(base,dark){
  const [c,x]=cv(256,256), r=rng(12); x.fillStyle=base; x.fillRect(0,0,256,256);
  for(let i=0;i<256;i+=16){ x.fillStyle=`rgba(0,0,0,${dark})`; x.fillRect(i,0,5,256); x.fillStyle='rgba(255,255,255,.12)'; x.fillRect(i+6,0,3,256); }
  for(let i=0;i<10;i++){ x.fillStyle='rgba(60,50,40,.09)'; x.fillRect(r()*256,0,2+r()*8,256); } return canvasTex(c);
}
function makeBlock(base){
  const [c,x]=cv(256,256), r=rng(4); x.fillStyle=base; x.fillRect(0,0,256,256);
  for(let j=0;j<8;j++) for(let i=-1;i<5;i++){ x.fillStyle=`rgba(${r()<0.5?'0,0,0':'255,255,255'},${(r()*0.08).toFixed(3)})`; x.fillRect(i*64+(j%2)*32+1,j*32+1,62,30); }
  x.fillStyle='rgba(60,48,34,.4)'; for(let j=0;j<8;j++){ x.fillRect(0,j*32,256,2); for(let i=0;i<5;i++) x.fillRect(i*64+(j%2)*32,j*32,2,32); } return canvasTex(c);
}
const ADS=[['KICKFLIP COFFEE','#7a3b1d','#ffe9c9'],['BENT NAIL HARDWARE','#1f3f73','#ffffff'],['OLLIE OIL','#1c1c1f','#ffd23f'],['PINE & POLAR','#1d5a3a','#eaf7e8'],['TWO WHEEL TIRE','#b3262e','#ffffff'],['LOW TIDE BOARDS','#25a99a','#0c2b28']];
function makeBoards(){
  const [c,x]=cv(2048,128), r=rng(33); x.fillStyle='#eceff0'; x.fillRect(0,0,2048,128);
  ADS.forEach(([t,bg,fg],i)=>{ const px=i*341+20; x.fillStyle=bg; x.fillRect(px,20,300,68); x.fillStyle=fg; x.font='27px Bungee, Impact, sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText(t,px+150,56,280); });
  x.fillStyle='#e8b830'; x.fillRect(0,104,2048,24); x.fillStyle='#2456a6'; x.fillRect(0,0,2048,9);
  x.strokeStyle='rgba(20,20,24,.35)'; x.lineWidth=2; for(let i=0;i<170;i++){ const px=r()*2048,py=20+r()*90; x.beginPath(); x.moveTo(px,py); x.lineTo(px+(r()-0.5)*50,py+(r()-0.5)*12); x.stroke(); }
  x.fillStyle='rgba(0,0,0,.4)'; for(let i=0;i<2048;i+=341) x.fillRect(i,0,3,128); return canvasTex(c);
}
function makeSignTex(lines,w,h,bg,fg,size,border){ const [c,x]=cv(w,h); if(bg){ x.fillStyle=bg; x.fillRect(0,0,w,h); } if(border){ x.strokeStyle=border; x.lineWidth=10; x.strokeRect(8,8,w-16,h-16); } x.fillStyle=fg; x.textAlign='center'; x.textBaseline='middle'; x.font=`${size}px Bungee, Impact, sans-serif`; lines.forEach((t,i)=>x.fillText(t,w/2,h*(i+0.5)/lines.length+4,w-40)); return flatTex(c); }
function makeFence(){ const [c,x]=cv(128,128); x.strokeStyle='#a9aeb2'; x.lineWidth=2.4; for(let i=-128;i<256;i+=16){ x.beginPath(); x.moveTo(i,0); x.lineTo(i+128,128); x.moveTo(i+128,0); x.lineTo(i,128); x.stroke(); } return canvasTex(c); }
// Bare spring trees and spruces, drawn once and shown on crossed cards.
function makeTree(seed,birch){
  const [c,x]=cv(512,512), r=rng(seed); x.lineCap='round';
  const branch=(px,py,a,len,w)=>{ if(w<0.95||len<6) return; const qx=px+Math.cos(a)*len, qy=py+Math.sin(a)*len; x.strokeStyle=birch&&w>4?'#d6d0c4':w>5?'#6b5b4f':'#8a7869'; x.lineWidth=w; x.beginPath(); x.moveTo(px,py); x.quadraticCurveTo((px+qx)/2+(r()-0.5)*len*0.2,(py+qy)/2,qx,qy); x.stroke();
    const n=w>6?3:2+(r()<0.45?1:0); for(let i=0;i<n;i++) branch(qx,qy,a+(i-(n-1)/2)*(birch?0.42:0.62)+(r()-0.5)*0.35,len*(0.68+r()*0.16),w*(0.6+r()*0.08)); };
  branch(256,511,-Math.PI/2,birch?125:98,birch?11:16); return flatTex(c);
}
function makeSpruce(seed){
  const [c,x]=cv(256,512), r=rng(seed); x.fillStyle='#3a2f28'; x.fillRect(122,440,12,72);
  for(let y=14;y<478;y+=5){ const w=(y/478)*104*(0.82+r()*0.3); for(const s of [-1,1]) for(let k=0;k<3;k++){ x.strokeStyle=['#2c4a35','#3a5c41','#22402c','#486a48'][r()*4|0]; x.lineWidth=5; x.beginPath(); x.moveTo(128,y); x.lineTo(128+s*w*(0.55+r()*0.45),y+10+r()*14); x.stroke(); } } return flatTex(c);
}

/* ---------------- geometry helpers ---------------- */
function tris(list,uvs){ // list of quads/triangles [[x,y,z]…], each wound to face up/out
  const pos=[],uv=[]; for(const f of list){ for(let k=2;k<f.length;k++) for(const p of [f[0],f[k-1],f[k]]){ pos.push(p[0],p[1],p[2]); const q=uvs?uvs(p,f):[p[0]/4,p[2]/4]; uv.push(q[0],q[1]); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.computeVertexNormals(); return g;
}
const quadUp=(x0,x1,z0,z1,y0,y1)=>[[x0,y0,z0],[x0,y0,z1],[x1,y1,z1],[x1,y1,z0]];       // y0 at x0, y1 at x1
function plane(g,x0,x1,z0,z1,y,m,s){ const p=mesh(tris([quadUp(x0,x1,z0,z1,y,y)],q=>[q[0]/s,q[2]/s]),m,false); g.add(p); return p; }
function box(g,x0,x1,y0,y1,z0,z1,m,uv){ let ge=new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0); if(uv) ge=boxUV(ge,x1-x0,y1-y0,z1-z0,uv); const b=mesh(ge,m); b.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2); g.add(b); return b; }
function extrude(pts,depth,m,s=0.25,hole){ const sh=new THREE.Shape(); pts.forEach((p,i)=>i?sh.lineTo(p[0],p[1]):sh.moveTo(p[0],p[1])); sh.closePath(); if(hole){ const h=new THREE.Path(); hole.forEach((p,i)=>i?h.lineTo(p[0],p[1]):h.moveTo(p[0],p[1])); h.closePath(); sh.holes.push(h); } return mesh(scaleUV(new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:false}),s),m); }

/* ---------------- build ---------------- */
function build(g){
  const std=(map,o)=>new THREE.MeshStandardMaterial(Object.assign({map,roughness:0.92},o||{}));
  const mPad=std(makeAsphalt('#5d5b5a',5)), mGrass=std(makeGrass(),{roughness:1,color:col('#d6cdc0')}), mConc=std(makeConcrete('#a59c8e',false,71)), mSmooth=std(makeConcrete('#a29c93',false,72));
  const mSteel=mat('#b9bcc4',{metalness:0.85,roughness:0.35}), mDark=mat('#33353a',{metalness:0.5,roughness:0.6}), mRust=mat('#8a4a22',{roughness:0.9});
  const mPly=std(makeWood(19),{color:col('#ead7bd'),roughness:0.75}), mWood=std(makeWood(20),{roughness:0.85});

  /* --- sky, sun, horizon --- */
  const sky=new THREE.Mesh(new THREE.SphereGeometry(700,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{uSun:{value:SUND.clone()}},
    vertexShader:'varying vec3 vDir; void main(){ vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader:`uniform vec3 uSun; varying vec3 vDir;
      float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec3 d=normalize(vDir); float h=max(d.y,0.0);
        vec3 c=mix(vec3(0.74,0.86,0.95),vec3(0.38,0.60,0.90),smoothstep(0.0,0.30,h)); c=mix(c,vec3(0.20,0.40,0.78),smoothstep(0.25,0.95,h));
        vec2 q=d.xz/(d.y+0.18); float n=ns(q*vec2(0.9,2.6))*0.6+ns(q*vec2(2.1,6.0))*0.3+ns(q*vec2(5.0,12.0))*0.1;
        c=mix(c,vec3(1.0),smoothstep(0.56,0.86,n)*0.55*smoothstep(0.02,0.22,h));
        float s=max(dot(d,normalize(uSun)),0.0); c+=vec3(1.0,0.95,0.82)*(pow(s,900.0)*3.0+pow(s,12.0)*0.16); gl_FragColor=vec4(c,1.0); }`}));
  g.add(sky);
  const hemi=new THREE.HemisphereLight(col('#bcd6f5'),col('#7a6f52'),0.85); g.add(hemi);
  const sun=new THREE.DirectionalLight(col('#fff0d8'),2.0); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048);
  { const c=sun.shadow.camera; c.left=-34; c.right=34; c.top=34; c.bottom=-34; c.near=5; c.far=150; } sun.shadow.bias=-0.0005; sun.shadow.normalBias=0.03; g.add(sun); g.add(sun.target);
  // the Sleeping Giant, away to the east across the lake
  const giant=[[-150,0],[-138,9],[-120,12],[-108,20],[-97,24],[-90,18],[-84,17],[-76,27],[-60,33],[-40,31],[-26,24],[-8,22],[14,25],[34,22],[60,19],[84,20],[100,13],[128,10],[150,0]];
  const gs=new THREE.Shape(); giant.forEach((p,i)=>i?gs.lineTo(p[0],p[1]):gs.moveTo(p[0],p[1])); const gm=new THREE.Mesh(new THREE.ShapeGeometry(gs),new THREE.MeshBasicMaterial({color:col('#7f9cc0'),fog:false,side:THREE.DoubleSide})); gm.rotation.y=-Math.PI/2; gm.position.set(470,-2,30); g.add(gm);

  /* --- ground --- */
  const far=420, gq=(x0,x1,y0,y1)=>quadUp(x0,x1,-far,far,y0-0.012,y1-0.012);
  g.add(mesh(tris([gq(-far,PX,0,0),gq(PX,30.4,0,-DROP),gq(30.4,far,-DROP,-DROP)],p=>[p[0]/5,p[2]/5]),mGrass,false));
  plane(g,-PX,PX,0,PZ1,0,mPad,7);
  plane(g,52,60,-90,200,-DROP+0.01,std(makeAsphalt('#6b6865',6)),7);
  plane(g,30.4,39.4,21,31.4,-DROP+0.012,mSmooth,4);
  { const [c,x]=cv(1024,1024), r=rng(90); for(let i=0;i<9;i++) scrawl(x,r,r()*800,100+r()*850,46+r()*40,['rgba(235,232,225,.4)','rgba(70,110,190,.4)'][i%2]); x.strokeStyle='rgba(24,22,24,.7)'; x.lineWidth=3; for(let i=0;i<6;i++) crack(x,r,r()*1024,r()*1024,30,18);
    const d=plane(g,-PX,PX,14,58,0.004,std(flatTex(c),{transparent:true,polygonOffset:true,polygonOffsetFactor:-2}),1); const uv=d.geometry.attributes.uv,p=d.geometry.attributes.position; for(let i=0;i<uv.count;i++) uv.setXY(i,(p.getX(i)+PX)/(2*PX),(p.getZ(i)-14)/44); }

  /* --- pyramid --- */
  { const {z,r,t,h}=PYR, A=[[-r,0,z-r],[r,0,z-r],[r,0,z+r],[-r,0,z+r]], T=[[-t,h,z-t],[t,h,z-t],[t,h,z+t],[-t,h,z+t]];
    const art=[(x,q)=>{ tag(x,'807',512,300,190,'#4f86d6','#1b2a55',-0.03); for(let i=0;i<26;i++){ x.fillStyle=['#e58fb4','#7a5bb5','#f0c23a'][i%3]; x.globalAlpha=0.6; x.beginPath(); x.arc(q()*1024,150+q()*330,6+q()*22,0,TAU); x.fill(); } x.globalAlpha=1; },
      (x,q)=>{ scrawl(x,q,230,330,110,'rgba(190,50,46,.7)'); tag(x,'NORTH',560,400,80,'#e8dcc4','#b3322e',0.02); },(x,q)=>{ tag(x,'ROLL ON',512,340,130,'#f0b23a','#6b2f16',0.02); scrawl(x,q,330,170,60,'rgba(40,60,150,.7)'); },(x,q)=>{ tag(x,'GIANT',430,340,120,'#d9d9d9','#22242c',-0.04); scrawl(x,q,640,250,90,'rgba(36,66,160,.75)'); }];
    for(let i=0;i<4;i++){ const j=(i+1)%4, geo=tris([[A[j],A[i],T[i],T[j]]],(p,f)=>{ const k=f.indexOf(p), u=(r-t)/(2*r); return [[0,0],[1,0],[1-u,1],[u,1]][k]; }); g.add(mesh(geo,std(makeTagged('#a89f90',40+i,art[i])))); }
    plane(g,-t,t,z-t,z+t,h,mConc,4); }

  /* --- grind box, sign, hill, kicker --- */
  box(g,-18.7,-17.3,0,0.6,17,23.5,std(makeConcrete('#6c6a69',false,73)),0.25); for(const x of [-18.68,-17.32]) box(g,x-0.03,x+0.03,0.55,0.615,17,23.5,mSteel);
  for(const z of [19,21.6]) box(g,-19.9,-19.78,0,3.4,z-0.06,z+0.06,mWood); { const s=box(g,-19.93,-19.75,2.2,3.5,18.6,22,mat('#e9ebec')); s.material=[std(makeSignTex(['DELANEY','SKATEPARK'],512,200,'#e9ebec','#23406e',74,'#23406e')),...Array(5).fill(mat('#c9cccf'))]; }
  { const n=40, pos=[],uv=[],ix=[],N=n+1; for(let i=0;i<N;i++) for(let j=0;j<N;j++){ const u=i/n*2-1,v=j/n*2-1, s=Math.max(Math.abs(u),Math.abs(v)), l=Math.hypot(u,v)||1, x=HILL.x+HILL.rx*u*s/l, z=HILL.z+HILL.rz*v*s/l; pos.push(x,heightAt(x,z)+0.004,z); uv.push(x/6,z/6); if(i<n&&j<n){ const a=i*N+j,b=a+1,c=a+N,d=c+1; ix.push(a,b,c,b,d,c); } }
    const ge=new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); ge.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); ge.setIndex(ix); ge.computeVertexNormals(); g.add(mesh(ge,std(makeAsphalt('#474648',9)))); }
  { const k=mesh(kickerGeo(1.8,5.2),mConc); k.rotation.y=-Math.PI/2; k.position.set(2.6,0,63); g.add(k);
    const f=[]; for(let i=0;i<14;i++){ const a=i/14,b=(i+1)/14,Y=t=>1.8*t*t+0.006; f.push([[2.6,Y(a),63+4*a],[-2.6,Y(a),63+4*a],[-2.6,Y(b),63+4*b],[2.6,Y(b),63+4*b]]); }
    g.add(mesh(tris(f,p=>[(2.6-p[0])/5.2,(p[2]-63)/4]),std(makeTagged('#aba190',47,(x,r)=>{ tag(x,'SEND IT',512,250,150,'#46a5a0','#7c2f58',-0.03); scrawl(x,r,150,440,70,'rgba(180,50,50,.6)'); scrawl(x,r,620,120,60,'rgba(50,80,180,.6)'); })),false));
    box(g,-2.6,2.6,1.77,1.815,66.9,67.02,mSteel); }

  /* --- entrance --- */
  { const p=[[PX,-0.1],[30.4,-DROP-0.05],[30.4,-0.25],[24.8,0.55],[PX,0.55]], l=extrude(p,1.4,std(makeConcrete('#8d8b88',false,75))); l.position.z=25.4; g.add(l); }

  /* --- outdoor and indoor rails --- */
  for(const r of RAILS){ if(r.coping||r.ledge) continue; addRailMesh(g,r,mat(r.color,{metalness:0.55,roughness:0.5}),r.id==='black'||r.len>8?4:r.id==='hill1'?1:2); }
  g.add(cyl([-15,0,44.2],[-15,0.8,44.2],0.04,mat('#4a4d55',{metalness:0.55,roughness:0.5}),8));
  for(const z of [39,42.4,48]) g.add(cyl([17.2,0,z],[17.2,0.12,z],0.05,mRust,8));

  /* --- edge of the park: posts by the road, chain-link elsewhere --- */
  const posts=[]; for(let z=2;z<=92;z+=3) posts.push(z); const pm=new THREE.InstancedMesh(new THREE.BoxGeometry(0.24,1.1,0.24),mat('#a3967f',{roughness:0.95}),posts.length), m4=new THREE.Matrix4(); posts.forEach((z,i)=>pm.setMatrixAt(i,m4.makeTranslation(WX1+0.15,-DROP+0.55,z))); pm.castShadow=true; g.add(pm);
  { const c1=mat('#8f979c',{metalness:0.5,roughness:0.5}), ft=makeFence(); const fence=(x0,z0,x1,z1)=>{ const len=Math.hypot(x1-x0,z1-z0), y=Math.min(land(x0),land(x1)), t=ft.clone(); t.needsUpdate=true; t.repeat.set(len/1.2,1.6); const f=new THREE.Mesh(new THREE.PlaneGeometry(len,1.9),std(t,{alphaTest:0.4,side:THREE.DoubleSide})); f.position.set((x0+x1)/2,y+0.95,(z0+z1)/2); f.rotation.y=-Math.atan2(z1-z0,x1-x0); g.add(f); g.add(cyl([x0,y+1.9,z0],[x1,y+1.9,z1],0.03,c1,6)); const n=Math.ceil(len/4); for(let i=0;i<=n;i++){ const k=i/n,px=x0+(x1-x0)*k,pz=z0+(z1-z0)*k; g.add(cyl([px,y,pz],[px,y+1.95,pz],0.035,c1,6)); } };
    fence(WX0,0,WX0,WZ1); fence(WX0,WZ1,WX1,WZ1); fence(WX0,0,-AW,0); fence(AW,0,WX1,0); }

  // a soft line of forest around the horizon
  { const [c,x]=cv(2048,128), r=rng(52); for(const [n,h,cs] of [[700,66,['#93a597','#8b9e92','#9caa9a']],[900,42,['#6d7f68','#7b8468','#5f745f','#857c69']]]) for(let i=0;i<n;i++){ const px=r()*2048,k=h*(0.6+r()*0.5),w=5+r()*8; x.fillStyle=cs[r()*cs.length|0]; for(const o of [-2048,0,2048]){ x.beginPath(); if(r()<0.55){ x.moveTo(px+o-w,128); x.lineTo(px+o,128-k); x.lineTo(px+o+w,128); } else x.ellipse(px+o,128,w*1.3,k*0.85,0,Math.PI,TAU); x.fill(); } }
    const t=canvasTex(c,[4,1]); const m=new THREE.Mesh(new THREE.CylinderGeometry(235,235,17,48,1,true),new THREE.MeshBasicMaterial({map:t,transparent:true,side:THREE.BackSide,fog:false})); m.position.set(0,7.6,10); g.add(m); }

  /* --- trees --- */
  { const r=rng(17), sets=[[makeTree(3),9.5,9.5,0.004,0],[makeTree(14),8,8,0,0],[makeTree(27,true),6.5,8.5,0,0],[makeSpruce(5),4.2,8.4,0,0],[makeSpruce(6),5,10.5,0,0]], at=sets.map(()=>[]);
    const put=(x,z,k,s)=>at[k].push([x,z,s]);
    for(let i=0;i<150;i++){ const s=i%3, x=s===0?WX0-5-r()*55:-60+r()*150, z=s===0?-70+r()*190:WZ1+5+r()*50; put(x,z,r()<0.4?3+(r()*2|0):(r()*3|0),0.8+r()*0.7); }
    for(let i=0;i<70;i++) put(68+r()*70,-90+r()*260,r()<0.7?3+(r()*2|0):(r()*3|0),0.8+r()*0.7);
    put(-29,30,0,1.25); put(-30,60,2,1.1); put(40,58,1,1.1); put(-27,84,2,1); put(30,86,1,1.1);
    const e=new THREE.Euler(), q=new THREE.Quaternion(), P=new V3(), S1=new V3();
    sets.forEach(([t,w,h],k)=>{ const ge=new THREE.PlaneGeometry(w,h); ge.translate(0,h/2,0); const im=new THREE.InstancedMesh(ge,new THREE.MeshBasicMaterial({map:t,alphaTest:0.3,side:THREE.DoubleSide}),at[k].length*2); at[k].forEach(([x,z,s],i)=>{ for(const d of [0,1]){ e.set(0,x+d*Math.PI/2,0); q.setFromEuler(e); m4.compose(P.set(x,land(x)-0.05,z),q,S1.set(s,s,s)); im.setMatrixAt(i*2+d,m4); } }); im.frustumCulled=false; g.add(im); }); }

  /* ================= the arena ================= */
  const mSide=std(makeSiding('#8693a0',0.22),{metalness:0.2,roughness:0.6}), mIn=std(makeSiding('#c9ced1',0.1),{roughness:0.8}), mTan=std(makeBlock('#b9976a')), mRoof=std(makeSiding('#59636d',0.25),{side:THREE.DoubleSide,roughness:0.7});
  const gable=[[-AW,0],[AW,0],[AW,EAVE],[0,PEAK],[-AW,EAVE]];
  { const f=extrude(gable,0.5,mSide,0.2,[[-DOOR,0.001],[DOOR,0.001],[DOOR,DOORH],[-DOOR,DOORH]]); f.position.z=-0.5; g.add(f); const b=extrude(gable,0.4,mIn,0.2); b.position.z=AZ; g.add(b); }
  for(const s of [-1,1]){ const o=mSide,i=mIn; box(g,s*AW-(s>0?0.4:0),s*AW+(s<0?0.4:0),0,EAVE,AZ,0,s>0?[o,i,o,o,o,o]:[i,o,o,o,o,o],0.2);
    const roof=mesh(tris([s>0?[[0,PEAK,AZ-0.6],[0,PEAK,0.9],[AW+0.9,EAVE-0.2,0.9],[AW+0.9,EAVE-0.2,AZ-0.6]]:[[-AW-0.9,EAVE-0.2,AZ-0.6],[-AW-0.9,EAVE-0.2,0.9],[0,PEAK,0.9],[0,PEAK,AZ-0.6]]],p=>[p[2]/5,p[0]/5]),mRoof); g.add(roof); }
  // tan block along the front, door frame, sign, lights and bollards
  for(const [a,b] of [[-AW,-DOOR-0.25],[DOOR+0.25,AW]]) box(g,a,b,0,3.2,0.0,0.1,mTan,0.25);
  for(const s of [-1,1]){ box(g,s*DOOR+(s>0?0:-0.25),s*DOOR+(s>0?0.25:0),0,DOORH+0.25,-0.55,0.16,mDark); const y=mat('#e8b830',{roughness:0.6}); g.add(cyl([s*3.9,0,0.9],[s*3.9,1,0.9],0.13,y,14)); }
  box(g,-DOOR-0.25,DOOR+0.25,DOORH,DOORH+0.25,-0.55,0.16,mDark); { const roll=mesh(new THREE.CylinderGeometry(0.42,0.42,2*DOOR+0.4,18),mSteel); roll.rotation.z=Math.PI/2; roll.position.set(0,DOORH+0.5,-0.95); g.add(roll); }
  { const s=new THREE.Mesh(new THREE.PlaneGeometry(12,1.7),std(makeSignTex(['DELANEY ARENA'],1024,146,'#1d3557','#ffffff',96,'#ffffff'),{})); s.position.set(0,7.4,0.03); g.add(s); }
  box(g,-11.6,-10.4,0,2.2,0.1,0.16,mat('#5a6b7c',{metalness:0.3})); box(g,7,9.4,1.4,2.4,0.1,0.15,mat('#2c3844',{roughness:0.2,metalness:0.3}));

  // floors
  plane(g,-AW+0.4,AW-0.4,AZ+0.4,0,0.003,mSmooth,4);
  { const f=plane(g,-RX,RX,RZ0,RZ1,0.007,std(makeRinkFloor(),{roughness:0.55}),1), uv=f.geometry.attributes.uv,p=f.geometry.attributes.position; for(let i=0;i<uv.count;i++) uv.setXY(i,(p.getX(i)+RX)/(2*RX),1-(p.getZ(i)-RZ0)/(RZ1-RZ0));
    // corners outside the boards go back to plain concrete
    for(const sx of [-1,1]) for(const [cz,sz] of [[RZ1-RR,1],[RZ0+RR,-1]]){ const sh=[[sx*RX,cz+sz*RR]]; for(let i=0;i<=10;i++){ const a=i/10*Math.PI/2; sh.push([sx*(RX-RR+Math.cos(a)*RR),cz+sz*Math.sin(a)*RR]); } const tri=[]; for(let i=1;i<sh.length-1;i++){ const a=[sh[0][0],0.011,sh[0][1]],b=[sh[i][0],0.011,sh[i][1]],c=[sh[i+1][0],0.011,sh[i+1][1]]; tri.push(sx*sz>0?[a,b,c]:[a,c,b]); } g.add(mesh(tris(tri),std(mSmooth.map,{side:THREE.DoubleSide}),false)); } }

  // boards: one ribbon following the rink, with a blue cap and end posts at the gate
  { const pos=[],uv=[],ix=[],T=0.1; let s=0; BP.forEach((p,i)=>{ if(i) s+=Math.hypot(p[0]-BP[i-1][0],p[1]-BP[i-1][1]); const a=BP[Math.max(0,i-1)],b=BP[Math.min(BP.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/l*T,nz=(b[0]-a[0])/l*T;
      for(const [k,y] of [[1,0],[1,BOARD],[-1,BOARD],[-1,0]]){ pos.push(p[0]+nx*k,y,p[1]+nz*k); uv.push(s/16*(k>0?1:-1),y/BOARD); } if(i){ const o=(i-1)*4; for(const f of [0,2]) ix.push(o+f,o+f+1,o+f+4,o+f+1,o+f+5,o+f+4); } });
    const ge=new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); ge.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); ge.setIndex(ix); ge.computeVertexNormals(); g.add(mesh(ge,std(makeBoards(),{roughness:0.45,side:THREE.DoubleSide})));
    const cap=mat('#2456a6',{roughness:0.4}); for(let i=1;i<BP.length;i++){ const a=BP[i-1],b=BP[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),c=mesh(new THREE.BoxGeometry(0.26,0.05,l+0.05),cap); c.position.set((a[0]+b[0])/2,BOARD-0.02,(a[1]+b[1])/2); c.rotation.y=Math.atan2(b[0]-a[0],b[1]-a[1]); g.add(c); }
    for(const x of [-GATE,GATE]) box(g,x-0.13,x+0.13,0,BOARD+0.02,RZ1-0.13,RZ1+0.13,mat('#e8b830')); }

  // vert half pipe
  { const c=[]; for(let i=0;i<=30;i++){ const d=HP.q.DMAX*Math.sin(i/30*Math.PI/2); c.push([d,HP.q(d)]); } const L=HP.z1-HP.z0, D=HP.q.DMAX;
    for(const s of [1,-1]){ const q=new THREE.Group(); q.position.set(s*HP.flat,0,s>0?HP.z0:HP.z1); q.rotation.y=s>0?0:Math.PI; g.add(q);
      q.add(mesh(ribbon(c,L),mPly)); q.add(mesh(ribbon([[D,HT],[D+HP.deck,HT]],L),mWood));
      const cp=mesh(new THREE.CylinderGeometry(0.06,0.06,L,12),mSteel); cp.rotation.x=Math.PI/2; cp.position.set(D,HT,L/2); q.add(cp);
      const side=new THREE.Shape(); c.forEach((p,i)=>i?side.lineTo(p[0],p[1]):side.moveTo(p[0],p[1])); side.lineTo(D+HP.deck,HT); side.lineTo(D+HP.deck,0); side.closePath(); const sm=std(makeWood(23),{side:THREE.DoubleSide,color:col('#c9ab84')}); for(const z of [0,L]){ const m=mesh(scaleUV(new THREE.ShapeGeometry(side),0.4),sm); m.position.z=z; q.add(m); }
      const bk=mesh(new THREE.PlaneGeometry(L,HT),sm); bk.rotation.y=Math.PI/2; bk.position.set(D+HP.deck,HT/2,L/2); q.add(bk);
      const rl=mat('#d8dade',{metalness:0.6,roughness:0.4}); for(const y of [0.55,1.1]) q.add(cyl([D+HP.deck,HT+y,0],[D+HP.deck,HT+y,L],0.03,rl,6)); for(let z=0;z<=L;z+=L/4) q.add(cyl([D+HP.deck,HT,z],[D+HP.deck,HT+1.1,z],0.03,rl,6)); }
    plane(g,-HP.flat,HP.flat,HP.z0,HP.z1,0.012,mPly,4); }

  // funbox, pad, kicker, resurfacer
  { const {x,z0,z1,w,h}=FB, f=extrude([[z0,0],[z0+w,h],[z1-w,h],[z1,0]],2*x,mWood); f.rotation.y=-Math.PI/2; f.position.x=x; g.add(f); box(g,x-0.05,x+0.01,h-0.04,h+0.015,z0+w,z1-w,mSteel); }
  box(g,7.8,10.2,0,0.3,-37.6,-26.8,mWood,0.25); box(g,7.78,7.85,0.25,0.315,-37.6,-26.8,mSteel);
  { const k=mesh(kickerGeo(1.5,3.6),mPly); k.rotation.y=Math.PI/2; k.position.set(-9.4,0,-11); g.add(k); box(g,-9.4,-5.8,1.47,1.515,-15.06,-14.95,mSteel); }
  { const w=mat('#f1f3f4',{roughness:0.35}), b=mat('#1f5fa8',{roughness:0.35}), t=mat('#17181a',{roughness:0.95}); box(g,-8.9,-6.3,0.45,1.9,-19.6,-16.6,w); box(g,-8.92,-6.28,0.9,1.25,-19.62,-16.58,b); box(g,-8.9,-6.3,0.45,1.3,-21.4,-19.6,b); box(g,-7.95,-7.25,1.3,1.75,-20.4,-19.8,t); g.add(cyl([-7.6,1.3,-20.8],[-7.6,1.85,-20.6],0.03,t,6)); { const wh=mesh(new THREE.TorusGeometry(0.2,0.03,8,20),t); wh.position.set(-7.6,1.87,-20.6); wh.rotation.x=1.2; g.add(wh); }
    for(const x of [-8.75,-6.45]) for(const z of [-20.7,-17.6]){ const y=mesh(new THREE.CylinderGeometry(0.45,0.45,0.32,20),t); y.rotation.z=Math.PI/2; y.position.set(x,0.45,z); g.add(y); } box(g,-9,-6.2,0.08,0.6,-16.7,-16.1,mSteel); }

  // bleachers and benches
  { const seat=std(makeWood(25),{color:col('#d9c3a0')}); for(let i=0;i<3;i++){ const x1=-14.4-1.1*i, y=0.5*(i+1); box(g,-17.6,x1,0,y-0.05,-50,-20,mSmooth,0.25); box(g,x1-0.45,x1,y-0.05,y,-50,-20,seat,0.3); box(g,x1-1.1,x1-0.45,y-0.05,y,-50,-20,mSmooth,0.25); }
    for(const z of [-42,-33]){ box(g,15,15.7,0.42,0.5,z,z+7,seat,0.3); for(const k of [0.4,3.5,6.6]) box(g,15.1,15.6,0,0.42,z+k-0.06,z+k+0.06,mDark); } }

  // trusses, lamps, scoreboard, banners
  for(let z=-60;z<=-6;z+=9){ for(const s of [-1,1]) g.add(cyl([0,PEAK-0.35,z],[s*(AW-0.4),EAVE-0.3,z],0.12,mDark,6)); g.add(cyl([-AW+0.4,EAVE-0.4,z],[AW-0.4,EAVE-0.4,z],0.08,mDark,6)); for(const x of [-9,0,9]) g.add(cyl([x,EAVE-0.4,z],[x,EAVE+(PEAK-EAVE)*(1-Math.abs(x)/AW)-0.4,z],0.06,mDark,6)); }
  const glow=new THREE.MeshStandardMaterial({color:col('#ffffff'),emissive:col('#f4f8ff'),emissiveIntensity:1.6});
  for(let z=-55.5;z<=-10;z+=9) for(const x of [-7,7]){ const l=new THREE.Mesh(new THREE.BoxGeometry(0.6,0.12,2.4),glow); l.position.set(x,EAVE-0.65,z); g.add(l); }
  for(const z of [-54,-38,-22,-9]){ const p=new THREE.PointLight(col('#eef4ff'),1.0,34,1.6); p.position.set(0,EAVE-0.9,z); g.add(p); }
  { const sb=box(g,-2.6,2.6,EAVE-3.1,EAVE-1.3,-34.6,-33.4,mat('#15161a')), t=new THREE.MeshBasicMaterial({map:makeSignTex(['HOME   GUEST','8 0 7'],512,180,'#101116','#ffb938',62)}); sb.material=[sb.material,sb.material,sb.material,sb.material,t,t]; for(const x of [-2,2]) g.add(cyl([x,EAVE-1.3,-34],[x,EAVE-0.4,-34],0.03,mDark,6)); }
  [['NORTHWOOD','#8f1f2b'],['SUPERIOR','#1f4f8f'],['BAY CITY','#1d6a45'],['LAKEHEADS','#6a3f8f']].forEach(([t,c],i)=>{ const b=new THREE.Mesh(new THREE.PlaneGeometry(2.4,3.2),std(makeSignTex([t,'CHAMPIONS','19'+(82+i*4)],256,340,c,'#f6efe0',34,'#f6efe0'),{side:THREE.DoubleSide})); b.position.set(-7.5+i*5,7,AZ+0.45); g.add(b); });
  { const e=new THREE.Mesh(new THREE.PlaneGeometry(1.1,0.4),new THREE.MeshBasicMaterial({map:makeSignTex(['EXIT'],256,94,'#7d1518','#ffe3df',60)})); e.rotation.y=Math.PI; e.position.set(0,DOORH+1.5,-0.52); g.add(e); }

  /* --- the rolling door, the pipe's button box, and a lost-and-found corner behind the rink --- */
  const slats=canvasTex((()=>{ const [c,x]=cv(64,64); x.fillStyle='#aab1b8'; x.fillRect(0,0,64,64); x.fillStyle='rgba(0,0,0,.35)'; x.fillRect(0,56,64,5); x.fillStyle='rgba(255,255,255,.35)'; x.fillRect(0,2,64,4); return c; })(),[1,DOORH/0.26]);
  const roller=new THREE.Group(); roller.position.set(0,DOORH,-0.3); g.add(roller);
  { const p=mesh(new THREE.BoxGeometry(2*DOOR,DOORH,0.08),new THREE.MeshStandardMaterial({map:slats,metalness:0.35,roughness:0.5})); p.position.y=-DOORH/2; roller.add(p); }
  const lampR=mat('#c8202c',{emissive:col('#ff2a2a'),emissiveIntensity:0.7}), lampG=mat('#1f9d4a',{emissive:col('#25ff6a'),emissiveIntensity:0.7});
  box(g,-5.6,-4.4,0.7,2.0,0.1,0.34,mat('#e8b830',{roughness:0.5})); { const b=mesh(new THREE.CylinderGeometry(0.26,0.3,0.16,24),lampG); b.rotation.x=Math.PI/2; b.position.set(-5,1.22,0.42); g.add(b);
    const t=new THREE.Mesh(new THREE.PlaneGeometry(1.0,0.26),std(makeSignTex(['DOOR'],256,66,'#1d1d22','#ffd23f',50))); t.position.set(-5,1.78,0.35); g.add(t); g.add(cyl([-5.3,0.5,1.75],[-5,0.5,1.5],0.055,mat('#f2c21a'))); g.add(cyl([-5,0.5,1.5],[-5,0.9,0.3],0.055,mat('#f2c21a'))); }
  const lamp=mesh(new THREE.SphereGeometry(0.17,16,10),lampR,false); lamp.position.set(-3.7,DOORH+0.35,0.25); g.add(lamp);
  { const [x,,z]=TAPE; box(g,x-0.45,x+0.45,0,0.5,z-0.75,z-0.3,mat('#a87d54')); const t=new THREE.Mesh(new THREE.PlaneGeometry(0.86,0.3),std(makeSignTex(['LOST + FOUND'],512,178,'#f1ead8','#1d1d22',58))); t.position.set(x,0.27,z-0.29); g.add(t); box(g,x-0.3,x-0.05,0.5,0.62,z-0.65,z-0.4,mat('#2456a6')); box(g,x+0.05,x+0.32,0.5,0.7,z-0.62,z-0.42,mat('#c8202c')); }

  /* --- tournament: crowd, barriers, judges, banners --- */
  stage=new THREE.Group(); stage.visible=show; g.add(stage);
  const people=[]; { const r=rng(77); for(const [x0,x1,z0,z1] of CROWD){ const n=Math.min(70,Math.round((x1-x0)*(z1-z0)/2.6)); for(let i=0;i<n;i++) people.push([x0+0.5+r()*(x1-x0-1),z0+0.4+r()*(z1-z0-0.8),r()*TAU,0.9+r()*0.2]); } for(const x of [8.7,10,11.3]) people.push([x,0.7,0,1]); }
  const shirt=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.17,0.23,0.7,8),mat('#ffffff'),people.length), legs=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.17,0.14,0.8,8),mat('#ffffff'),people.length), heads=new THREE.InstancedMesh(new THREE.SphereGeometry(0.135,10,8),mat('#ffffff'),people.length);
  { const r=rng(5), pick=a=>col(a[r()*a.length|0]); people.forEach((p,i)=>{ shirt.setColorAt(i,pick(['#c8322e','#2d62b0','#e0a82c','#2f8a4e','#e6ded0','#8a55d6','#ff7fae','#26262b','#3fd6c4'])); legs.setColorAt(i,pick(['#27354d','#26262b','#6f7278','#ab9068'])); heads.setColorAt(i,pick(['#f3cdb4','#d9a07a','#a86b42','#643a22','#e8b796'])); }); }
  for(const o of [shirt,legs,heads]){ o.castShadow=true; o.frustumCulled=false; stage.add(o); }
  const cheer=t=>{ const m=new THREE.Matrix4(), q=new THREE.Quaternion(), P=new V3(), S1=new V3(); people.forEach(([x,z,a,s],i)=>{ const y=(z>=0?land(x):0)+Math.max(0,Math.sin(t*5+a*3))*0.13*(i<people.length-3?1:0); S1.set(s,s,s); for(const [o,h] of [[legs,0.4],[shirt,1.12],[heads,1.62]]) o.setMatrixAt(i,m.compose(P.set(x,y+h*s,z),q,S1)); }); for(const o of [shirt,legs,heads]) o.instanceMatrix.needsUpdate=true; };
  { const jam=std(makeSignTex(['DELANEY SKATE JAM'],1024,128,'#8a1f3c','#ffd23f',74)), wrapT=makeSignTex(['SKATE JAM','CURB CREW'],256,256,'#1b2a55','#ffffff',40); wrapT.wrapS=THREE.RepeatWrapping;
    const wall=(x0,z0,x1,z1)=>{ const l=Math.hypot(x1-x0,z1-z0), t=wrapT.clone(); t.needsUpdate=true; t.repeat.set(Math.max(1,Math.round(l/1.4)),1); const y=z0>=0?Math.min(land(x0),land(x1)):0, b=mesh(new THREE.BoxGeometry(l,1,0.08),std(t)); b.position.set((x0+x1)/2,y+0.5,(z0+z1)/2); b.rotation.y=-Math.atan2(z1-z0,x1-x0); stage.add(b); };
    wall(-28,15,-28,64); wall(-34,15,-28,15); wall(-34,64,-28,64); wall(-19,87.5,19,87.5); wall(-19,87.5,-19,93); wall(19,87.5,19,93); wall(13.6,-61,13.6,-44.5); wall(13.6,-44.5,17.6,-44.5);
    const b=new THREE.Mesh(new THREE.PlaneGeometry(10,1.25),jam); b.position.set(0,5.75,0.2); stage.add(b);
    box(stage,JUDGE[0],JUDGE[1],0,0.78,1.35,2.1,mat('#1b2a55')); box(stage,JUDGE[0]-0.05,JUDGE[1]+0.05,0.78,0.83,1.3,2.15,mat('#e9ebec')); const jt=new THREE.Mesh(new THREE.PlaneGeometry(4.4,0.6),std(makeSignTex(['JUDGES'],512,70,'#1b2a55','#ffffff',52))); jt.position.set(10,0.42,2.115); stage.add(jt);
    // strings of flags across the park
    const cols=['#c8322e','#ffd23f','#3fd6c4','#ff7fae','#f6efe6'], pos=[],cl=[]; for(const z of [16,34,58]){ const n=56; for(let i=0;i<n;i++){ const f=k=>{ const u=k/n; return [-PX+u*2*PX,6.2-Math.sin(Math.PI*u)*1.5,z]; }, A=f(i+0.1), B=f(i+0.9), c=col(cols[i%5]); pos.push(...A,...B,(A[0]+B[0])/2,(A[1]+B[1])/2-0.55,z); for(let k=0;k<3;k++) cl.push(c.r,c.g,c.b); } for(const s of [-1,1]) stage.add(cyl([s*PX,0,z],[s*PX,6.3,z],0.05,mSteel,8)); }
    const fg=new THREE.BufferGeometry(); fg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); fg.setAttribute('color',new THREE.Float32BufferAttribute(cl,3)); fg.computeVertexNormals(); stage.add(mesh(fg,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:0.9}))); }

  /* --- light follows the skater; indoors the sky light drops and the eye adjusts --- */
  let inside=0;
  function update(dt,now,pos){
    const p=pos||new V3(), s=2*34/2048*8;
    sun.target.position.set(Math.round(p.x/s)*s,0,Math.round(p.z/s)*s); sun.position.copy(sun.target.position).addScaledVector(SUND,75);
    inside+=((p.z<-3?1:0)-inside)*(1-Math.exp(-2.2*dt));
    door.k+=clamp((door.open?1:0)-door.k,-dt/1.6,dt/1.6); roller.scale.y=Math.max(0.03,1-door.k); slats.repeat.y=DOORH/0.26*roller.scale.y; lamp.material=door.open?lampG:lampR;
    if(show) cheer(now);
    hemi.intensity=0.85-0.3*inside; renderer.toneMappingExposure=0.92+0.08*inside;
  }
  return {sky,update};
}

registerLevel({
  id:'delaney', name:'Delaney', tag:'Level 2', eyebrow:'Level 2 · Thunder Bay',
  lede:'The park behind Delaney Arena. Hit the pyramid and send the kicker onto the grass. The garage door is shut, but there’s a yellow pipe beside it that looks fun to grind.',
  H:heightAt, ceilingAt:roofAt, rough, rails:RAILS, innerWalls:true,
  letters:[
    {ch:'S', p:[0,3.5,PYR.z]},         // over the pyramid
    {ch:'K', p:[0,4.3,72]},            // off the back of the kicker
    {ch:'A', p:[-7.6,5.4,-18.4]},      // over the ice resurfacer
    {ch:'T', p:[HC-0.5,6,-50.6]},      // above the half pipe
    {ch:'E', p:[-16.9,2.6,-35]},       // top of the bleachers
  ],
  door, tape:{p:TAPE}, expo(on){ show=on; if(stage) stage.visible=on; },
  // called while grinding: true at the moment the door opens
  grindTick(r,t){ if(door.open||r.id!=='doorpipe'||t<r.len-1.6) return false; door.set(true); return true; },
  goals:{hs:30000, combo:6000, rail:{label:'Grind the hill rail', ids:['hill1','hill2']}, door:'Grind the yellow pipe to open the door',
    // tricks that start in a certain place: a = {x,z (where you took off), flips, grab, spin (degrees), time}
    air:[
      {id:'kicker',label:'Land a grab off the kicker',ok:a=>a.grab&&a.z>64&&a.z<68&&Math.abs(a.x)<2.9},
      {id:'pipe',label:'Land a trick out of the half pipe',ok:a=>(a.grab||a.flips.length>0||a.spin>=150)&&a.time>0.35&&a.z>HP.z0-0.3&&a.z<HP.z1+0.3&&Math.abs(a.x)>HP.flat&&Math.abs(a.x)<HD+0.3},
    ]},
  spawn:[0,6], spawnYaw:0, bounds:{x:44,z:93}, box:{x0:WX0,x1:WX1,z0:AZ,z1:WZ1},
  env:{fog:['#bcd3e6',130,620], background:null, exposure:0.92},
  build,
});
})();
