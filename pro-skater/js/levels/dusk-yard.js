/* =========================================================================
   Dusk Yard — outdoor concrete park at golden hour. The practice level.
   ========================================================================= */
(function(){
'use strict';
if(typeof THREE==='undefined') return;

const B=34, QP=makeQP(5,4.6), DMAX=QP.DMAX, HTOP=QP.HTOP, DECK=3, OUT=B+DMAX+DECK;
const C=B+DMAX;
const SUN=new V3(-0.72,0.2,0.58).normalize();

function heightAt(x,z){
  const ax=Math.abs(x), az=Math.abs(z);
  if(ax>=OUT||az>=OUT) return 30;
  const q=Math.max(QP(ax-B),QP(az-B));
  if(q>0) return q;
  if(x>=-30&&x<=-12&&z>=14&&z<=30) return 2;                       // raised plaza
  if(x>=-30&&x<=-18&&z>=11&&z<14) return z>=13?1.5:(z>=12?1.0:0.5);   // stair set
  if(x>-12&&x<=-4&&z>=16&&z<=30) return 2*(-4-x)/8;                  // bank up to plaza
  const fd=Math.max(Math.abs(x)-3,Math.abs(z)-2);                    // funbox
  if(fd<2.5) return fd<=0?1:1-0.4*fd;
  if(x>=-15.5&&x<=-12.5&&z>=-20&&z<=-16){const t=(z+20)/4;return 1.3*t*t;} // kicker A
  if(z>=-7.5&&z<=-4.5&&x>=16&&x<=20){const t=(20-x)/4;return 1.3*t*t;}     // kicker B
  if(x>=2&&x<=14&&z>=-24&&z<=-23.4) return 0.5;                     // ledge
  return 0;
}

const RAILS=[
  {id:'hand', a:[-24,2.8,15], b:[-24,0.8,10], color:'#ffd23f', r:0.04},
  {id:'fun',  a:[-2.6,1.45,0], b:[2.6,1.45,0], color:'#3fd6c4', r:0.035},
  {id:'long', a:[22,0.6,-2], b:[22,0.6,18], color:'#ff5e8a', r:0.035},
  {id:'ledge',a:[2,0.5,-23.4], b:[14,0.5,-23.4], ledge:true},
  {id:'cop1', a:[C,HTOP,-C], b:[C,HTOP,C], coping:true, inward:[-1,0,0]},
  {id:'cop2', a:[-C,HTOP,C], b:[-C,HTOP,-C], coping:true, inward:[1,0,0]},
  {id:'cop3', a:[C,HTOP,C], b:[-C,HTOP,C], coping:true, inward:[0,0,-1]},
  {id:'cop4', a:[-C,HTOP,-C], b:[C,HTOP,-C], coping:true, inward:[0,0,1]},
];

/* ---------- textures unique to this level ---------- */
function makeMural(){
  const W=2048,Hh=280,c=document.createElement('canvas'); c.width=W; c.height=Hh; const x=c.getContext('2d'); const r=rng(42);
  x.fillStyle='#8c7f78'; x.fillRect(0,0,W,Hh);
  x.strokeStyle='rgba(40,28,30,.16)'; x.lineWidth=2;
  for(let y=0;y<Hh;y+=28){ x.beginPath(); x.moveTo(0,y); x.lineTo(W,y); x.stroke(); for(let px=(y/28%2)*32;px<W;px+=64){ x.beginPath(); x.moveTo(px,y); x.lineTo(px,y+28); x.stroke(); } }
  const pal=['#ff8a3d','#3fd6c4','#ff4d8d','#ffd23f','#7b5cff','#2a1d3e'];
  for(let i=0;i<9;i++){ const cx=r()*W,cy=r()*Hh,rad=50+r()*120; x.fillStyle=pal[i%pal.length]; x.globalAlpha=.9; x.beginPath(); x.arc(cx,cy,rad,0,TAU); x.fill(); x.globalAlpha=1; x.strokeStyle='#1d1430'; x.lineWidth=6; x.stroke(); }
  for(let i=0;i<5;i++){ const y0=20+r()*(Hh-60); x.fillStyle=pal[(i+2)%pal.length]; x.beginPath(); x.moveTo(r()*W*0.2+i*400,y0); let px=i*400; for(let k=0;k<10;k++){ px+=40; x.lineTo(px,y0+(k%2?36:0)); } x.lineTo(px,y0+60); for(let k=0;k<10;k++){ px-=40; x.lineTo(px,y0+60+(k%2?36:0)); } x.closePath(); x.fill(); }
  for(let i=0;i<18;i++){ x.fillStyle=pal[i%5]; const px=r()*W; x.fillRect(px,0,6+r()*6,40+r()*120); }
  x.font='150px Bungee, Impact, sans-serif'; x.textAlign='center'; x.textBaseline='middle';
  x.lineJoin='round'; x.lineWidth=22; x.strokeStyle='#1d1430'; x.strokeText('DUSK YARD',W*0.5+10,Hh*0.54+10);
  x.fillStyle='#1d1430'; x.fillText('DUSK YARD',W*0.5+10,Hh*0.54+10);
  x.lineWidth=14; x.strokeStyle='#1d1430'; x.strokeText('DUSK YARD',W*0.5,Hh*0.54);
  const gr=x.createLinearGradient(0,40,0,240); gr.addColorStop(0,'#ffe066'); gr.addColorStop(1,'#ff8a3d'); x.fillStyle=gr; x.fillText('DUSK YARD',W*0.5,Hh*0.54);
  return canvasTex(c,[4,1]);
}
function makeWindows(seed){
  const c=document.createElement('canvas'); c.width=128; c.height=128; const x=c.getContext('2d'); const r=rng(seed);
  x.fillStyle='#000'; x.fillRect(0,0,128,128);
  for(let i=0;i<4;i++) for(let j=0;j<6;j++){ const on=r()<0.32; x.fillStyle=on?(r()<0.5?'#ffcf7a':'#ffe3b0'):'#140f1c'; x.fillRect(8+i*30,6+j*20,18,12); }
  return canvasTex(c);
}
function funboxGeo(){
  const T=[[-3,1,-2],[3,1,-2],[3,1,2],[-3,1,2]], Bt=[[-5.5,0,-4.5],[5.5,0,-4.5],[5.5,0,4.5],[-5.5,0,4.5]];
  const pos=[];
  const tri=(a,b,c)=>{ const ux=b[0]-a[0],uz=b[2]-a[2],vx=c[0]-a[0],vz=c[2]-a[2]; if(uz*vx-ux*vz<0){const t=b;b=c;c=t;} pos.push(...a,...b,...c); };
  tri(T[0],T[1],T[2]); tri(T[0],T[2],T[3]);
  for(let i=0;i<4;i++){ const j=(i+1)%4; tri(Bt[i],Bt[j],T[j]); tri(Bt[i],T[j],T[i]); }
  const uv=[]; for(let i=0;i<pos.length;i+=3) uv.push(pos[i]/4,pos[i+2]/4);
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.computeVertexNormals(); return g;
}

function build(scene){
  const concrete=makeConcrete('#a39b92',true,1), smooth=makeConcrete('#b4ada3',false,2), dark=makeConcrete('#7a726c',true,3);
  const mGround=new THREE.MeshStandardMaterial({map:concrete,roughness:0.95,color:col('#ffffff')});
  const mRamp=new THREE.MeshStandardMaterial({map:smooth,roughness:0.72});
  const mDark=new THREE.MeshStandardMaterial({map:dark,roughness:0.9});
  const mFun=new THREE.MeshStandardMaterial({map:smooth,roughness:0.7,color:col('#8fd0d6')});
  const mBank=new THREE.MeshStandardMaterial({map:smooth,roughness:0.75,color:col('#f2b8a0')});
  const mWood=new THREE.MeshStandardMaterial({map:makeWood(),roughness:0.85});
  const mMetal=mat('#b9bcc4',{metalness:0.9,roughness:0.3});

  // sky
  const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
    uniforms:{uTop:{value:new V3(0.12,0.13,0.38)},uMid:{value:new V3(0.48,0.31,0.60)},uHor:{value:new V3(1.0,0.60,0.39)},uLow:{value:new V3(0.23,0.16,0.24)},uSun:{value:SUN.clone()},uSunCol:{value:new V3(1.0,0.82,0.6)}},
    vertexShader:'varying vec3 vDir; void main(){ vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader:`uniform vec3 uTop,uMid,uHor,uLow,uSun,uSunCol; varying vec3 vDir;
      void main(){ vec3 d=normalize(vDir); float h=d.y;
        vec3 c=mix(uHor,uMid,smoothstep(0.0,0.28,h)); c=mix(c,uTop,smoothstep(0.22,0.85,h));
        c=mix(c,uLow,1.0-smoothstep(-0.25,0.0,h));
        float band=sin(d.x*7.0+d.z*3.0+sin(d.z*11.0))*0.5+0.5;
        c=mix(c,c*vec3(1.12,0.86,0.95),smoothstep(0.04,0.14,h)*(1.0-smoothstep(0.14,0.32,h))*band*0.55);
        float s=max(dot(d,normalize(uSun)),0.0);
        c+=uSunCol*(pow(s,1200.0)*4.0+pow(s,14.0)*0.35+pow(s,3.0)*0.10);
        gl_FragColor=vec4(c,1.0); }`});
  const sky=new THREE.Mesh(new THREE.SphereGeometry(600,32,16),skyMat); scene.add(sky);

  // lights
  scene.add(new THREE.HemisphereLight(col('#9aa0e6'),col('#5e4438'),0.8));
  const sun=new THREE.DirectionalLight(col('#ffb070'),2.5);
  sun.position.copy(SUN).multiplyScalar(100); sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048); const sc=sun.shadow.camera; sc.left=-55; sc.right=55; sc.top=55; sc.bottom=-55; sc.near=10; sc.far=260;
  sun.shadow.bias=-0.0004; sun.shadow.normalBias=0.03; scene.add(sun); scene.add(sun.target);

  // outer ground
  const outer=new THREE.Mesh(new THREE.PlaneGeometry(1400,1400),mat('#2b2431',{roughness:1})); outer.rotation.x=-Math.PI/2; outer.position.y=-0.03; outer.receiveShadow=true; scene.add(outer);

  // park floor
  const fg=new THREE.PlaneGeometry(2*OUT,2*OUT); scaleUV(fg,2*OUT/4);
  const floor=mesh(fg,mGround,false); floor.rotation.x=-Math.PI/2; scene.add(floor);

  // perimeter quarter pipes
  const curve=[]; for(let i=0;i<=30;i++){ const d=DMAX*Math.sin(i/30*Math.PI/2); curve.push([d,QP(d)]); }
  const deckP=[[DMAX,HTOP],[DMAX+DECK,HTOP]], L=2*OUT;
  const sides=[{rot:0,pos:[B,0,-OUT]},{rot:Math.PI,pos:[-B,0,OUT]},{rot:-Math.PI/2,pos:[OUT,0,B]},{rot:Math.PI/2,pos:[-OUT,0,-B]}];
  for(const s of sides){
    const g=new THREE.Group(); g.rotation.y=s.rot; g.position.set(...s.pos);
    g.add(mesh(ribbon(curve,L),mRamp)); g.add(mesh(ribbon(deckP,L),mDark));
    const cp=mesh(new THREE.CylinderGeometry(0.065,0.065,L,12),mMetal); cp.rotation.x=Math.PI/2; cp.position.set(DMAX,HTOP,L/2); g.add(cp);
    scene.add(g);
  }

  // walls + murals
  const mural=makeMural(), mMural=new THREE.MeshStandardMaterial({map:mural,roughness:0.9});
  const wallH=HTOP+3.2, mWall=mat('#3a2f40',{roughness:0.95});
  const walls=[{x:OUT+0.3,z:0,w:0.6,d:2*OUT+1.2,ry:-Math.PI/2,px:OUT-0.02,pz:0},{x:-OUT-0.3,z:0,w:0.6,d:2*OUT+1.2,ry:Math.PI/2,px:-OUT+0.02,pz:0},{x:0,z:OUT+0.3,w:2*OUT+1.2,d:0.6,ry:Math.PI,px:0,pz:OUT-0.02},{x:0,z:-OUT-0.3,w:2*OUT+1.2,d:0.6,ry:0,px:0,pz:-OUT+0.02}];
  for(const w of walls){
    const b=mesh(new THREE.BoxGeometry(w.w,wallH,w.d),mWall); b.position.set(w.x,wallH/2,w.z); scene.add(b);
    const m=new THREE.Mesh(new THREE.PlaneGeometry(2*OUT,2.9),mMural); m.position.set(w.px,HTOP+1.5,w.pz); m.rotation.y=w.ry; m.receiveShadow=true; scene.add(m);
    const cap=mesh(new THREE.BoxGeometry(w.w+0.2,0.18,w.d+0.2),mat('#1f1828')); cap.position.set(w.x,wallH+0.09,w.z); scene.add(cap);
  }

  // plaza, stairs, bank
  const pg=boxUV(new THREE.BoxGeometry(18,2,16),18,2,16);
  const plaza=mesh(pg,[mDark,mDark,mGround,mDark,mDark,mDark]); plaza.position.set(-21,1,22); scene.add(plaza);
  const edge=mesh(new THREE.BoxGeometry(18,0.06,0.08),mMetal); edge.position.set(-21,2,14.02); scene.add(edge);
  [[1.5,13.5],[1.0,12.5],[0.5,11.5]].forEach(([h,z])=>{ const g=boxUV(new THREE.BoxGeometry(12,h,1),12,h,1); const st=mesh(g,mRamp); st.position.set(-24,h/2,z); scene.add(st); const n=mesh(new THREE.BoxGeometry(12,0.04,0.06),mMetal); n.position.set(-24,h,z-0.48); scene.add(n); });
  const bankShape=new THREE.Shape(); bankShape.moveTo(-12,0); bankShape.lineTo(-4,0); bankShape.lineTo(-12,2); bankShape.closePath();
  const bg=scaleUV(new THREE.ExtrudeGeometry(bankShape,{depth:14,bevelEnabled:false}),0.25); const bank=mesh(bg,mBank); bank.position.z=16; scene.add(bank);

  // funbox
  scene.add(mesh(funboxGeo(),mFun));

  // kickers
  const kg=kickerGeo(1.3,3);
  const kA=mesh(kg,mWood); kA.rotation.y=-Math.PI/2; kA.position.set(-12.5,0,-20); scene.add(kA);
  const kB=mesh(kg,mWood); kB.rotation.y=Math.PI; kB.position.set(20,0,-4.5); scene.add(kB);
  const lipA=mesh(new THREE.BoxGeometry(3,0.03,0.18),mMetal); lipA.position.set(-14,1.3,-16.09); scene.add(lipA);
  const lipB=mesh(new THREE.BoxGeometry(0.18,0.03,3),mMetal); lipB.position.set(16.09,1.3,-6); scene.add(lipB);

  // ledge
  const lg=boxUV(new THREE.BoxGeometry(12,0.5,0.6),12,0.5,0.6); const ledge=mesh(lg,mDark); ledge.position.set(8,0.25,-23.7); scene.add(ledge);
  const lm=mesh(new THREE.BoxGeometry(12,0.05,0.06),mMetal); lm.position.set(8,0.5,-23.43); scene.add(lm);

  // rails
  for(const r of RAILS){ if(r.coping||r.ledge) continue; addRailMesh(scene,r,mat(r.color,{metalness:0.6,roughness:0.35}),r.id==='long'?5:(r.id==='hand'?3:2)); }

  // lamp posts
  const mPole=mat('#2a2233',{metalness:0.6,roughness:0.5}), mLamp=new THREE.MeshStandardMaterial({color:col('#fff1d0'),emissive:col('#ffcf8a'),emissiveIntensity:2.2});
  for(const [sx,sz] of [[1,1],[1,-1],[-1,1],[-1,-1]]){
    const x=sx*(OUT-1.2), z=sz*(OUT-1.2);
    scene.add(cyl([x,HTOP,z],[x,HTOP+7,z],0.1,mPole,10));
    const arm=cyl([x,HTOP+7,z],[x-sx*1.6,HTOP+7.2,z-sz*1.6],0.06,mPole,8); scene.add(arm);
    const lamp=new THREE.Mesh(new THREE.BoxGeometry(0.7,0.18,0.4),mLamp); lamp.position.set(x-sx*1.7,HTOP+7.1,z-sz*1.7); lamp.rotation.y=Math.atan2(sx,sz); scene.add(lamp);
    const pl=new THREE.PointLight(col('#ffc27a'),1.3,38,2); pl.position.set(x-sx*1.8,HTOP+6.6,z-sz*1.8); scene.add(pl);
  }

  // city skyline
  const r=rng(99), roof=mat('#18121f',{roughness:1});
  for(let i=0;i<54;i++){
    const a=r()*TAU, dist=62+r()*130, w=8+r()*16, d=8+r()*16, h=10+r()*44*(dist>110?1.4:1);
    const x=Math.cos(a)*dist, z=Math.sin(a)*dist; if(Math.abs(x)<OUT+10&&Math.abs(z)<OUT+10) continue;
    const g=boxUV(new THREE.BoxGeometry(w,h,d),w,h,d,1/10);
    const wm=new THREE.MeshStandardMaterial({color:col(r()<0.5?'#2a2236':'#33283d'),roughness:0.95,emissive:col('#ffffff'),emissiveMap:makeWindows(i+5),emissiveIntensity:0.85});
    const b=new THREE.Mesh(g,[wm,wm,roof,roof,wm,wm]); b.position.set(x,h/2,z); b.rotation.y=r()*0.5; scene.add(b);
  }
  return {sky};
}

registerLevel({
  id:'dusk', name:'Dusk Yard', tag:'Practice', eyebrow:'Practice level · golden hour',
  lede:'Two minutes in a concrete park. Chain flips, grabs and grinds into one combo, land it clean, and find the floating S‑K‑A‑T‑E letters.',
  bestKey:'duskyard.best',
  H:heightAt, rails:RAILS,
  letters:[
    {ch:'S', p:[0,3.2,0]},
    {ch:'K', p:[-14,3.0,-12]},
    {ch:'A', p:[38.0,5.4,6]},
    {ch:'T', p:[-24,3.4,12.5]},
    {ch:'E', p:[-8,3.3,23]},
  ],
  goals:{hs:15000, pro:40000, combo:5000, rail:{label:'Grind the stair handrail', ids:['hand']}},
  spawn:[0,-14], spawnYaw:0, bounds:{x:OUT, z:OUT},
  env:{fog:['#d98770',90,340], background:null, exposure:1.08},
  build,
});
})();
