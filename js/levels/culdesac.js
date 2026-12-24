/* =========================================================================
   Cul-de-sac — a quiet Thunder Bay street in the summer of 2003. The first
   level: friendly, low obstacles, homemade gear and step-by-step lessons.

   Layout (top view, +x right, -z up the street; you start at the bottom):
     z =  21 … 5     the cross street, blocked off at both ends
     z =   5 … -78   the street (6 m either side of x=0), houses and driveways
     circle          centre CC, radius CR: hockey net, plywood ramp, box, rail
   The street plan follows a real one, about 20% bigger; the houses are made up.
   ========================================================================= */
(function(){
'use strict';
if(typeof THREE==='undefined') return;

/* ---------------- dimensions ---------------- */
const RW=6, CC=[-2.5,-93], CR=15, FR=6, CZ0=5, CZ1=17;      // half road width, circle, corner radius, cross street
const C=0.16, WX=29.5, SZ=21, YR=32;                        // curb height, side fences, south hedge, fence radius round the circle
const RAMP=1.7;                                             // length of the dip where a driveway meets the road
const SUND=new V3(0.58,0.62,0.53).normalize();
const PI=Math.PI, HALF=PI/2;

/* ---------------- curb line: right side up the street, round the circle, back down ---------------- */
const EDGE=[];
{ const arc=(cx,cz,r,a0,a1)=>{ const n=Math.ceil(Math.abs(a1-a0)*r/1.6); for(let i=0;i<=n;i++){ const a=a0+(a1-a0)*i/n; EDGE.push([cx+Math.cos(a)*r,cz+Math.sin(a)*r]); } };
  const fillet=s=>{ const dx=s*(RW+FR)-CC[0], dz=Math.sqrt((CR+FR)**2-dx*dx); return {x:s*(RW+FR),z:CC[1]+dz,a:Math.atan2(dz,dx)}; };
  const R=fillet(1), L=fillet(-1);
  EDGE.push([70,CZ0]); arc(RW+FR,CZ0-FR,FR,HALF,PI); arc(R.x,R.z,FR,PI,R.a+PI);
  arc(CC[0],CC[1],CR,R.a,L.a-TAU); arc(L.x,L.z,FR,L.a-PI,0); arc(-RW-FR,CZ0-FR,FR,0,HALF); EDGE.push([-70,CZ0]);
}
/* signed distance to the curb: negative on the road */
function curbDist(x,z){
  let m=Math.abs(z-CZ1), inside=false; m*=m;
  const P=EDGE, n=P.length;
  for(let i=0;i<n;i++){ const a=P[i], b=i<n-1?P[i+1]:null;
    if(b){ const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1),ex=x-a[0]-dx*t,ez=z-a[1]-dz*t,q=ex*ex+ez*ez; if(q<m) m=q;
      if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) inside=!inside; } }
  // EDGE plus the straight south curb close the road polygon
  if(z>CZ0&&z<CZ1&&x<70) inside=!inside;
  return (inside?-1:1)*Math.sqrt(m);
}

/* ---------------- oriented rectangles: local +Z is "forward" ---------------- */
const loc=(o,x,z,out)=>{ const dx=x-o.x,dz=z-o.z; out[0]=dx*o.c-dz*o.s; out[1]=dx*o.s+dz*o.c; return out; };
const wld=(o,X,Z)=>[o.x+X*o.c+Z*o.s,o.z-X*o.s+Z*o.c];
const frame=(x,z,r)=>({x,z,r,s:Math.sin(r),c:Math.cos(r)});
const polar=(deg,r)=>{ const a=deg*PI/180; return [CC[0]+Math.sin(a)*r,CC[1]-Math.cos(a)*r]; };     // 0° = top of the circle, + = right

/* driveways: origin at the curb, +Z runs up to the house */
const DRV=[], DW=2.1;
const drive=(x,z,r,len,id)=>{ const o=frame(x,z,r); o.len=len; o.id=id; DRV.push(o); return o; };
const ROWS=[-4,-19.3,-34.6,-49.9,-65.1];
ROWS.forEach((z,i)=>{ drive(RW,z,HALF,WX-RW,'R'+i); if(i<4) drive(-RW,z,-HALF,WX-RW,'L'+i); });
for(const a of [-112.5,-67.5,-22.5,22.5,67.5,112.5]){ const p=polar(a,CR); drive(p[0],p[1],PI-a*PI/180,YR-CR,'C'+a); }
const D={}; DRV.forEach(d=>D[d.id]=d);

/* houses: centre, facing the road along +Z */
const HOUSES=[];
{ const cols=[['#a4553c','#e9e2d2','#4b423d'],['#8a6a52','#d9cbb0','#3f4246'],['#b98a63','#efe9dc','#6a4a3a'],['#94463a','#d5d9d6','#46494d'],['#c2a27c','#e8dcc0','#5a4438'],['#7d5a4a','#c9d3d8','#3d3b3c']];
  const add=(x,z,r,hw,hd)=>{ const o=frame(x,z,r); o.hw=hw; o.hd=hd; o.i=HOUSES.length; o.pal=cols[(o.i*5+1)%6]; HOUSES.push(o); };
  for(const z of [-11.65,-26.95,-42.25,-57.5]){ add(22,z,-HALF,5.45,6); add(-22,z,HALF,5.45,6); }
  add(22,-72.8,-HALF,5.45,6);
  for(const a of [-135,-90,-45,0,45,90]){ const p=polar(a,26.5); add(p[0],p[1],-a*PI/180,5.1,5.2); } }

/* ---------------- things that stick up ---------------- */
const SOL=[];                                                 // {frame, hw, hd, h | f(X,Z)}
const solid=(o,hw,hd,h)=>{ const s=Object.assign({},o,{hw,hd,h,R:Math.hypot(hw,hd)}); SOL.push(s); return s; };
const on=(d,X,Z,r=0)=>{ const p=wld(d,X,Z); return frame(p[0],p[1],d.r+r); };   // a spot in a driveway
for(const h of HOUSES){ solid(h,h.hw,h.hd,30); h.door=(h.i%2?1:-1)*1.2; const s=wld(h,h.door,h.hd+0.8); h.step=solid(frame(s[0],s[1],h.r),1.25,0.8,C+0.4); }
const GARAGE=['R1','L0','L2','R3','C-22.5','C112.5','C22.5'].map(id=>{ const o=on(D[id],0,D[id].len-2.2); solid(o,DW,2.2,30); return o; });
// kickers rise along local +Z and are open at the back
const KICK=[];
const kicker=(o,w,L,h,y)=>{ const k=solid(o,w/2,L/2,0); k.L=L; k.w=w; k.top=h; k.y=y; k.f=(X,Z)=>{ const t=(Z+L/2)/L; return y+h*t*t; }; KICK.push(k); return k; };
const K_ROAD=kicker(frame(0,-56,PI),3.2,3.6,0.85,0);
const K_CIRC=kicker(frame(-10,-86,PI),3.2,3.6,0.95,0);
const K_DRV =kicker(on(D.R2,0,9.4,PI),2.6,3.4,0.8,C);
const K_DRV2=kicker(on(D['C67.5'],0,7.5,PI),2.6,3.2,0.75,C);
const PAD6=solid(on(D.L3,0,8.6),1.0,3.1,C+0.24);               // manual pad
const DBOX=solid(on(D.R1,0.7,9),0.45,2.6,C+0.45);              // milk crates and a plank
const CBOX=solid(frame(3.6,-94,0),0.85,3.4,0.5);               // wooden box in the circle
const TABLE=solid(on(D['C-67.5'],0,8.5),1.0,1.7,0); TABLE.f=(X,Z)=>Math.abs(X)<0.45?C+0.74:C+0.42;
const NET={x:CC[0],z:-97,w:0.92,h:1.22,d:1.05};
{ const n=solid(frame(NET.x,NET.z-NET.d/2,0),NET.w+0.03,NET.d/2,0); n.f=(X,Z)=>Z>-0.15?NET.h:NET.h-(-0.15-Z)*1.1; }
const CARS=[[on(D.R4,0,9.5,PI),'van','#c8b48a'],[on(D.L0,0,9,0),'coupe','#b3202a'],[on(D['C-112.5'],0,8.6,PI),'sedan','#a9b0b8'],[on(D['C112.5'],0,8.2,0),'sedan','#1f5a4a']];
const PROF={van:{L:2.35,W:0.95,f:Z=>Z>1.35?1.05:1.72},coupe:{L:2.2,W:0.88,f:Z=>Z>0.75?0.86:Z<-1.35?0.92:1.32},sedan:{L:2.3,W:0.9,f:Z=>Z>0.95?0.92:Z<-1.3?0.98:1.42}};
for(const [o,k] of CARS){ const p=PROF[k]; solid(o,p.W,p.L,0).f=(X,Z)=>C+p.f(Z); }
// thin posts: trees, hoops, lamps, hydrant
const TREES=[]; for(const z of [-11.7,-27,-42.2,-57.4,-71]) TREES.push([RW+1.8,z]); for(const z of [-11.7,-27,-42.2,-57.4]) TREES.push([-RW-1.8,z]);
for(const a of [-140,-90,-45,2,45,90]) TREES.push(polar(a,CR+1.8));
for(const t of TREES) solid(frame(t[0],t[1],0),0.17,0.17,3);
const HOOPS=[on(D.R3,1.75,13,PI),on(D.L2,-1.75,13,PI)]; { const p=polar(14,CR+0.9); HOOPS.push(frame(p[0],p[1],-14*PI/180)); }
for(const h of HOOPS) solid(h,0.3,0.35,C+0.5);
const LAMPS=[[RW+1.2,-15.2,-HALF],[-RW-1.2,-45.6,HALF],[RW+1.2,-61.2,-HALF],[...polar(-33,CR+1.2),33*PI/180]];
for(const l of LAMPS) solid(frame(l[0],l[1],0),0.12,0.12,3);
const HYD=[-RW-1.1,-31]; solid(frame(HYD[0],HYD[1],0),0.16,0.16,C+0.8);

