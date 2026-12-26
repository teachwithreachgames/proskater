/* =========================================================================
   character.js — loads the Quaternius bodies, hair and beard, builds clothes
   that fit whichever body is chosen, and applies a "look" (the saved skater).

   Adding clothes later: add an entry to GARMENTS. Each garment is cut from the
   body's own surface, smoothed and pushed outwards, so it fits both bodies and
   bends with the skeleton automatically.
   ========================================================================= */
'use strict';
const MODEL_DATA={};          // filled by js/models/*.js
const CHAR={};
(function(){

/* ---------------- options shown in the creator ---------------- */
const SKIN=[['Porcelain','#f3cdb4'],['Fair','#e8b796'],['Beige','#d9a07a'],['Tan','#c48659'],['Bronze','#a86b42'],['Brown','#85512f'],['Deep','#643a22'],['Ebony','#452819']];
const HAIR_COL=[['Black','#1d1917'],['Dark brown','#3f2a1e'],['Brown','#6b452b'],['Auburn','#8a3f22'],['Ginger','#c0632a'],['Blonde','#d9b06a'],['Platinum','#efe3c4'],['Grey','#9a9a9c'],['Red','#c0242c'],['Pink','#ef6fa8'],['Teal','#25a99a'],['Blue','#2f5fd0']];
const CLOTH=[['White','#eeeae2'],['Grey','#8b8e94'],['Black','#26262b'],['Red','#b32a2c'],['Orange','#e07a2c'],['Yellow','#e8b830'],['Green','#3c7a4b'],['Teal','#2a9c93'],['Blue','#2f5fae'],['Purple','#6d4aa8'],['Pink','#e0709b'],['Brown','#6e4a30']];
const PANTS=[['Denim','#3f5a80'],['Dark denim','#27354d'],['Light denim','#7f9bbb'],['Black','#26262b'],['Grey','#6f7278'],['Khaki','#ab9068'],['Olive','#5b6040'],['White','#ddd8cc']];
// "from" is the body each hairstyle was modelled on; it is refitted for the other one.
const HAIR=[
  {id:'none',name:'Shaved'},
  {id:'buzz',name:'Buzz cut',file:{m:'hair_buzzed',f:'hair_buzzedfemale'}},
  {id:'parted',name:'Side part',file:{m:'hair_simpleparted',f:'hair_simpleparted'},from:'m'},
  {id:'long',name:'Long',file:{m:'hair_long',f:'hair_long'},from:'f'},
  {id:'buns',name:'Space buns',file:{m:'hair_buns',f:'hair_buns'},from:'f'},
];
const DEFAULTS={
  m:{name:'',gender:'m',skin:SKIN[2][1],hair:'parted',hairColor:HAIR_COL[1][1],beard:false,top:CLOTH[3][1],pants:PANTS[0][1],shoes:CLOTH[2][1],stance:'regular'},
  f:{name:'',gender:'f',skin:SKIN[2][1],hair:'long',hairColor:HAIR_COL[1][1],beard:false,top:CLOTH[7][1],pants:PANTS[1][1],shoes:CLOTH[0][1],stance:'regular'},
};
Object.assign(CHAR,{SKIN,HAIR_COL,CLOTH,PANTS,HAIR,DEFAULTS});

/* ---------------- saved skater ---------------- */
const KEY='proskater.skater', HEX=/^#[0-9a-f]{6}$/i;
CHAR.clean=function(o){
  o=o||{}; const d=Object.assign({},DEFAULTS[o.gender==='f'?'f':'m']);
  for(const k of ['skin','hairColor','top','pants','shoes']) if(HEX.test(o[k])) d[k]=o[k];
  if(HAIR.some(h=>h.id===o.hair)) d.hair=o.hair;
  d.beard=!!o.beard&&d.gender==='m'; d.stance=o.stance==='goofy'?'goofy':'regular'; d.name=String(o.name||'').slice(0,16);
  return d;
};
CHAR.loadSaved=function(){ try{ const s=localStorage.getItem(KEY); return s?CHAR.clean(JSON.parse(s)):null; }catch(e){ return null; } };
CHAR.save=function(l){ try{ localStorage.setItem(KEY,JSON.stringify(l)); }catch(e){} };

/* ---------------- model loading ---------------- */
const gltfs={}, bytes={};
function parse(u){ return new Promise((ok,no)=>{ // plain <img> decoding works in every browser, including from a local folder
  const cib=window.createImageBitmap; window.createImageBitmap=undefined;
  try{ new THREE.GLTFLoader().parse(u.buffer,'',ok,no); } finally{ window.createImageBitmap=cib; } }); }
CHAR.loadModel=id=>loadModel(id);
// a second, separate copy of a model (for other characters)
async function loadCopy(id){ await loadModel(id); return parse(bytes[id]); }
function loadModel(id){
  return gltfs[id]||(gltfs[id]=new Promise((ok,no)=>{
    const s=document.createElement('script'); s.src='js/models/'+id+'.js';
    s.onerror=()=>{ delete gltfs[id]; s.remove(); no(new Error('Missing js/models/'+id+'.js')); };
    s.onload=()=>{
      const bin=atob(MODEL_DATA[id]), u=new Uint8Array(bin.length); for(let i=0;i<u.length;i++) u[i]=bin.charCodeAt(i);
      delete MODEL_DATA[id]; bytes[id]=u; parse(u).then(ok,no);
    };
    document.head.appendChild(s);
  }));
}

/* ---------------- body surface → welded mesh ---------------- */
function weld(geo){
  const p=geo.attributes.position, ji=geo.attributes.skinIndex, jw=geo.attributes.skinWeight, map=new Map(), id=new Int32Array(p.count), V=[], W=[];
  for(let i=0;i<p.count;i++){
    const k=Math.round(p.getX(i)*2e4)+'_'+Math.round(p.getY(i)*2e4)+'_'+Math.round(p.getZ(i)*2e4);
    let v=map.get(k);
    if(v===undefined){ v=V.length; map.set(k,v); V.push([p.getX(i),p.getY(i),p.getZ(i)]); W.push([[ji.getX(i),jw.getX(i)],[ji.getY(i),jw.getY(i)],[ji.getZ(i),jw.getZ(i)],[ji.getW(i),jw.getW(i)]].filter(a=>a[1]>0)); }
    id[i]=v;
  }
  const T=[], ix=geo.index; for(let i=0;i<ix.count;i+=3){ const a=id[ix.getX(i)],b=id[ix.getX(i+1)],c=id[ix.getX(i+2)]; if(a!==b&&b!==c&&a!==c) T.push([a,b,c]); }
  const nb=V.map(()=>new Set()); for(const [a,b,c] of T){ nb[a].add(b).add(c); nb[b].add(a).add(c); nb[c].add(a).add(b); }
  return {V,W,T,nb:nb.map(s=>[...s]),id};
}
function normalsOf(P,T){
  const N=P.map(()=>[0,0,0]);
  for(const [a,b,c] of T){ const A=P[a],B=P[b],C=P[c],ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=C[0]-A[0],vy=C[1]-A[1],vz=C[2]-A[2],n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx]; for(const k of [a,b,c]) for(let j=0;j<3;j++) N[k][j]+=n[j]; }
  for(const n of N){ const l=Math.hypot(...n)||1; n[0]/=l;n[1]/=l;n[2]/=l; } return N;
}

/* ---------------- garments ----------------
   field(p,L)  > 0 where the cloth covers the body (0 is the hem)
   puff(p,L)   how far the cloth sits off the body, in metres
   gap(p,L)    smallest distance allowed from the skin (optional)
   smooth      how much muscle detail is ironed out
   shade(p,L,f) brightness, used for seams and wear                        */
const ss=(a,b,x)=>{ x=clamp((x-a)/(b-a),0,1); return x*x*(3-2*x); };
const GARMENTS={
  tee:{
    smooth:14, gap:(p,L)=>p[1]>L.neckY-0.1&&Math.abs(p[0])<L.shoulderX?0.008:-1,
    field:(p,L)=>{ const ax=Math.abs(p[0]); return Math.min(p[1]-L.hem, L.sleeve-ax, L.neckY+0.035-p[1]+ax*0.12, Math.hypot(p[0]*0.95,p[1]-L.neckY-0.03,(p[2]-L.neckZ)*0.9)-L.collar); },
    puff:(p,L)=>{ const ax=Math.abs(p[0]), arm=ss(L.shoulderX-0.02,L.shoulderX+0.08,ax), low=1-ss(L.hem,L.chestY,p[1]); return 0.016+0.02*arm+0.024*low+0.003*low*Math.sin(p[0]*42+p[2]*25); },
    shade:(p,L,f)=>f<0.016?0.8:1,
  },
  pants:{
    smooth:10,
    field:(p,L)=>Math.min(L.waist-p[1], p[1]-L.cuff, L.shoulderX+0.12-Math.abs(p[0]), L.ankleZ+0.085+Math.max(0,p[1]-0.1)*5-p[2]),
    puff:(p,L)=>{ const leg=1-ss(L.crotch-0.12,L.crotch+0.08,p[1]), shin=1-ss(L.cuff,L.kneeY,p[1]), stack=1-ss(L.cuff,L.cuff+0.2,p[1]); return 0.012+0.016*leg+0.022*shin+0.005*stack*Math.sin(p[1]*95+p[2]*18); },
    shade:(p,L,f)=>{ const y=p[1]; let s=1; if(y<L.cuff+0.02) s=0.78; s+=0.16*ss(L.kneeY-0.2,L.kneeY+0.02,y)*(1-ss(L.kneeY+0.05,L.crotch,y))*ss(-0.02,0.06,p[2]); return s; },
  },
};
function sew(w,g,L){
  // a shirt hangs from the hips rather than wrapping each thigh
  if(g.hang!==undefined) w=Object.assign({},w,{W:w.W.map(W=>{ const m=new Map(); for(const [j,x] of W){ const to=g.hang.from.includes(j)?g.hang.to:j, k=to===j?0:0.65; m.set(j,(m.get(j)||0)+x*(1-k)); if(k) m.set(to,(m.get(to)||0)+x*k); } return [...m]; })});
  let P=w.V.map(v=>v.slice());
  const near=w.V.map(v=>g.field(v,L)>-0.09);
  for(let it=0;it<g.smooth;it++){ const Q=P.map(v=>v.slice()); for(let i=0;i<P.length;i++){ if(!near[i]) continue; const n=w.nb[i]; let x=0,y=0,z=0; for(const k of n){ x+=P[k][0]; y+=P[k][1]; z+=P[k][2]; } const m=0.55/n.length; Q[i][0]+=x*m-P[i][0]*0.55; Q[i][1]+=y*m-P[i][1]*0.55; Q[i][2]+=z*m-P[i][2]*0.55; } P=Q; }
  const N=normalsOf(P,w.T);
  const N0=normalsOf(w.V,w.T);
  const O=P.map((v,i)=>{ if(!near[i]) return v; const d=g.puff(w.V[i],L), o=[v[0]+N[i][0]*d,v[1]+N[i][1]*d,v[2]+N[i][2]*d], b=w.V[i], n=N0[i];
    const gap=(g.gap?g.gap(b,L):-1)-((o[0]-b[0])*n[0]+(o[1]-b[1])*n[1]+(o[2]-b[2])*n[2]); if(gap>0) for(let j=0;j<3;j++) o[j]+=n[j]*gap; return o; });  // never sink into the body
  const F=O.map((v,i)=>near[i]?g.field(v,L):-1);
  // cut a clean hem where the field crosses zero
  const pos=[],col3=[],si=[],sw=[],idx=[],vid=new Map();
  const push=(p,rest,f,W)=>{ pos.push(...p); const s=g.shade(rest,L,f); col3.push(s,s,s); const t=W.slice().sort((a,b)=>b[1]-a[1]).slice(0,4); let sum=0; for(const a of t) sum+=a[1]; for(let k=0;k<4;k++){ si.push(t[k]?t[k][0]:0); sw.push(t[k]?t[k][1]/sum:0); } return pos.length/3-1; };
  const vert=i=>{ let v=vid.get(i); if(v===undefined){ v=push(O[i],w.V[i],F[i],w.W[i]); vid.set(i,v); } return v; };
  const edge=(a,b)=>{ const k=a<b?a+'_'+b:b+'_'+a; let v=vid.get(k); if(v===undefined){ const t=F[a]/(F[a]-F[b]), mix=(A,B)=>A.map((x,i)=>x+(B[i]-x)*t), m=new Map(); for(const [j,x] of w.W[a]) m.set(j,(m.get(j)||0)+x*(1-t)); for(const [j,x] of w.W[b]) m.set(j,(m.get(j)||0)+x*t); v=push(mix(O[a],O[b]),mix(w.V[a],w.V[b]),0,[...m]); vid.set(k,v); } return v; };
  for(const t of w.T){
    const poly=[]; for(let k=0;k<3;k++){ const a=t[k], b=t[(k+1)%3]; if(F[a]>0) poly.push(vert(a)); if((F[a]>0)!==(F[b]>0)) poly.push(edge(a,b)); }
    for(let k=2;k<poly.length;k++) idx.push(poly[0],poly[k-1],poly[k]);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); geo.setAttribute('color',new THREE.Float32BufferAttribute(col3,3));
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4)); geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));
  geo.setIndex(idx); geo.computeVertexNormals(); return geo;
}

