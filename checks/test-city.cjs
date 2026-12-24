'use strict'
const assert=require('node:assert/strict'),fs=require('fs'),T=require(process.cwd()+'/three.min.js')
const code=['world','rides','streets','life','dispatch','phone'].map(f=>fs.readFileSync(f+'.js','utf8')).join('\n')
const {cityPlan,installStreets,createDispatch,avenueRoute,signalDistance,safeScore,cityJobs,quizSets,cityStops}=new Function(code+';return {cityPlan,installStreets,createDispatch,avenueRoute,signalDistance,safeScore,cityJobs,quizSets,cityStops}')()
const noop=()=>{},elements={}
global.document={getElementById:id=>elements[id]??={style:{},classList:{toggle:noop},setAttribute:noop},body:{classList:{toggle:noop,add:noop,remove:noop}},createElement:()=>({getContext:()=>({fillRect:noop,fillText:noop,createRadialGradient:()=>({addColorStop:noop})})})}
global.matchMedia=()=>({matches:false})
const plan=cityPlan(),scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1.5,.055,680),hero=new T.Group(),actor={root:hero,animate:noop}
const source=fs.readFileSync('city.html','utf8')
const curve=new Function('THREE',source.slice(source.indexOf('const trackY = 10.6'),source.indexOf('const railGeo ='))+';return monorailCurve')(T)
for(let i=0;i<24;i++){
 const p=curve.getPointAt(i/24)
 if(p.x>42&&p.x<78||plan.doors.some(d=>Math.hypot(p.x-d.tx,p.z-d.tz)<7.25))continue
 plan.disk(-1,p.x,p.z,.9)
}
const base={T,plan,scene,hero,camera,actor,notify:noop,release:noop,stopRoute:noop,shadow:{},cast:{},place:(i,x,z)=>hero.position.set(x,plan.ground(i,x,z),z)}
const street=installStreets({...base,actors:[],vehicles:[],people:[],begin:noop,returnFoot:noop,allowed:()=>true,approach:noop})
const results=[]
const jobs=createDispatch({...base,street,network:{leave:noop},atmosphere:{read:()=>[15,false],cycle:()=>false,clock:noop},finish:(...a)=>results.push(a)})
assert.equal(cityJobs.length,11);assert(quizSets.every(q=>q.length===3&&q.every(v=>v[v[4]+1])))
assert.equal(safeScore({impacts:2,harsh:1,fast:2}),46)
const car={axis:'x',lanePos:31.4,mesh:{position:{x:11,z:31.4}},dir:1,half:1.8}
assert(signalDistance(car,2,[car])<8&&signalDistance(car,8,[car])===Infinity)
for(const d of plan.doors){
 const path=avenueRoute(plan,{x:26,z:28},d)
 assert(path.length>=2)
 for(let j=1;j<path.length;j++)assert(path[j][0]===path[j-1][0]||path[j][1]===path[j-1][1])
}
let now=0
for(const fps of [10,30,60,120])for(const id of [0,2]){
 const dt=1/fps
 assert(jobs.launch(id))
 if(id===2)street.tune('bike',1,0x20d7c4)
 else street.tune('car',2,0xffffff)
 for(let i=0;i<22*fps&&jobs.active();i++){
   now+=dt; jobs.update(dt,now);street.update(dt,now,0,1,false,id===2)
   if(i===2*fps){street.cockpit();assert(!hero.visible)}
 }
 assert(!jobs.active(),'finish '+id+' at '+fps)
 assert(results.at(-1)[1],results.at(-1)[2])
 const v=street.selected();assert(v.fuel<100&&v.damage===0)
 street.exit()
 for(let j=0;j<5*fps&&street.active();j++){now+=dt;street.update(dt,now,0,0,false)}
 assert(!street.active()&&hero.visible)
 console.log(fps,cityJobs[id][0],results.at(-1)[2])
}
assert(jobs.launch(1))
for(const [x,z] of cityStops[1]){hero.position.set(x,.05,z);jobs.update(.016,now)}
assert(results.at(-1)[1])
street.exit();for(let j=0;j<400&&street.active();j++){now+=1/30;street.update(1/30,now,0,0,false);if(j===70)street.exit()}
for(const id of [3,4,5,6,7]){
 assert(jobs.launch(id))
 for(let i=0;i<6000&&jobs.active();i++){
   now+=1/60
   const [x,z]=cityStops[id][jobs.active().step]
   const p=hero.position
   if(id===4)jobs.airborneStep(1/60,now,0,0,true)
   else if(id===3||id===5)jobs.airborneStep(1/60,now,Math.sign(x-p.x),Math.sign(p.z-z),false)
   else{
     assert(plan.path(p.x,p.z,x,z).length,'walkable target '+[x,z])
     p.set(x,.48,z);jobs.update(1/60,now)
   }
 }
 assert(!jobs.active());assert(results.at(-1)[1],results.at(-1)[2]);console.log(cityJobs[id][0],results.at(-1)[2])
}
console.log('Driving, flights, swimming, foot objectives, GPS, traffic signals and scoring passed')
