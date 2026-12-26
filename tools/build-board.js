// Puts the three skateboard models together into one light model, assets/board.glb:
//   node tools/build-board.js deck.glb truck.glb wheel.glb     then     node tools/pack-models.js
// The parts come out as seven pieces that js/skater.js colours: graphic, grip, edge, truck, wheel, steel, plastic.
// Length runs along z (nose at +z), y is up, and the wheels touch the ground at y = 0. Sizes are in metres.
const fs=require('fs'), path=require('path');
const SCALE=1.08, TRUCK_X=0.185;                 // overall size; distance from the middle of the deck to each truck
const [,,deckF,truckF,wheelF]=process.argv;
if(!wheelF){ console.error('Usage: node tools/build-board.js deck.glb truck.glb wheel.glb'); process.exit(1); }

function read(f){ const d=fs.readFileSync(f), n=d.readUInt32LE(12); return {j:JSON.parse(d.toString('utf8',20,20+n)), b:d.subarray(28+n)}; }
function acc({j,b},i){ const a=j.accessors[i], v=j.bufferViews[a.bufferView], k={SCALAR:1,VEC2:2,VEC3:3}[a.type], o=(v.byteOffset||0)+(a.byteOffset||0), [sz,get]={5126:[4,'readFloatLE'],5125:[4,'readUInt32LE'],5123:[2,'readUInt16LE']}[a.componentType], st=v.byteStride||sz*k, out=[];
  for(let q=0;q<a.count;q++){ const r=[]; for(let c=0;c<k;c++) r.push(b[get](o+q*st+c*sz)); out.push(r); } return out; }
const I4=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];       // column-major, like glTF
const mul=(a,b)=>{ const o=[]; for(let c=0;c<4;c++) for(let r=0;r<4;r++){ let s=0; for(let k=0;k<4;k++) s+=a[k*4+r]*b[c*4+k]; o[c*4+r]=s; } return o; };
const pt=(m,p,w)=>[0,1,2].map(r=>m[r]*p[0]+m[4+r]*p[1]+m[8+r]*p[2]+w*m[12+r]);
// corners of every triangle, grouped by material name; the display angle on each file's top node is dropped
function tris(file){
  const g=read(file), out=[], cache={}, A=i=>cache[i]||(cache[i]=acc(g,i));
  const walk=(i,M,top)=>{ const n=g.j.nodes[i]; if(!top&&n.matrix) M=mul(M,n.matrix);
    if(n.mesh!==undefined) for(const p of g.j.meshes[n.mesh].primitives){ const P=A(p.attributes.POSITION), N=A(p.attributes.NORMAL), U=A(p.attributes.TEXCOORD_0), ix=p.indices!==undefined?A(p.indices).map(x=>x[0]):P.map((_,k)=>k), name=g.j.materials[p.material].name; for(const k of ix) out.push({m:name,p:pt(M,P[k],1),n:pt(M,N[k],0),u:U[k],c:g.j.materials[p.material].pbrMetallicRoughness.baseColorFactor}); }
    for(const c of n.children||[]) walk(c,M,false); };
  const kids=new Set(g.j.nodes.flatMap(n=>n.children||[])); g.j.nodes.forEach((_,i)=>{ if(!kids.has(i)) walk(i,I4,true); }); return out;
}
const parts={}; const put=(name,v,M,flip)=>{ const n=pt(M,v.n,0), l=Math.hypot(...n)||1; (parts[name]||(parts[name]=[])).push({p:pt(M,v.p,1),n:n.map(x=>x/l),u:v.u,c:v.c}); };