/* Skate shoe, lofted along the foot measured from the body. */
function makeShoe(w,side,L,mats){
  const pts=w.V.filter(v=>v[0]*side>0&&v[1]<0.075&&v[1]>-0.05);
  let z0=9,z1=-9; for(const p of pts){ z0=Math.min(z0,p[2]); z1=Math.max(z1,p[2]); }
  const cx=(a,b)=>{ let lo=9,hi=-9; for(const p of pts) if(p[2]>=a&&p[2]<=b){ lo=Math.min(lo,p[0]); hi=Math.max(hi,p[0]); } return [(lo+hi)/2,(hi-lo)/2]; };
  const len=z1-z0, heel=cx(z0,z0+len*0.25), toe=cx(z0+len*0.6,z0+len*0.85);
  const Z0=z0-0.012, Z1=z1+0.016, D=Z1-Z0, g=new THREE.Group(), soleY=L.sole;
  const mid=t=>heel[0]+(toe[0]-heel[0])*clamp((t-0.12)/0.6,0,1.15);
  const wid=t=>{ const base=heel[1]*1.02+(toe[1]*1.02-heel[1]*1.02)*ss(0.15,0.68,t), a=t<0.14?Math.sqrt(1-Math.pow(1-t/0.14,2)):1, b=t>0.74?Math.sqrt(Math.max(0,1-Math.pow((t-0.74)/0.26,2))):1; return (base+0.006)*a*b; };
  const top=t=>0.062+0.062*(1-ss(0.3,0.66,t))-0.02*ss(0.8,1,t);
  function loft(sec,M,n){ const pos=[],ix=[],S=26; for(let i=0;i<=S;i++){ const t=(1-Math.cos(i/S*Math.PI))/2; for(const q of sec(t)) pos.push(q[0],q[1],Z0+D*t); }
    for(let i=0;i<S;i++) for(let k=0;k<n-1;k++){ const a=i*n+k,b=a+1,c=a+n,d=c+1; ix.push(a,b,c,b,d,c); }
    const ge=new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); ge.setIndex(ix); ge.computeVertexNormals(); g.add(mesh(ge,M)); }
  loft(t=>{ const m=mid(t),W=wid(t),h=top(t)*Math.min(1,0.45+W/0.05*0.55),o=[]; for(let k=0;k<=16;k++){ const a=Math.PI*k/16, c=Math.cos(a), s=Math.sin(a); o.push([m+Math.sign(c)*Math.pow(Math.abs(c),0.62)*W, soleY+0.016+Math.pow(s,0.72)*h]); } return o; },mats.upper,17);
  loft(t=>{ const m=mid(t),W=wid(t)+0.004*Math.min(1,wid(t)*40),y=soleY; return [[m+W*0.96,y],[m+W,y+0.006],[m+W,y+0.026],[m+W*0.93,y+0.029],[m-W*0.93,y+0.029],[m-W,y+0.026],[m-W,y+0.006],[m-W*0.96,y],[m+W*0.96,y]]; },mats.sole,9);
  for(let i=0;i<4;i++){ const t=0.44+i*0.055, l=mesh(new THREE.BoxGeometry(0.044,0.006,0.007),mats.lace,false); l.position.set(mid(t),soleY+0.0175+top(t),Z0+D*t); l.rotation.x=0.42; g.add(l); }
  return g;
}

