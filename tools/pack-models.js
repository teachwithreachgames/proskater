// Turns assets/*.glb into js/models/*.js and assets/decks/*.jpg into js/decks/*.js, so the game also runs by
// double-clicking index.html (browsers block loading separate files from a folder). Run after changing any of them:
//   node tools/pack-models.js
const fs=require('fs'), path=require('path'), root=path.join(__dirname,'..');
function pack(from,ext,to,line){
  const src=path.join(root,from), out=path.join(root,to); fs.mkdirSync(out,{recursive:true});
  for(const f of fs.readdirSync(src).filter(f=>f.endsWith(ext))){ const id=f.slice(0,-ext.length); fs.writeFileSync(path.join(out,id+'.js'),line(JSON.stringify(id),fs.readFileSync(path.join(src,f)).toString('base64'))); console.log('packed',to+'/'+id); }
}
pack('assets','.glb','js/models',(id,b)=>`MODEL_DATA[${id}]="${b}";\n`);
pack('assets/decks','.jpg','js/decks',(id,b)=>`DECK_DATA[${id}]="data:image/jpeg;base64,${b}";\n`);
