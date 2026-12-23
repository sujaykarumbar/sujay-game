'use strict';
// Pure game rules. Positions are in the same metre grid as cityPlan().
const challenges=[
 {name:'Fountain Rush',place:'Central Park',kind:'Time trial',xp:150,hue:'#ffcc68',body:'Run through nine gold gates around the fountain. Can you finish in 25 seconds?'},
 {name:'CampusFind',place:'Central Park',kind:'Lost & found',xp:200,hue:'#7be8d9',body:'Find a student’s missing laptop in the park and return it to Cinema Café.'},
 {name:'Client Match',place:'Botanical Atrium',kind:'WebMorph Studio',xp:150,hue:'#ffa9bf',body:'Read three client requests. Pick the right website from Sujay’s real agency work.'},
 {name:'Signal Sync',place:'NovaTech HQ',kind:'Memory game',xp:200,hue:'#b3aeff',body:'Restore the lights at NovaTech by repeating three increasingly long patterns.'}
];
const gatePath=[[1,11.8],[9.3,9.6],[13,1],[9,-7.9],[1,-11],[-7.5,-7.6],[-11,1],[-7,9.8],[1,14.6]];
const laptops=[[-6,11.2],[8.2,11.6],[1,-11.8]];
const briefs=[
 'Our silk showroom in Kasaragod needs a gallery where families can explore sarees.',
 'I’m an advocate in Puttur. Clients need to find my practice areas and consultation details.',
 'Car owners should be able to book a detailing service at their doorstep.',
 'We organise temple tours and group holidays. Help travellers find a trip.',
 'Our fashion label needs a seasonal lookbook for bridal couture.',
 'Learners want to compare driving lessons before signing up at one of our branches.',
 'We host weddings. Guests need to see our event hall and the rooms they can book.'
];
function shuffled(arr,random){
 const a=arr.slice();
 for(let j=a.length-1;j>0;j--){const k=Math.floor(random()*(j+1));[a[j],a[k]]=[a[k],a[j]]}
 return a
}
function newRun(id,random=Math.random){
 const shuffle=a=>shuffled(a,random);
 const ids=briefs.map((_,i)=>i);
 const goals=shuffle(ids).slice(0,3);
 const options=goals.map(k=>shuffle([k,...shuffle(ids.filter(i=>i!==k)).slice(0,2)]));
 const patterns=Array.from({length:3},(_,j)=>{
   const seq=[];
   for(let i=0;i<3+j;i++)seq.push(shuffle([0,1,2,3].filter(n=>seq.at(-1)!==n))[0]);
   return seq
 });
 return {id,step:0,time:0,started:false,finished:false,picked:Math.floor(random()*3),rejected:[],goals,options,patterns,typed:0,errors:0}
}
function checkChoice(r,choice){
 if(!r||r.finished||!Number.isInteger(choice))return 'ignored';
 if(r.id===2){
   if(choice!==r.goals[r.step]){r.errors++;return 'miss'}
 }else if(r.id===3){
   const seq=r.patterns[r.step];
   if(choice!==seq[r.typed]){r.errors++;r.typed=0;return 'miss'}
   if(++r.typed<seq.length)return 'tap';
   r.typed=0
 }else return 'ignored';
 r.finished=++r.step===3;
 return r.finished?'win':'next'
}
function targets(r){
 if(!r||r.finished)return [];
 if(r.id===0)return [gatePath[r.step]];
 if(r.id===1)return r.step?[[11,34.8]]:laptops.filter((p,i)=>!r.rejected.includes(i));
 return []
}
function advanceOutdoor(r,x,z,dt,moved){
 if(!r||r.finished)return;
 const close=([a,b],radius)=>Math.hypot(x-a,z-b)<radius;
 if(r.id===0){
   if(moved)r.started=true;
   if(r.started)r.time+=dt;
   if(!close(gatePath[r.step],1.48))return;
   r.finished=++r.step===gatePath.length;
   return r.finished?'win':'gate'
 }
 if(r.id!==1)return;
 if(r.step===1){
   if(close(targets(r)[0],2)){r.finished=true;return 'win'}
   return
 }
 const n=laptops.findIndex(p=>close(p,1.65));
 if(n<0||r.rejected.includes(n))return;
 if(n===r.picked){r.step=1;return 'found'}
 r.rejected.push(n);return 'wrong'
}
function missionScore(save){
 return challenges.reduce((s,q,i)=>s+(save.done.includes(i)?q.xp:0),0)
}
function missionRecord(save,r){
 if(!r.finished)return {};
 const fresh=!save.done.includes(r.id);
 if(fresh)save.done.push(r.id);
 const best=r.id===0&&(!save.best||r.time<save.best);
 if(best)save.best=r.time;
 if(fresh&&save.done.length===challenges.length)save.stars=true;
 return {best,fresh}
}
function loadRecord(str){
 let s;
 try{s=JSON.parse(str)}catch{}
 return {done:challenges.map((_,i)=>i).filter(i=>Array.isArray(s?.done)&&s.done.includes(i)),best:Number.isFinite(s?.best)&&s.best>0?s.best:0,stars:s?.stars===true,sound:s?.sound===true}
}