/* ---------------- hat and moustache (male head), made to fit ----------------
   Used by people in the game: look.hat='beanie' with look.hatColor, look.moustache=true, and look.friendly=true for a softer brow. */
function makeBeanie(color){
  const M=mat(color,{roughness:1,side:THREE.DoubleSide}), g=new THREE.Group(), S=192, cz=-0.006, TOP=1.852;
  const rim=a=>1.716+0.021*Math.sin(a);                                   // lower at the back; a = 90° is the forehead
  const shell=(rows,at)=>{ const pos=[],ix=[]; for(let j=0;j<=rows;j++) for(let i=0;i<=S;i++) pos.push(...at(j/rows,i/S*TAU,Math.cos(i/S*TAU*48))); for(let j=0;j<rows;j++) for(let i=0;i<S;i++){ const a=j*(S+1)+i,b=a+1,c=a+S+1,d=c+1; ix.push(a,c,b,b,c,d); } const ge=new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); ge.setIndex(ix); ge.computeVertexNormals(); g.add(mesh(ge,M)); };
  shell(22,(t,a,rib)=>{ const y0=rim(a), k=Math.pow(Math.max(0,1-Math.pow(t,2.7)),1/2.1), r=k*(1+0.011*rib); return [Math.cos(a)*0.0925*r,y0+(TOP-y0)*t,cz+Math.sin(a)*0.111*r-0.012*t*t]; });
  shell(10,(t,a,rib)=>{ const f=0.0075*Math.pow(Math.sin(Math.PI*clamp(t,0.02,0.98)),0.45)+0.0014*rib; return [Math.cos(a)*(0.0925+f),rim(a)-0.003+0.043*t,cz+Math.sin(a)*(0.111+f)]; });   // the folded cuff
  return g;
}
function makeMoustache(w,M){
  const face=w.V.filter(v=>v[2]>0.03&&v[1]>1.58&&v[1]<1.67&&Math.abs(v[0])<0.07);
  const zAt=(x,y)=>{ let s=0,z=0; for(const v of face){ const q=1/((v[0]-x)**2+(v[1]-y)**2+1e-6)**2; s+=q; z+=v[2]*q; } return z/s; };
  const N=72,R=14,pos=[],ix=[],W=0.041;
  for(let i=0;i<=N;i++){ const u=i/N*2-1, k=Math.abs(u), x=u*W, y=1.6285+0.001*Math.sin(k*Math.PI)-0.017*Math.pow(k,2.6), h=0.0088*Math.pow(1-Math.pow(k,3),0.8)*(0.72+0.28*Math.min(1,k*5)), z=zAt(x,y)-0.001;
    for(let j=0;j<=R;j++){ const a=j/R*TAU, hair=1+0.07*Math.sin(i*2.1+Math.sin(a)*1.5); pos.push(x+Math.sin(a)*u*0.003,y+Math.sin(a)*h*hair,z+Math.cos(a)*h*0.85*hair); } }
  for(let i=0;i<N;i++) for(let j=0;j<R;j++){ const a=i*(R+1)+j,b=a+1,c=a+R+1,d=c+1; ix.push(a,c,b,b,c,d); }
  const ge=new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); ge.setIndex(ix); ge.computeVertexNormals(); const g=new THREE.Group(); g.add(mesh(ge,M)); return g;
}

