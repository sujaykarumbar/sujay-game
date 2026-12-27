'use strict';
// Shared geometry stays in the city scene. Nothing adds collision obstacles.
function missionArt(T,scene,plan,hero,getRooms){
 const group=(parent)=>{const g=new T.Group();parent.add(g);return g};
 const base=group(scene),race=group(base),search=group(base),drop=group(base);
 const mesh=(p,geo,color,x=0,y=0,z=0)=>{
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({color,toneMapped:false,side:T.DoubleSide}));
  m.position.set(x,y,z);p.add(m);return m
 };
 const box=(p,x,y,z,a,b,c,col)=>mesh(p,new T.BoxGeometry(a,b,c),col,x,y,z);
 const locate=(p,q)=>p.position.set(q[0],plan.ground(-1,...q)+.035,q[1]);
 function ring(p,r,w,color,y){
  const m=mesh(p,new T.RingGeometry(r-w,r,44),color,0,y);
  m.rotation.x=-Math.PI/2;return m
 }
 function diamond(p,col){
   const g=group(p);mesh(g,new T.OctahedronGeometry(.24),col);

   return g
 }
 const gate=group(race);
 mesh(gate,new T.TorusGeometry(1.65,.092,7,48),'#ffb337',0,1.55);
 mesh(gate,new T.TorusGeometry(1.55,.027,5,48),'#fff4bd',0,1.55);
 for(const sign of [1,-1]){
   box(gate,1.64*sign,.77,0,.112,1.54,.112,'#ffc348');
   box(gate,1.64*sign,.11,0,.45,.22,.5,'#242b38');
   for(const d of [-1,1])box(gate,1.64*sign,1.4+d*.21,.095,.15,.093,.1,'#fff7d1')
 }
 const pulse=ring(gate,1.35,.11,'#ffca4b',.015);
 const pointers=[];
 for(let j=0;j<3;j++){
   const arrow=group(gate);arrow.position.z=.48+j*.99;
   for(const s of [-1,1]){
    const bar=box(arrow,s*.215,.11,0,.54,.045,.135,'#ffec93');bar.rotation.y=-s*.54
   }
   pointers.push(arrow)
 }
 const clueColor=['#73ffe2','#ff8db9','#aeabff'];
 function laptop(where,k){
   const g=group(search);locate(g,where);const screen=group(g);
   ring(g,1.02,.085,clueColor[k],.01);
   box(screen,0,0,0,1.27,.069,.82,'#bbc8e0');
   box(screen,0,.04,-.1,1.12,.025,.48,'#1f304d');
   box(screen,0,.04,.245,.37,.025,.18,'#8994af');
   box(screen,0,.4,-.36,1.29,.82,.078,'#1c2941');
   box(screen,0,.4,-.313,1.18,.72,.02,clueColor[k]);
   if(k===0){
     const path=new T.Shape();
     [[.16,.31],[-.18,-.03],[-.03,-.03],[-.14,-.31],[.20,.04],[.06,.04],[.16,.31]].forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));
     mesh(screen,new T.ShapeGeometry(path),'#133231',0,.4,-.29)
   }else if(k===1){
     mesh(screen,new T.RingGeometry(.123,.225,20),'#431837',0,.4,-.29)
   }else{
     box(screen,0,.4,-.29,.34,.34,.02,'#322c58').rotation.z=Math.PI/4
   }
   const marker=diamond(g,clueColor[k]);
   return {g,screen,marker}
 }
 const units=clueColor.map((_,i)=>laptop(laptops[i],i));
 locate(drop,[11,34.8]);
 ring(drop,1.65,.13,'#78ffe5',.02);ring(drop,1.34,.045,'#ddfffa',.02);
 const flag=diamond(drop,'#83ffea');
 box(drop,0,.58,.48,1.54,1.15,.82,'#18394a');
 box(drop,0,1.19,.48,1.72,.115,.92,'#77ffdf');
 box(drop,0,.77,.052,.93,.17,.036,'#071d28');
 for(let i=0;i<3;i++)box(drop,-.37+i*.18,.48,.052,.095,.08,.03,'#72ffde');
 const sparks=group(hero);sparks.name='mission-stars';
 const stars=Array.from({length:13},(_,i)=>mesh(sparks,new T.OctahedronGeometry(.036),i%2?'#ffce66':'#fff7d2'));
 stars.forEach(m=>{m.userData.actor=true});
 const collectible=new T.Group(),usb=group(collectible);
 ring(collectible,.77,.055,'#caee72',.031);
 ring(collectible,.86,.023,'#f2ffbd',.031);
 box(usb,0,0,0,.35,.56,.138,'#9cdf35');
 box(usb,0,.334,0,.25,.19,.089,'#e0efe5');
 for(const d of [-1,1]){
   box(usb,d*.06,.374,0,.038,.036,.094,'#122327');
   box(usb,0,-.047,d*.071,.26,.29,.018,'#153538');
   box(usb,0,-.048,d*.082,.14,.04,.018,'#c7ff7a')
 }
 let tier=0;
 function refresh(r){
   collectible.removeFromParent?.();
   if(collectible.parent)collectible.parent.remove(collectible);
   if(r?.id===6&&!r.finished){
     const [x,z]=r.drives[r.step];
     collectible.position.set(x,plan.ground(r.step,x,z),z);
     getRooms()[r.step].scene.add(collectible)
   }
   base.visible=!!r&&r.id<2&&!r.finished;
   race.visible=r?.id===0;search.visible=r?.id===1&&!r.step;drop.visible=r?.id===1&&!!r.step;
   if(!base.visible)return;
   if(r.id===0){
     const p=gatePath[r.step],old=r.step?gatePath[r.step-1]:[1,17.5];
     locate(gate,p);gate.rotation.y=Math.atan2(old[0]-p[0],old[1]-p[1])
   }else if(!r.step){
     units.forEach(({g},k)=>{
       const i=(r.picked+k)%3;locate(g,laptops[i]);g.visible=!r.rejected.includes(i)
     })
   }
 }
 function tick(t,camera,bonus){
   if(collectible.parent){
     usb.position.y=1.04+Math.sin(t*2.9)*.11;
     usb.rotation.set(-.16,t*1.61,.32)
   }
   if(tier!==bonus){
     tier=bonus;
     stars.forEach((m,i)=>m.material.color.setHex(tier===2?[0xa2f2ff,0x8179ff,0xffc8f2,0xeefcff][i%4]:i%2?0xffce66:0xfff7d2))
   }
   sparks.visible=!!bonus;
   if(bonus)stars.forEach((m,i)=>{
     const phase=(t*.73+i/13)%1,angle=phase*2.7+i*2.38;
     m.position.set(.48*Math.sin(angle),.08+.91*phase,.18+Math.cos(angle)*.44);
     m.scale.setScalar(Math.sin(phase*Math.PI));m.scale.y*=1.64
   });
   if(!base.visible)return;
   if(race.visible){
     pulse.scale.setScalar(1+.12*Math.sin(t*5));
     pointers.forEach((m,i)=>{m.position.y=.1+.06*Math.sin(t*6+i*1.3)})
   }else if(drop.visible){
     flag.position.y=2.05+.13*Math.sin(t*3);flag.rotation.y=t*2
   }else units.forEach(({g,screen,marker},i)=>{
     const cy=.63+.11*Math.sin(t*2.9+i);
     screen.position.y=cy;
     screen.rotation.y=Math.atan2(camera.position.x-g.position.x,camera.position.z-g.position.z);
     marker.position.y=cy+1.41;marker.rotation.y=t*1.7
   })
 }
 refresh(null);sparks.visible=false;
 return {refresh,tick}
}
