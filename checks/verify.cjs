const fs=require('fs'),assert=require('assert'),T=require(process.cwd()+'/three.min.js'),THREE=T;
const {catalog,installDisplays,cityPlan,makeSujay}=new Function(['catalog.js','world.js','displays.js','character.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n')+'; return {catalog,installDisplays,cityPlan,makeSujay}')();
const nodes={},get=id=>nodes[id]??={addEventListener(){},showModal(){},focus(){}};
global.document={getElementById:get,addEventListener(){},querySelector:()=>get('frame'),createElement:()=>({getContext:()=>({fillRect(){},fillText(){},drawImage(){},createLinearGradient:()=>({addColorStop(){}})})})};
global.Image=class {};
global.window={addEventListener(){}};global.MutationObserver=class{observe(){}};
const {openPanel}=new Function('catalog',fs.readFileSync('portfolio.js','utf8')+';return {openPanel}')(catalog);
const plan=cityPlan(),rooms=Array.from({length:6},()=>({scene:new T.Scene()}));
for(let k=0;k<12;k++){const a=(k+.5)*Math.PI/6;plan.disk(3,13*Math.cos(a),13*Math.sin(a),.35)}
const lists=installDisplays(T,rooms,plan);
let count=0;
for(let i=0;i<6;i++){
 let [sx,sz]=plan.spawns[i];assert(!plan.hit(i,sx,sz),'Blocked '+i);
 const seen=new Set(),pts=[[sx,sz]];
 for(let j=0;j<pts.length;j++){
   const [x,z]=pts[j];
   for(let [dx,dz] of [[.25,0],[-.25,0],[0,.25],[0,-.25]]){
    const a=x+dx,b=z+dz,key=a.toFixed(2)+','+b.toFixed(2);
    if(seen.has(key))continue;seen.add(key);if(!plan.hit(i,a,b))pts.push([a,b])
   }
 }
 for(const p of lists[i]){
   let img='assets/'+(typeof p.art==='number'?'exhibits.webp':p.art);
   assert(fs.existsSync(img),img);
   const [id,n]=p.route.split(':');if(n)assert(catalog[id][n].name===p.name);
   get('modal-content').innerHTML='';openPanel(p.route);
   let html=get('modal-content').innerHTML;
   assert(html.length>120&&!html.includes('undefined'),p.route);
   if(p.repo)assert(html.includes(catalog.github+'/'+p.repo));
   if(p.live)assert(html.includes(p.live));
   assert(pts.some(([x,z])=>{
    const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
    return d<5.6&&d>2&&(dx*Math.sin(p.angle)+dz*Math.cos(p.angle))/d>.9
   }),'Not reachable '+p.route);
   const dir=new T.Vector3(Math.sin(p.angle),0,Math.cos(p.angle));
   const origin=new T.Vector3(p.x,p.y,p.z).addScaledVector(dir,3);
   const result=new T.Raycaster(origin,dir.negate()).intersectObjects(lists[i].map(p=>p.surface))[0];
   assert(result?.object.userData.route===p.route,'Raycast '+p.route);count++;
 }
 console.log(plan.doors[i].place,lists[i].length,'boards accessible');
}
openPanel('projects');assert(!/webmorph/i.test(get('modal-content').innerHTML));
openPanel('directory');for(let v of [catalog.personal,catalog.studio,catalog.developer])assert(get('modal-content').innerHTML.includes(v));
console.log(count,'display checks passed');
const city=fs.readFileSync('city.html','utf8');let monorailCurve;
eval(city.slice(city.indexOf('const trackY = 10.6'),city.indexOf('const railGeo =')));
for(let i=0;i<24;i++){
 let p=monorailCurve.getPointAt(i/24);
 if(p.x>42&&p.x<78||plan.doors.some(d=>Math.hypot(p.x-d.tx,p.z-d.tz)<7.25))continue;
 plan.disk(-1,p.x,p.z,.9)
}
let total=0;
for(const origin of [[1,17.5],...plan.doors.map(d=>plan.exitPoint(d))]){
 assert(!plan.hit(-1,origin[0],origin[1]));
 for(const d of plan.doors){
   let [x,z]=origin;
   const path=plan.path(x,z,d.tx,d.tz);
   assert(path.length,d.name);
   for(const [X,Z] of path){
    assert(plan.line(-1,x,z,X,Z,.31));x=X;z=Z;
   }
   assert(Math.hypot(x-d.x,z-d.z)<3.35);total++;
 }
}
console.log(total+' exterior routes passed');
const actor=makeSujay({...T,TextureLoader:class {load(){return new T.Texture()}}});
for(let i=0;i<360;i++){actor.animate([0,1.86,5.25,5.85,1.86,0][Math.floor(i/60)],1/60,i/60,.2);actor.root.updateMatrixWorld();actor.root.traverse(n=>assert(n.matrixWorld.elements.every(Number.isFinite)))}
console.log('360 walking, sprinting and idle frames checked')
