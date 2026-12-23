// Run in website/ with node ../checks/test-expansion.cjs
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const T=require(process.cwd()+'/three.min.js');
const code=['world.js','quests.js','catalog.js','mission-art.js','rides.js','displays.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n');
const {cityPlan,driveSpots,rideStep,startRide,installRides,collectDrive,missionArt,newRun,loadRecord,missionRecord,missionScore,installDisplays}=
 new Function(code+';return {cityPlan,driveSpots,rideStep,startRide,installRides,collectDrive,missionArt,newRun,loadRecord,missionRecord,missionScore,installDisplays}')();
global.document={createElement:()=>({getContext:()=>({fillRect(){},createRadialGradient:()=>({addColorStop(){}}),fillText(){},drawImage(){},createLinearGradient:()=>({addColorStop(){}})})})};
global.Image=class {};
const plan=cityPlan(),city=new T.Scene(),hero=new T.Group(),camera=new T.PerspectiveCamera(55,1.7,.05,1000);
const rooms=plan.spawns.map(()=>({scene:new T.Scene()}));
for(let k=0;k<12;k++){const a=(k+.5)*Math.PI/6;plan.disk(3,13*Math.cos(a),13*Math.sin(a),.35)}
installDisplays(T,rooms,plan);
const rides=installRides(T,city,camera,plan),art=missionArt(T,city,plan,hero,()=>rooms);
const save=loadRecord('{"done":[2,1,3,0],"best":20,"stars":true}');
assert.equal(missionScore(save),700);
for(const id of [4,5]){
 const failed=startRide(newRun(id));
 rideStep(failed,1,0,0);assert.equal(failed.distance,0);
 for(let i=0;i<600&&!failed.failed;i++)rideStep(failed,.05,1,0);
 assert(failed.failed&&!failed.finished);assert(!missionRecord(save,failed).fresh);
 for(const hz of [10,30,60,120])for(const assist of [true,false]){
   const r=startRide(newRun(id));camera.aspect=hz===30?.46:1.8;rides.enter(r);
   for(let i=0;i<hz*30&&!r.finished&&!r.failed;i++){
     const [,x,y]=r.course[r.step],clamp=v=>Math.min(1,Math.max(-1,v));
     r.guide=assist;
     rideStep(r,1/hz,assist?0:clamp(.54*(x-r.side)),assist?0:i===0?1:id===5?clamp(.47*(y-r.height)):i<hz?1:0);
     rides.render(r,1/hz,i/hz);
     if(id===4)assert(!plan.hit(-1,r.distance-64,r.side+82,1));
     else assert(r.height>=21&&r.height<=44);
     assert(camera.position.toArray().every(Number.isFinite));
     if(i%60===0){city.updateMatrixWorld(true);city.traverseVisible(m=>assert(m.matrixWorld.elements.every(Number.isFinite)))}
   }
   rides.leave();assert(r.finished&&r.hits===7,[id,hz,assist,r.hits,r.distance].join(' '));assert.equal(r.assists,assist?7:0);
   assert.equal(missionRecord(save,r).fresh,hz===10&&assist);
   assert.equal(rideStep(r,1/60,0,0),undefined)
 }
}
assert.equal(missionScore(save),1200);
for(const z of [73.6,-17])for(const x of z===73.6?[-64,111]:[36])assert(!plan.hit(-1,x,z));
for(const alt of [0,.9]){
 const r=newRun(6,()=>alt);
 for(let i=0;i<driveSpots.length;i++){
   art.refresh(r);art.tick(2,camera,2);
   assert(plan.line(i,...plan.spawns[i],...r.drives[i],.34));
   assert.equal(collectDrive(r,...plan.spawns[i]),undefined);
   assert.equal(collectDrive(r,...r.drives[i]),i===5?'win':'collect')
 }
 assert(r.finished);missionRecord(save,r);art.refresh(null)
}
const restored=loadRecord(JSON.stringify(save));
assert.equal(missionScore(restored),1500);assert(restored.stars&&restored.best===20);
assert(restored.times[4]<20&&restored.times[5]<20);
console.log('Passed both courses with manual input and assist at 10, 30, 60 and 120 Hz, failures, all 12 hiding spots, rewards and legacy saves.');

// Exercise the actual mission controller, including ending a ride before
// presenting the result and handing off to the right portfolio detail.
const elements={},fakeElement=()=>({
 classList:{toggle(){},add(){},remove(){}},style:{setProperty(){}},textContent:'',
 addEventListener(k,fn){this[k]=fn},showModal(){this.open=true},close(){this.open=false},
 querySelector(){return null},removeAttribute(){},firstElementChild:{style:{}},lastElementChild:{}
});
global.document.body={...fakeElement(),insertAdjacentHTML(){}};
global.document.getElementById=id=>elements[id]??=fakeElement();
global.matchMedia=()=>({matches:false});
const idle=()=>{};
let lastRoute,stored;
global.localStorage={getItem:()=>stored,setItem:(_,value)=>{stored=value}};
const api=new Function(code+'\n'+fs.readFileSync('missions.js','utf8')+';return installMissions')()({
 T,scene:city,hero,camera,plan,getRooms:()=>rooms,release:idle,stopRoute:idle,closeMenus:idle,place:idle,
 openPortfolio:route=>{lastRoute=route},blocked:()=>false
});
const command=(q,n)=>elements.questPage.click({target:{closest:()=>({dataset:{q,n}})}});
for(const id of [4,5]){
 command('start',id);
 for(let i=0;i<500&&api.riding();i++)api.pilot(.05,i/20,1,0);
 assert.match(elements.questPage.innerHTML,/Try another run/);
 command('start',id);
 for(let i=0;i<500&&api.riding();i++){
   if(elements.questRun.lastElementChild.textContent==='Align +2s')elements.questRun.onclick();
   api.pilot(.05,i/20,0,0)
 }
 assert.match(elements.questPage.innerHTML,/7 \/ 7 cleared/);
 assert.match(elements.questPage.innerHTML,/14 s assist penalty/);
 command('learn',id);
 assert.equal(lastRoute,id===4?'projects:1':'projects:2')
}
assert.equal(missionScore(loadRecord(stored)),500);
console.log('Controller retries, results and portfolio routes passed.');