/* ---------------- physics height field ---------------- */
const T=[0,0];
function onDrive(x,z){ for(const d of DRV){ loc(d,x,z,T); if(Math.abs(T[0])<=DW&&T[1]>-0.4&&T[1]<d.len) return T[1]; } return null; }
function outside(x,z){ if(z>=SZ) return true; if(Math.abs(x)<WX&&z>CC[1]) return false; return Math.hypot(x-CC[0],z-CC[1])>YR; }
function heightAt(x,z){
  if(outside(x,z)) return 30;
  const d=curbDist(x,z); let h=0;
  if(d>0){ const t=onDrive(x,z); h=t===null?C:C*clamp(t/RAMP,0,1); }
  for(const s of SOL){ const dx=x-s.x,dz=z-s.z; if(dx*dx+dz*dz>s.R*s.R) continue; loc(s,x,z,T); if(Math.abs(T[0])<=s.hw&&Math.abs(T[1])<=s.hd) h=Math.max(h,s.f?s.f(T[0],T[1]):s.h); }
  return h;
}
const WALK=[3.2,4.7];                                          // sidewalk, measured from the curb
function rough(x,z){
  const d=curbDist(x,z); if(d<=0.3||(d>=WALK[0]&&d<=WALK[1])||onDrive(x,z)!==null) return 0;
  return 0.8;                                                  // freshly cut grass
}

/* ---------------- rails ---------------- */
const RAILS=[];
// curbs: walk the curb line and leave a gap at each driveway
const RUNS=[], CUTS=[];
{ const isCut=(x,z)=>onDrive(x,z)!==null; let run=null, open=null;
  const walk=pts=>{ run=null; open=null;
    for(let i=0;i<pts.length-1;i++){ const a=pts[i],b=pts[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(l/0.02); 
      if(i===0){ run=[a]; }
      let was=isCut(a[0],a[1]); for(let k=1;k<=n;k++){ const t=k/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,c=isCut(x,z); if(c!==was){ if(c){ run.push([x,z]); RUNS.push(run); run=null; open=[x,z]; } else { CUTS.push([open,[x,z]]); run=[[x,z]]; } was=c; } }
      if(run) run.push(b); }
    if(run) RUNS.push(run); };
  walk(EDGE); walk([[-70,CZ1],[70,CZ1]]); }
// the drawn curb carries on down the cross street, but grinds stop at the barricades
const inX=(p,q)=>{ const m=WX-0.8; if(Math.abs(p[0])<=m) return p; const x=clamp(p[0],-m,m); return [x,p[1]+(q[1]-p[1])*(x-p[0])/((q[0]-p[0])||1)]; };
RUNS.forEach((r,i)=>{ for(let k=0;k<r.length-1;k++){ const a=inX(r[k],r[k+1]),b=inX(r[k+1],r[k]); if(Math.hypot(b[0]-a[0],b[1]-a[1])<0.02) continue; RAILS.push({id:'curb',chain:'curb'+i,a:[a[0],C,a[1]],b:[b[0],C,b[1]],ledge:true,reach:1.3}); } });
const edge=(id,o,X,Z0,Z1,y,ex)=>{ const a=wld(o,X,Z0),b=wld(o,X,Z1); RAILS.push(Object.assign({id,a:[a[0],y,a[1]],b:[b[0],y,b[1]],ledge:true},ex||{})); };
edge('cbox',CBOX,-0.85,-3.4,3.4,0.5); edge('cbox',CBOX,0.85,-3.4,3.4,0.5);
RAILS.push({id:'crail',a:[8.6,0.42,-99],b:[8.6,0.42,-88.5],color:'#d7dade',r:0.035});
RAILS.push({id:'net',a:[NET.x-NET.w,NET.h,NET.z],b:[NET.x+NET.w,NET.h,NET.z],color:'#c8202c',r:0.035});
edge('plank',DBOX,0,-2.6,2.6,C+0.45);
edge('pad',PAD6,-1,-3.1,3.1,C+0.24); edge('pad',PAD6,1,-3.1,3.1,C+0.24);
edge('table',TABLE,0,-1.7,1.7,C+0.74);
{ const a=wld(D.L1,0,6),b=wld(D.L1,0,12.5); RAILS.push({id:'dbar',a:[a[0],C+0.38,a[1]],b:[b[0],C+0.38,b[1]],color:'#e2b62c',r:0.035}); }
for(const h of HOUSES){ const o=h.step,a=wld(o,-1.25,0.8),b=wld(o,1.25,0.8); RAILS.push({id:'porch',a:[a[0],C+0.4,a[1]],b:[b[0],C+0.4,b[1]],ledge:true}); }

/* ---------------- textures ---------------- */
function cv(w,h){ const c=document.createElement('canvas'); c.width=w; c.height=h; return [c,c.getContext('2d')]; }
function flatTex(c){ const t=new THREE.CanvasTexture(c); t.encoding=THREE.sRGBEncoding; t.anisotropy=MAXANI; return t; }
function blotch(x,w,h,n,r,cols,q0,q1){ for(let i=0;i<n;i++){ const q=q0+r()*q1,px=r()*w,py=r()*h; for(const ox of [-w,0,w]) for(const oy of [-h,0,h]){ const X=px+ox,Y=py+oy; if(X+q<0||X-q>w||Y+q<0||Y-q>h) continue; const g=x.createRadialGradient(X,Y,0,X,Y,q); g.addColorStop(0,cols[i%cols.length]); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(X-q,Y-q,2*q,2*q); } } }
function speck(x,w,h,n,r,cols,a){ for(let i=0;i<n;i++){ x.fillStyle=cols[r()*cols.length|0]; x.globalAlpha=a*r(); x.fillRect(r()*w,r()*h,1+r()*2,1+r()*2); } x.globalAlpha=1; }
function makeRoad(){
  const [c,x]=cv(1024,1024), r=rng(31); x.fillStyle='#77746f'; x.fillRect(0,0,1024,1024);
  blotch(x,1024,1024,26,r,['rgba(30,28,30,.16)','rgba(205,196,180,.14)'],60,190); speck(x,1024,1024,46000,r,['#2a292b','#d6cfc2','#9a958c','#4d4b4d'],0.5);
  x.lineCap='round'; x.lineJoin='round'; for(let i=0;i<5;i++){ let px=r()*1024,py=r()*1024,a=r()*TAU; x.strokeStyle='rgba(34,32,34,.55)'; x.lineWidth=2+r()*3; x.beginPath(); x.moveTo(px,py); for(let k=0;k<18;k++){ a+=(r()-0.5)*0.8; px+=Math.cos(a)*22; py+=Math.sin(a)*22; x.lineTo(px,py); } x.stroke(); }   // tar-filled cracks
  return canvasTex(c);
}
function makeLawn(){
  const [c,x]=cv(512,512), r=rng(8); x.fillStyle='#667f42'; x.fillRect(0,0,512,512); blotch(x,512,512,18,r,['rgba(120,160,70,.35)','rgba(50,90,34,.35)','rgba(170,165,90,.2)'],40,110);
  const cs=['#55723a','#7f9450','#97a35f','#4c6834','#a8a86c']; for(let i=0;i<17000;i++){ x.strokeStyle=cs[r()*5|0]; x.globalAlpha=0.5; const px=r()*512,py=r()*512; x.beginPath(); x.moveTo(px,py); x.lineTo(px+(r()-0.5)*4,py-2-r()*4); x.stroke(); } x.globalAlpha=1;
  return canvasTex(c);
}
// pale textures that get tinted per house
function makeBrick(){ const [c,x]=cv(256,256), r=rng(4); x.fillStyle='#c9c3ba'; x.fillRect(0,0,256,256); for(let j=0;j<16;j++) for(let i=-1;i<5;i++){ const v=196+r()*59|0; x.fillStyle=`rgb(${v},${v-r()*14|0},${v-r()*20|0})`; const px=i*64+(j%2)*32; x.fillRect(px+1.5,j*16+1.5,61,13); if(px+64>256) x.fillRect(px-256+1.5,j*16+1.5,61,13); } speck(x,256,256,5000,r,['#8a837b','#fff'],0.25); return canvasTex(c); }
function makeSiding(){ const [c,x]=cv(64,256); x.fillStyle='#f4f2ee'; x.fillRect(0,0,64,256); for(let j=0;j<8;j++){ const g=x.createLinearGradient(0,j*32,0,j*32+32); g.addColorStop(0,'rgba(0,0,0,.02)'); g.addColorStop(0.86,'rgba(0,0,0,.10)'); g.addColorStop(0.9,'rgba(0,0,0,.42)'); g.addColorStop(1,'rgba(0,0,0,.1)'); x.fillStyle=g; x.fillRect(0,j*32,64,32); } return canvasTex(c); }
function makeShingle(){ const [c,x]=cv(256,256), r=rng(21); x.fillStyle='#d0cdc9'; x.fillRect(0,0,256,256); for(let j=0;j<16;j++) for(let i=0;i<12;i++){ const v=170+r()*80|0; x.fillStyle=`rgb(${v},${v},${v})`; x.fillRect(i*21.33+(j%2)*10,j*16+1,20.5,14.5); } x.fillStyle='rgba(0,0,0,.4)'; for(let j=0;j<16;j++) x.fillRect(0,j*16,256,2); speck(x,256,256,7000,r,['#555','#fff'],0.3); return canvasTex(c); }
function makeWindow(){ const [c,x]=cv(256,192), g=x.createLinearGradient(0,0,190,192); g.addColorStop(0,'#aecbe0'); g.addColorStop(0.45,'#54718a'); g.addColorStop(1,'#26343f'); x.fillStyle=g; x.fillRect(0,0,256,192); x.fillStyle='rgba(240,232,214,.75)'; x.beginPath(); x.moveTo(0,0); x.quadraticCurveTo(70,70,12,192); x.lineTo(0,192); x.fill(); x.beginPath(); x.moveTo(256,0); x.quadraticCurveTo(186,70,244,192); x.lineTo(256,192); x.fill(); x.strokeStyle='#f3f0ea'; x.lineWidth=16; x.strokeRect(4,4,248,184); x.lineWidth=7; x.beginPath(); x.moveTo(128,0); x.lineTo(128,192); x.stroke(); return flatTex(c); }
function makeNetTex(){ const [c,x]=cv(128,128); x.strokeStyle='#f4f4f0'; x.lineWidth=5; for(let i=0;i<=128;i+=32){ x.beginPath(); x.moveTo(i,0); x.lineTo(i,128); x.moveTo(0,i); x.lineTo(128,i); x.stroke(); } return canvasTex(c); }
function makeLeaves(){ const [c,x]=cv(256,256), r=rng(77); for(let i=0;i<520;i++){ const a=r()*TAU,q=Math.sqrt(r())*112,px=128+Math.cos(a)*q,py=128+Math.sin(a)*q; x.fillStyle=['#6f9a3c','#4e7a2c','#86b04a','#3f6a28','#9cbd58'][r()*5|0]; x.beginPath(); x.ellipse(px,py,6+r()*7,4+r()*4,r()*PI,0,TAU); x.fill(); } return flatTex(c); }
function makeSpruce(seed){ const [c,x]=cv(256,512), r=rng(seed); x.fillStyle='#3a2f28'; x.fillRect(122,440,12,72); for(let y=14;y<478;y+=5){ const w=(y/478)*104*(0.82+r()*0.3); for(const s of [-1,1]) for(let k=0;k<3;k++){ x.strokeStyle=['#2f5a36','#3d6c42','#254a2c','#4b7a48'][r()*4|0]; x.lineWidth=5; x.beginPath(); x.moveTo(128,y); x.lineTo(128+s*w*(0.55+r()*0.45),y+10+r()*14); x.stroke(); } } return flatTex(c); }
function sign(lines,w,h,bg,fg,size,font){ const [c,x]=cv(w,h); x.fillStyle=bg; x.fillRect(0,0,w,h); x.fillStyle=fg; x.textAlign='center'; x.textBaseline='middle'; x.font=`${size}px ${font||'Bungee, Impact, sans-serif'}`; lines.forEach((t,i)=>x.fillText(t,w/2,h*(i+0.5)/lines.length+3,w-20)); return flatTex(c); }
// sidewalk chalk
const CHALK=['#f7f3ea','#ff9cc2','#8fd3ff','#ffe27a','#a6ec9c'];
function chalk(w,h,draw,seed){ const [c,x]=cv(w,h), r=rng(seed); x.lineCap='round'; x.lineJoin='round'; x.lineWidth=11; draw(x,(i=0)=>{ x.strokeStyle=x.fillStyle=CHALK[i]; },r); x.globalCompositeOperation='destination-out'; for(let i=0;i<w*h/26;i++){ x.globalAlpha=0.55*r(); x.fillRect(r()*w,r()*h,1+r()*3,1+r()*2); } return flatTex(c); }
const path=(x,p,close)=>{ x.beginPath(); p.forEach((q,i)=>i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1])); if(close) x.closePath(); x.stroke(); };
const text=(x,t,px,py,s)=>{ x.font=`700 ${s}px "Comic Sans MS","Chalkboard SE","Marker Felt",cursive`; x.textAlign='center'; x.textBaseline='middle'; x.fillText(t,px,py); };

