'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),T=require(process.cwd()+'/three.min.js')
const read=f=>fs.readFileSync(f,'utf8')
const scripts=[...read('city.html').matchAll(/<script src="([^"]+)"/g)].map(m=>m[1])
const files=['surfaces.js','landscape.js','world.js','rides.js','life.js']
for(const file of files)assert(scripts.includes(file),file+' must load before scene construction')
const {landscape,citySurfaces,displayBudget,cityPlan,installRides}=new Function(files.map(read).join('\n')+';return {landscape,citySurfaces,displayBudget,cityPlan,installRides}')()
const noop=()=>{},gradient=()=>({addColorStop:noop})
function makeCanvas(){
 const canvas={}
 const ctx={canvas,beginPath:noop,fillRect:noop,moveTo:noop,lineTo:noop,stroke:noop,closePath:noop,fill:noop,rect:noop,clip:noop,
   drawImage:noop,arc:noop,ellipse:noop,fillText:noop,save:noop,restore:noop,rotate:noop,scale:noop,translate:noop,
   createLinearGradient:gradient,createRadialGradient:gradient,putImageData:noop,getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}
 canvas.getContext=()=>ctx;return canvas
}
global.document={createElement:makeCanvas}
for(const [width,height,dpr,mobile] of [[844,390,3,true],[568,320,2,true],[2560,1440,2,false],[3840,2160,1,false]]){
 const normal=displayBudget(width,height,dpr,mobile,0)
 assert(width*height*normal**2<=(mobile?800001:2020001))
 assert(displayBudget(width,height,dpr,mobile,1)<=normal&&normal<=displayBudget(width,height,dpr,mobile,2))
}
function checkMeshes(scene){
 scene.updateMatrixWorld(true)
 let meshes=0
 scene.traverse(o=>{
   if(!o.isMesh)return
   ++meshes
   const g=o.geometry
   assert(g.isBufferGeometry&&o.material.isMaterial,o.name+' invalid geometry or material')
   g.computeBoundingSphere()
   assert(Number.isFinite(g.boundingSphere.radius)&&g.boundingSphere.radius>0)
   for(const a of Object.values(g.attributes))assert(a.array.every(Number.isFinite))
   if(g.index)assert(g.index.array.every(i=>i<g.attributes.position.count))
   assert(o.matrixWorld.elements.every(Number.isFinite))
 })
 return meshes
}
for(const hardware of [true,false]){
 const art=citySurfaces(T,hardware),scene=new T.Scene()
 const roads=art.streets()
 const a=roads.plane(14,250,14,true),b=roads.plane(80,14,4.5)
 assert.equal(a.material,roads.ns);assert.equal(b.material,roads.ew)
 assert.equal(Math.max(...a.geometry.attributes.uv.array),14)
 assert.equal(Math.max(...b.geometry.attributes.uv.array),4.5)
 assert(art.crossing().alphaTest>0&&art.paving().image)
 scene.add(a,b)
 const park=landscape(T,scene,!hardware);park.tree(0,0,0,1,0x3c6523);park.tick(5)
 const wall=new T.MeshStandardMaterial({bumpMap:art.paving()})
 art.reflectGlass(wall,{topColor:{},horizonColor:{},lightDir:{}})
 if(hardware){
   const shader={uniforms:{},fragmentShader:T.ShaderLib.standard.fragmentShader}
   wall.onBeforeCompile(shader)
   assert(shader.fragmentShader.includes('skyReflection'));assert(shader.uniforms.sunAxis)
   assert(T.ShaderChunk.common.includes('inverseTransformDirection'))
 }
 const district=art.horizon(scene,new T.MeshStandardMaterial())
 for(let i=0;i<640;i++)district.add((i%32-16)*14,Math.floor(i/32)*20-200,10,35,12,wall)
 district.finish()
 assert(checkMeshes(scene)<=12)
}
const scene=new T.Scene(),rides=installRides(T,scene,new T.PerspectiveCamera(),cityPlan())
for(const name of ['coupe','bike']){
 const world=new T.Group(),model=rides[name](world,0xff5411)
 assert(model.paint.clearcoat>.8)
 for(const p of [0,.3,.8,1]){
   model.animate({model:1,steering:p,side:-1,door:p,brake:p>.1,distance:p*12,roll:.08,pitch:0,mount:p,speed:11,vx:.4})
   assert(checkMeshes(world)<68)
 }
 console.log(name,checkMeshes(world),'mesh batches, steering, brake and mount geometry passed')
}
console.log('Both city render paths, road UVs, trees, 640-tower batching and adaptive pixel budgets passed')
