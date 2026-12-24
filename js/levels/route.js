/* =========================================================================
   Paper route — the job in career mode, chapter 1. The cul-de-sac without the
   ramps, plus a loop around the block. Hidden from the free-skate level list.

   Layout (top view, +x right, +z down the street, away from home):
     circle      centre CC, home is the house at the top
     stem        x = 0, z = -78 … 5
     the block   x = -69 … 0, z = 11 … 126 (road centre lines), once around clockwise
   JOB at the bottom runs a shift: customers, papers, throwing, things to dodge.
   ========================================================================= */
(function(){
'use strict';
if(typeof THREE==='undefined') return;
const {loc,wld,frame,sign,chalk,path,text,kit}=STREET;
const PI=Math.PI, HALF=PI/2;

/* ---------------- dimensions ---------------- */
const RW=6, CC=[-2.5,-93], CR=15, FR=6, OR=10, C=0.16, YR=32, RAMP=1.7, DW=2.1;
const X0=-75, X1=6, Z0=5, Z1=132;                       // outside curbs of the block
const I0=-63, I1=-6, J0=17, J1=120;                     // inside curbs
const FX0=-98.5, FX1=29.5, FZ0=-18.5, FZ1=155.5;        // back fences

/* ---------------- curb lines (closed) ---------------- */
const OUTER=[], INNER=[];
{ const arc=(L,cx,cz,r,a0,a1)=>{ const n=Math.ceil(Math.abs(a1-a0)*r/1.6); for(let i=0;i<=n;i++){ const a=a0+(a1-a0)*i/n; L.push([cx+Math.cos(a)*r,cz+Math.sin(a)*r]); } };
  const fillet=s=>{ const dx=s*(RW+FR)-CC[0], dz=Math.sqrt((CR+FR)**2-dx*dx); return {x:s*(RW+FR),z:CC[1]+dz,a:Math.atan2(dz,dx)}; }, R=fillet(1), L=fillet(-1);
  OUTER.push([-RW,L.z]); arc(OUTER,-RW-FR,Z0-FR,FR,0,HALF); arc(OUTER,X0+OR,Z0+OR,OR,-HALF,-PI); arc(OUTER,X0+OR,Z1-OR,OR,PI,HALF); arc(OUTER,X1-OR,Z1-OR,OR,HALF,0);
  arc(OUTER,R.x,R.z,FR,PI,R.a+PI); arc(OUTER,CC[0],CC[1],CR,R.a,L.a-TAU); arc(OUTER,L.x,L.z,FR,L.a-PI,0);
  arc(INNER,I0+FR,J0+FR,FR,PI,PI+HALF); arc(INNER,I1-FR,J0+FR,FR,-HALF,0); arc(INNER,I1-FR,J1-FR,FR,0,HALF); arc(INNER,I0+FR,J1-FR,FR,HALF,PI); INNER.push(INNER[0].slice()); }
const inPoly=(P,x,z)=>{ let c=false; for(let i=0,j=P.length-1;i<P.length;j=i++) if((P[i][1]>z)!==(P[j][1]>z)&&x<(P[j][0]-P[i][0])*(z-P[i][1])/(P[j][1]-P[i][1])+P[i][0]) c=!c; return c; };
/* signed distance to the curb: negative on the road */
function curbDist(x,z){
  let m=1e9; for(const P of [OUTER,INNER]) for(let i=0;i<P.length-1;i++){ const a=P[i],b=P[i+1],dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz; if(l<1e-9) continue; const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/l,0,1),ex=x-a[0]-dx*t,ez=z-a[1]-dz*t,q=ex*ex+ez*ez; if(q<m) m=q; }
  return (inPoly(OUTER,x,z)&&!inPoly(INNER,x,z)?-1:1)*Math.sqrt(m);
}
const polar=(deg,r)=>{ const a=deg*PI/180; return [CC[0]+Math.sin(a)*r,CC[1]-Math.cos(a)*r]; };

/* ---------------- houses and driveways ---------------- */
const HOUSES=[], DRV=[];
{ const cols=[['#a4553c','#e9e2d2','#4b423d'],['#8a6a52','#d9cbb0','#3f4246'],['#b98a63','#efe9dc','#6a4a3a'],['#94463a','#d5d9d6','#46494d'],['#c2a27c','#e8dcc0','#5a4438'],['#7d5a4a','#c9d3d8','#3d3b3c']];
  const add=(x,z,r,tag,hw=5.45,hd=6,front=10)=>{ const o=frame(x,z,r); o.hw=hw; o.hd=hd; o.front=front; o.tag=tag; o.i=HOUSES.length; o.pal=cols[(o.i*5+1)%6]; HOUSES.push(o); return o; };
  const drive=(x,z,r,len,tag)=>{ const o=frame(x,z,r); o.len=len; o.tag=tag; DRV.push(o); }, row=(n,a,f)=>{ for(let k=0;k<n;k++) f(a+15.3*k,k); };
  // the same homes as the cul-de-sac level, in the same order
  for(const z of [-11.65,-26.95,-42.25,-57.5]){ add(22,z,-HALF,'stemR'); add(-22,z,HALF,'stemL'); } add(22,-72.8,-HALF,'stemR');
  for(const a of [-135,-90,-45,0,45,90]){ const p=polar(a,26.5); add(p[0],p[1],-a*PI/180,a===0?'home':a>0?'circleR':'circleL',5.1,5.2,6.3); }
  row(8,3.65,z=>add(22,z,-HALF,'rightO')); row(6,31,z=>add(I1-16,z,HALF,'rightI')); row(5,-65.2,x=>add(x,Z1+16,PI,'bottom'));
  row(7,18.95,z=>add(X0-16,z,HALF,'leftO')); row(6,31,z=>add(I0+16,z,-HALF,'leftI')); row(3,-72.6,x=>add(x,Z0-16,0,'top'));
  for(const z of [-4,-19.3,-34.6,-49.9,-65.1]) drive(X1,z,HALF,23.5,'stem'); for(const z of [-4,-19.3,-34.6,-49.9]) drive(I1,z,-HALF,23.5,'stem');
  for(const a of [-112.5,-67.5,-22.5,22.5,67.5,112.5]){ const p=polar(a,CR); drive(p[0],p[1],PI-a*PI/180,YR-CR,'circle'); }
  row(8,11.3,z=>drive(X1,z,HALF,23.5,'rightO')); row(5,38.65,z=>drive(I1,z,-HALF,22,'rightI')); row(4,-57.55,x=>drive(x,Z1,0,23.5,'bottom'));
  row(7,26.6,z=>drive(X0,z,-HALF,23.5,'leftO')); row(5,38.65,z=>drive(I0,z,HALF,22,'leftI')); drive(-34.35,Z0,PI,23.5,'top'); drive(-49.65,Z0,PI,23.5,'top'); }
const HOME=HOUSES.find(h=>h.tag==='home');
const at=(o,X,Z)=>{ const p=wld(o,X,Z); return new V3(p[0],C,p[1]); };
for(const h of HOUSES) h.box=at(h,3,h.hd+h.front-0.75);

/* ---------------- things that stick up ---------------- */
const SOL=[], solid=(o,hw,hd,h)=>{ SOL.push(Object.assign({},o,{hw,hd,h,R:Math.hypot(hw,hd)})); };
for(const h of HOUSES){ solid(h,h.hw,h.hd,30); h.door=(h.i%2?1:-1)*1.2; const s=wld(h,h.door,h.hd+0.8); solid(frame(s[0],s[1],h.r),1.25,0.8,C+0.4); }
const on=(d,X,Z,r=0)=>{ const p=wld(d,X,Z); return frame(p[0],p[1],d.r+r); };
const GAR=DRV.map((d,i)=>i%3===1?on(d,0,d.len-2.2):null); GAR.forEach(o=>o&&solid(o,DW,2.2,30));
const TREES=HOUSES.filter(h=>h.tag!=='home').map(h=>{ const p=at(h,-1,h.hd+h.front-1.9); return [p.x,p.z]; });
for(const t of TREES) solid(frame(t[0],t[1],0),0.17,0.17,3);
const LAMPS=[[7.2,-15.2,-HALF],[-7.2,-45.6,HALF],[7.2,30.5,-HALF],[-7.2,69.5,HALF],[7.2,107,-HALF],[-34,133.2,PI],[-76.2,88,HALF],[-61.8,54,-HALF],[-42,3.8,0]];
for(const l of LAMPS) solid(frame(l[0],l[1],0),0.12,0.12,3);
const YARD=frame(-34.5,69.5,0); solid(YARD,0.15,44,30);                                        // fence between the back yards

/* ---------------- physics height field ---------------- */
const T=[0,0];
const FENCE=[[FX1,CC[1]]]; { const zl=CC[1]+Math.sqrt(YR*YR-(-FX1-CC[0])**2), a1=Math.atan2(zl-CC[1],-FX1-CC[0])-TAU; for(let i=1;i<=26;i++){ const a=a1*i/26; FENCE.push([CC[0]+Math.cos(a)*YR,CC[1]+Math.sin(a)*YR]); } FENCE.push([-FX1,FZ0],[FX0,FZ0],[FX0,FZ1],[FX1,FZ1]); }
function onDrive(x,z){ for(const d of DRV){ const dx=x-d.x,dz=z-d.z; if(dx*dx+dz*dz>600) continue; loc(d,x,z,T); if(Math.abs(T[0])<=DW&&T[1]>-0.4&&T[1]<d.len) return T[1]; } return null; }
function heightAt(x,z){
  if(!inPoly(FENCE,x,z)) return 30;
  const d=curbDist(x,z); let h=0; if(d>0){ const t=onDrive(x,z); h=t===null?C:C*clamp(t/RAMP,0,1); }
  for(const s of SOL){ const dx=x-s.x,dz=z-s.z; if(dx*dx+dz*dz>s.R*s.R) continue; loc(s,x,z,T); if(Math.abs(T[0])<=s.hw&&Math.abs(T[1])<=s.hd) h=Math.max(h,s.h); }
  return h;
}
const WALK=[3.2,4.7];
function rough(x,z){ const d=curbDist(x,z); return d<=0.3||(d>=WALK[0]&&d<=WALK[1])||onDrive(x,z)!==null?0:0.8; }

/* ---------------- the route: once down, around the block and home ---------------- */
const PATH=[[-2.5,-104],[-1.5,-93],[0,-76],[0,126],[-69,126],[-69,11],[0,11],[0,-76],[-2.5,-104]], CUM=[0]; for(let i=1;i<PATH.length;i++) CUM.push(CUM[i-1]+Math.hypot(PATH[i][0]-PATH[i-1][0],PATH[i][1]-PATH[i-1][1]));
const LEN=CUM[CUM.length-1], CORNER=CUM[3]-6;            // you have to get to the far corner before the shift can end
function along(s){ s=clamp(s,0,LEN); let i=1; while(i<CUM.length-1&&CUM[i]<s) i++; const t=(s-CUM[i-1])/(CUM[i]-CUM[i-1]); return [PATH[i-1][0]+(PATH[i][0]-PATH[i-1][0])*t,PATH[i-1][1]+(PATH[i][1]-PATH[i-1][1])*t]; }
function nearest(x,z,a,b){ let best=a,m=1e9; for(let s=Math.max(0,a);s<=Math.min(LEN,b);s+=2){ const p=along(s),q=(p[0]-x)**2+(p[1]-z)**2; if(q<m){ m=q; best=s; } } return best; }
for(const h of HOUSES) h.way=nearest(h.box.x,h.box.z,0,CUM[6]);

/* ---------------- build ---------------- */
const VIEW={};                                          // moving parts, filled in by build()
function build(g){
  const {b,O,M,mSteel,mBlack,sky,shape,curbs,driveway,house,garage,fence,car,trees,spruces,lamp,cans,decal,done,update}=kit(g,C);
  b.quad('road',[-300,0,300],[300,0,300],[300,0,-300],[-300,0,-300],'#ffffff',1/7);
  // curbs with a dip at each driveway, and lawns cut to match
  const cut=(P)=>{ const runs=[], lawn=[]; let run=[P[0]]; const isCut=(x,z)=>onDrive(x,z)!==null, push=p=>{ const q=lawn[lawn.length-1]; if(!q||Math.hypot(p[0]-q[0],p[1]-q[1])>0.005) lawn.push(p); }; push(P[0]); let was=false;
    const notch=(x,z)=>{ const d=DRV.find(d=>{ loc(d,x,z,T); return Math.abs(T[0])<=DW+0.1&&Math.abs(T[1])<0.6; }); loc(d,x,z,T); return wld(d,T[0],RAMP); };
    for(let i=0;i<P.length-1;i++){ const a=P[i],e=P[i+1],n=Math.max(1,Math.ceil(Math.hypot(e[0]-a[0],e[1]-a[1])/0.03)); for(let k=1;k<=n;k++){ const t=k/n,x=a[0]+(e[0]-a[0])*t,z=a[1]+(e[1]-a[1])*t,c=isCut(x,z); if(c!==was){ if(c){ run.push([x,z]); runs.push(run); push([x,z]); push(notch(x,z)); } else { push(notch(x,z)); push([x,z]); run=[[x,z]]; } was=c; } } if(!was){ run.push(e); push(e); } }
    runs.push(run); lawn.pop(); return {runs,lawn}; };
  const A=cut(OUTER), B=cut(INNER); curbs(A.runs,curbDist); curbs(B.runs,curbDist);
  shape([[-300,-300],[300,-300],[300,300],[-300,300]],A.lawn); shape(B.lawn);
  for(const P of [OUTER,INNER]){ const N=P.length-1, nor=i=>{ const a=P[(i-1+N)%N],c=P[(i+1)%N],l=Math.hypot(c[0]-a[0],c[1]-a[1]); return [-(c[1]-a[1])/l,(c[0]-a[0])/l]; }, q=nor(1), s=curbDist(P[1][0]+q[0]*0.2,P[1][1]+q[1]*0.2)>0?1:-1, off=(i,d)=>{ i%=N; const n=nor(i); return [P[i][0]+n[0]*d*s,P[i][1]+n[1]*d*s]; }, y=C+0.008;
    for(let i=0;i<N;i++){ const a=off(i,WALK[0]),c=off(i+1,WALK[0]),D=off(i,WALK[1]),E=off(i+1,WALK[1]),n=Math.max(1,Math.round(Math.hypot(c[0]-a[0],c[1]-a[1])/1.5)), mix=(p,q,t)=>[p[0]+(q[0]-p[0])*t,y,p[1]+(q[1]-p[1])*t]; for(let k=0;k<n;k++){ const R=[mix(a,c,k/n),mix(a,c,(k+1)/n),mix(D,E,(k+1)/n),mix(D,E,k/n)]; b.at(O).quad('slab',...(s<0?R:[R[1],R[0],R[3],R[2]]),'#ffffff',0); } } }
  DRV.forEach((d,i)=>driveway(d,DW,RAMP,(i*2)%3)); HOUSES.forEach(h=>house(h)); GAR.forEach((o,i)=>o&&garage(o,HOUSES[(i*3)%HOUSES.length].pal,DW));
  FENCE.forEach((p,i)=>fence(p,FENCE[(i+1)%FENCE.length])); fence([YARD.x,25.5],[YARD.x,113.5]);
  trees(TREES); LAMPS.forEach(l=>lamp(...l)); for(const [x,z] of [[-7.4,-23.4],[7.4,45],[-52,3.6],[-76.4,72]]) cans(x,z);
  { const r=rng(23), P=[[],[]], put=(x,z,s)=>P[r()*2|0].push([x,z,s]); for(let i=0;i<150;i++) put(33+r()*26,160-r()*300,0.8+r()*0.6); for(let i=0;i<110;i++){ const a=(-80+r()*175)*PI/180,q=YR+3+r()*24; put(CC[0]+Math.sin(a)*q,CC[1]-Math.cos(a)*q,0.8+r()*0.6); } for(let i=0;i<50;i++) put(-102-r()*30,-40+r()*220,0.7+r()*0.5); for(let i=0;i<50;i++) put(-110+r()*150,160+r()*25,0.7+r()*0.5); for(let i=0;i<30;i++) put(-100+r()*62,-22-r()*30,0.7+r()*0.5); spruces(P); }
  // a few parked cars, well up the driveways
  for(const [i,k,c] of [[0,'sedan','#a9b0b8'],[13,'van','#c8b48a'],[16,'coupe','#b3202a'],[22,'sedan','#1f5a4a'],[27,'van','#5b6f8c'],[34,'sedan','#7a2230']]) if(DRV[i]&&!GAR[i]) car(on(DRV[i],0,13,i%2?PI:0),k,c);

  // chalk: which way to go
  const arrow=(x,z,r,w)=>decal(x,z,w||2.6,3.4,r,chalk(300,400,(x,k)=>{ k(3); path(x,[[150,370],[150,50]]); path(x,[[60,140],[150,36],[240,140]]); },1));
  arrow(2.6,-14,PI); arrow(2.6,56,PI); arrow(-20,128,HALF); arrow(-71.4,96,0); arrow(-71.4,40,0); arrow(-52,8.6,-HALF); arrow(2.8,-26,0); 
  decal(-2.5,-98.5,3.4,1.5,PI,chalk(400,180,(x,k)=>{ k(1); text(x,'HOME',200,92,120); },2));

  /* --- mailboxes: a plain one per house; customers get a bright one on top --- */
  for(const h of HOUSES){ b.at(frame(h.box.x,h.box.z,h.r)); b.box('wood',-0.05,0.05,C,C+0.95,-0.05,0.05,'#b89468'); b.box('paint',-0.13,0.13,C+0.95,C+1.2,-0.24,0.24,'#8b959c'); }
  const mY=new THREE.MeshStandardMaterial({color:col('#ffc51f'),emissive:col('#7a4d00'),emissiveIntensity:0.6,roughness:0.5}), mR=mat('#d8262c',{roughness:0.5,emissive:col('#5a0808')});
  VIEW.boxes=[]; for(let i=0;i<10;i++){ const o=new THREE.Group(), q=mesh(new THREE.BoxGeometry(0.36,0.34,0.62),mY), f=new THREE.Group(), p=mesh(new THREE.BoxGeometry(0.03,0.42,0.04),mR), fl=mesh(new THREE.BoxGeometry(0.03,0.16,0.24),mR); q.position.y=1.09; p.position.y=0.2; fl.position.set(0,0.34,0.12); f.add(p,fl); f.position.set(0.2,1.1,-0.1);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(0.62,0.045,8,36),new THREE.MeshBasicMaterial({color:col('#ffd23f'),transparent:true,opacity:0.9,fog:false})); ring.position.y=1.1; o.add(q,f,ring); g.add(o); VIEW.boxes.push({o,f,ring}); }
  // where the shift ends
  { const r=new THREE.Mesh(new THREE.RingGeometry(2.2,2.6,48),new THREE.MeshBasicMaterial({color:col('#3fd6c4'),transparent:true,opacity:0.85,side:THREE.DoubleSide,depthWrite:false})); r.rotation.x=-HALF; r.position.set(GOAL[0],0.02,GOAL[1]); g.add(r); VIEW.goal=r; }
  // rolled-up papers
  { const t=sign(['THE DAILY','PINE'],128,64,'#efece2','#33333a',26,'Georgia, serif'); VIEW.papers=[]; for(let i=0;i<14;i++){ const m=mesh(new THREE.CylinderGeometry(0.055,0.055,0.34,10),new THREE.MeshStandardMaterial({map:t,roughness:0.9})); m.visible=false; g.add(m); VIEW.papers.push({m,t:-1}); } }

  /* --- things to dodge --- */
  VIEW.cars=[car(frame(0,0,0),'sedan','#2f6fb5'),car(frame(0,0,0),'coupe','#d9772b')];
  { const o=new THREE.Group(), fur=mat('#9a6a3c',{roughness:1}), dk=mat('#4b3220',{roughness:1}), bx=(w,h,d,x,y,z,m,p=o)=>{ const q=mesh(new THREE.BoxGeometry(w,h,d),m); q.position.set(x,y,z); p.add(q); return q; };
    bx(0.24,0.24,0.62,0,0.44,0,fur); const hd=new THREE.Group(); hd.position.set(0,0.62,0.34); bx(0.2,0.2,0.22,0,0,0.04,fur,hd); bx(0.11,0.1,0.14,0,-0.04,0.2,dk,hd); for(const s of [-1,1]) bx(0.05,0.13,0.08,s*0.1,0.06,-0.02,dk,hd); o.add(hd); bx(0.26,0.05,0.12,0,0.54,0.2,mat('#d8262c'));
    const legs=[]; for(const s of [-1,1]) for(const z of [0.22,-0.24]){ const l=new THREE.Group(); l.position.set(s*0.08,0.36,z); bx(0.07,0.36,0.08,0,-0.18,0,fur,l); o.add(l); legs.push(l); } const tail=new THREE.Group(); tail.position.set(0,0.52,-0.3); bx(0.05,0.05,0.26,0,0.05,-0.12,fur,tail); o.add(tail); g.add(o); VIEW.dog={o,legs,tail}; }
  VIEW.cans=[]; for(let i=0;i<3;i++){ const o=new THREE.Group(), c=mesh(new THREE.CylinderGeometry(0.27,0.22,0.72,14),mat(['#2f5a41','#4a4f53','#2560b8'][i],{roughness:0.7})), l=mesh(new THREE.CylinderGeometry(0.29,0.29,0.06,14),mat('#33373a')); c.position.y=0.36; l.position.y=0.75; o.add(c,l); g.add(o); VIEW.cans.push(o); }
  { const N=90, pos=new Float32Array(N*3), ge=new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.BufferAttribute(pos,3)); const p=new THREE.Points(ge,new THREE.PointsMaterial({color:col('#d9f1ff'),size:0.1,transparent:true,opacity:0.85,depthWrite:false})); p.frustumCulled=false; g.add(p); const h=mesh(new THREE.CylinderGeometry(0.08,0.12,0.14,10),mat('#e0b02c')); g.add(h); VIEW.spray={p,pos,N,h}; }
  done(); JOB.reset(1);
  return {sky,update};
}

