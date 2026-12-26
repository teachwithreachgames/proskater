/* =========================================================================
   The skate shop — a small room, not a place to skate. js/shop.js opens it.
   The board on show turns at SPOT; the camera looks at it down the -z axis.
   ========================================================================= */
(function(){
'use strict';
if(typeof THREE==='undefined') return;
const NAME='CURB CREW', X=5, Z0=-2.3, Z1=5, TALL=3.6;
function cv(w,h,f){ const c=document.createElement('canvas'); c.width=w; c.height=h; f(c.getContext('2d')); return c; }

const CLERK={};
function build(g){
  const box=(x0,x1,y0,y1,z0,z1,m)=>{ const o=mesh(new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0),m); o.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2); g.add(o); return o; };
  const floorT=canvasTex(cv(256,256,x=>{ const r=rng(3); for(let i=0;i<2;i++) for(let j=0;j<2;j++){ x.fillStyle=(i+j)%2?'#d8d0c0':'#2b2830'; x.fillRect(i*128,j*128,128,128); } for(let i=0;i<2600;i++){ x.fillStyle=r()<0.5?'rgba(0,0,0,.10)':'rgba(255,255,255,.07)'; x.fillRect(r()*256,r()*256,2+r()*4,1); } }),[X*1.25,(Z1-Z0)*0.625]);
  // slat wall: grooves for hanging decks on
  const slat=canvasTex(cv(64,64,x=>{ x.fillStyle='#8b6a4a'; x.fillRect(0,0,64,64); const r=rng(9); for(let i=0;i<90;i++){ x.fillStyle=r()<0.5?'rgba(60,35,18,.10)':'rgba(255,220,170,.08)'; x.fillRect(0,r()*64,64,1); } x.fillStyle='#2a1c14'; x.fillRect(0,54,64,8); x.fillStyle='#b08a63'; x.fillRect(0,62,64,2); }),[4,TALL/0.18]);
  const floor=mesh(new THREE.PlaneGeometry(2*X,Z1-Z0),new THREE.MeshStandardMaterial({map:floorT,roughness:0.45}),false); floor.rotation.x=-Math.PI/2; floor.position.set(0,0,(Z0+Z1)/2); g.add(floor);
  const wallM=mat('#3b2f4a',{roughness:0.95}), dark=mat('#1d1826'), steel=mat('#b9bdc6',{metalness:0.6,roughness:0.4});
  box(-X,X,0,TALL,Z0-0.1,Z0,new THREE.MeshStandardMaterial({map:slat,roughness:0.75}));
  box(-X-0.1,-X,0,TALL,Z0,Z1,wallM); box(X,X+0.1,0,TALL,Z0,Z1,wallM); box(-X,X,TALL,TALL+0.1,Z0,Z1,dark); box(-X,X,0,0.16,Z0,Z0+0.03,dark);

  /* decks for sale on the wall */
  BOARD.DECKS.concat(BOARD.DECKS).forEach((d,i)=>{ const b=BOARD.make(true); b.set({deck:d.id}); const o=b.group; o.rotation.x=-Math.PI/2; o.position.set(-1.95+(i%8)*0.56+(i>3?0.0:0),1.72,Z0+0.2); g.add(o); for(const s of [-0.05,0.05]) box(o.position.x+s-0.006,o.position.x+s+0.006,1.225,1.24,Z0,Z0+0.2,steel); });
  /* a shelf of wheels in every colour, and shoe boxes underneath */
  box(-2.5,2.6,0.9,0.94,Z0,Z0+0.42,mat('#caa27a')); { const ge=new THREE.CylinderGeometry(0.045,0.045,0.05,20), hub=new THREE.CylinderGeometry(0.018,0.018,0.052,12); for(let i=0;i<20;i++){ const [,c]=BOARD.WHEELS[i%10], x=-2.3+i*0.245; for(const k of [0,1]){ const w=mesh(ge,mat(c,{roughness:0.4})); w.position.set(x,0.965+k*0.052,Z0+0.24); g.add(w); } const h=mesh(hub,steel); h.position.set(x,1.02,Z0+0.24); g.add(h); } }
  { const r=rng(12), cs=['#c8322e','#2d62b0','#e6ded0','#e0a82c','#2f8a4e','#26262b']; for(let i=0;i<13;i++) for(let k=0;k<(r()<0.35?2:4);k++){ const x=-2.4+i*0.38, j=(r()-0.5)*0.03, c=cs[r()*6|0]; box(x+j,x+0.33+j,0.16+k*0.15,0.27+k*0.15,Z0+0.08,Z0+0.38,mat(c)); box(x-0.005+j,x+0.335+j,0.265+k*0.15,0.3+k*0.15,Z0+0.075,Z0+0.385,mat(c==='#e6ded0'?'#c8322e':'#e6ded0')); } }

  /* the counter Donny stands behind; js/shop.js puts them both in place */
  const desk=new THREE.Group(); g.add(desk); CLERK.desk=desk; CLERK.group=g;
  { const add=(w,h,d,x,y,z,m)=>{ const o=mesh(new THREE.BoxGeometry(w,h,d),m); o.position.set(x,y,z); desk.add(o); return o; }, wood=mat('#6b4a34',{roughness:0.7});
    add(1.3,0.86,0.42,0.12,0.43,0,wood); add(1.38,0.05,0.5,0.12,0.885,0,mat('#d9b98a',{roughness:0.45})); add(1.3,0.08,0.43,0.12,0.04,0,dark);
    ['#ff4d8d','#ffd23f','#3fd6c4','#ff8a3d','#8a55d6'].forEach((c,i)=>{ const o=add(0.13+0.03*(i%2),0.09+0.02*(i%3),0.004,-0.38+i*0.24,0.45+0.13*Math.sin(i*2.4),0.212,mat(c)); o.rotation.z=(i%2?-1:1)*0.16; }); }   // stickers

  /* the sign */
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(3,0.6),new THREE.MeshBasicMaterial({transparent:true,fog:false,map:(()=>{ const t=new THREE.CanvasTexture(cv(1024,205,x=>{ x.font='104px Bungee, Impact, sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.lineJoin='round'; x.shadowColor='#ff4d8d'; x.shadowBlur=34; x.strokeStyle='#ff7fae'; x.lineWidth=9; x.strokeText(NAME,512,106); x.shadowBlur=0; x.strokeStyle='#fff0f5'; x.lineWidth=3; x.strokeText(NAME,512,106); })); t.encoding=THREE.sRGBEncoding; return t; })()})); sign.position.set(0.05,2.62,Z0+0.08); g.add(sign);

  /* light: warm room, a lamp on the board, pink from the sign */
  g.add(new THREE.HemisphereLight(col('#ffeeda'),col('#4a3a44'),0.75));
  const spot=new THREE.SpotLight(col('#fff3e0'),2.6,9,0.62,0.6,1); spot.position.set(1.1,3.3,2.6); spot.target.position.set(0,1.2,0); spot.castShadow=true; spot.shadow.mapSize.set(1024,1024); spot.shadow.bias=-0.0006; spot.shadow.radius=4; g.add(spot,spot.target);
  const wall=new THREE.PointLight(col('#ffd9a8'),0.9,6,1.6); wall.position.set(-1.6,2.9,-0.6); g.add(wall);
  const pink=new THREE.PointLight(col('#ff4d8d'),0.8,3.2,1.8); pink.position.set(0,2.6,Z0+0.5); g.add(pink);
  return {};
}

registerLevel({
  id:'shop', name:'Skate shop', hidden:true, tag:'', eyebrow:'', lede:'',
  H:(x,z)=>Math.abs(x)<X&&z>Z0&&z<Z1?0:30, rails:[], letters:[],
  goals:{hs:1e9,pro:1e9,combo:1e9,rail:{label:'',ids:[]}},
  spawn:[0,3], spawnYaw:Math.PI, bounds:{x:X,z:Z1}, ceiling:TALL, clerk:CLERK,
  env:{fog:['#1a1422',12,40], background:'#1a1422', exposure:1.05},
  build,
});
})();