/* ---------------- one rig per body ---------------- */
const rigs={};
CHAR.rig=function(gender){ return rigs[gender]||(rigs[gender]=buildRig(gender).catch(e=>{ delete rigs[gender]; throw e; })); };
// somebody other than the player: always a new body
CHAR.extra=gender=>buildRig(gender,true);
async function buildRig(gender,copy){
  const [bodyG,animG]=await Promise.all([(copy?loadCopy:loadModel)(gender==='f'?'player_f':'player'),loadModel(gender==='f'?'anims_f':'anims')]);
  const group=new THREE.Group(); group.add(bodyG.scene);
  const skinned=[]; bodyG.scene.traverse(o=>{ if(o.isSkinnedMesh){ skinned.push(o); o.frustumCulled=false; o.castShadow=o.receiveShadow=true; } });
  const find=re=>skinned.find(m=>re.test(m.material.name)), body=find(/Superhero/i), brows=find(/Hair/i), eyes=find(/Eyes/i);
  const skel=body.skeleton; skel.pose(); group.updateMatrixWorld(true);
  const bones={}; skel.bones.forEach(b=>{ bones[b.name]=b; });
  const rest={}; skel.bones.forEach((b,i)=>{ const m=skel.boneInverses[i].clone().invert(), p=new V3(), q=new THREE.Quaternion(); m.decompose(p,q,new V3()); rest[b.name]={p,q,m,lp:b.position.clone(),lq:b.quaternion.clone()}; });
  for(const m of skinned){ m.material=m.material.clone(); m.material.side=THREE.FrontSide; m.material.roughness=m===eyes?0.25:0.72; m.material.roughnessMap=null; m.material.metalnessMap=null; }

  for(const s of ['l','r']){ rest['calf_'+s].child=rest['foot_'+s].p; rest['lowerarm_'+s].child=rest['hand_'+s].p; }

  // landmarks used by the garments
  const y=n=>rest[n].p.y, w=weld(body.geometry);
  let sole=9; for(const v of w.V) sole=Math.min(sole,v[1]);
  const L={sole, neckY:y('neck_01'), neckZ:rest.neck_01.p.z+0.012, shoulderX:Math.abs(rest.upperarm_l.p.x), chestY:y('spine_03'), hipY:y('thigh_l'), kneeY:y('calf_l'), ankleZ:rest.foot_l.p.z, collar:gender==='f'?0.083:0.094};
  const elbowX=Math.abs(rest.lowerarm_l.p.x);
  L.sleeve=L.shoulderX+(elbowX-L.shoulderX)*0.82; L.hem=L.hipY+0.012; L.waist=L.hipY+0.12; L.crotch=L.hipY-0.09; L.cuff=0.045;
  const cloth=()=>new THREE.MeshStandardMaterial({vertexColors:true,skinning:true,roughness:0.92,side:THREE.DoubleSide});
  const garments={}, jointOf=n=>skel.bones.findIndex(b=>b.name===n);
  for(const id in GARMENTS){ const m=new THREE.SkinnedMesh(sew(w,id==='tee'?Object.assign({hang:{from:['thigh_l','thigh_r'].map(jointOf),to:jointOf('pelvis')}},GARMENTS[id]):GARMENTS[id],L),cloth()); m.bind(skel,body.bindMatrix); m.frustumCulled=false; m.castShadow=m.receiveShadow=true; body.parent.add(m); garments[id]=m; }

  // drop the skin hidden under clothes and shoes so it can never poke through
  const hidden=w.V.map(v=>GARMENTS.tee.field(v,L)>0.008||GARMENTS.pants.field(v,L)>0.02||v[1]<L.cuff+0.04);
  const ix=body.geometry.index, keep=[]; for(let i=0;i<ix.count;i+=3){ const a=ix.getX(i),b=ix.getX(i+1),c=ix.getX(i+2); if(!(hidden[w.id[a]]&&hidden[w.id[b]]&&hidden[w.id[c]])) keep.push(a,b,c); }
  body.geometry.setIndex(keep);

  // rigid pieces (hair, beard, shoes) hang off a bone
  const pin=(obj,bone)=>{ const h=new THREE.Group(); h.matrixAutoUpdate=false; h.matrix.copy(rest[bone].m).invert(); h.add(obj); bones[bone].add(h); return h; };
  const shoe={upper:mat('#26262b',{roughness:0.85,side:THREE.DoubleSide}),sole:mat('#ece6da',{roughness:0.7,side:THREE.DoubleSide}),lace:mat('#f4f0e8')};
  pin(makeShoe(w,1,L,shoe),'foot_l'); pin(makeShoe(w,-1,L,shoe),'foot_r');

  // relaxed fingers (the rest pose has flat hands)
  const zA=new V3(0,0,1);
  for(const s of ['l','r']) for(const f of ['index','middle','ring','pinky']) for(let k=1;k<=3;k++){
    const b=bones[`${f}_0${k}_${s}`]; if(!b) continue; const parentQ=rest[b.parent.name].q, d=new THREE.Quaternion().setFromAxisAngle(zA,(s==='l'?-1:1)*(k===1?0.28:0.42));
    b.quaternion.copy(parentQ.clone().invert().multiply(d).multiply(rest[b.name].q)); rest[b.name].lq=b.quaternion.clone();
  }

  const mixer=new THREE.AnimationMixer(bodyG.scene), clips={}; animG.animations.forEach(c=>{ clips[c.name]=c; });
  const rig={gender,group,bones,rest,skel,mixer,clips,L,hairHold:null,beardHold:null,hairId:null,beardOn:false};
  const base=new THREE.Color('#b97f58').convertSRGBToLinear();
  const tintHair=m=>{ const c=col(rig.look.hairColor); m.color.setRGB(c.r*2.3,c.g*2.3,c.b*2.3); };
  async function addHair(file,from){
    const g=await loadModel(file), src=g.scene.clone(true), h=new THREE.Group();
    src.traverse(o=>{ if(o.isMesh){ o.material=o.material.clone(); o.material.roughness=0.75; o.castShadow=o.receiveShadow=true; } });
    if(from&&from!==gender){ const k=gender==='m'?1.035:0.975, dy=gender==='m'?0.046:-0.054, cy=from==='m'?1.72:1.67; h.scale.setScalar(k); h.position.set(0,cy+dy-cy*k,gender==='m'?-0.004:0.002); }
    h.add(src); return h;
  }
  rig.setLook=async function(look){
    rig.look=look;
    const c=col(look.skin); body.material.color.setRGB(c.r/base.r*0.86,c.g/base.g*0.86,c.b/base.b*0.86);
    garments.tee.material.color.copy(col(look.top)); garments.pants.material.color.copy(col(look.pants)); shoe.upper.color.copy(col(look.shoes));
    if(rig.hairId!==look.hair){
      const want=rig.hairId=look.hair, H=HAIR.find(h=>h.id===want), obj=H.file?await addHair(H.file[gender],H.from):null;
      if(rig.hairId===want){ if(rig.hairHold) rig.hairHold.parent.remove(rig.hairHold); rig.hairHold=obj?pin(obj,'Head'):null; }
    }
    const beard=look.beard&&gender==='m';
    if(rig.beardOn!==beard){
      rig.beardOn=beard; const obj=beard?await addHair('beard'):null;
      if(rig.beardOn===beard){ if(rig.beardHold) rig.beardHold.parent.remove(rig.beardHold); rig.beardHold=obj?pin(obj,'Head'):null; }
    }
    if(look.friendly&&!rig.friendly){ rig.friendly=true; const q=brows.geometry.attributes.position; for(let i=0;i<q.count;i++) q.setY(i,q.getY(i)+0.0042*(1-ss(0.008,0.045,Math.abs(q.getX(i))))+0.0015*ss(0.03,0.06,Math.abs(q.getX(i)))); q.needsUpdate=true; }   // lift the inner eyebrows
    if(look.hat==='beanie'&&!rig.hat) rig.hat=pin(makeBeanie(look.hatColor||'#17171a'),'Head');
    if(look.moustache&&!rig.moustache) rig.moustache=pin(makeMoustache(w,mat(look.hairColor,{roughness:0.9,side:THREE.DoubleSide})),'Head');
    tintHair(brows.material);
    for(const h of [rig.hairHold,rig.beardHold]) if(h) h.traverse(o=>{ if(o.isMesh) tintHair(o.material); });
  };
  rig.reset=()=>{ for(const n in bones){ bones[n].position.copy(rest[n].lp); bones[n].quaternion.copy(rest[n].lq); } };
  return rig;
}
})();
