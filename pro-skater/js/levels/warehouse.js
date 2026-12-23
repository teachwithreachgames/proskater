/* =========================================================================
   Warehouse — indoor industrial level. Loading dock with stairs + handrail,
   a shipping container you launch onto off two kickers, tall plywood quarter
   pipes at each end, a gas-pipe rail, wall bank, pallet manual pad, crates
   and a parked forklift. Lit by skylights and hanging sodium lamps.

   Layout (top view, +x right, +z down the page toward the dock):
     x = -34 … 34  flat floor, quarter pipes beyond on both ends
     z = -26 … 26  walls on both long sides, roof at y = 13
   ========================================================================= */
(function(){
'use strict';
if(typeof THREE==='undefined') return;

/* ---------------- dimensions ---------------- */
const BX=34, QP=makeQP(6,5.2), DMAX=QP.DMAX, HTOP=QP.HTOP, DECK=3, OUTX=BX+DMAX+DECK, CX=BX+DMAX;
const ZW=26, CEIL=13;
const DOCK=1.2;            // loading dock height
const CONT=2.5;            // shipping container height
const KICK=1.8;            // kicker height
const SUNW=new V3(0.34,1,0.18).normalize(); // light coming down through the skylights

/* ---------------- physics height field ---------------- */
function inBox(x,z,x0,x1,z0,z1){ return x>=x0&&x<=x1&&z>=z0&&z<=z1; }
function heightAt(x,z){
  const ax=Math.abs(x);
  if(ax>=OUTX||Math.abs(z)>=ZW) return 30;                       // outer walls
  const q=QP(ax-BX); if(q>0) return q;                            // end quarter pipes
  if(inBox(x,z,-28,-24,22,ZW)) return DOCK+0.95;                  // barrels on the dock
  if(x>=-30&&x<=6&&z>=17) return DOCK;                            // loading dock
  if(x>=-30&&x<-22&&z>=10&&z<17) return DOCK*(z-10)/7;            // bank up to the dock
  if(x>=-8&&x<=0&&z>=15&&z<17) return z>=16?0.8:0.4;              // dock stairs
  if(Math.abs(x)<=6&&Math.abs(z)<=1.25) return CONT;              // shipping container
  if(x>=-11&&x<=-7&&Math.abs(z)<=1.5){ const t=(x+11)/4; return KICK*t*t; } // west kicker
  if(x>=7&&x<=11&&Math.abs(z)<=1.5){ const t=(11-x)/4; return KICK*t*t; }   // east kicker
  if(x>=-30&&x<=-14&&z<=-19){ return 2.6*clamp((-19-z)/6,0,1); }  // wall bank
  if(inBox(x,z,16,26,-8,-4)) return 0.3;                          // pallet manual pad
  if(inBox(x,z,21,24,-26,-23.5)) return 2.2;                      // crate stack, top crate
  if(inBox(x,z,18,24,-26,-21)) return 1.1;                        // crate stack
  if(inBox(x,z,26,30,12,16)) return 1.0;                          // crates by the east ramp
  if(inBox(x,z,-2,4,-26,-22)) return 1.0;                         // crates on the south wall
  if(inBox(x,z,28,32.5,-19,-17.4)) return 1.7;                    // forklift
  return 0;
}

const RAILS=[
  {id:'pipe',  a:[-22,0.55,-12], b:[10,0.55,-12], color:'#f2b632', r:0.045},
  {id:'hand',  a:[-4,2.0,17.6],  b:[-4,0.8,14.0], color:'#cfd5dc', r:0.04},
  {id:'dock1', a:[-22,DOCK,17],  b:[-8,DOCK,17], ledge:true},
  {id:'dock2', a:[0,DOCK,17],    b:[6,DOCK,17],  ledge:true},
  {id:'cont1', a:[-6,CONT,1.25], b:[6,CONT,1.25], ledge:true},
  {id:'cont2', a:[6,CONT,-1.25], b:[-6,CONT,-1.25], ledge:true},
  {id:'pad',   a:[16,0.3,-8],    b:[26,0.3,-8], ledge:true},
  {id:'copE',  a:[CX,HTOP,-ZW],  b:[CX,HTOP,ZW], coping:true, inward:[-1,0,0]},
  {id:'copW',  a:[-CX,HTOP,ZW],  b:[-CX,HTOP,-ZW], coping:true, inward:[1,0,0]},
];

/* ---------------- textures ---------------- */
function cv(w,h){ const c=document.createElement('canvas'); c.width=w; c.height=h; return [c,c.getContext('2d')]; }
function makeCorrugated(base,seed,rust){
  const [c,x]=cv(512,512), r=rng(seed), W=512, Hh=512, rib=16;
  x.fillStyle=base; x.fillRect(0,0,W,Hh);
  for(let px=0;px<W;px+=rib){ const g=x.createLinearGradient(px,0,px+rib,0); g.addColorStop(0,'rgba(255,255,255,.10)'); g.addColorStop(0.5,'rgba(0,0,0,.20)'); g.addColorStop(1,'rgba(255,255,255,.10)'); x.fillStyle=g; x.fillRect(px,0,rib,Hh); }
  const n=rust==null?22:rust;
  for(let i=0;i<n;i++){ const px=r()*W, len=40+r()*260, py=r()*Hh*0.6; const g=x.createLinearGradient(0,py,0,py+len); g.addColorStop(0,'rgba(120,60,25,0)'); g.addColorStop(0.15,`rgba(${110+r()*40|0},${50+r()*20|0},20,${(.16+r()*.2).toFixed(2)})`); g.addColorStop(1,'rgba(90,45,20,0)'); x.fillStyle=g; x.fillRect(px,py,2+r()*5,len); }
  const g=x.createLinearGradient(0,Hh*0.55,0,Hh); g.addColorStop(0,'rgba(20,15,10,0)'); g.addColorStop(1,'rgba(20,15,10,.32)'); x.fillStyle=g; x.fillRect(0,0,W,Hh);
  x.fillStyle='rgba(0,0,0,.35)'; x.fillRect(0,0,W,3);
  x.fillStyle='rgba(255,255,255,.22)'; for(let px=rib/2;px<W;px+=rib*2){ x.fillRect(px,9,2,2); x.fillRect(px,Hh/2,2,2); }
  return canvasTex(c);
}
function makeBlocks(){
  const [c,x]=cv(256,256), r=rng(31);
  x.fillStyle='#5f5b56'; x.fillRect(0,0,256,256);
  for(let row=0;row<8;row++) for(let i=-1;i<5;i++){ const bx=i*64+(row%2)*32, by=row*32, t=r(); x.fillStyle=`rgba(${t<0.5?255:0},${t<0.5?255:0},${t<0.5?255:0},${(r()*0.07).toFixed(3)})`; x.fillRect(bx+2,by+2,60,28); }
  x.fillStyle='rgba(30,26,24,.65)';
  for(let row=0;row<8;row++){ x.fillRect(0,row*32,256,2); for(let i=0;i<5;i++) x.fillRect(i*64+(row%2)*32,row*32,2,32); }
  const g=x.createLinearGradient(0,150,0,256); g.addColorStop(0,'rgba(15,12,10,0)'); g.addColorStop(1,'rgba(15,12,10,.35)'); x.fillStyle=g; x.fillRect(0,0,256,256);
  return canvasTex(c);
}
function makeHazard(){
  const [c,x]=cv(256,32), r=rng(5);
  x.fillStyle='#f2b632'; x.fillRect(0,0,256,32);
  x.fillStyle='#17130f';
  for(let i=-2;i<10;i++){ x.beginPath(); x.moveTo(i*32,32); x.lineTo(i*32+16,32); x.lineTo(i*32+48,0); x.lineTo(i*32+32,0); x.closePath(); x.fill(); }
  for(let i=0;i<400;i++){ x.fillStyle=`rgba(60,50,40,${(r()*.35).toFixed(2)})`; x.fillRect(r()*256,r()*32,1+r()*3,1+r()*2); }
  return canvasTex(c);
}
function makeFloor(){
  const t=makeConcrete('#77716a',true,21), x=t.image.getContext('2d'), r=rng(77);
  for(let i=0;i<5;i++){ const px=r()*512,py=r()*512,rad=18+r()*46; const g=x.createRadialGradient(px,py,0,px,py,rad); g.addColorStop(0,'rgba(18,14,12,.38)'); g.addColorStop(0.7,'rgba(18,14,12,.16)'); g.addColorStop(1,'rgba(18,14,12,0)'); x.fillStyle=g; x.beginPath(); x.ellipse(px,py,rad,rad*(0.5+r()*0.5),r()*3,0,TAU); x.fill(); }
  x.strokeStyle='rgba(20,16,14,.18)'; x.lineWidth=7;
  for(let i=0;i<3;i++){ x.beginPath(); x.arc(r()*512,r()*512,120+r()*200,r()*TAU,r()*TAU+1.4); x.stroke(); }
  t.needsUpdate=true; return t;
}
function makeContainerSide(base,label,code){
  const [c,x]=cv(1024,256), r=rng(17);
  x.fillStyle=base; x.fillRect(0,0,1024,256);
  for(let px=0;px<1024;px+=32){ const g=x.createLinearGradient(px,0,px+32,0); g.addColorStop(0,'rgba(255,255,255,.12)'); g.addColorStop(0.25,'rgba(255,255,255,.04)'); g.addColorStop(0.5,'rgba(0,0,0,.22)'); g.addColorStop(1,'rgba(255,255,255,.10)'); x.fillStyle=g; x.fillRect(px,0,32,256); }
  for(let i=0;i<16;i++){ const px=r()*1024,py=r()*256,rad=10+r()*40; const g=x.createRadialGradient(px,py,0,px,py,rad); g.addColorStop(0,'rgba(95,48,22,.55)'); g.addColorStop(1,'rgba(95,48,22,0)'); x.fillStyle=g; x.fillRect(px-rad,py-rad,rad*2,rad*2); }
  x.fillStyle='rgba(0,0,0,.45)'; x.fillRect(0,0,1024,10); x.fillRect(0,246,1024,10);
  x.font='72px Bungee, Impact, sans-serif'; x.textBaseline='middle'; x.fillStyle='rgba(238,232,222,.86)'; x.fillText(label,70,130);
  x.font='26px Bungee, Impact, sans-serif'; x.textAlign='right'; x.fillText(code,980,42);
  x.strokeStyle='rgba(255,255,255,.18)'; x.lineWidth=1; for(let i=0;i<30;i++){ const px=r()*1024,py=r()*256; x.beginPath(); x.moveTo(px,py); x.lineTo(px+(r()-0.5)*80,py+(r()-0.5)*20); x.stroke(); }
  return canvasTex(c);
}
function makeContainerDoor(base){
  const [c,x]=cv(256,256);
  x.fillStyle=base; x.fillRect(0,0,256,256);
  for(let px=0;px<256;px+=16){ x.fillStyle=px%32?'rgba(0,0,0,.16)':'rgba(255,255,255,.07)'; x.fillRect(px,0,8,256); }
  x.fillStyle='rgba(0,0,0,.55)'; x.fillRect(126,0,4,256); x.fillRect(0,0,256,8); x.fillRect(0,248,256,8);
  x.fillStyle='#9aa0a6'; for(const px of [40,92,164,216]){ x.fillRect(px,10,6,236); x.fillRect(px-6,120,18,10); }
  return canvasTex(c);
}
function makeCrate(seed){
  const t=makeWood(seed), x=t.image.getContext('2d');
  x.fillStyle='rgba(60,38,22,.55)'; x.fillRect(0,0,256,18); x.fillRect(0,238,256,18); x.fillRect(0,0,18,256); x.fillRect(238,0,18,256);
  x.strokeStyle='rgba(70,45,26,.6)'; x.lineWidth=16; x.beginPath(); x.moveTo(18,238); x.lineTo(238,18); x.stroke();
  x.font='30px Bungee, Impact, sans-serif'; x.textAlign='center'; x.fillStyle='rgba(30,22,16,.55)'; x.fillText(seed%2?'FRAGILE':'WH-07',128,92);
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping; t.needsUpdate=true; return t;
}
function makeRollDoor(){
  const [c,x]=cv(256,256);
  x.fillStyle='#7b8187'; x.fillRect(0,0,256,256);
  for(let y=0;y<256;y+=12){ x.fillStyle='rgba(255,255,255,.12)'; x.fillRect(0,y,256,2); x.fillStyle='rgba(0,0,0,.25)'; x.fillRect(0,y+9,256,3); }
  const g=x.createLinearGradient(0,160,0,256); g.addColorStop(0,'rgba(30,24,20,0)'); g.addColorStop(1,'rgba(30,24,20,.4)'); x.fillStyle=g; x.fillRect(0,0,256,256);
  x.fillStyle='#2b2b2e'; x.fillRect(0,240,256,16); x.fillStyle='#c9cdd2'; x.fillRect(112,228,32,8);
  return canvasTex(c);
}
function makeSign(lines,opt){
  const W=opt.w||1024, Hh=opt.h||256, [c,x]=cv(W,Hh);
  if(opt.bg){ x.fillStyle=opt.bg; x.fillRect(0,0,W,Hh); }
  if(opt.border){ x.strokeStyle=opt.border; x.lineWidth=opt.bw||14; x.strokeRect(10,10,W-20,Hh-20); }
  x.textAlign='center'; x.textBaseline='middle'; x.fillStyle=opt.color;
  lines.forEach((ln,i)=>{ x.font=`${ln.size}px ${opt.font||'Bungee, Impact, sans-serif'}`; x.fillText(ln.t,W/2,ln.y*Hh); });
  if(opt.weather){ const r=rng(9); x.globalCompositeOperation='destination-out'; for(let i=0;i<900;i++){ x.fillStyle=`rgba(0,0,0,${(r()*0.5).toFixed(2)})`; x.fillRect(r()*W,r()*Hh,1+r()*4,1+r()*3); } x.globalCompositeOperation='source-over'; }
  if(opt.spray){ x.strokeStyle=opt.spray; x.lineWidth=22; x.lineCap='round'; x.globalAlpha=0.85; x.beginPath(); x.moveTo(W*0.08,Hh*0.86); x.lineTo(W*0.92,Hh*0.16); x.stroke(); x.globalAlpha=1; }
  const t=new THREE.CanvasTexture(c); t.encoding=THREE.sRGBEncoding; t.anisotropy=MAXANI; return t;
}
function makeSkylight(){
  const [c,x]=cv(256,256);
  const g=x.createLinearGradient(0,0,256,256); g.addColorStop(0,'#fff8ea'); g.addColorStop(1,'#ffe1b4'); x.fillStyle=g; x.fillRect(0,0,256,256);
  x.fillStyle='#2a2522'; for(let i=0;i<=4;i++){ x.fillRect(i*64-5,0,10,256); x.fillRect(0,i*64-5,256,10); }
  const t=new THREE.CanvasTexture(c); t.encoding=THREE.sRGBEncoding; return t;
}
function makeShaft(){
  const [c,x]=cv(4,256);
  const g=x.createLinearGradient(0,0,0,256); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(0.55,'rgba(255,255,255,.35)'); g.addColorStop(1,'rgba(255,255,255,0)');
  x.fillStyle=g; x.fillRect(0,0,4,256); return new THREE.CanvasTexture(c);
}
function makeFloorHatch(){
  const [c,x]=cv(256,256);
  x.strokeStyle='rgba(242,182,50,.9)'; x.lineWidth=12; x.strokeRect(6,6,244,244);
  x.lineWidth=10; for(let i=-256;i<256;i+=40){ x.beginPath(); x.moveTo(i,256); x.lineTo(i+256,0); x.stroke(); }
  const r=rng(3); x.globalCompositeOperation='destination-out'; for(let i=0;i<1200;i++){ x.fillStyle=`rgba(0,0,0,${(r()*.6).toFixed(2)})`; x.fillRect(r()*256,r()*256,1+r()*3,1+r()*3); } x.globalCompositeOperation='source-over';
  const t=new THREE.CanvasTexture(c); t.encoding=THREE.sRGBEncoding; t.anisotropy=MAXANI; return t;
}

/* ---------------- build ---------------- */
function build(g){
  // materials
  const mFloor=new THREE.MeshStandardMaterial({map:makeFloor(),roughness:0.88});
  const mConcrete=new THREE.MeshStandardMaterial({map:makeConcrete('#8c867e',true,22),roughness:0.9});
  const mSmooth=new THREE.MeshStandardMaterial({map:makeConcrete('#9a948b',false,23),roughness:0.75});
  const mBlueConc=new THREE.MeshStandardMaterial({map:makeConcrete('#55656f',false,24),roughness:0.85});
  const plyTex=makeWood(13); const mPly=new THREE.MeshStandardMaterial({map:plyTex,roughness:0.8,color:col('#e0cdb4')});
  const mWood=new THREE.MeshStandardMaterial({map:makeWood(14),roughness:0.85});
  const mSteel=mat('#b9bcc4',{metalness:0.9,roughness:0.32});
  const mDarkSteel=mat('#3c3d42',{metalness:0.6,roughness:0.55});
  const mWall=new THREE.MeshStandardMaterial({map:makeCorrugated('#8a8f8c',41),roughness:0.7,metalness:0.25});
  const mRoof=new THREE.MeshStandardMaterial({map:makeCorrugated('#3a3532',42,6),roughness:0.9,metalness:0.2,side:THREE.DoubleSide});
  const mBlocks=new THREE.MeshStandardMaterial({map:makeBlocks(),roughness:0.95});
  const hazTex=makeHazard();
  const hazard=len=>{ const t=hazTex.clone(); t.needsUpdate=true; t.repeat.set(len/2,1); return new THREE.MeshStandardMaterial({map:t,roughness:0.8}); };

  /* --- lighting --- */
  g.add(new THREE.HemisphereLight(col('#7c88a8'),col('#3a2c22'),0.55));
  const sun=new THREE.DirectionalLight(col('#ffe0b2'),1.7);
  sun.position.copy(SUNW).multiplyScalar(60); sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048); const sc=sun.shadow.camera; sc.left=-48; sc.right=48; sc.top=48; sc.bottom=-48; sc.near=5; sc.far=130;
  sun.shadow.bias=-0.0005; sun.shadow.normalBias=0.03; g.add(sun); g.add(sun.target);

  /* --- floor --- */
  const W=2*OUTX, D=2*ZW;
  const fg=new THREE.PlaneGeometry(W,D); { const uv=fg.attributes.uv; for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*W/4,uv.getY(i)*D/4); }
  const floor=mesh(fg,mFloor,false); floor.rotation.x=-Math.PI/2; g.add(floor);
  // painted lane lines + hatched loading zone
  const mLine=new THREE.MeshStandardMaterial({color:col('#e6aa2e'),roughness:0.7,polygonOffset:true,polygonOffsetFactor:-2});
  for(const [x0,x1,z] of [[-12,33,-15.5],[-12,33,-15.0],[-30,30,5.5]]){ const l=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,0.14),mLine); l.rotation.x=-Math.PI/2; l.position.set((x0+x1)/2,0.004,z); l.receiveShadow=true; g.add(l); }
  const hatch=new THREE.Mesh(new THREE.PlaneGeometry(5.6,3.6),new THREE.MeshStandardMaterial({map:makeFloorHatch(),transparent:true,roughness:0.75,polygonOffset:true,polygonOffsetFactor:-2})); hatch.rotation.x=-Math.PI/2; hatch.position.set(3,0.005,14); hatch.receiveShadow=true; g.add(hatch);

  /* --- end quarter pipes (plywood with steel coping) --- */
  const curve=[]; for(let i=0;i<=30;i++){ const d=DMAX*Math.sin(i/30*Math.PI/2); curve.push([d,QP(d)]); }
  const deckP=[[DMAX,HTOP],[DMAX+DECK,HTOP]];
  for(const s of [{rot:0,pos:[BX,0,-ZW]},{rot:Math.PI,pos:[-BX,0,ZW]}]){
    const q=new THREE.Group(); q.rotation.y=s.rot; q.position.set(...s.pos);
    q.add(mesh(ribbon(curve,D),mPly)); q.add(mesh(ribbon(deckP,D),mConcrete));
    const cp=mesh(new THREE.CylinderGeometry(0.065,0.065,D,12),mSteel); cp.rotation.x=Math.PI/2; cp.position.set(DMAX,HTOP,D/2); q.add(cp);
    const lip=mesh(new THREE.BoxGeometry(0.06,0.12,D),hazard(D)); lip.position.set(DMAX+0.05,HTOP+0.06,D/2); lip.material.map.repeat.set(D/2,1); q.add(lip);
    g.add(q);
  }

  /* --- walls, block wainscot, roof --- */
  const walls=[
    {x:0,z:ZW+0.3,w:W+1.2,d:0.6,ry:Math.PI,px:0,pz:ZW-0.02,len:W},
    {x:0,z:-ZW-0.3,w:W+1.2,d:0.6,ry:0,px:0,pz:-ZW+0.02,len:W},
    {x:OUTX+0.3,z:0,w:0.6,d:D+1.2,ry:-Math.PI/2,px:OUTX-0.02,pz:0,len:D},
    {x:-OUTX-0.3,z:0,w:0.6,d:D+1.2,ry:Math.PI/2,px:-OUTX+0.02,pz:0,len:D},
  ];
  for(const w of walls){
    const bg=boxUV(new THREE.BoxGeometry(w.w,CEIL,w.d),w.w,CEIL,w.d,1/6);
    const b=new THREE.Mesh(bg,mWall); b.receiveShadow=true; b.position.set(w.x,CEIL/2,w.z); g.add(b);
    const bw=new THREE.PlaneGeometry(w.len,2.6); { const uv=bw.attributes.uv; for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*w.len/4,uv.getY(i)*2.6/4); }
    const bl=new THREE.Mesh(bw,mBlocks); bl.receiveShadow=true; bl.position.set(w.px,1.3,w.pz); bl.rotation.y=w.ry; g.add(bl);
  }
  const roof=new THREE.Mesh(new THREE.PlaneGeometry(W,D),mRoof); { const uv=roof.geometry.attributes.uv; for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*W/6,uv.getY(i)*D/6); }
  roof.rotation.x=Math.PI/2; roof.position.y=CEIL; g.add(roof);

  // roof trusses (instanced web members keep the draw-call count low)
  const trussX=[]; for(let x=-40;x<=40;x+=8) trussX.push(x);
  const webs=[], diags=[];
  for(const x of trussX){
    const top=mesh(new THREE.BoxGeometry(0.28,0.36,D),mDarkSteel); top.position.set(x,CEIL-0.45,0); g.add(top);
    const bot=mesh(new THREE.BoxGeometry(0.22,0.24,D),mDarkSteel); bot.position.set(x,CEIL-2.4,0); g.add(bot);
    for(let z=-ZW+3.25;z<ZW;z+=6.5){ webs.push([x,z]); diags.push([x,z+3.25]); }
  }
  const m4=new THREE.Matrix4(), q4=new THREE.Quaternion(), s4=new V3(1,1,1), p4=new V3();
  const webMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(0.12,1.8,0.12),mDarkSteel,webs.length);
  webs.forEach(([x,z],i)=>{ webMesh.setMatrixAt(i,m4.makeTranslation(x,CEIL-1.42,z)); }); webMesh.castShadow=true; g.add(webMesh);
  const dLen=Math.hypot(1.8,3.25), dAng=Math.atan2(3.25,1.8);
  const diagMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(0.1,dLen,0.1),mDarkSteel,diags.length);
  diags.forEach(([x,z],i)=>{ q4.setFromAxisAngle(new V3(1,0,0),(i%2?1:-1)*dAng); p4.set(x,CEIL-1.42,z); m4.compose(p4,q4,s4); diagMesh.setMatrixAt(i,m4); }); diagMesh.castShadow=true; g.add(diagMesh);
  for(let z=-ZW+4;z<ZW;z+=6){ const p=mesh(new THREE.BoxGeometry(W,0.18,0.14),mDarkSteel); p.position.set(0,CEIL-0.2,z); g.add(p); }

  // skylights + light shafts
  const skyMat=new THREE.MeshBasicMaterial({map:makeSkylight(),fog:false});
  const shaftMat=new THREE.MeshBasicMaterial({map:makeShaft(),color:col('#ffd9a0'),transparent:true,opacity:0.16,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false});
  const shaftLen=(CEIL-0.1)/SUNW.y;
  const shaftGeo=new THREE.CylinderGeometry(1,1,shaftLen,4,1,true); shaftGeo.rotateY(Math.PI/4);
  for(const x of [-28,-12,4,20]) for(const z of [-11,11]){
    const sl=new THREE.Mesh(new THREE.PlaneGeometry(5,7),skyMat); sl.rotation.x=Math.PI/2; sl.position.set(x,CEIL-0.03,z); g.add(sl);
    const sh=new THREE.Mesh(shaftGeo,shaftMat); sh.scale.set(5/Math.SQRT2,1,7/Math.SQRT2);
    sh.quaternion.setFromUnitVectors(UP,SUNW); sh.position.set(x,CEIL-0.05,z).addScaledVector(SUNW,-shaftLen/2); g.add(sh);
  }

  // steel columns + wall pipes
  const mCol=mat('#4a5560',{metalness:0.55,roughness:0.5});
  for(const x of [-32,-16,0,16,32]) for(const s of [1,-1]){ const c=mesh(new THREE.BoxGeometry(0.4,CEIL,0.36),mCol); c.position.set(x,CEIL/2,s*(ZW-0.2)); g.add(c); }
  const mRed=mat('#9b2a22',{roughness:0.55,metalness:0.3}), mGrey=mat('#6b7076',{roughness:0.5,metalness:0.4});
  for(const s of [1,-1]){
    g.add(cyl([-OUTX,9.2,s*(ZW-0.45)],[OUTX,9.2,s*(ZW-0.45)],0.12,mRed,10));
    g.add(cyl([-OUTX,9.7,s*(ZW-0.5)],[OUTX,9.7,s*(ZW-0.5)],0.18,mGrey,10));
  }
  for(const x of [-36,-8,24]) g.add(cyl([x,9.2,-(ZW-0.45)],[x,2.8,-(ZW-0.45)],0.12,mRed,10));

  /* --- signage --- */
  const signs=[
    {tex:makeSign([{t:'BAY 07',size:150,y:0.55}],{color:'rgba(236,228,214,.9)',weather:true}),w:14,h:3.5,pos:[OUTX-0.06,8.0,0],ry:-Math.PI/2},
    {tex:makeSign([{t:'BAY 06',size:150,y:0.55}],{color:'rgba(236,228,214,.9)',weather:true}),w:14,h:3.5,pos:[-OUTX+0.06,8.0,0],ry:Math.PI/2},
    {tex:makeSign([{t:'LOADING DOCK',size:120,y:0.55}],{color:'rgba(242,182,50,.92)',weather:true}),w:16,h:4,pos:[-12,8.4,ZW-0.06],ry:Math.PI},
    {tex:makeSign([{t:'NO',size:70,y:0.3},{t:'SKATEBOARDING',size:62,y:0.68}],{w:1024,h:320,bg:'#f4efe6',border:'#b3241e',bw:22,color:'#b3241e',spray:'#ff4d8d'}),w:4.4,h:1.375,pos:[14,3.6,-ZW+0.06],ry:0},
    {tex:makeSign([{t:'MAX LOAD 2000 KG',size:56,y:0.5}],{w:1024,h:160,bg:'#1d1d20',color:'#f2b632'}),w:4,h:0.62,pos:[-18,3.2,-ZW+0.06],ry:0},
  ];
  for(const s of signs){ const m=new THREE.Mesh(new THREE.PlaneGeometry(s.w,s.h),new THREE.MeshStandardMaterial({map:s.tex,transparent:true,roughness:0.85,polygonOffset:true,polygonOffsetFactor:-2})); m.position.set(...s.pos); m.rotation.y=s.ry; m.receiveShadow=true; g.add(m); }
  const exit=new THREE.Mesh(new THREE.BoxGeometry(1.0,0.36,0.12),[mDarkSteel,mDarkSteel,mDarkSteel,mDarkSteel,new THREE.MeshBasicMaterial({map:makeSign([{t:'EXIT',size:150,y:0.55}],{w:512,h:184,bg:'#0d5e2c',color:'#b9ffcf'})}),mDarkSteel]);
  exit.position.set(-6,3.4,-ZW+0.1); g.add(exit);

  /* --- loading dock, stairs, handrail, bank --- */
  const dockMesh=mesh(boxUV(new THREE.BoxGeometry(36,DOCK,ZW-17),36,DOCK,ZW-17),[mConcrete,mConcrete,mFloor,mConcrete,mConcrete,mConcrete]); dockMesh.position.set(-12,DOCK/2,(17+ZW)/2); g.add(dockMesh);
  for(const [x0,x1] of [[-22,-8],[0,6]]){
    const len=x1-x0, cx=(x0+x1)/2;
    const hz=new THREE.Mesh(new THREE.PlaneGeometry(len,0.32),hazard(len)); hz.position.set(cx,DOCK-0.17,16.995); hz.rotation.y=Math.PI; hz.receiveShadow=true; g.add(hz);
    const edge=mesh(new THREE.BoxGeometry(len,0.06,0.1),mSteel); edge.position.set(cx,DOCK,17.0); g.add(edge);
  }
  const mRubber=mat('#1b1a1c',{roughness:0.95});
  for(const x of [-18,-12,3]){ const b=mesh(new THREE.BoxGeometry(0.55,0.55,0.16),mRubber); b.position.set(x,0.5,16.92); g.add(b); }
  for(const [h,z] of [[0.8,16.5],[0.4,15.5]]){ const st=mesh(boxUV(new THREE.BoxGeometry(8,h,1),8,h,1),mSmooth); st.position.set(-4,h/2,z); g.add(st); const nose=mesh(new THREE.BoxGeometry(8,0.04,0.06),mSteel); nose.position.set(-4,h,z-0.48); g.add(nose); }
  const bankShape=new THREE.Shape(); bankShape.moveTo(10,0); bankShape.lineTo(17,0); bankShape.lineTo(17,DOCK); bankShape.closePath();
  const bank=mesh(scaleUV(new THREE.ExtrudeGeometry(bankShape,{depth:8,bevelEnabled:false}),0.25),mSmooth); bank.rotation.y=-Math.PI/2; bank.position.x=-22; g.add(bank);
  // roll-up doors + barrels on the dock
  const mDoor=new THREE.MeshStandardMaterial({map:makeRollDoor(),roughness:0.6,metalness:0.35});
  for(const x of [-24,-12,0]){ const d=new THREE.Mesh(new THREE.PlaneGeometry(7,5.2),mDoor); d.position.set(x,DOCK+2.6,ZW-0.04); d.rotation.y=Math.PI; d.receiveShadow=true; g.add(d); const hd=mesh(new THREE.BoxGeometry(7.6,0.5,0.5),mDarkSteel); hd.position.set(x,DOCK+5.5,ZW-0.3); g.add(hd); }
  const mBarrel=mat('#2f5d8a',{roughness:0.5,metalness:0.4}), mBarrelR=mat('#a3342a',{roughness:0.5,metalness:0.4});
  for(let i=0;i<2;i++) for(let j=0;j<3;j++){ const b=mesh(new THREE.CylinderGeometry(0.42,0.42,0.95,18),(i+j)%4===3?mBarrelR:mBarrel); b.position.set(-27+i*2,DOCK+0.475,23+j*1.0); g.add(b); }

  /* --- shipping container + kickers --- */
  const sideTex=makeContainerSide('#9c3a2c','HALLORAN LINES','HLRU 410772 4');
  const mCSide=new THREE.MeshStandardMaterial({map:sideTex,roughness:0.6,metalness:0.35});
  const mCDoor=new THREE.MeshStandardMaterial({map:makeContainerDoor('#9c3a2c'),roughness:0.6,metalness:0.35});
  const mCTop=mat('#7d3328',{roughness:0.7,metalness:0.3});
  const cont=mesh(new THREE.BoxGeometry(12,CONT,2.5),[mCDoor,mCDoor,mCTop,mCTop,mCSide,mCSide]); cont.position.set(0,CONT/2,0); g.add(cont);
  const mFrame=mat('#5e2a22',{roughness:0.55,metalness:0.4});
  for(const z of [1.22,-1.22]){ const rail=mesh(new THREE.BoxGeometry(12.04,0.1,0.1),mFrame); rail.position.set(0,CONT-0.02,z); g.add(rail); }
  for(const x of [-5.96,5.96]) for(const z of [-1.2,1.2]){ const cc=mesh(new THREE.BoxGeometry(0.18,0.18,0.18),mDarkSteel); cc.position.set(x,CONT-0.08,z); g.add(cc); const cc2=cc.clone(); cc2.position.y=0.09; g.add(cc2); }
  const kg=kickerGeo(KICK,3);
  const kW=mesh(kg,mWood); kW.position.set(-11,0,-1.5); g.add(kW);
  const kE=mesh(kg,mWood); kE.rotation.y=Math.PI; kE.position.set(11,0,1.5); g.add(kE);
  for(const x of [-7.09,7.09]){ const lip=mesh(new THREE.BoxGeometry(0.18,0.03,3),mSteel); lip.position.set(x,KICK,0); g.add(lip); }

  /* --- wall bank (south) --- */
  const wbShape=new THREE.Shape(); wbShape.moveTo(-19,0); wbShape.lineTo(-25,2.6); wbShape.lineTo(-26,2.6); wbShape.lineTo(-26,0); wbShape.closePath();
  const wb=mesh(scaleUV(new THREE.ExtrudeGeometry(wbShape,{depth:16,bevelEnabled:false}),0.25),mBlueConc); wb.rotation.y=-Math.PI/2; wb.position.x=-14; g.add(wb);
  const wbEdge=mesh(new THREE.BoxGeometry(16,0.05,0.08),mSteel); wbEdge.position.set(-22,2.6,-25); g.add(wbEdge);

  /* --- pallet manual pad --- */
  const pad=mesh(boxUV(new THREE.BoxGeometry(10,0.3,4),10,0.3,4),mWood); pad.position.set(21,0.15,-6); g.add(pad);
  const padEdge=mesh(new THREE.BoxGeometry(10,0.05,0.07),mSteel); padEdge.position.set(21,0.3,-7.98); g.add(padEdge);

  /* --- crates --- */
  const crateMats=[1,2,3,4].map(s=>new THREE.MeshStandardMaterial({map:makeCrate(s),roughness:0.85}));
  const crate=(x,y,z,w,h,d,i)=>{ const c=mesh(new THREE.BoxGeometry(w-0.04,h,d-0.04),crateMats[i%4]); c.position.set(x,y+h/2,z); g.add(c); };
  crate(19.5,0,-24.75,3,1.1,2.5,0); crate(22.5,0,-24.75,3,1.1,2.5,1); crate(19.5,0,-22.25,3,1.1,2.5,2); crate(22.5,0,-22.25,3,1.1,2.5,3); crate(22.5,1.1,-24.75,3,1.1,2.5,1);
  crate(27,0,13,2,1,2,2); crate(29,0,13,2,1,2,0); crate(27,0,15,2,1,2,3); crate(29,0,15,2,1,2,1);
  crate(-0.5,0,-25,3,1,2,1); crate(2.5,0,-25,3,1,2,2); crate(-0.5,0,-23,3,1,2,0); crate(2.5,0,-23,3,1,2,3);

  /* --- gas pipe + handrail --- */
  for(const r of RAILS){ if(r.coping||r.ledge) continue; addRailMesh(g,r,mat(r.color,{metalness:0.6,roughness:0.38}),r.id==='pipe'?6:3); }
  for(const x of [-22,10]){ const fl=mesh(new THREE.CylinderGeometry(0.09,0.09,0.06,14),mSteel); fl.rotation.z=Math.PI/2; fl.position.set(x+(x<0?0.03:-0.03),0.55,-12); g.add(fl); }

  /* --- forklift --- */
  const fk=new THREE.Group(); fk.position.set(30.4,0,-18.2); g.add(fk);
  const mFk=mat('#e8b021',{roughness:0.5,metalness:0.2}), mTyre=mat('#151416',{roughness:0.9});
  const fb=mesh(new THREE.BoxGeometry(2.6,1.0,1.4),mFk); fb.position.set(0.6,0.75,0); fk.add(fb);
  const cw=mesh(new THREE.BoxGeometry(0.6,0.9,1.4),mDarkSteel); cw.position.set(2.0,0.85,0); fk.add(cw);
  const seat=mesh(new THREE.BoxGeometry(0.5,0.5,0.6),mTyre); seat.position.set(1.1,1.45,0); fk.add(seat);
  for(const [x,z] of [[0,0.65],[0,-0.65],[1.8,0.65],[1.8,-0.65]]) fk.add(cyl([-0.1+x,1.25,z],[-0.1+x,2.4,z],0.04,mDarkSteel,6));
  const guard=mesh(new THREE.BoxGeometry(2.0,0.06,1.4),mDarkSteel); guard.position.set(0.8,2.42,0); fk.add(guard);
  for(const z of [0.45,-0.45]){ const ms=mesh(new THREE.BoxGeometry(0.12,2.5,0.12),mDarkSteel); ms.position.set(-0.8,1.3,z); fk.add(ms); const fork=mesh(new THREE.BoxGeometry(1.4,0.05,0.14),mSteel); fork.position.set(-1.55,0.12,z); fk.add(fork); }
  for(const [x,z,r] of [[-0.3,0.72,0.34],[-0.3,-0.72,0.34],[1.8,0.72,0.28],[1.8,-0.72,0.28]]){ const t=mesh(new THREE.CylinderGeometry(r,r,0.26,16),mTyre); t.rotation.x=Math.PI/2; t.position.set(x,r,z); fk.add(t); }

  /* --- hanging sodium lamps --- */
  const mShade=mat('#2f3a33',{roughness:0.6,metalness:0.5,side:THREE.DoubleSide});
  const mBulb=new THREE.MeshStandardMaterial({color:col('#fff1d0'),emissive:col('#ffc277'),emissiveIntensity:3});
  const lamps=[];
  for(const x of [-24,0,24]) for(const z of [-14,14]){
    const y=CEIL-3.4;
    g.add(cyl([x,CEIL-2.4,z],[x,y+0.3,z],0.015,mDarkSteel,4));
    const sh=new THREE.Mesh(new THREE.ConeGeometry(0.6,0.5,18,1,true),mShade); sh.position.set(x,y+0.05,z); g.add(sh);
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(0.16,12,8),mBulb); bulb.position.set(x,y-0.12,z); g.add(bulb);
    const pl=new THREE.PointLight(col('#ffb067'),1.15,32,2); pl.position.set(x,y-0.4,z); g.add(pl); lamps.push(pl);
  }

  /* --- dust motes drifting through the light --- */
  const DN=520, dpos=new Float32Array(DN*3), dseed=new Float32Array(DN), dr=rng(55);
  for(let i=0;i<DN;i++){ dpos[i*3]=(dr()-0.5)*2*BX; dpos[i*3+1]=0.6+dr()*(CEIL-2); dpos[i*3+2]=(dr()-0.5)*2*(ZW-2); dseed[i]=dr()*TAU; }
  const dg=new THREE.BufferGeometry(); dg.setAttribute('position',new THREE.BufferAttribute(dpos,3));
  const dust=new THREE.Points(dg,new THREE.PointsMaterial({color:col('#ffe6bf'),size:0.05,transparent:true,opacity:0.55,blending:THREE.AdditiveBlending,depthWrite:false}));
  dust.frustumCulled=false; g.add(dust);

  // one lamp has a bad ballast
  const flick=lamps[4]; let flickT=0;
  function update(dt,now){
    for(let i=0;i<DN;i++){
      const s=dseed[i];
      dpos[i*3]+=Math.sin(now*0.21+s)*0.05*dt; dpos[i*3+1]+=(Math.sin(now*0.33+s*2)*0.04-0.015)*dt; dpos[i*3+2]+=Math.cos(now*0.17+s)*0.05*dt;
      if(dpos[i*3+1]<0.4) dpos[i*3+1]=CEIL-1.5;
    }
    dg.attributes.position.needsUpdate=true;
    flickT-=dt; if(flickT<=0){ flick.intensity=Math.random()<0.18?0.15:1.15; flickT=0.04+Math.random()*(flick.intensity<0.5?0.12:1.8); }
  }
  return {update};
}

registerLevel({
  id:'warehouse', name:'Warehouse', tag:'Level 1', eyebrow:'Level 1 · Bay 07',
  lede:'An after-hours warehouse. Launch onto the shipping container, grind the gas pipe, hit the loading dock and boost out of the plywood quarters. Two minutes on the clock.',
  H:heightAt, rails:RAILS,
  letters:[
    {ch:'S', p:[-5,2.4,-12]},       // over the gas pipe
    {ch:'K', p:[0,3.7,0]},          // on top of the shipping container
    {ch:'A', p:[CX-0.6,6.6,-10]},   // high above the east quarter pipe
    {ch:'T', p:[-4,2.9,15.6]},      // over the dock stair handrail
    {ch:'E', p:[-22,4.4,-23.5]},    // above the wall bank
  ],
  goals:{hs:20000, pro:50000, combo:7500, rail:{label:'Grind the shipping container', ids:['cont1','cont2']}},
  spawn:[-26,0], spawnYaw:Math.PI/2, bounds:{x:OUTX, z:ZW}, ceiling:CEIL,
  env:{fog:['#2b2520',40,150], background:'#1b1714', exposure:1.15},
  build,
});
})();