/* ---------------- batching: everything static in a handful of meshes ---------------- */
function Batch(){
  const B={}; let F=frame(0,0,0), y0=0; const at=p=>{ const q=wld(F,p[0],p[2]); return [q[0],p[1]+y0,q[1]]; };
  const api={
    at(f,y=0){ F=f; y0=y; return api; },
    // corners go anticlockwise seen from outside, starting bottom left; uv in metres * s, or 0…1 when s is 0
    quad(m,a,b,c,d,color='#ffffff',s=0.25){ const k=B[m]||(B[m]={p:[],n:[],u:[],c:[]}); const w=[a,b,c,d].map(at); const e1=[0,1,2].map(i=>w[1][i]-w[0][i]), e2=[0,1,2].map(i=>w[3][i]-w[0][i]);
      let nx=e1[1]*e2[2]-e1[2]*e2[1],ny=e1[2]*e2[0]-e1[0]*e2[2],nz=e1[0]*e2[1]-e1[1]*e2[0]; const l=Math.hypot(nx,ny,nz)||1; nx/=l;ny/=l;nz/=l;
      const L=Math.hypot(...e1)||1, ux=e1.map(v=>v/L), vv=[ny*ux[2]-nz*ux[1],nz*ux[0]-nx*ux[2],nx*ux[1]-ny*ux[0]], q=col(color), fit=[[0,0],[1,0],[1,1],[0,1]];
      for(const i of [0,1,2,0,2,3]){ const p=w[i],r=[p[0]-w[0][0],p[1]-w[0][1],p[2]-w[0][2]]; k.p.push(...p); k.n.push(nx,ny,nz); k.c.push(q.r,q.g,q.b); if(s) k.u.push((r[0]*ux[0]+r[1]*ux[1]+r[2]*ux[2])*s,(r[0]*vv[0]+r[1]*vv[1]+r[2]*vv[2])*s); else k.u.push(...fit[i]); } return api; },
    box(m,x0,x1,ya,yb,z0,z1,color,s){ api.quad(m,[x0,ya,z1],[x1,ya,z1],[x1,yb,z1],[x0,yb,z1],color,s); api.quad(m,[x1,ya,z1],[x1,ya,z0],[x1,yb,z0],[x1,yb,z1],color,s); api.quad(m,[x1,ya,z0],[x0,ya,z0],[x0,yb,z0],[x1,yb,z0],color,s); api.quad(m,[x0,ya,z0],[x0,ya,z1],[x0,yb,z1],[x0,yb,z0],color,s); api.quad(m,[x0,yb,z1],[x1,yb,z1],[x1,yb,z0],[x0,yb,z0],color,s); if(ya>0.01) api.quad(m,[x0,ya,z0],[x1,ya,z0],[x1,ya,z1],[x0,ya,z1],color,s); return api; },
    done(g,mats){ for(const m in B){ const k=B[m], ge=new THREE.BufferGeometry(); for(const [n,a,s] of [['position',k.p,3],['normal',k.n,3],['uv',k.u,2],['color',k.c,3]]) ge.setAttribute(n,new THREE.Float32BufferAttribute(a,s)); const o=mesh(ge,mats[m],!mats[m].userData.flat); g.add(o); } }
  }; return api;
}

