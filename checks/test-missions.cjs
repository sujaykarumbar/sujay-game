// Run from the website directory with node ../checks/test-missions.cjs
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const T=require(process.cwd()+'/three.min.js');
const read=f=>fs.readFileSync(f,'utf8');
const code=['world.js','quests.js','catalog.js','mission-art.js'].map(read).join('\n');
const {cityPlan,gatePath,laptops,advanceOutdoor,newRun,checkChoice,targets,missionScore,missionRecord,loadRecord,missionArt,catalog}=
 new Function(code+';return {cityPlan,gatePath,laptops,advanceOutdoor,newRun,checkChoice,targets,missionScore,missionRecord,loadRecord,missionArt,catalog}')();
const plan=cityPlan(),city=read('city.html');
const curve=new Function('THREE',city.slice(city.indexOf('const trackY = 10.6'),city.indexOf('const railGeo ='))+';return monorailCurve')(T);
for(let i=0;i<24;i++){
 const p=curve.getPointAt(i/24);
 if(p.x>42&&p.x<78||plan.doors.some(d=>Math.hypot(p.x-d.tx,p.z-d.tz)<7.25))continue;
 plan.disk(-1,p.x,p.z,.9)
}
const scene=new T.Scene(),hero=new T.Group(),camera=new T.PerspectiveCamera();
scene.add(hero);
const art=missionArt(T,scene,plan,hero);
function reach(r,where){
 let [x,z]=where;
 const points=targets(r).sort(([a,b],[c,d])=>Math.hypot(a-x,b-z)-Math.hypot(c-x,d-z));
 const path=plan.path(x,z,...points[0]);assert(path.length,'Unreachable target '+points[0]);
 for(const [X,Z] of path){
   assert(plan.line(-1,x,z,X,Z,.31),'Obstructed path');
   const n=Math.ceil(Math.hypot(X-x,Z-z)/.26);
   const dx=(X-x)/n,dz=(Z-z)/n;
   for(let i=0;i<n;i++){
     x+=dx;z+=dz;
     const change=advanceOutdoor(r,x,z,.05,true);
     if(change){art.refresh(r);art.tick(.55,camera,false);return [change,[x,z]]}
   }
 }
 throw Error('Missed objective')
}
const save=loadRecord('bad json');
let r=newRun(0),where=[1,17.5];
art.refresh(r);
advanceOutdoor(r,...where,10,false);assert.equal(r.time,0);
for(let i=0;i<gatePath.length;i++){
 const [ev,next]=reach(r,where);assert.equal(ev,i===8?'win':'gate');
 assert.equal(r.step,i+1);where=next
}
assert(r.finished&&r.time>0);
assert(missionRecord(save,r).best);
assert(!missionRecord(save,r).fresh);
assert.equal(missionScore(save),150);
for(let i=0;i<3;i++){
 r=newRun(1);r.picked=i;art.refresh(r);where=[1,17.5];
 let turns=0;
 while(!r.finished){
   const [event,next]=reach(r,where);
   if(event==='wrong')assert(r.rejected.length<=2);
   where=next;assert(++turns<=4)
 }
 assert(r.step===1);missionRecord(save,r);
}
assert.equal(missionScore(save),350);
for(let trial=0;trial<50;trial++){
 for(const id of [2,3]){
   r=newRun(id);assert.equal(new Set(r.goals).size,3);
   for(let j=0;j<3;j++){
     const next=j===2?'win':'next';
     if(id===2){
       const goal=r.goals[j],choices=r.options[j];
       assert(choices.includes(goal)&&new Set(choices).size===3);
       assert.equal(checkChoice(r,choices.find(n=>n!==goal)),'miss');
       assert.equal(checkChoice(r,goal),next)
     }else{
       const seq=r.patterns[j];assert.equal(seq.length,j+3);
       assert.equal(checkChoice(r,seq[0]),'tap');
       assert.equal(checkChoice(r,(seq[1]+1)%4),'miss');assert.equal(r.typed,0);
       seq.forEach((p,i)=>assert.equal(checkChoice(r,p),i===seq.length-1?next:'tap'))
     }
   }
   assert.equal(checkChoice(r,0),'ignored');assert(r.finished);
   missionRecord(save,r);
 }
}
assert(save.stars);assert.equal(missionScore(loadRecord(JSON.stringify(save))),700);
for(const c of catalog.work)assert(fs.existsSync('assets/'+c.art));
art.refresh(null);art.tick(.67,camera,true);scene.updateMatrixWorld(true);
scene.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite)));
console.log('Passed 9 gates, all 3 laptop placements, 100 randomized puzzle games, wrong choices, retries, XP, cosmetics and save/load.');
