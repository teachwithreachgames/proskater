/* =========================================================================
   skater.js — the board, and the code that poses the skater on it.
   The body itself comes from character.js. Every trick is posed here in code:
   feet are locked to the deck and hands reach it on grabs (two-bone IK).

   Pose space: x = skater's left, y = up, z = the way the chest faces.
   SK.F is +1 for goofy (chest faces the board's +x side), -1 for regular.
   ========================================================================= */
'use strict';
const SK={F:-1,base:-1,rig:null,idle:false};
(function(){
if(typeof THREE==='undefined') return;
const Q=THREE.Quaternion, X=new V3(1,0,0), Y=new V3(0,1,0), Z=new V3(0,0,1);
const v=(x,y,z)=>new V3(x,y,z), rot=(ax,a)=>new Q().setFromAxisAngle(ax,a);

function makeDeckGraphic(){
  const c=document.createElement('canvas'); c.width=64; c.height=512; const x=c.getContext('2d');
  x.fillStyle='#231735'; x.fillRect(0,0,64,512);
  const g=x.createLinearGradient(0,150,0,360); g.addColorStop(0,'#ffd23f'); g.addColorStop(1,'#ff5e3a'); x.fillStyle=g; x.beginPath(); x.arc(32,256,26,0,TAU); x.fill();
  x.fillStyle='#231735'; for(let i=0;i<4;i++) x.fillRect(0,262+i*8,64,3);
  x.fillStyle='#3fd6c4'; x.fillRect(0,60,64,10); x.fillRect(0,442,64,10);
  x.fillStyle='#ff4d8d'; x.fillRect(0,76,64,4); x.fillRect(0,432,64,4);
  const t=canvasTex(c); t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping; return t;
}

SK.build=function(){
  const root=new THREE.Group(); scene.add(root);
  const bp=new THREE.Group(); bp.rotation.order='YXZ'; root.add(bp);
  const grip=mat('#1c1a1f',{roughness:1}), graphic=new THREE.MeshStandardMaterial({map:makeDeckGraphic(),roughness:0.6}), ply=mat('#d6b07c');
  const dm=[ply,ply,grip,graphic,ply,ply];
  bp.add(mesh(new THREE.BoxGeometry(0.21,0.022,0.6),dm));
  for(const s of [1,-1]){ const k=mesh(new THREE.BoxGeometry(0.21,0.022,0.15),dm); k.position.set(0,0.024,s*0.367); k.rotation.x=-s*0.35; bp.add(k); }
  const truckM=mat('#c9ccd4',{metalness:0.85,roughness:0.35}), wheelM=mat('#f1e6c8',{roughness:0.5});
  for(const s of [1,-1]){
    const t=mesh(new THREE.BoxGeometry(0.17,0.035,0.05),truckM); t.position.set(0,-0.03,s*0.22); bp.add(t);
    for(const w of [1,-1]){ const wh=mesh(new THREE.CylinderGeometry(0.03,0.03,0.034,12),wheelM); wh.rotation.z=Math.PI/2; wh.position.set(w*0.088,-0.053,s*0.22); bp.add(wh); }
  }
  const body=new THREE.Group(); root.add(body);
  const facing=new THREE.Group(); body.add(facing);
  Object.assign(SK,{root,bp,body,facing});
};

/* Show a look on the board. Resolves once the body is on screen. */
let want=0;
SK.setLook=async function(look){
  const n=++want, rig=await CHAR.rig(look.gender);
  await rig.setLook(look); if(n!==want) return;
  SK.F=SK.base=look.stance==='goofy'?1:-1; st.first=true;
  if(SK.rig!==rig){ if(SK.rig) SK.facing.remove(SK.rig.group); SK.rig=rig; SK.facing.add(rig.group); rig.reset(); st.first=true; startIdle(); }
};

/* Ride switch: same body position, but the other foot now leads. */
SK.flipStance=function(){ SK.F*=-1; st.feet.reverse(); st.hands.reverse(); };
SK.naturalStance=function(){ SK.F=SK.base; st.first=true; };

/* ---------------- standing idle (character creator) ---------------- */
function startIdle(){ const r=SK.rig; if(!r) return; r.mixer.stopAllAction(); r.reset(); if(SK.idle&&r.clips.Idle_Loop) r.mixer.clipAction(r.clips.Idle_Loop).play(); }
SK.setIdle=function(on){ if(SK.idle===on) return; SK.idle=on; st.first=true; startIdle(); };
SK.updateIdle=function(dt){
  if(!SK.rig) return;
  SK.body.rotation.set(0,0,0); SK.body.position.set(0,-SK.rig.L.sole,0); SK.facing.rotation.y=0;
  SK.bp.position.set(0.62,0.083,0.12); SK.bp.rotation.set(0,0.35,0);
  SK.rig.mixer.update(dt);
};

/* ---------------- posing ---------------- */
const st={first:true,feet:[],hands:[],extra:0,push:0,look:0,twist:0};
const mA=new THREE.Matrix4(), mB=new THREE.Matrix4();
function frame(u,p,out){ const a=u.clone().normalize(), c=v().crossVectors(a,p).normalize(), b=v().crossVectors(c,a); return out.makeBasis(a,b,c); }
// rotation carrying (rest direction, rest bend side) onto (new direction, new bend side)
function aim(u0,p0,u,p){ frame(u,p,mA); frame(u0,p0,mB); mB.transpose(); return new Q().setFromRotationMatrix(mA.multiply(mB)); }

/* o: crouch, lean, leanX, tilt, lift, flipLift, arm, push, phase, stroke, grab, flipping, bail, dt */
SK.pose=function(o){
  const r=SK.rig; if(!r) return;
  const F=SK.F, R=r.rest, L=r.L, first=st.first; st.first=false;
  SK.facing.rotation.y=F*Math.PI/2;
  const toM=q=>v(-F*q.z,q.y,F*q.x), qF=rot(Y,F*Math.PI/2), qFi=qF.clone().invert();
  const Pm={}, Qm={};                                    // model-space position / rotation, filled parent-first
  const setBone=(name,D)=>{                              // D = model-space rotation away from the rest pose
    const b=r.bones[name], pn=b.parent.name, q=D.clone().multiply(R[name].q);
    b.quaternion.copy(Qm[pn].clone().invert().multiply(q)); Qm[name]=q;
    Pm[name]=R[name].lp.clone().applyQuaternion(Qm[pn]).add(Pm[pn]);
  };

  // eased so changing stance or starting a push turns the hips and head instead of snapping
  const ease=(k,to,rate)=>{ st[k]=first?to:st[k]+(to-st[k])*(1-Math.exp(-rate*o.dt)); return st[k]; };
  const W=ease('push',o.push||0,13);

  /* feet */
  SK.bp.updateMatrix();
  const onBoard=!o.flipping&&!o.bail, kf=first?1:1-Math.exp(-(onBoard?45:30)*o.dt);
  const boardQ=onBoard?qFi.clone().multiply(SK.bp.quaternion).multiply(qF):new Q();
  const ankles=[];
  for(const s of [1,-1]){
    const i=s>0?0:1, side=-F*s>0?'l':'r', foot='foot_'+side;
    const p=toM(onBoard?v(0,0.012,s*(s>0?0.2:0.235)).applyMatrix4(SK.bp.matrix):v(0,(o.bail?0:0.095)+o.lift+o.flipLift,s*(o.bail?0.12:0.215)));
    const q=boardQ.clone().multiply(rot(Y,s>0?-F*0.5:F*0.08));
    if(s>0) q.multiply(rot(Y,-F*0.8*W));                 // front foot points down the board while pushing
    else if(W>0.001){
      // back foot: plant ahead, sweep back along the ground, swing forward again
      const ph=o.phase%1, on=ph<o.stroke, u=on?ph/o.stroke:(ph-o.stroke)/(1-o.stroke), sw=u*u*(3-2*u);
      const z=on?0.26-0.68*u:-0.42+0.68*sw, y=on?0:0.17*Math.sin(Math.PI*u), toe=on?Math.max(0,u-0.55)*1.3:0.58*(1-sw);
      const g=toM(v(F*0.235,y+0.09*Math.sin(toe),z)), clear=0.14*4*W*(1-W);
      p.lerp(g,W); p.y+=clear; q.slerp(rot(Y,-F*1.45).multiply(rot(X,toe)),W);
    }
    const f=st.feet[i]||(st.feet[i]={p:p.clone(),q:q.clone()}); f.p.lerp(p,kf); f.q.slerp(q,kf);
    const a=R[foot].p, mid=0.075;                        // ankle → middle of the shoe
    ankles.push({side,D:f.q.clone(),p:f.p.clone().add(v(0,a.y-L.sole,-mid).applyQuaternion(f.q))});
  }

  /* pelvis */
  const hip=R.thigh_l.p, l1=R.calf_l.p.distanceTo(hip), l2=R.foot_l.p.distanceTo(R.calf_l.p), leg=l1+l2;
  const mix=(a,b)=>a+(b-a)*W;                             // weight moves over the front foot while pushing
  const ay=mix((ankles[0].p.y+ankles[1].p.y)/2,ankles[0].p.y), ax=mix((ankles[0].p.x+ankles[1].p.x)/2,-F*0.1);
  const reach=leg*clamp(0.985-0.6*o.crouch-(o.arm==='grab'?0.1:0),0.34,0.96);
  const lean=o.lean+st.extra, side=F*o.leanX;
  const pel=v(ax-side*0.25, ay+reach+(R.pelvis.p.y-hip.y), mix(-0.03-0.2*o.crouch,0.05)-0.06*st.extra);
  const tilt=F*o.tilt;
  const twist=ease('twist',-F*(o.bail?0:o.arm==='grab'?0.15:o.push?1.15:0.4),9);
  const spin=(k,t)=>rot(Z,side*k).multiply(rot(Y,twist*t)).multiply(rot(X,(lean+tilt)*k));
  const rootB=r.bones.root; Pm.root=v(0,0,0); Qm.root=R.root.q.clone();
  { const D=spin(0.5,mix(0.25,0.85)), q=D.clone().multiply(R.pelvis.q), b=r.bones.pelvis; b.quaternion.copy(Qm.root.clone().invert().multiply(q)); b.position.copy(pel).applyQuaternion(Qm.root.clone().invert()); Qm.pelvis=q; Pm.pelvis=pel; rootB.quaternion.copy(R.root.lq); }
  setBone('spine_01',spin(0.7,0.45)); setBone('spine_02',spin(0.88,0.7)); const chest=spin(1.05,1); setBone('spine_03',chest);

  /* legs */
  for(const A of ankles){
    const sx=A.side==='l'?1:-1, th='thigh_'+A.side, ca='calf_'+A.side, fo='foot_'+A.side;
    const h=R[th].lp.clone().applyQuaternion(Qm.pelvis).add(pel);
    const pole=v(sx*mix(0.3+0.35*o.crouch,0.08),0,1).normalize().applyQuaternion(rot(Y,twist*0.85*W));
    bend(th,ca,h,A.p,l1,l2,pole,v(0,0,1)); setBone(fo,A.D);
  }
  function bend(up,lo,from,to,a,b,pole,pole0){
    const d=to.clone().sub(from); const D=clamp(d.length(),Math.abs(a-b)+0.02,a+b-0.004); d.normalize();
    const pp=pole.clone().addScaledVector(d,-pole.dot(d)).normalize(), c=(a*a+D*D-b*b)/(2*a*D), e=Math.sqrt(Math.max(0,1-c*c));
    const u=d.clone().multiplyScalar(c).addScaledVector(pp,e), mid=from.clone().addScaledVector(u,a), w=from.clone().addScaledVector(d,D).sub(mid).normalize();
    const n0=R[lo].p.clone().sub(R[up].p), end=R[lo].child.clone().sub(R[lo].p);
    setBone(up,aim(n0,pole0,u,pp)); const Dl=aim(end,pole0,w,pp); setBone(lo,Dl); return Dl;
  }

  /* head: looks down the line, towards the nose of the board */
  const look=rot(Y,ease('look',-F*(o.bail?0.2:o.arm==='grab'?0.7:o.push?1.35:1.05),10)).multiply(rot(X,0.1+lean*0.18)).multiply(rot(Z,0));
  setBone('neck_01',chest.clone().slerp(look,0.45)); setBone('Head',look);

  /* arms */
  const g=o.grab, kh=first?1:1-Math.exp(-(g?22:11)*o.dt); let short=0;
  for(const s of [1,-1]){
    const i=s>0?0:1, sd=-F*s>0?'l':'r', sx=sd==='l'?1:-1, up='upperarm_'+sd, lo='lowerarm_'+sd, ha='hand_'+sd;
    setBone('clavicle_'+sd,chest);
    const sh=R[up].lp.clone().applyQuaternion(Qm['clavicle_'+sd]).add(Pm['clavicle_'+sd]);
    const a=R[lo].p.distanceTo(R[up].p), b=R[ha].p.distanceTo(R[lo].p), arm=a+b;
    const on=o.arm==='grab'&&g&&(g.arm==='both'||(g.arm==='f'&&s===1)||(g.arm==='b'&&s===-1));
    let rel;                                             // hand relative to shoulder
    if(on){
      const t=toM(v(F*g.pt[0],0.01,g.pt[2]).applyMatrix4(SK.bp.matrix)).sub(sh), d=t.length(); short=Math.max(short,d-0.07-arm*0.97);
      rel=t.multiplyScalar(Math.max(0.1,d-0.07)/d);
    } else {
      const p=o.arm==='air'?[0.80,-0.10+0.12*s,0.22]:o.arm==='grab'?[0.70,0.42,-0.12]:o.arm==='grind'?[0.88,-0.16-s*o.tilt*0.9,0.12]:o.arm==='bail'?[0.42,0.45,0.72]:o.arm==='manual'?[0.84,-0.2-0.1*s,0.1]:[0.42+0.24*o.crouch,-0.74+0.3*o.crouch,0.24+0.14*o.crouch];
      const swing=W*0.42*Math.cos(TAU*(o.phase||0))*s;     // arms swing against the legs
      rel=v(sx*p[0],p[1],p[2]-swing).multiplyScalar(arm*0.98).applyQuaternion(rot(Y,twist*0.8));
    }
    const h=st.hands[i]||(st.hands[i]=rel.clone()); if(first) h.copy(rel); else h.lerp(rel,kh);
    const pole=v(sx*0.25,-0.55,-0.8).applyQuaternion(rot(Y,twist)).normalize();
    const D=bend(up,lo,sh,sh.clone().add(h),a,b,pole,v(0,0,-1)); setBone(ha,D);
  }
  // bend further forward until the grabbing hand can reach the deck
  if(short>0.005) st.extra=Math.min(1.25,st.extra+Math.min(9*o.dt,short*30*o.dt)); else if(!(o.arm==='grab')) st.extra*=Math.exp(-9*o.dt);
};
})();