/* deck */
const deck=tris(deckF), under=deck.filter(v=>v.m==='Deck_Bottom_Graphic'), bottom=Math.min(...under.map(v=>v.p[1]));
const skin=[...new Map(under.map(v=>[v.p.map(x=>x.toFixed(4)).join(),v.p])).values()];
// The model's top and bottom are cut into slivers that catch the light badly, so each is redrawn as smooth strips
// from side to side, on the same outline.
function strips(name,mat,up,uv){
  const key=x=>x.toFixed(5), row=new Map(); for(const v of deck) if(v.m===mat){ const k=key(v.p[0]), r=row.get(k); if(!r||Math.abs(v.p[2])>r.z) row.set(k,{x:v.p[0],y:v.p[1],z:Math.abs(v.p[2])}); }
  const R=[...row.values()].sort((a,b)=>a.x-b.x);
  const slope=i=>{ let lo=i,hi=i; while(lo>0&&R[i].x-R[lo].x<0.012) lo--; while(hi<R.length-1&&R[hi].x-R[i].x<0.012) hi++; if(R[hi].x-R[lo].x>0.3) return 0; return (R[hi].y-R[lo].y)/((R[hi].x-R[lo].x)||1); };
  const at=(i,s)=>{ const r=R[i], p=[r.x,r.y,s*r.z], k=slope(i); return {p,n:up?[-k,1,0]:[k,-1,0],u:uv(p),c:[1,1,1]}; };
  for(let i=0;i<R.length-1;i++){ const a=at(i,-1),b=at(i,1),c=at(i+1,1),d=at(i+1,-1); for(const v of up?[a,b,c,a,c,d]:[a,c,b,a,d,c]) put(name,v,I4); }
}
strips('graphic','Deck_Bottom_Graphic',false,p=>[p[0]*1.25+0.5,0.5-p[2]*4.762]);     // same fit as the model's own, turned so art is not back to front
strips('grip','Black_Grip_Tape',true,p=>[p[0]*8,p[2]*8]);
for(const v of deck){
  if(v.m==='Maple_Ply_Edge') { let b=null,bd=9; for(const q of skin){ const d=(q[0]-v.p[0])**2+(q[2]-v.p[2])**2; if(d<bd){ bd=d; b=q; } } put('edge',{...v,u:[0.5,Math.max(0.02,Math.min(0.98,(v.p[1]-b[1])/0.0135))]},I4); }   // plies run along the edge
}
/* trucks hang upside down with the kingpins facing in, two wheels on each axle */
const kind=m=>m==='Cast_Aluminum'?'truck':m==='Urethane_99A'?'wheel':/Rubber|Bushing|Red/.test(m)?'plastic':'steel';
const truck=tris(truckF), wheel=tris(wheelF), HUB_Z=0.0868;       // HUB_Z: middle of the deck to the middle of a wheel
for(const s of [1,-1]){
  const M=s>0?[-1,0,0,0, 0,-1,0,0, 0,0,1,0, TRUCK_X,bottom,0,1]:[1,0,0,0, 0,-1,0,0, 0,0,-1,0, -TRUCK_X,bottom,0,1];
  for(const v of truck) put(kind(v.m),v,M);
  // where the axle really is, measured from the model
  const ax=truck.filter(v=>v.m==='Chrome_Steel'&&Math.abs(v.p[2])>0.095), cx=(Math.min(...ax.map(v=>v.p[0]))+Math.max(...ax.map(v=>v.p[0])))/2, cy=(Math.min(...ax.map(v=>v.p[1]))+Math.max(...ax.map(v=>v.p[1])))/2;
  for(const w of [1,-1]){ const c=pt(M,[cx,cy,0],1); const W=w>0?[1,0,0,0,0,1,0,0,0,0,1,0,c[0],c[1],HUB_Z,1]:[-1,0,0,0,0,1,0,0,0,0,-1,0,c[0],c[1],-HUB_Z,1]; for(const v of wheel) put(kind(v.m),v,W); }
}
/* turn lengthways along z, scale, stand on the ground, share corners, write */
const all=Object.values(parts).flat(), low=Math.min(...all.map(v=>v.p[1]));
const bin=[], j={asset:{version:'2.0',generator:'build-board.js'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[{}]}; let off=0;
const add=(arr,type,target,comp,mm)=>{ const b=Buffer.from(arr.buffer); j.bufferViews.push({buffer:0,byteOffset:off,byteLength:b.length,target}); const pad=(4-b.length%4)%4; bin.push(b,Buffer.alloc(pad)); off+=b.length+pad; j.accessors.push(Object.assign({bufferView:j.bufferViews.length-1,componentType:comp,count:arr.length/{SCALAR:1,VEC2:2,VEC3:3}[type],type},mm||{})); return j.accessors.length-1; };
for(const name in parts){
  const P=[],N=[],U=[],C=[],ix=[],seen=new Map(), tint=name==='steel'||name==='plastic';
  for(const v of parts[name]){ const p=[-v.p[2]*SCALE,(v.p[1]-low)*SCALE,v.p[0]*SCALE], n=[-v.n[2],v.n[1],v.n[0]], k=[...p.map(x=>x.toFixed(5)),...n.map(x=>x.toFixed(2)),...(name==='graphic'||name==='grip'||name==='edge'?v.u.map(x=>x.toFixed(4)):[]),...(tint?v.c.map(x=>x.toFixed(3)):[])].join(); let i=seen.get(k); if(i===undefined){ i=P.length/3; seen.set(k,i); P.push(...p); N.push(...n); U.push(...v.u); if(tint) C.push(...v.c.slice(0,3)); } ix.push(i); }
  const mn=[0,1,2].map(a=>P.reduce((m,x,i)=>i%3===a?Math.min(m,x):m,9)), mx=[0,1,2].map(a=>P.reduce((m,x,i)=>i%3===a?Math.max(m,x):m,-9));
  const at={POSITION:add(new Float32Array(P),'VEC3',34962,5126,{min:mn,max:mx}),NORMAL:add(new Float32Array(N),'VEC3',34962,5126),TEXCOORD_0:add(new Float32Array(U),'VEC2',34962,5126)}; if(tint) at.COLOR_0=add(new Float32Array(C),'VEC3',34962,5126);
  j.materials.push({name}); j.meshes.push({primitives:[{attributes:at,indices:add(new Uint16Array(ix),'SCALAR',34963,5123),material:j.materials.length-1}]}); j.nodes.push({name,mesh:j.meshes.length-1}); j.scenes[0].nodes.push(j.nodes.length-1);
  console.log(name.padEnd(8),ix.length/3+' triangles',P.length/3+' points',mn.map(x=>x.toFixed(3)).join(' '),'→',mx.map(x=>x.toFixed(3)).join(' '));
}
console.log('standing height:',((Math.min(...parts.grip.map(v=>v.p[1]))-low)*SCALE).toFixed(4),'m');
j.buffers[0].byteLength=off; let js=Buffer.from(JSON.stringify(j)); js=Buffer.concat([js,Buffer.alloc((4-js.length%4)%4,32)]);
const h=Buffer.alloc(20); h.write('glTF',0); h.writeUInt32LE(2,4); h.writeUInt32LE(28+js.length+off,8); h.writeUInt32LE(js.length,12); h.write('JSON',16); const h2=Buffer.alloc(8); h2.writeUInt32LE(off,0); h2.write('BIN\0',4);
const out=path.join(__dirname,'..','assets','board.glb'); fs.writeFileSync(out,Buffer.concat([h,js,h2,...bin])); console.log('wrote assets/board.glb',fs.statSync(out).size);
