'use strict';
// Run from website/. Uses the shipped road network and monorail collision data.
const fs=require('node:fs'),assert=require('node:assert/strict'),T=require(process.cwd()+'/three.min.js');
const read=p=>fs.readFileSync(p,'utf8');
const lib=['world.js','streets.js','rides.js'].map(read).join('\n');
const {cityPlan,streetVehicle,streetBays,streetBlocked,advanceStreet,installStreets}=new Function(lib+';return {cityPlan,streetVehicle,streetBays,streetBlocked,advanceStreet,installStreets}')();
const plan=cityPlan(),city=read('city.html');
const curve=new Function('THREE',city.slice(city.indexOf('const trackY = 10.6'),city.indexOf('const railGeo ='))+';return monorailCurve')(T);
for(let i=0;i<24;i++){
 const p=curve.getPointAt(i/24);
 if(p.x>42&&p.x<78||plan.doors.some(d=>Math.hypot(p.x-d.tx,p.z-d.tz)<7.25))continue;
 plan.disk(-1,p.x,p.z,.9)
}
const bays=streetBays.map(a=>streetVehicle(...a));
const obstacle=v=>(x,z,a)=>streetBlocked(plan,v,x,z,a,bays,[],[]);
for(const v of bays){
 const block=obstacle(v)(v.x,v.z,v.angle);
 console.log(v.kind,v.x,v.z,block||'clear');
 assert(!block)
}
for(const kind of ['bike','car'])for(const fps of [10,30,60,120]){
 const v=streetVehicle(kind,34,82,-Math.PI/2);
 for(let i=0;i<fps*4;i++)advanceStreet(v,1/fps,0,1,false,obstacle(v));
 assert(v.x>80&&v.z===82,'cross South Bridge');
 for(let i=0;i<fps*2;i++)advanceStreet(v,1/fps,0,0,true,obstacle(v));
 assert.equal(v.speed,0);
 const stop=v.x;
 for(let i=0;i<fps;i++)advanceStreet(v,1/fps,0,-1,false,obstacle(v));
 assert(v.x<stop&&v.speed<0);
 const turn=streetVehicle(kind,1,-26,0);
 for(let i=0;i<fps*1.2;i++)advanceStreet(turn,1/fps,1,1,false,()=>false);
 assert(turn.x>1&&turn.angle<0&&turn.z<-26&&turn.roll!==0);
 const bank=streetVehicle(kind,37,0,-Math.PI/2);
 for(let i=0;i<fps*3;i++)advanceStreet(bank,1/fps,0,1,false,obstacle(bank));
 assert(bank.x<43.45&&bank.speed<.5)
}
console.log('Road physics passed at 10/30/60/120 Hz.');
const noop=()=>{},elements={};
global.document={getElementById:id=>elements[id]??={style:{},classList:{toggle:noop},setAttribute:noop},
 body:{classList:{toggle:noop,add:noop,remove:noop}},createElement:()=>({getContext:()=>({fillRect:noop,fillText:noop,createRadialGradient:()=>({addColorStop:noop})})})};
global.matchMedia=()=>({matches:false});
const root=new T.Group(),scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1.3,.05,300);
scene.add(root);root.position.set(1,.43,17.5);camera.position.set(1,2.5,21);
const traffic=[],poses=[];
let target,returned=0;
const street=installStreets({T,plan,actor:{root,animate(...a){poses.push(a[4])}},scene,camera,people:[],vehicles:traffic,
 approach(route,d){
   let x=root.position.x,z=root.position.z;
   for(const pt of route){assert(plan.line(-1,x,z,...pt,.31),'Path to vehicle');[x,z]=pt}
   root.position.set(x,plan.ground(-1,x,z),z);target=d
 },begin:noop,returnFoot(x,z){returned++;assert(!plan.hit(-1,x,z))},notify:noop,allowed:()=>true});
for(const d of plan.doors)assert(plan.path(1,17.5,d.tx,d.tz).length,'path to '+d.name);
let t=0;
function run(n,s=0,g=0,brake=false){
 for(let j=0;j<n&&street.active();j++){
   t+=1/30;street.update(1/30,t,s,g,brake);street.refresh(t);
   assert(camera.position.toArray().every(Number.isFinite)&&root.position.toArray().every(Number.isFinite));
 }
}
for(const kind of ['car','bike']){
 root.position.set(1,.43,17.5);
 target=null;street.request(kind);assert.equal(target.vehicle.kind,kind);
 street.enter(target);run(50);
 const v=street.selected();assert.equal(v.mount,1);assert.equal(v.door,0);
 run(50,0,1);assert(v.distance>6,'drive away from bay');
 street.exit();run(150);assert(!street.active());assert.equal(street.candidate(),v);
 const parked=[v.x,v.z];assert(plan.hit(-1,v.x,v.z));
 street.request();street.enter(target);run(50);assert.equal(street.selected(),v);
 assert.deepEqual([v.x,v.z],parked);street.exit();run(60)
}
assert(poses.some(p=>p.bike&&p.arc>.92));assert(poses.some(p=>!p.bike&&p.doorReach>.94));
assert.equal(returned,4);
street.enable(false);assert(!street.candidate());street.enable(true);
traffic.push({mesh:{visible:true,position:{x:0,z:28}},axis:'x',dir:1,half:1.8,passenger:true,paint:0xabcabc});
root.position.set(0,.052,26.1);
// The corner would overlap a monorail support here. Move the taxi into a valid driving lane.
assert(!street.candidate());
traffic[0].mesh.position={x:35,z:31.4};
root.position.set(35,.052,29.5);
target=null;street.request();
assert(traffic[0].claimed&&!traffic[0].mesh.visible);
assert.equal(target.vehicle.color,traffic[0].paint);
street.enter(target);run(52);assert(street.active());
elements.rearView.onclick();assert.equal(elements.rearView.textContent,'Front view');
street.resetView();assert.equal(elements.rearView.textContent,'Rear view');
street.exit();run(80);assert.equal(returned,5);
console.log('Approaches, mounting, driving, automatic stop, exit, parking, re-entry, room routes, camera reset and traffic pickup passed.');