/* ---------------- a shift ---------------- */
const GOAL=[-2.5,-104];
const pick=(r,list)=>list[r()*list.length|0], tag=(...t)=>HOUSES.filter(h=>t.includes(h.tag)), half=(l,k)=>{ l=l.slice().sort((a,b)=>a.way-b.way); const m=l.length/2; return k?l.slice(Math.ceil(m)):l.slice(0,Math.ceil(m)); };
const RANGE=9, REACH=15, SPARE=2;
const JOB={customers:[],papers:0,delivered:0,time:0,p:0,corner:false,over:false,safe:0,on:null,at:null,
  /* on = {delivered(n), missed(), dropped(), soaked(), finished(result), bail()} */
  reset(week,cb){
    const r=rng(900+week*37); JOB.on=cb||null; JOB.delivered=0; JOB.time=0; JOB.p=0; JOB.corner=false; JOB.over=false; JOB.safe=0; JOB.wet=0;
    const groups=[tag('circleR'),tag('stemR'),half(tag('rightO'),0),tag('rightI'),half(tag('rightO'),1),half(tag('bottom'),0),half(tag('bottom'),1),tag('leftO'),tag('leftI'),tag('top')];
    JOB.customers=groups.map(l=>({h:pick(r,l),done:false})).sort((a,b)=>a.h.way-b.h.way); JOB.papers=JOB.customers.length+SPARE;
    JOB.customers.forEach((c,i)=>{ const v=VIEW.boxes[i]; c.v=v; v.o.position.copy(c.h.box); v.o.rotation.y=c.h.r; v.o.visible=true; v.f.rotation.x=0; v.ring.visible=true; });
    for(const p of VIEW.papers){ p.t=-1; p.m.visible=false; }
    const dr=t=>DRV.filter(d=>d.tag===t); JOB.cars=[{d:pick(r,dr('rightO').slice(1,6)),ph:0},{d:pick(r,dr('top')),ph:3.4}];
    JOB.cans=(()=>{ const s=CUM[2]+100+[60,82,98][r()*3|0], p=along(s); return VIEW.cans.map((o,i)=>{ const x=p[0]+(i-1)*1.7,z=p[1]+(i%2?0.8:0); o.position.set(x,0,z); o.rotation.set(0,0,0); return {o,x,z,hit:false,t:0}; }); })();
    { const h=pick(r,tag('leftO').slice(2,5)), q=at(h,-2.5,h.hd+h.front-3); JOB.dog={home:q,pos:q.clone(),yaw:h.r,t:0,tired:0}; }
    { const h=pick(r,half(tag('bottom'),0)), q=at(h,-3.8,h.hd+h.front-1); JOB.spr={pos:q,yaw:h.r,a:0}; VIEW.spray.h.position.set(q.x,C+0.07,q.z); }
    VIEW.goal.visible=false; JOB.aim(); JOB.tick(0,null);
  },
  aim(){ const c=JOB.customers.find(c=>!c.done&&c.h.way>JOB.p-5); if(c) JOB.at=[c.h.box.x,2.3,c.h.box.z]; else JOB.at=JOB.corner?[GOAL[0],2.2,GOAL[1]]:[...(q=>[q[0],2.4,q[1]])(along(CUM[3]))]; },
  throw(S){
    if(JOB.over||!JOB.papers||S.state==='bail') return false;
    let best=null,m=REACH; for(const c of JOB.customers){ if(c.done||c.fly) continue; const d=Math.hypot(c.h.box.x-S.pos.x,c.h.box.z-S.pos.z); if(d<m){ m=d; best=c; } }
    if(!best) return 'none';
    const p=VIEW.papers.find(p=>p.t<0)||VIEW.papers[0]; JOB.papers--; p.t=0; p.good=m<=RANGE; p.c=best; if(p.good) best.fly=true; p.a=S.pos.clone(); p.a.y+=1.25; p.b=best.h.box.clone(); p.b.y+=0.95; if(!p.good){ p.b.lerpVectors(p.a,p.b,0.72); p.b.y=heightAt(p.b.x,p.b.z)>1?C+0.06:heightAt(p.b.x,p.b.z)+0.06; } p.m.visible=true; return 'thrown';
  },
  fall(S,x,z){ if(JOB.safe>0||S.state==='bail') return; const dx=S.pos.x-x,dz=S.pos.z-z,l=Math.hypot(dx,dz)||1; JOB.on.bail(); S.vel.set(dx/l*4.5,1.5,dz/l*4.5); JOB.safe=3.2; if(JOB.papers>0){ JOB.papers--; JOB.on.dropped(); } },
  tick(dt,S){
    JOB.time+=dt; const t=JOB.time, act=S&&JOB.on&&!JOB.over; if(JOB.safe>0) JOB.safe-=dt;
    // papers in the air
    for(const p of VIEW.papers){ if(p.t<0||p.t>=1) continue; p.t=Math.min(1,p.t+dt/0.42); p.m.position.lerpVectors(p.a,p.b,p.t); p.m.position.y+=Math.sin(PI*p.t)*1.1; p.m.rotation.set(t*13,t*9,1.2); if(p.t>=1){ if(p.good){ p.m.visible=false; p.t=-1; p.c.done=true; p.c.v.f.rotation.x=HALF; p.c.v.ring.visible=false; JOB.delivered++; if(JOB.on) JOB.on.delivered(JOB.delivered); } else { p.m.rotation.set(HALF,0,1); if(JOB.on) JOB.on.missed(); } } }
    // cars back out, wait, and pull in again
    VIEW.cars.forEach((o,i)=>{ const c=JOB.cars[i]; if(!c) return; const q=(t+c.ph)%8.5, e=x=>x*x*(3-2*x), Z=q<2?6.5:q<4.4?6.5-11.5*e((q-2)/2.4):q<5.6?-5:q<8?-5+11.5*e((q-5.6)/2.4):6.5, f=on(c.d,0,Z); o.position.set(f.x,Z>1.7?C:Z<0?0:C*Z/1.7,f.z); o.rotation.y=f.r; if(act){ loc(f,S.pos.x,S.pos.z,T); if(Math.abs(T[0])<1.2&&Math.abs(T[1])<2.55&&S.pos.y<1.25) JOB.fall(S,f.x,f.z); } });
    // garbage cans in the road
    for(const c of JOB.cans){ if(c.hit){ if(c.t<1){ c.t=Math.min(1,c.t+dt*3); c.o.rotation.set(HALF*c.t,c.r,0); c.o.position.set(c.x+Math.sin(c.r)*c.t*1.6,0.26*c.t,c.z+Math.cos(c.r)*c.t*1.6); } } else if(act&&S.pos.y<0.62&&Math.hypot(S.pos.x-c.x,S.pos.z-c.z)<0.55){ c.hit=true; c.r=Math.atan2(S.vel.x,S.vel.z); JOB.fall(S,c.x-S.vel.x,c.z-S.vel.z); } }
    // the dog chases you until it runs out of street
    { const d=JOB.dog, D=VIEW.dog; let run=0; if(act){ const far=d.pos.distanceTo(d.home), px=S.pos.x-d.pos.x, pz=S.pos.z-d.pos.z, near=Math.hypot(px,pz); if(d.tired>0) d.tired-=dt; const chase=near<15&&S.pos.distanceTo(d.home)<20&&d.tired<=0&&JOB.safe<=0; const tx=chase?px:d.home.x-d.pos.x, tz=chase?pz:d.home.z-d.pos.z, l=Math.hypot(tx,tz), v=chase?5.6:3; if(l>0.25){ d.yaw=lerpAngle(d.yaw,Math.atan2(tx,tz),1-Math.exp(-8*dt)); const m=Math.min(l,v*dt); const nx=d.pos.x+tx/l*m, nz=d.pos.z+tz/l*m; if(heightAt(nx,nz)<1){ d.pos.x=nx; d.pos.z=nz; } run=v; } if(chase&&near<0.75&&S.pos.y<0.5){ d.tired=6; JOB.fall(S,d.pos.x,d.pos.z); } if(chase&&!d.bark){ d.bark=true; JOB.on.dog(); } if(!chase&&far<1) d.bark=false; }
      const y=heightAt(d.pos.x,d.pos.z); D.o.position.set(d.pos.x,y<1?y+(run?Math.abs(Math.sin(t*11))*0.06:0):C,d.pos.z); D.o.rotation.y=d.yaw; D.legs.forEach((l,i)=>{ l.rotation.x=run?Math.sin(t*16+(i%3?PI:0))*0.7:0; }); D.tail.rotation.y=Math.sin(t*(run?18:7))*0.5; D.tail.rotation.x=0.5; }
    // the sprinkler sweeps back and forth over the curb
    { const s=JOB.spr, a=s.yaw+Math.sin(t*0.9)*1.15, V=VIEW.spray; for(let i=0;i<V.N;i++){ const q=((i/V.N)+t*1.3)%1, w=a+((i*7919)%97/97-0.5)*0.22, R=6.4*q; V.pos[i*3]=s.pos.x+Math.sin(w)*R; V.pos[i*3+1]=C+0.15+3.4*q*(1-q)*1.5; V.pos[i*3+2]=s.pos.z+Math.cos(w)*R; } V.p.geometry.attributes.position.needsUpdate=true;
      if(act){ const dx=S.pos.x-s.pos.x,dz=S.pos.z-s.pos.z,R=Math.hypot(dx,dz); if(R<6.4&&Math.abs(wrap(Math.atan2(dx,dz)-a))<0.2&&S.pos.y<1.6){ if(!JOB.wet) JOB.on.soaked(); JOB.wet=2; } if(JOB.wet>0){ JOB.wet=Math.max(0,JOB.wet-dt); if(S.state==='ground') S.vel.multiplyScalar(Math.exp(-1.6*dt)); } } }
    for(const c of JOB.customers){ if(c.done) continue; c.v.ring.rotation.y=t*1.8; if(S){ const near=Math.hypot(c.h.box.x-S.pos.x,c.h.box.z-S.pos.z)<=RANGE; c.v.ring.material.color.copy(near?GREEN:GOLD); c.v.ring.scale.setScalar(near?1.25+0.12*Math.sin(t*10):1); } }
    if(!act) return;
    JOB.p=nearest(S.pos.x,S.pos.z,JOB.p-12,JOB.p+36); if(JOB.p>CORNER) JOB.corner=true;
    VIEW.goal.visible=JOB.corner; VIEW.goal.scale.setScalar(1+0.06*Math.sin(t*4)); JOB.aim();
    if(JOB.corner&&JOB.p>LEN-40&&Math.hypot(S.pos.x-GOAL[0],S.pos.z-GOAL[1])<3&&S.state==='ground'&&!VIEW.papers.some(p=>p.t>=0&&p.t<1)){ JOB.over=true; JOB.on.finished({delivered:JOB.delivered,of:JOB.customers.length,time:JOB.time}); }
  },
  near(S){ return JOB.customers.some(c=>!c.done&&!c.fly&&Math.hypot(c.h.box.x-S.pos.x,c.h.box.z-S.pos.z)<=RANGE); },
};
const GREEN=col('#5dff8a'), GOLD=col('#ffd23f');

registerLevel({
  id:'route', name:'Paper route', hidden:true, tag:'', eyebrow:'', lede:'',
  H:heightAt, rough, rails:[], innerWalls:true, stamp:'JUL 2003', job:JOB, letters:[],
  goals:{hs:1e9,pro:1e9,combo:1e9,rail:{label:'',ids:[]}},
  spawn:[-2.5,-101], spawnYaw:0, bounds:{x:100,z:160}, box:{x0:FX0,x1:FX1,z0:CC[1]-YR,z1:FZ1},
  env:{fog:['#d9dcd2',110,560], background:null, exposure:0.95},
  build,
});
// for automated tests
window.__route={HOUSES,DRV,PATH,CUM,LEN,GOAL,along,curbDist,RANGE};
})();