/* ---------------- build ---------------- */
function build(g){
  const std=(map,o)=>new THREE.MeshStandardMaterial(Object.assign({map,roughness:0.92,vertexColors:true},o||{}));
  const flat=m=>{ m.userData.flat=true; return m; };
  const wood=makeWood(19), M={
    road:flat(std(makeRoad())), lawn:flat(std(makeLawn(),{roughness:1})), conc:std(makeConcrete('#b9b2a6',false,71)), slab:flat(std(makeConcrete('#bdb6aa',true,72))), drive:flat(std(makeConcrete('#8f8c88',false,73))),
    brick:std(makeBrick()), siding:std(makeSiding(),{roughness:0.7}), roof:std(makeShingle(),{roughness:1}), win:std(makeWindow(),{roughness:0.25,metalness:0.1}), wood:std(wood,{roughness:0.8}), paint:std(null,{roughness:0.6}),
    leaf:std(makeLeaves(),{alphaTest:0.45,side:THREE.DoubleSide,roughness:1}) };
  const b=Batch(), O=frame(0,0,0);
  const mSteel=mat('#c5c9ce',{metalness:0.7,roughness:0.35}), mBlack=mat('#1b1b1e',{roughness:0.85}), mRed=mat('#c8202c',{roughness:0.45});

  /* --- sky and sun: a warm late afternoon --- */
  const sky=new THREE.Mesh(new THREE.SphereGeometry(700,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{uSun:{value:SUND.clone()}},
    vertexShader:'varying vec3 vDir; void main(){ vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader:`uniform vec3 uSun; varying vec3 vDir;
      float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec3 d=normalize(vDir); float h=max(d.y,0.0);
        vec3 c=mix(vec3(0.95,0.88,0.76),vec3(0.42,0.66,0.90),smoothstep(0.0,0.26,h)); c=mix(c,vec3(0.16,0.38,0.76),smoothstep(0.2,0.95,h));
        vec2 q=d.xz/(d.y+0.22)*1.5; float n=ns(q)*0.55+ns(q*2.3)*0.28+ns(q*5.1)*0.17;
        c=mix(c,vec3(1.0,0.97,0.92),smoothstep(0.52,0.72,n)*0.85*smoothstep(0.03,0.25,h));
        float s=max(dot(d,normalize(uSun)),0.0); c+=vec3(1.0,0.88,0.62)*(pow(s,900.0)*3.0+pow(s,9.0)*0.20); gl_FragColor=vec4(c,1.0); }`}));
  g.add(sky);
  g.add(new THREE.HemisphereLight(col('#c4dcf5'),col('#8a8458'),0.9));
  const sun=new THREE.DirectionalLight(col('#ffe2b4'),2.1); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048);
  { const c=sun.shadow.camera; c.left=-34; c.right=34; c.top=34; c.bottom=-34; c.near=5; c.far=150; } sun.shadow.bias=-0.0005; sun.shadow.normalBias=0.03; g.add(sun); g.add(sun.target);

  /* --- road, lawns, sidewalks, curbs, driveways --- */
  b.quad('road',[-200,0,200],[200,0,200],[200,0,-260],[-200,0,-260],'#ffffff',1/7);
  const shape=(pts)=>{ const s=new THREE.Shape(); pts.forEach((p,i)=>i?s.lineTo(p[0],-p[1]):s.moveTo(p[0],-p[1])); const ge=new THREE.ShapeGeometry(s); ge.rotateX(-HALF); ge.translate(0,C,0); scaleUV(ge,1/6); const n=ge.attributes.position.count; ge.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(n*3).fill(1),3)); g.add(mesh(ge,M.lawn,false)); };
  { const pts=[]; RUNS.slice(0,-1).forEach((r,i)=>{ r.forEach(p=>{ const q=pts[pts.length-1]; if(!q||Math.hypot(p[0]-q[0],p[1]-q[1])>0.005) pts.push(p); }); const c=CUTS[i]; if(c){ const d=DRV.find(d=>{ loc(d,(c[0][0]+c[1][0])/2,(c[0][1]+c[1][1])/2,T); return Math.abs(T[0])<0.5&&Math.abs(T[1])<1; }); for(const e of c){ loc(d,e[0],e[1],T); pts.push(wld(d,T[0],RAMP)); } } });
    pts.push([-200,CZ0],[-200,-260],[200,-260],[200,CZ0]); shape(pts); shape([[-200,CZ1],[200,CZ1],[200,200],[-200,200]]); }
  for(const r of RUNS) for(let k=0;k<r.length-1;k++){ const n=i=>{ const a=r[Math.max(0,i-1)],c=r[Math.min(r.length-1,i+1)],l=Math.hypot(c[0]-a[0],c[1]-a[1])||1,s=r===RUNS[RUNS.length-1]?-1:1; return [-(c[1]-a[1])/l*s,(c[0]-a[0])/l*s]; };
    let a=r[k],c=r[k+1],p=n(k),q=n(k+1); // p,q point away from the road
    const sg=curbDist(a[0]+p[0]*0.2,a[1]+p[1]*0.2)>0?1:-1, w=0.24*sg, A=[a[0]+p[0]*w,a[1]+p[1]*w], E=[c[0]+q[0]*w,c[1]+q[1]*w], y=C+0.006;
    b.at(O); b.quad('conc',[c[0],0,c[1]],[a[0],0,a[1]],[a[0],y,a[1]],[c[0],y,c[1]],'#fff6e6',0.4); b.quad('conc',[a[0],0,a[1]],[c[0],0,c[1]],[c[0],y,c[1]],[a[0],y,a[1]],'#fff6e6',0.4);
    b.quad('conc',[a[0],y,a[1]],[c[0],y,c[1]],[E[0],y,E[1]],[A[0],y,A[1]],'#fff6e6',0.4); b.quad('conc',[c[0],y,c[1]],[a[0],y,a[1]],[A[0],y,A[1]],[E[0],y,E[1]],'#fff6e6',0.4); }
  { const N=EDGE.length, off=(i,d)=>{ const a=EDGE[Math.max(0,i-1)],c=EDGE[Math.min(N-1,i+1)],l=Math.hypot(c[0]-a[0],c[1]-a[1]); let nx=-(c[1]-a[1])/l,nz=(c[0]-a[0])/l; const s=OUT; return [EDGE[i][0]+nx*d*s,EDGE[i][1]+nz*d*s]; };
    const m=EDGE[(N/2)|0], m2=EDGE[(N/2|0)+1], OUT=curbDist(m[0]-(m2[1]-m[1])*0.2,m[1]+(m2[0]-m[0])*0.2)>0?1:-1;
    let s=0; for(let i=0;i<N-1;i++){ const a=off(i,WALK[0]),c=off(i+1,WALK[0]),A=off(i,WALK[1]),E=off(i+1,WALK[1]),y=C+0.008; const L=Math.hypot(c[0]-a[0],c[1]-a[1]), n=Math.max(1,Math.round(L/1.5)); for(let k=0;k<n;k++){ const mix=(p,q,t)=>[p[0]+(q[0]-p[0])*t,y,p[1]+(q[1]-p[1])*t], P=[mix(a,c,k/n),mix(a,c,(k+1)/n),mix(A,E,(k+1)/n),mix(A,E,k/n)]; b.at(O).quad('slab',...(OUT<0?P:[P[1],P[0],P[3],P[2]]),'#ffffff',0); } s+=L; } 
    for(let x=-70;x<70;x+=1.5) b.at(O).quad('slab',[x,C+0.008,CZ1+3.4],[x+1.5,C+0.008,CZ1+3.4],[x+1.5,C+0.008,CZ1+2],[x,C+0.008,CZ1+2],'#ffffff',0); }
  DRV.forEach((d,i)=>{ const y=C+0.014, c=['#ffffff','#5c5a5c','#d8d2c8'][(i*2)%3]; b.at(d);
    b.quad('drive',[DW,0.006,-0.25],[-DW,0.006,-0.25],[-DW,y,RAMP],[DW,y,RAMP],c,0.25); b.quad('drive',[DW,y,RAMP],[-DW,y,RAMP],[-DW,y,d.len],[DW,y,d.len],c,0.25);
    for(const s of [-1,1]) for(const f of [1,-1]){ const X=s*DW,q=[[X,0,0],[X,0,RAMP],[X,C,RAMP],[X,C,0]]; b.quad('conc',...(f>0?q:[q[1],q[0],q[3],q[2]]),'#fff6e6',0.4); } });

  /* --- houses --- */
  const house=(h,y)=>{ const {hw,hd,pal,i}=h, W=3.3+y, [brick,trim,roof]=pal, dr=h.door===undefined?1.2:h.door; b.at(h);
    b.quad('brick',[-hw,y,hd],[hw,y,hd],[hw,W,hd],[-hw,W,hd],brick,0.8);
    const sd=i%3===0?'brick':'siding', sc=i%3===0?brick:trim; b.quad(sd,[hw,y,hd],[hw,y,-hd],[hw,W,-hd],[hw,W,hd],sc,0.8); b.quad(sd,[hw,y,-hd],[-hw,y,-hd],[-hw,W,-hd],[hw,W,-hd],sc,0.8); b.quad(sd,[-hw,y,-hd],[-hw,y,hd],[-hw,W,hd],[-hw,W,-hd],sc,0.8);
    b.box('conc',-hw-0.03,hw+0.03,y,y+0.45,-hd-0.03,hd+0.03,'#cfc8bc',0.4);
    // hip roof with eaves
    const e=0.55, X=hw+e, Z=hd+e, r=Math.max(0.6,hw-3.4), T1=W+1.9, E=W-0.1; const q=(a,c,d,f)=>b.quad('roof',a,c,d,f,roof,0.5);
    q([-X,E,Z],[X,E,Z],[r,T1,0],[-r,T1,0]); q([X,E,-Z],[-X,E,-Z],[-r,T1,0],[r,T1,0]); q([X,E,Z],[X,E,-Z],[r,T1,0],[r,T1,0]); q([-X,E,-Z],[-X,E,Z],[-r,T1,0],[-r,T1,0]);
    b.box('paint',-X,X,E-0.18,E,-Z,Z,'#f1ece2');
    // front: picture window, bedroom window, door and steps
    const win=(x0,x1,ya,yb)=>b.quad('win',[x0,ya,hd+0.05],[x1,ya,hd+0.05],[x1,yb,hd+0.05],[x0,yb,hd+0.05],'#ffffff',0), s=dr>0?1:-1;
    const wx=-s*2.9, w2=s*3.75; win(wx-1.35,wx+1.35,y+1,y+2.7); b.box('paint',wx-1.45,wx+1.45,y+0.9,y+1,hd,hd+0.12,'#f1ece2');
    win(w2-0.7,w2+0.7,y+1.3,y+2.6); const sh=['#26433a','#5a1f24','#24344f','#ece6da'][i%4]; for(const [cx,k] of [[w2,0.7],[wx,1.35]]) for(const t of [-1,1]) b.box('paint',cx+t*(k+0.24)-0.17,cx+t*(k+0.24)+0.17,y+(k<1?1.25:0.95),y+(k<1?2.65:2.75),hd,hd+0.05,sh);
    b.box('paint',dr-0.56,dr+0.56,y+0.4,y+2.62,hd,hd+0.05,'#f4efe6'); b.box('paint',dr-0.46,dr+0.46,y+0.4,y+2.52,hd,hd+0.08,sh); b.quad('win',[dr-0.26,y+1.75,hd+0.085],[dr+0.26,y+1.75,hd+0.085],[dr+0.26,y+2.3,hd+0.085],[dr-0.26,y+2.3,hd+0.085],'#ffffff',0);
    b.box('conc',dr-1.25,dr+1.25,y,y+0.4,hd,hd+1.6,'#e4ddd0',0.4); b.box('paint',dr-0.45,dr+0.45,y+0.4,y+0.415,hd+0.4,hd+1,'#6b4a34'); b.box('paint',dr+s*0.8,dr+s*0.95,y+2,y+2.25,hd,hd+0.15,'#ffe9b0');
    // side windows, chimney, satellite dish, flower bed
    for(const t of [-1,1]){ const x=t*(hw+0.03); b.quad('win',[x,y+1.3,t*0.8],[x,y+1.3,-t*0.8],[x,y+2.5,-t*0.8],[x,y+2.5,t*0.8],'#ffffff',0); }
    if(i%2===0) b.box('brick',-0.4,0.4,W+0.6,T1+0.8,-1.9,-1.1,brick,0.8);
    if(i%3!==1){ const m=mesh(new THREE.SphereGeometry(0.42,14,8,0,TAU,0,0.9),mat('#c9ccd0',{side:THREE.DoubleSide,roughness:0.5}),false), p=wld(h,s*2.6,hd-0.4); m.position.set(p[0],W+0.95,p[1]); m.rotation.set(-1.9,0.7,0); g.add(m); g.add(cyl([p[0],W+0.2,p[1]],[p[0],W+0.9,p[1]],0.03,mSteel,6)); }
    const r2=rng(i+60); for(let k=0;k<9;k++){ const px=wx-1.7+k*0.42; b.box('paint',px-0.13,px+0.13,y,y+0.22+r2()*0.25,hd+0.25,hd+0.5,['#4d7a2f','#3f6a28'][k%2]); b.box('paint',px-0.07,px+0.07,y+0.3,y+0.5+r2()*0.12,hd+0.31,hd+0.44,['#d8485e','#f4c93f','#f2f0ea','#9b63c4'][r2()*4|0]); } };
  HOUSES.forEach(h=>house(h,C));
  // across the cross street, and the next street over
  for(let i=0;i<5;i++) house(Object.assign(frame(-31+i*15.5,32,PI),{hw:5.4,hd:5.5,pal:HOUSES[(i*4+2)%HOUSES.length].pal,i:i+3}),C);
  for(let i=0;i<5;i++) house(Object.assign(frame(-46,-8-i*15.3,-HALF),{hw:5.4,hd:5.5,pal:HOUSES[(i*3+1)%HOUSES.length].pal,i:i+1}),C);
  GARAGE.forEach((o,i)=>{ const w=DW,d=2.2,H=2.6+C,p=HOUSES[i].pal; b.at(o); b.box('siding',-w,w,C,H,-d,d,p[1],0.8); b.box('paint',-1.45,1.45,C,C+2.15,-d-0.05,-d,'#f3eee4'); for(let k=0;k<4;k++) b.box('paint',-1.38,1.38,C+0.06+k*0.53,C+0.54+k*0.53,-d-0.08,-d-0.04,'#e2dccf');
    b.quad('roof',[w+0.3,H,-d-0.4],[-w-0.3,H,-d-0.4],[-w-0.3,H+0.9,0],[w+0.3,H+0.9,0],p[2],0.5); b.quad('roof',[-w-0.3,H,d+0.4],[w+0.3,H,d+0.4],[w+0.3,H+0.9,0],[-w-0.3,H+0.9,0],p[2],0.5); for(const s of [-1,1]) b.quad('siding',[s*w,H,s*d],[s*w,H,-s*d],[s*w,H+0.85,0],[s*w,H+0.85,0],p[1],0.8); });

  /* --- back fences, hedges, barricades --- */
  const line=(a,c,f)=>{ const l=Math.hypot(c[0]-a[0],c[1]-a[1]), r=Math.atan2(-(c[1]-a[1]),c[0]-a[0]); f(frame((a[0]+c[0])/2,(a[1]+c[1])/2,r),l/2); };
  const fence=(a,c)=>line(a,c,(o,h)=>{ b.at(o); b.box('wood',-h,h,C+0.05,C+1.85,-0.04,0.04,'#c79a6c',0.5); for(let x=-h;x<=h+0.01;x+=2*h/Math.max(1,Math.round(h/1.2))) b.box('wood',x-0.06,x+0.06,C,C+1.98,-0.09,0.09,'#a87d54',0.5); });
  const hedge=(a,c)=>line(a,c,(o,h)=>{ b.at(o); b.box('lawn',-h,h,C,C+1.25,-0.45,0.45,'#b4c8a0',0.3); });
  { const zl=CC[1]+Math.sqrt(YR*YR-(-WX-CC[0])**2), a0=Math.atan2(0,1), a1=Math.atan2(zl-CC[1],-WX-CC[0])-TAU, n=26; const pts=[[WX+0.1,0]]; for(let i=0;i<=n;i++){ const a=a0+(a1-a0)*i/n; pts.push([CC[0]+Math.cos(a)*(YR+0.1),CC[1]+Math.sin(a)*(YR+0.1)]); } pts.push([-WX-0.1,0]);
    for(let i=0;i<pts.length-1;i++) fence(pts[i],pts[i+1]); }
  for(const s of [-1,1]){ const x=s*(WX+0.45); hedge([x,0],[x,CZ0-0.2]); hedge([x,CZ1+0.2],[x,SZ+0.9]);
    for(let k=0;k<5;k++){ const o=frame(s*(WX+0.25),CZ0+1.4+k*2.3,-s*HALF); b.at(o); for(const y of [0.55,0.9]) for(let j=0;j<8;j++) b.box('paint',-1+j*0.25,-0.75+j*0.25,y,y+0.22,-0.03,0.03,(j+(y>0.6?1:0))%2?'#f2efe8':'#ee6a1f'); for(const t of [-0.85,0.85]){ b.box('wood',t-0.04,t+0.04,0,1.15,-0.35,-0.27,'#caa27a'); b.box('wood',t-0.04,t+0.04,0,1.15,0.27,0.35,'#caa27a'); b.box('wood',t-0.04,t+0.04,0.35,0.43,-0.3,0.3,'#caa27a'); } } }
  hedge([-WX-0.5,SZ+0.45],[WX+0.5,SZ+0.45]);

  /* --- homemade ramps, boxes and rails --- */
  for(const k of KICK){ const n=10,L=k.L,w=k.w/2,Y=t=>k.y+k.top*t*t; b.at(k); for(let i=0;i<n;i++){ const t0=i/n,t1=(i+1)/n,z0=-L/2+t0*L,z1=-L/2+t1*L; b.quad('wood',[w,Y(t0)+0.012,z0],[-w,Y(t0)+0.012,z0],[-w,Y(t1)+0.012,z1],[w,Y(t1)+0.012,z1],i<5?'#f3dfc0':'#e9d0a8',0.3);
      for(const s of [-1,1]) b.quad('wood',...(s>0?[[w,k.y,z1],[w,k.y,z0],[w,Y(t0),z0],[w,Y(t1),z1]]:[[-w,k.y,z0],[-w,k.y,z1],[-w,Y(t1),z1],[-w,Y(t0),z0]]),'#b98f62',0.3); }
    b.quad('wood',[-w,k.y,L/2],[w,k.y,L/2],[w,k.y+k.top,L/2],[-w,k.y+k.top,L/2],'#a87d54',0.3); for(const s of [-1,1]) b.box('conc',s*(w-0.35)-0.2,s*(w-0.35)+0.2,k.y,k.y+0.4,L/2,L/2+0.2,'#c8c4bc',0.6); b.box('paint',-w,w,k.y+k.top-0.03,k.y+k.top+0.016,L/2-0.05,L/2+0.01,'#8d9298'); }
  b.at(CBOX).box('wood',-0.85,0.85,0,0.5,-3.4,3.4,'#e6c79c',0.35); for(const s of [-1,1]) b.box('paint',s*0.85-0.03,s*0.85+0.03,0.45,0.512,-3.4,3.4,'#8d9298');
  { const p=(X,Z,t,c,sz)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(2.4,0.42),new THREE.MeshStandardMaterial({map:t,transparent:true,roughness:0.9,polygonOffset:true,polygonOffsetFactor:-2})); m.rotation.y=X>0?HALF:-HALF; m.position.set(CBOX.x+X,0.23,CBOX.z+Z); g.add(m); };
    const [c1,x]=cv(512,90); x.font='64px Bungee, Impact, sans-serif'; x.textBaseline='middle'; x.fillStyle='#c22a3a'; x.fillText('CURB CREW',10,48,490); p(-0.856,0.6,flatTex(c1)); p(0.856,-0.6,flatTex(c1)); }
  b.at(PAD6).box('wood',-1,1,C,C+0.24,-3.1,3.1,'#e9d0a8',0.35); for(const s of [-1,1]) b.box('paint',s-0.03,s+0.03,C+0.2,C+0.252,-3.1,3.1,'#8d9298');
  { b.at(DBOX); const cs=['#2d62b0','#c8322e','#2f8a4e','#e0a82c']; for(let i=0;i<4;i++){ const z=-2.1+i*1.4; b.box('paint',-0.2,0.2,C,C+0.4,z-0.2,z+0.2,cs[i]); for(let k=0;k<3;k++) b.box('paint',-0.21,0.21,C+0.08+k*0.11,C+0.13+k*0.11,z-0.14,z+0.14,'#1d1c22'); } b.box('wood',-0.45,0.45,C+0.4,C+0.45,-2.6,2.6,'#e6c79c',0.35); }
  { b.at(TABLE); const c='#b07a4a'; b.box('wood',-0.45,0.45,C+0.68,C+0.74,-1.7,1.7,c,0.4); for(const s of [-1,1]){ b.box('wood',s*0.8-0.2,s*0.8+0.2,C+0.37,C+0.42,-1.7,1.7,c,0.4); for(const z of [-1.2,1.2]) b.box('wood',s*0.45-0.05,s*0.45+0.05,C,C+0.7,z-0.05,z+0.05,c,0.4); } for(const z of [-1.2,1.2]) b.box('wood',-0.95,0.95,C+0.29,C+0.37,z-0.05,z+0.05,c,0.4); }
  for(const r of RAILS) if(!r.ledge&&r.id!=='net') addRailMesh(g,r,mat(r.color,{metalness:0.5,roughness:0.45}),3);
  for(const [x,z0,z1] of [[8.6,-99,-88.5]]) for(const z of [z0+0.3,(z0+z1)/2,z1-0.3]) b.at(O).box('wood',x-0.4,x+0.4,0,0.05,z-0.06,z+0.06,'#caa27a');

  /* --- hockey net, sticks and an orange ball --- */
  const stick=(a,c,tape)=>{ const m=mat('#d9b27a',{roughness:0.6}); g.add(cyl(a,c,0.018,m,6)); const d=new V3(c[0]-a[0],0,c[2]-a[2]).normalize(); const bl=mesh(new THREE.BoxGeometry(0.03,0.07,0.32),tape||mBlack); bl.position.set(a[0]-d.x*0.14,Math.max(a[1],0.04),a[2]-d.z*0.14); bl.rotation.y=Math.atan2(d.x,d.z)+0.5; g.add(bl); };
  { const {x,z,w,h,d}=NET, r=0.035; for(const s of [-1,1]){ g.add(cyl([x+s*w,0,z],[x+s*w,h,z],r,mRed)); g.add(cyl([x+s*w,r,z],[x+s*w*0.86,r,z-d],r*0.8,mRed)); g.add(cyl([x+s*w,h,z],[x+s*w*0.86,h-0.02,z-0.4],r*0.7,mRed)); g.add(cyl([x+s*w*0.86,h-0.02,z-0.4],[x+s*w*0.86,r,z-d],r*0.6,mRed)); } g.add(cyl([x-w,h,z],[x+w,h,z],r,mRed)); g.add(cyl([x-w*0.86,r,z-d],[x+w*0.86,r,z-d],r*0.8,mRed));
    const mN=std(makeNetTex(),{alphaTest:0.4,side:THREE.DoubleSide}), n=Batch(), k=w*0.86; mN.userData.flat=false; const c='#f7f7f3', s=2.6; n.quad('n',[x+k,0.03,z-d],[x-k,0.03,z-d],[x-k,h-0.02,z-0.4],[x+k,h-0.02,z-0.4],c,s); n.quad('n',[x-w,h,z],[x+w,h,z],[x+k,h-0.02,z-0.4],[x-k,h-0.02,z-0.4],c,s); for(const t of [-1,1]){ n.quad('n',[x+t*w,0.03,z],[x+t*k,0.03,z-d],[x+t*k,h-0.02,z-0.4],[x+t*w,h,z],c,s); } n.done(g,{n:mN});
    const ball=mesh(new THREE.SphereGeometry(0.045,14,10),mat('#ff6a1a',{roughness:0.5})); ball.position.set(x+0.35,0.045,z+0.9); g.add(ball);
    stick([x+1.5,0.03,z+0.3],[x+1.0,1.3,z-0.05]); stick([x-2.0,0.03,z+1.5],[x-2.9,0.03,z+0.4],mat('#f2f2ee')); 
    // goalie pads lying beside the net
    for(const s2 of [0,1]) b.at(frame(x-1.75-s2*0.05,z-0.6-s2*0.42,0.3+s2*0.5)).box('paint',-0.15,0.15,0,0.12,-0.4,0.4,'#e9e4d6').box('paint',-0.15,0.15,0.121,0.125,-0.1,0.05,'#2456a6'); }
  // lesson 2: two sticks laid across bricks
  { stick([1.75,0.15,-15],[0.05,0.15,-15]); stick([-1.75,0.15,-15],[-0.05,0.15,-15],mat('#f2f2ee')); for(const x of [-1.5,0,1.5]) b.at(O).box('brick',x-0.1,x+0.1,0,0.13,-15.05,-14.95,'#a4553c',0.8); }

  /* --- basketball hoops --- */
  for(const o of HOOPS){ const p=(X,y,Z)=>{ const q=wld(o,X,Z); return [q[0],y,q[1]]; }; const y=heightAt(...wld(o,0,1))||0; b.at(o); b.box('paint',-0.45,0.45,C,C+0.24,-0.4,0.4,'#26282c'); g.add(cyl(p(0,C,0),p(0,3.3,0),0.05,mBlack)); g.add(cyl(p(0,3.1,0),p(0,3.35,0.75),0.035,mBlack)); b.box('paint',-0.75,0.75,2.95,3.95,0.75,0.8,'#f7f5ef'); b.box('paint',-0.77,0.77,2.9,2.96,0.74,0.82,'#c8202c'); b.box('paint',-0.77,0.77,3.94,4.0,0.74,0.82,'#c8202c'); for(const s of [-1,1]) b.box('paint',s*0.75-0.03,s*0.75+0.03,2.9,4,0.74,0.82,'#c8202c'); for(const [x0,x1,a,c] of [[-0.3,0.3,3.2,3.24],[-0.3,0.3,3.56,3.6],[-0.3,-0.26,3.2,3.6],[0.26,0.3,3.2,3.6]]) b.box('paint',x0,x1,a,c,0.8,0.806,'#c8202c');
    const rim=mesh(new THREE.TorusGeometry(0.23,0.016,8,24),mat('#ee6a1f',{roughness:0.4})); rim.rotation.x=HALF; rim.position.set(...p(0,3.12,1.06)); g.add(rim); const nt=makeNetTex(); nt.repeat.set(4,1.4); const net=new THREE.Mesh(new THREE.CylinderGeometry(0.23,0.14,0.42,12,1,true),new THREE.MeshStandardMaterial({map:nt,alphaTest:0.35,side:THREE.DoubleSide})); net.position.set(...p(0,2.91,1.06)); g.add(net); }
  { const bb=(x,y,z)=>{ const m=mesh(new THREE.SphereGeometry(0.12,18,12),mat('#d2691e',{roughness:0.7})); m.position.set(x,y+0.12,z); g.add(m); }; const a=wld(D.R3,0.4,12), c=wld(D.L2,0.8,10.5); bb(a[0],C,a[1]); bb(c[0],C,c[1]); }

  /* --- cars --- */
  for(const [o,kind,color] of CARS){ const gr=new THREE.Group(); gr.position.set(o.x,C,o.z); gr.rotation.y=o.r; g.add(gr); const W=PROF[kind].W;
    const side={van:{b:[[-2.3,.35],[2.3,.35],[2.35,.75],[2.15,.95],[1.35,1.08],[-2.25,1.08]],c:[[-2.2,1.05],[1.4,1.05],[.65,1.72],[-2.0,1.74]]},coupe:{b:[[-2.15,.32],[2.15,.32],[2.2,.6],[2.0,.78],[.75,.88],[-1.5,.92],[-2.15,.9]],c:[[-1.65,.88],[.85,.86],[.1,1.3],[-.9,1.32]]},sedan:{b:[[-2.25,.34],[2.25,.34],[2.3,.65],[2.1,.84],[.95,.94],[-1.4,.98],[-2.25,.96]],c:[[-1.65,.95],[1.05,.92],[.35,1.4],[-1.05,1.42]]}}[kind];
    const ex=(pts,w,m)=>{ const s=new THREE.Shape(); pts.forEach((p,i)=>i?s.lineTo(-p[0],p[1]):s.moveTo(-p[0],p[1])); s.closePath(); const ge=new THREE.ExtrudeGeometry(s,{depth:2*w-0.12,bevelEnabled:true,bevelSize:0.05,bevelThickness:0.06,bevelSegments:2}); ge.translate(0,0,-w+0.06); ge.rotateY(HALF); const q=mesh(ge,m); gr.add(q); return q; };
    const body=mat(color,{metalness:0.35,roughness:0.32}); ex(side.b,W,body); ex(side.c,W-0.1,mat('#20262c',{metalness:0.4,roughness:0.12}));
    const top=side.c; { const r=mesh(new THREE.BoxGeometry(2*W-0.22,0.05,top[2][0]-top[3][0]),body); r.position.set(0,top[2][1]+0.06,(top[2][0]+top[3][0])/2); gr.add(r); }
    const bx=(x0,x1,ya,yb,z0,z1,c,o2)=>{ const m=mesh(new THREE.BoxGeometry(x1-x0,yb-ya,z1-z0),mat(c,o2)); m.position.set((x0+x1)/2,(ya+yb)/2,(z0+z1)/2); gr.add(m); }, F=side.b[2][0], B=side.b[0][0]; for(const s of [-1,1]){ bx(s*W*0.72-0.18,s*W*0.72+0.18,.58,.74,F-0.05,F+0.03,'#f6f3e4',{roughness:.2}); bx(s*W*0.75-0.14,s*W*0.75+0.14,.62,.84,B-0.08,B+0.0,'#a8161d',{roughness:.3}); }
    bx(-W,W,.32,.5,F-0.08,F+0.09,kind==='van'?'#8a7a5a':'#2a2b2f'); bx(-W,W,.32,.5,B-0.13,B+0.05,kind==='van'?'#8a7a5a':'#2a2b2f'); bx(-0.26,0.26,.52,.66,B-0.1,B-0.05,'#eef0f4');
    if(kind==='coupe'){ bx(-W+0.05,W-0.05,1.1,1.14,B+0.02,B+0.35,color,{metalness:.35,roughness:.32}); for(const s of [-1,1]) bx(s*0.6-0.04,s*0.6+0.04,.9,1.1,B+0.1,B+0.25,color); for(const x of [-0.16,0.16]) bx(x-0.1,x+0.1,.885,.9,.8,1.9,'#f6f3ea'); }
    if(kind==='van') for(const s of [-1,1]) bx(s*W-0.03,s*W+0.03,.62,.86,-2.1,2.0,'#7a5a38');
    for(const s of [-1,1]) for(const z of [1.38,-1.38]){ const t=mesh(new THREE.CylinderGeometry(0.32,0.32,0.2,20),mBlack); t.rotation.z=HALF; t.position.set(s*(W-0.06),0.32,z); gr.add(t); const hb=mesh(new THREE.CylinderGeometry(0.19,0.19,0.215,10),mSteel); hb.rotation.z=HALF; hb.position.copy(t.position); gr.add(hb); } }

  /* --- trees: clumps of leaf cards, plus the evergreens behind the right-hand houses --- */
  const bark=mat('#6d5a4a',{roughness:1});
  { const r=rng(17); TREES.forEach(([x,z],ti)=>{ const s=0.85+r()*0.35, H0=3.4*s; g.add(cyl([x,C,z],[x,C+H0*0.75,z],0.13*s,bark,8)); for(let k=0;k<4;k++){ const a=r()*TAU; g.add(cyl([x,C+H0*0.55,z],[x+Math.cos(a)*1.1*s,C+H0+0.5,z+Math.sin(a)*1.1*s],0.05*s,bark,5)); }
      const cy=C+H0+0.9*s, tint=['#ffffff','#e6f0c8','#f4ffe0'][ti%3]; for(let k=0;k<46;k++){ const u=r()*2-1,a=r()*TAU,q=Math.cbrt(0.25+r()*0.75),rx=1.75*s*q*Math.sqrt(1-u*u),px=x+Math.cos(a)*rx,pz=z+Math.sin(a)*rx,py=cy+u*1.75*s*q; const w=(0.75+r()*0.35)*s, e=new THREE.Euler(r()*PI,r()*PI,r()*PI), v=[[-w,-w],[w,-w],[w,w],[-w,w]].map(([i,j])=>{ const t=new V3(i,j,0).applyEuler(e); return [px+t.x,py+t.y,pz+t.z]; }); b.at(O).quad('leaf',...v,k%3?tint:'#d2e0a8',0); } }); }
  { const r=rng(23), sets=[makeSpruce(5),makeSpruce(6)], at=[[],[]]; const put=(x,z,s)=>at[r()*2|0].push([x,z,s]);
    for(let i=0;i<150;i++) put(33.5+r()*26,24-r()*170,0.8+r()*0.6); for(let i=0;i<120;i++){ const a=(-75+r()*170)*PI/180,q=YR+3+r()*24; put(CC[0]+Math.sin(a)*q,CC[1]-Math.cos(a)*q,0.8+r()*0.6); } for(let i=0;i<40;i++) put(-60-r()*50,40-r()*170,0.7+r()*0.5); for(let i=0;i<40;i++) put(-90+r()*180,46+r()*30,0.7+r()*0.5);
    const e=new THREE.Euler(),q=new THREE.Quaternion(),P=new V3(),S1=new V3(),m4=new THREE.Matrix4(); sets.forEach((t,k)=>{ const ge=new THREE.PlaneGeometry(5,10.5); ge.translate(0,5.25,0); const im=new THREE.InstancedMesh(ge,new THREE.MeshLambertMaterial({map:t,alphaTest:0.3,side:THREE.DoubleSide,emissive:col('#4a5a40'),emissiveMap:t}),at[k].length*2); at[k].forEach(([x,z,s],i)=>{ for(const d of [0,1]){ e.set(0,x+d*HALF,0); q.setFromEuler(e); m4.compose(P.set(x,0,z),q,S1.set(s,s,s)); im.setMatrixAt(i*2+d,m4); } }); im.frustumCulled=false; g.add(im); }); }

  /* --- street furniture and early-2000s bits --- */
  for(const [x,z,r] of LAMPS){ const o=frame(x,z,r), p=(X,y,Z)=>{ const q=wld(o,X,Z); return [q[0],y,q[1]]; }; g.add(cyl(p(0,C,0),p(0,6.4,0),0.075,mat('#8a7660',{roughness:0.9}),8)); g.add(cyl(p(0,6.1,0),p(0,6.6,1.7),0.04,mSteel,6)); b.at(o).box('paint',-0.13,0.13,6.5,6.64,1.55,2.2,'#d7d9d6'); }
  { const [x,z]=HYD; g.add(cyl([x,C,z],[x,C+0.62,z],0.12,mRed,12)); g.add(cyl([x,C+0.62,z],[x,C+0.76,z],0.08,mRed,10)); g.add(cyl([x-0.2,C+0.42,z],[x+0.2,C+0.42,z],0.055,mSteel,8)); }
  const put=(o,f)=>{ b.at(o); f((m,...a)=>b.box(m,...a)); };
  const lawnSpot=(x,z,r)=>frame(x,z,r||0), txt=(o,X,y,Z,w,h,t,ry=0)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:t,roughness:0.7})); const q=wld(o,X,Z); m.position.set(q[0],y,q[1]); m.rotation.y=o.r+ry; g.add(m); };
  // old tube TV at the curb with a FREE sign
  { const o=lawnSpot(7.3,-46.6,-HALF+0.35); put(o,B=>{ B('paint',-0.42,0.42,C,C+0.68,-0.12,0.24,'#2a2a2e'); B('paint',-0.3,0.3,C+0.08,C+0.58,-0.42,-0.12,'#232326'); B('paint',-0.34,0.34,C+0.16,C+0.62,0.24,0.25,'#4e5b58'); }); txt(o,0.02,C+0.4,0.262,0.5,0.3,sign(['FREE','WORKS!'],256,150,'#f6f1dc','#1d1d22',54)); }
  // garbage day: cans and a blue box
  for(const [x,z] of [[-7.4,-23.4],[7.4,-38.6],[-7.5,-54.3]]){ for(const k of [0,0.62]){ const m=mesh(new THREE.CylinderGeometry(0.27,0.22,0.78,14),mat(k?'#4a4f53':'#2f5a41',{roughness:0.7})); m.position.set(x,C+0.39,z+k); g.add(m); const l=mesh(new THREE.CylinderGeometry(0.29,0.29,0.06,14),mat('#33373a')); l.position.set(x,C+0.8,z+k); g.add(l); } put(lawnSpot(x,z-0.65,0.2),B=>{ B('paint',-0.2,0.2,C,C+0.3,-0.28,0.28,'#2560b8'); B('paint',-0.14,0.14,C+0.3,C+0.38,-0.2,0.2,'#e8e4d8'); }); }
  // boombox and a spindle of burned CDs on the box, lawn chairs, a kick scooter, a BMX, flamingo, garage sale sign
  { const o=frame(-14.4,-99,0.95); put(o,B=>{ B('paint',-0.34,0.34,0.4,0.74,-0.11,0.11,'#b9bec6'); B('paint',-0.1,0.1,0.5,0.7,0.11,0.12,'#20242c'); B('paint',-0.2,0.2,0.8,0.84,-0.03,0.03,'#8f959e'); B('paint',-0.2,-0.17,0.74,0.82,-0.03,0.03,'#8f959e'); B('paint',0.17,0.2,0.74,0.82,-0.03,0.03,'#8f959e'); B('paint',-0.35,0.35,0,0.4,-0.25,0.25,'#2d62b0'); }); for(const s of [-1,1]){ const q=wld(o,s*0.22,0.12), m=mesh(new THREE.CylinderGeometry(0.095,0.095,0.03,18),mBlack); m.position.set(q[0],0.57,q[1]); m.rotation.set(HALF,0,-o.r); g.add(m); } }
  for(const [o,c] of [[on(D['C112.5'],-3.4,4.4,PI-0.3),'#2f8a4e'],[on(D['C112.5'],-4.5,4.9,PI+0.2),'#c8322e']]) put(o,B=>{ B('paint',-0.27,0.27,C+0.36,C+0.4,-0.25,0.25,c); B('paint',-0.27,0.27,C+0.42,C+0.95,-0.29,-0.25,c); for(const s of [-1,1]){ B('paint',s*0.29-0.015,s*0.29+0.015,C,C+0.62,-0.25,-0.22,'#d5d8dc'); B('paint',s*0.29-0.015,s*0.29+0.015,C,C+0.62,0.22,0.25,'#d5d8dc'); B('paint',s*0.29-0.03,s*0.29+0.03,C+0.6,C+0.63,-0.27,0.27,'#f1ece2'); } });
  { const wheel=(x,y,z,r,t,ry)=>{ const m=mesh(new THREE.TorusGeometry(r,t,8,24),mBlack); m.position.set(x,y,z); m.rotation.y=ry; g.add(m); };
    const o=on(D.L2,1.5,5.2,0.4), p=(X,y,Z)=>{ const q=wld(o,X,Z); return [q[0],y,q[1]]; }, bl=mat('#1f63c8',{metalness:.3,roughness:.4});     // BMX on its kickstand
    for(const Z of [-0.5,0.5]) wheel(...p(0,C+0.27,Z),0.25,0.035,o.r+HALF); for(const [a,c] of [[[0,.27,-.5],[0,.3,-.05]],[[0,.3,-.05],[0,.62,-.2]],[[0,.27,-.5],[0,.62,-.2]],[[0,.62,-.2],[0,.62,.32]],[[0,.3,-.05],[0,.58,.34]],[[0,.27,.5],[0,.72,.32]]]) g.add(cyl(p(a[0],a[1]+C,a[2]),p(c[0],c[1]+C,c[2]),0.02,bl,6)); g.add(cyl(p(-.3,.9+C,.24),p(.3,.9+C,.24),0.016,mSteel,6)); g.add(cyl(p(0,.7+C,.32),p(0,.9+C,.25),0.016,mSteel,6)); b.at(o).box('paint',-0.06,0.06,C+0.66,C+0.7,-0.36,-0.1,'#17181a');
    const s=on(D['C67.5'],-1.7,4.2,0.8), k=(X,y,Z)=>{ const q=wld(s,X,Z); return [q[0],y+C,q[1]]; }; for(const Z of [-0.32,0.36]) wheel(...k(0,0.055,Z),0.04,0.015,s.r+HALF); g.add(cyl(k(0,.09,-.3),k(0,.09,.28),0.035,mSteel,6)); g.add(cyl(k(0,.06,.36),k(0,.85,.26),0.016,mSteel,6)); g.add(cyl(k(-.17,.85,.26),k(.17,.85,.26),0.018,mat('#2f7fe0'),6)); }
  { const fl=mat('#ff7fae',{roughness:0.5}); for(const [x,z] of [[13.6,-24.2],[14.2,-25.1]]){ for(const s of [-0.05,0.05]) g.add(cyl([x+s,C,z],[x+s,C+0.5,z],0.008,mSteel,4)); const m=mesh(new THREE.SphereGeometry(0.17,12,8),fl); m.scale.set(1,0.7,0.6); m.position.set(x,C+0.58,z); g.add(m); g.add(cyl([x-0.13,C+0.62,z],[x-0.2,C+0.92,z],0.025,fl,6)); const h=mesh(new THREE.SphereGeometry(0.05,8,6),fl); h.position.set(x-0.23,C+0.92,z); g.add(h); } }
  { const o=lawnSpot(8.4,-0.2,0.35); put(o,B=>{ for(const x of [-0.4,0.4]) B('wood',x-0.025,x+0.025,C,C+1,-0.05,-0.01,'#caa27a'); }); const t=sign(['GARAGE SALE','SAT 8 AM','VHS · CDs · GAMES'],512,330,'#f4e34a','#1d1d22',62); txt(o,0,C+0.8,0,1,0.62,t); txt(o,0,C+0.8,-0.06,1,0.62,t,PI); }
  // sprinkler and hose on a lawn, a kiddie pool
  { const m=mesh(new THREE.CylinderGeometry(0.85,0.8,0.26,28,1,true),mat('#3aa0dc',{side:THREE.DoubleSide,roughness:0.4})); m.position.set(-13.2,C+0.13,-57.2); g.add(m); const w=mesh(new THREE.CircleGeometry(0.8,28),mat('#7fd3ee',{roughness:0.08,metalness:0.1}),false); w.rotation.x=-HALF; w.position.set(-13.2,C+0.2,-57.2); g.add(w); }

  /* --- chalk on the road --- */
  const decal=(x,z,w,h,r,t)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:t,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3})); m.rotation.set(-HALF,0,r); m.position.set(x,0.012,z); m.receiveShadow=true; g.add(m); };
  decal(0,-8.5,3,3.6,0,chalk(384,460,(x,k)=>{ k(3); path(x,[[192,400],[192,90]]); path(x,[[90,190],[192,70],[294,190]]); k(0); },1));
  decal(0,-39,3.4,3.4,0,chalk(420,420,(x,k)=>{ k(2); path(x,[[20,20],[400,20],[400,400],[20,400]],true); k(1); text(x,'KICK',210,150,104); text(x,'FLIP',210,280,104); },2));
  decal(3.9,-27,1.8,5.4,0,chalk(200,600,(x,k)=>{ k(4); path(x,[[60,560],[60,60]]); path(x,[[20,120],[60,50],[100,120]]); k(0); x.save(); x.translate(150,320); x.rotate(-HALF); text(x,'WAXED',0,0,84); x.restore(); },3));
  // the S everybody drew on their binder
  decal(-3.2,-31,1.8,3,0.12,chalk(260,440,(x,k)=>{ k(1); const X=[50,130,210]; for(const v of X){ path(x,[[v,110],[v,180]]); path(x,[[v,260],[v,330]]); } path(x,[[50,110],[130,40],[210,110]]); path(x,[[50,330],[130,400],[210,330]]); path(x,[[50,180],[130,260]]); path(x,[[130,180],[210,260]]); path(x,[[210,180],[178,212]]); path(x,[[50,260],[82,228]]); },4));
  decal(-3.4,-68,1.6,5,0,chalk(220,690,(x,k,r)=>{ for(let i=0;i<7;i++){ k(i%5); const y=600-i*88, two=i===2||i===5; if(two){ x.strokeRect(14,y,92,80); x.strokeRect(112,y,92,80); } else x.strokeRect(64,y,92,80); text(x,String(i+1),two?60:110,y+44,54); } },5));
  decal(-2.5,-87.5,4.6,2.2,0,chalk(560,270,(x,k)=>{ k(0); text(x,'GAME ON',280,100,112); k(3); x.beginPath(); x.moveTo(50,190); x.quadraticCurveTo(280,245,510,190); x.stroke(); },6));
  decal(2.6,-74,2,2,0.3,chalk(256,256,(x,k)=>{ k(3); x.beginPath(); x.arc(128,128,46,0,TAU); x.stroke(); for(let i=0;i<10;i++){ const a=i/10*TAU; path(x,[[128+Math.cos(a)*66,128+Math.sin(a)*66],[128+Math.cos(a)*104,128+Math.sin(a)*104]]); } },7));
  decal(8.6,-102,2.2,1.4,-0.5,chalk(300,190,(x,k)=>{ k(2); text(x,'CAR!!',150,95,92); },8));
  decal(NET.x,NET.z+0.55,2.6,1.5,0,chalk(330,190,(x,k)=>{ k(2); x.beginPath(); x.moveTo(20,10); x.bezierCurveTo(20,240,310,240,310,10); x.stroke(); k(1); path(x,[[10,14],[320,14]]); },9));

  b.done(g,M);
  g.traverse(o=>{ if(o.material===M.leaf) o.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:M.leaf.map,alphaTest:0.45,side:THREE.DoubleSide}); });

  function update(dt,now,pos){ const p=pos||new V3(), s=2*34/2048*8; sun.target.position.set(Math.round(p.x/s)*s,0,Math.round(p.z/s)*s); sun.position.copy(sun.target.position).addScaledVector(SUND,75); }
  return {sky,update};
}

registerLevel({
  id:'culdesac', name:'Cul-de-sac', tag:'Start here', eyebrow:'First level · Summer 2003',
  lede:'The street, the summer, and some plywood. Learn every trick in free skate, one step at a time, then grind the curbs, raid the driveways and boardslide the hockey net.',
  H:heightAt, rough, rails:RAILS, innerWalls:true, stamp:'JUL 19 2003  6:42 PM',
  letters:[
    {ch:'S', p:[0,2.3,-24]},                            // an ollie down the middle
    {ch:'K', p:[0,3,-61.5]},                            // off the road ramp
    {ch:'A', p:[RW+2.2,2.9,-34.6]},                     // off the driveway ramp, back to the street
    {ch:'T', p:[NET.x,3,NET.z]},                        // over the hockey net
    {ch:'E', p:[-WX+3.5,1.2,-49.9]},                    // all the way up a driveway
  ],
  goals:{hs:8000, pro:25000, combo:3000, rail:{label:'Grind the hockey net', ids:['net']}},
  spawn:[0,-1], spawnYaw:PI, bounds:{x:WX,z:125}, box:{x0:CC[0]-YR,x1:WX,z0:CC[1]-YR,z1:SZ},
  env:{fog:['#d9dcd2',110,560], background:null, exposure:0.95},
  build,
  /* Free-skate lessons. {ollie}, {flip}… become the right key or controller button.
     "need" is checked in js/game.js; "at" is where the arrow points. */
  lessons:[
    {title:'Push and turn', text:'Hold {up} to push. Steer with {turn}.', need:{move:true}},
    {title:'Ollie', text:'Hold {ollie} to crouch, let go to jump. Pop over the hockey sticks.', need:{ollie:true}, at:[0,1.3,-15]},
    {title:'Grind the curb', text:'Ride beside the curb, ollie, then hold {grind}. Balance with {turn}.', need:{grind:['curb'],time:0.25}, at:[RW,1.5,-27]},
    {title:'Kickflip', text:'Ollie, let go of the directions, then tap {flip} right away.', need:{flip:'Kickflip'}, at:[0,1.8,-39]},
    {title:'Grab', text:'Hit the ramp with speed. In the air hold {grab}, then let go before you land.', need:{grab:true}, at:[0,2.2,-56]},
    {title:'Manual', text:'Rolling on flat ground, hold {grab}. Balance with {pitch} for one second, then let go.', need:{manual:1}, at:[PAD6.x,1.9,PAD6.z]},
    {title:'Homemade ramp', text:'Head into the circle. Launch off the plywood ramp and land it.', need:{launch:K_CIRC}, at:[K_CIRC.x,2.4,K_CIRC.z]},
    {title:'Wooden box', text:'Ride at the box, ollie, and hold {grind} to grind its edge.', need:{grind:['cbox']}, at:[CBOX.x,2,CBOX.z]},
    {title:'Flat rail', text:'Same again on the rail. Turn sideways in the air for a boardslide.', need:{grind:['crail']}, at:[8.6,1.9,-93.7]},
    {title:'Put it together', text:'Land three tricks in one combo. Try a kickflip into a grind, then a kickflip off.', need:{combo:3}},
  ],
});
})();
