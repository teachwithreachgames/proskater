// Turns assets/*.glb into js/models/*.js so the game also runs by double-clicking index.html
// (browsers block loading separate model files from a folder). Run after changing a .glb:
//   node tools/pack-models.js
const fs=require('fs'), path=require('path');
const root=path.join(__dirname,'..'), src=path.join(root,'assets'), out=path.join(root,'js','models');
fs.mkdirSync(out,{recursive:true});
for(const f of fs.readdirSync(src).filter(f=>f.endsWith('.glb'))){
  const id=f.slice(0,-4);
  fs.writeFileSync(path.join(out,id+'.js'),`MODEL_DATA[${JSON.stringify(id)}]="${fs.readFileSync(path.join(src,f)).toString('base64')}";\n`);
  console.log('packed',id);
}
