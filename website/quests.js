'use strict';
// Pure game rules. Positions are in the same metre grid as cityPlan().
const challenges=[
 {name:'Fountain Rush',place:'Central Park',kind:'Time trial',xp:150,hue:'#ffcc68',body:'Run through nine gold gates around the fountain. Can you finish in 25 seconds?'},
 {name:'CampusFind',place:'Central Park',kind:'Lost & found',xp:200,hue:'#7be8d9',body:'Find a student’s missing laptop in the park and return it to Cinema Café.'},
 {name:'Client Match',place:'Botanical Atrium',kind:'WebMorph Studio',xp:150,hue:'#ffa9bf',body:'Read three client requests. Pick the right website from Sujay’s real agency work.'},
 {name:'Signal Sync',place:'NovaTech HQ',kind:'Memory game',xp:200,hue:'#b3aeff',body:'Restore the lights at NovaTech by repeating three increasingly long patterns.'},
 {name:'SafeDrive Sprint',place:'South Bridge',kind:'Driving',xp:250,hue:'#ff996b',body:'Take the sports coupe across the river. Steer through at least five of seven gates.'},
 {name:'Drone Rush',place:'Riverfront',kind:'Flight',xp:250,hue:'#65dbff',body:'Pilot a drone over the suspension bridge. Fly through five of seven sky rings.'},
 {name:'Vault Run',place:'All six rooms',kind:'Treasure hunt',xp:300,hue:'#c0ed75',body:'Recover six lost USB drives. Each gallery hides one, and the spots change on replay.'}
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
 return {id,drives:id===6?driveSpots.map(pair=>pair[random()<.5?0:1]):[],step:0,time:0,started:false,finished:false,picked:Math.floor(random()*3),rejected:[],goals,options,patterns,typed:0,errors:0}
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
 const course=r.id===4||r.id===5;
 const best=course?(!save.times[r.id]||r.time<save.times[r.id]):r.id===0&&(!save.best||r.time<save.best);
 if(best&&course)save.times[r.id]=r.time;
 else if(best)save.best=r.time;
 if(fresh&&(save.done.length===4||save.done.length===challenges.length))save.stars=true;
 return {best,fresh}
}
function loadRecord(str){
 let s;
 try{s=JSON.parse(str)}catch{}
 const times={};for(const id of [4,5])if(Number.isFinite(s?.times?.[id])&&s.times[id]>0)times[id]=s.times[id];
 return {times,done:challenges.map((_,i)=>i).filter(i=>Array.isArray(s?.done)&&s.done.includes(i)),best:Number.isFinite(s?.best)&&s.best>0?s.best:0,stars:s?.stars===true,sound:s?.sound===true}
}

// Driving along +X and flying along +Z use a common forward/right/up frame.
// Each target is [distance along route, offset to the right, altitude].
const courses={
 4:[[21,0,0],[47,-3.3,0],[75,3.25,0],[98,-2.7,0],[124,2.5,0],[151,-3.3,0],[176,1.8,0]],
 5:[[18,0,31],[42,5,37],[64,-4,34],[86,4,28],[110,-5,24],[132,5,31],[154,-2,26]]
};
const driveSpots=[
 [[2.2,3.3],[-5.4,2.9]],[[3.6,4.25],[-4,3.75]],[[-3,4.15],[4,4.7]],
 [[4,9.4],[-5,7.3]],[[-3.7,4.35],[4.8,3.6]],[[4.6,5.3],[-4,4.75]]
];
function collectDrive(r,x,z){
 if(r?.id!==6||r.finished)return;
 const [a,b]=r.drives[r.step];
 if(Math.hypot(a-x,b-z)>1.08)return;
 r.finished=++r.step===driveSpots.length;
 return r.finished?'win':'collect'
}
function startRide(r){
 Object.assign(r,{flight:r.id===5,course:courses[r.id],hits:0,distance:0,side:0,height:r.id===5?31:0,
   speed:0,vx:0,vy:0,brake:false,guide:false,assists:0,roll:0,pitch:0,failed:false});
 return r
}
function rideStep(r,dt,x,up){
 if(!r||r.finished||r.failed||dt<=0)return;
 const [gate,target,alt]=r.course[r.step],fly=r.flight;
 const clamp=(v,lim)=>Math.min(lim,Math.max(-lim,v));
 const ease=(v,to,k)=>v+(to-v)*(1-Math.exp(-dt*k));
 if(Math.abs(x)+Math.abs(up)>.08){r.started=true;r.guide=false}
 if(r.guide)r.started=true;
 if(!r.started)return;
 r.time+=dt;
 const old=r.speed;
 r.brake=!fly&&up<-.12;
 // Cruise when the stick is released. One gate of assist costs two seconds.
 const power=fly?10:up<0?11*(1+up):11+9*up;
 r.speed=ease(old,Math.max(0,power),r.brake?6:2.25);
 const lateral=fly?9:Math.min(6.7,r.speed*.59);
 const side=r.guide?clamp((target-r.side)*4,lateral):lateral*x;
 const climb=r.guide?clamp((alt-r.height)*4,8):up*8;
 r.vx=ease(r.vx,side,9);
 r.vy=fly?ease(r.vy,climb,9):0;
 r.side=clamp(r.side+dt*r.vx,fly?8.6:4.9);
 r.height=fly?Math.max(21,Math.min(44,r.height+dt*r.vy)):0;
 r.distance+=dt*(old+r.speed)*.5;
 r.roll=ease(r.roll,-r.vx*(fly?.054:.007),7);
 r.pitch=ease(r.pitch,fly?-.19+r.vy*.039:clamp((r.speed-old)/dt*.0018,.038),8);
 if(r.distance<gate)return;
 const hit=Math.hypot(r.side-target,r.height-alt)<=(fly?3.35:1.88);
 if(hit)r.hits++;
 if(r.guide){r.assists++;r.time+=2}
 r.guide=false;
 if(++r.step===r.course.length){
   r.finished=r.hits>=5;r.failed=!r.finished;
   return r.finished?'win':'fail'
 }
 return hit?'clear':'miss'
}
