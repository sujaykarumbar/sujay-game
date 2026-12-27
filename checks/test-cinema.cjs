'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs'),T=require(process.cwd()+'/three.min.js')
const read=f=>fs.readFileSync(f,'utf8')
const html=read('city.html')
for(const script of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(script[1])
const scripts=['cinema','district','world','rides','streets'].map(f=>read(f+'.js')).join('\n')
const {cityPlan,cityRail,cityDuration,cityShots,cityCinema,waterfront}=new Function(scripts+';return {cityPlan,cityRail,cityDuration,cityShots,cityCinema,waterfront}')()
const plan=cityPlan(),curve=new Function('THREE',html.slice(html.indexOf('const trackY = 10.6'),html.indexOf('const railGeo ='))+';return monorailCurve')(T)
const piers=[]
for(let j=0;j<24;j++){
 const p=curve.getPointAt(j/24)
 if(p.x>42&&p.x<78||plan.doors.some(d=>Math.hypot(p.x-d.tx,p.z-d.tz)<7.25))continue
 piers.push(p);plan.disk(-1,p.x,p.z,.9)
}
const rails=Array.from({length:620},(_,k)=>curve.getPointAt(k/620))
for(const aspect of [9/19,16/9,21/9]){
 let prev=null
 for(let n=0;n<cityDuration*60;n++){
   const f=cityRail(n/60,aspect),p=f.person||f.ride
   const eye=new T.Vector3(...f.eye)
   assert([f.fov,f.visible,f.roll,...f.eye,...f.target].every(Number.isFinite))
   assert(f.visible>=0&&f.visible<=1&&f.fov>32&&f.fov<104)
   if(p)assert(!plan.hit(-1,p.x,p.z,p.kind==='car'?1:.37),'blocked performance lane '+f.name)
   if(eye.y<11.3)assert(!plan.hit(-1,eye.x,eye.z,.2),'blocked camera '+f.name)
   if(Math.abs(eye.y-10.6)<1.43)assert(rails.every(q=>q.distanceTo(eye)>1.36),'rail in frame '+f.name)
   // A clear camera position does not guarantee an unobstructed shot.
   const [ax,ay,az]=f.eye,[bx,by,bz]=f.target,dx=bx-ax,dz=bz-az
   for(const pier of piers){
     const u=Math.min(1,Math.max(0,((pier.x-ax)*dx+(pier.z-az)*dz)/(dx*dx+dz*dz)))
     if(ay+u*(by-ay)<11.4)assert(Math.hypot(ax+dx*u-pier.x,az+dz*u-pier.z)>1.24,'pier obscures '+f.name)
   }
   if(prev&&prev.i===f.i)assert(eye.distanceTo(new T.Vector3(...prev.eye))<.56)
   prev=f
 }
}
const noop=()=>{},gradient=()=>({addColorStop:noop}),elements={},events={}
const element=()=>{
 const list=new Set(),style={setProperty:noop}
 const canvas={style,focus:noop,addEventListener:noop,classList:{contains:id=>list.has(id),toggle:(id,b)=>b?list.add(id):list.delete(id),remove:id=>list.delete(id)}}
 canvas.getContext=()=>({canvas,fillRect:noop,strokeRect:noop,fillText:noop,createRadialGradient:gradient,createLinearGradient:gradient,
   save:noop,restore:noop,translate:noop,beginPath:noop,rect:noop,clip:noop,arc:noop,fill:noop,lineTo:noop,moveTo:noop})
 return canvas
}
global.document={body:element(),getElementById:id=>elements[id]??=element(),createElement:element}
global.location={origin:'http://localhost',search:'?cinema=1'}
global.innerWidth=1280;global.innerHeight=720
global.window=global.parent={addEventListener:(name,f)=>events[name]=f,focus:noop}
for(const software of [true,false]){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(),city=waterfront(T,scene,plan,software)
 city.block(-40,46,13,13,28,'glassBlue',4.32,28)
 city.block(11,45,14,15,34,'concreteMod',4.32,34)
 city.landmarks();city.planting();city.sidewalk();city.fountain()
 for(const type of ['car','taxi','truck','bus'])city.traffic(type,0x554422,4.2,1.9).userData.drive(9,11,1/60)
 city.tick(camera,12,.81)
 scene.updateMatrixWorld(true)
 let count=0
 scene.traverse(o=>{
   if(!o.isMesh)return
   const a=o.geometry.attributes,idx=o.geometry.index
   for(const b of Object.values(a))assert(b.array.every(Number.isFinite))
   if(idx)assert(idx.array.every(i=>i<a.position.count))
   if(o.material.vertexColors)assert.equal(a.color.count,a.position.count)
   assert(o.matrixWorld.elements.every(Number.isFinite));count++
 })
 assert(count>85);console.log('District geometry',software?'software':'full',count,'meshes checked')
}
for(const fps of [10,30,60,120]){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(),actor={root:new T.Group(),animate:noop}
 let cycle=true,now=9.37,back=false
 const atmosphere={read:()=>[now,false],clock:h=>{now=h;cycle=false},cycle:()=>cycle,toggle:()=>cycle=!cycle}
 const player={startFilm:()=>({actor,cast:{},shadow:new T.Group(),fill:new T.Group(),shade:noop,restore:()=>back=true})}
 const cinema=cityCinema({T,scene,camera,plan,player,atmosphere,vehicles:[],pedestrians:[],renderer:{}})
 const tick=()=>cinema.tick(1/fps,performance.now()/1000)
 const key=k=>events.keydown({key:k,preventDefault:noop,stopImmediatePropagation:noop})
 assert(cinema.run());tick()
 key(' ');assert(cinema.paused())
 const progress=elements.filmProgress.style.transform
 tick();assert.equal(elements.filmProgress.style.transform,progress)
 key('ArrowRight');tick();assert.equal(now,cityShots[1][2])
 key('ArrowLeft');tick();assert.equal(now,cityShots[0][2])
 key('ArrowRight');key('ArrowRight');tick();assert.equal(now,cityShots[2][2])
 key('Escape');assert(back&&!cinema.run()&&cycle&&now===9.37)
 events.message({source:parent,origin:location.origin,data:{type:'cinema'}})
 const meshCount=scene.children.length
 const shots=new Set()
 for(let frame=0;frame<=Math.ceil(cityDuration*fps);frame++){
   const view=tick();if(!cinema.run())break
   shots.add(now)
   assert(view.projectionMatrix.elements.every(Number.isFinite))
   assert(actor.root.position.toArray().every(Number.isFinite))
   assert(actor.root.quaternion.toArray().every(Number.isFinite))
 }
 assert.equal(shots.size,cityShots.length)
 assert.equal(scene.children.length,meshCount)
 assert(!cinema.run()&&cycle&&now===9.37)
 console.log(fps+' Hz · eight shots, controls and restoration passed')
}
