'use strict';
const cityJobs=[
 ['Midnight Racer','Beat 17 seconds across South Bridge. Stay between the lit posts.',250],
 ['SafeDrive AI','Make three deliveries. Keep a safety score of 60 or more.',300],
 ['Stunt Master','Launch a bike off the bridge ramp. Land a jump of at least 2 metres.',250],
 ['Drone Rescue','Pilot a search drone over the river and scan three distress beacons.',250],
 ['Skyfall','Take the express lift up Aurelia Spire, then parachute to the park.',350],
 ['Secret Island','Swim to the little river island, collect its relic and swim back.',250],
 ['Code Hunter','Find four programming tokens on foot in Central Park.',200],
 ['Lost in the City','Follow three clues through Sujay’s portfolio district.',250],
 ['WebMorph CEO','Choose a product, a feature and a release plan for three clients.',200],
 ['The Interview','Answer three questions from Sujay’s projects.',200],
 ['Bridge League','Compete against other drivers in a live sprint.',300]
]
const cityStops=[
 [[-33,82],[4,82],[43,82],[79,82],[110,82]],
 [[27,82],[28,28],[88,28]],
 [[51,82],[75,82]],
 [[57,12],[67,0],[52,-13]],
 [[1,-11]],
 [[60,3],[47,11]],
 [[1,12,'JS'],[12,1,'SQL'],[1,-10,'C++'],[-10,1,'Python']],
 [[-36,1,'Who keeps the project collection?'],[-42,-33.4,'Visit the hotel where the studio works.'],[11,35.5,'Find the café that holds the contact book.']]
]
function safeScore(d){return Math.max(0,100-18*d.impacts-10*d.harsh-Math.floor(d.fast*4))}
function createDispatch(ctx){
 const {T,scene,hero,camera,actor,plan,street,atmosphere,notify,place,network,release,stopRoute,finish,moveTo,shadow,cast}=ctx
 const {max,min,sin,cos,hypot,PI}=Math,$=i=>document.getElementById(i),pos=hero.position
 let run=null,guard=0,prevYaw=0
 const group=new T.Group();scene.add(group)
 function part(root,geo,color,x,y,z,basic=false){
  const m=new T.Mesh(geo,basic?new T.MeshBasicMaterial({color,side:T.DoubleSide}):new T.MeshStandardMaterial({color,roughness:.51,side:T.DoubleSide}))
  m.position.set(x,y,z);root.add(m);return m
 }
 const box=(g,c,x,y,z,w,h,d,l=false)=>part(g,new T.BoxGeometry(w,h,d),c,x,y,z,l)
 const ring=(g,c,x,y,z,r)=>part(g,new T.TorusGeometry(r,.072,7,54),c,x,y,z,true)
 const halo=new T.Group(),ramp=new T.Group(),chute=new T.Group(),craft=new T.Group(),beacon=new T.Group();
 group.add(halo,ramp,chute,craft,beacon);
 const craftKit=installRides(T,scene,camera,plan).drone(craft)
 const gold=0xffba40,mint=0x54ffd0,ink=0x192739;
 ring(halo,mint,0,.16,0,1.27).rotation.x=PI/2;
 const crystal=part(halo,new T.OctahedronGeometry(.47),gold,0,1.39,0,true)
 for(const s of [-1,1]){
   box(beacon,ink,4.45*s,2,0,.25,4,.28)
   box(beacon,mint,4.45*s,2,0,.28,3.75,.31,true)
   box(ramp,gold,0,.72,3.28*s,6.2,.14,.32,true).rotation.z=.226
 }
 box(beacon,mint,0,4,0,9,.13,.21,true)
 box(ramp,ink,0,.65,0,6.16,.12,6.6).rotation.z=.226
 for(let n=0;n<3;n++)for(const s of [-1,1]){
   const o=box(ramp,gold,n*1.5-1.86,.32+n*.345,s*.78,.32,.055,1.77,true)
   o.rotation.order='ZYX';o.rotation.z=.226;o.rotation.y=-s*.43
 }
 ramp.position.set(49,.08,82)
 for(let i=0;i<9;i++){
   const panel=part(chute,new T.SphereGeometry(1,10,8,0,2*PI,0,PI*.68),i===4||i===1||i===7?0xffd17f:0xf24427,(i-4)*.72,4.5-(i-4)**2*.074,0)
   panel.scale.set(.45,.55,1.54)
 }
 for(const s of [-1,1])for(const t of [-1,1]){
   const a=new T.Vector3(.28*s,1.45,0),b=new T.Vector3(2.8*s,3.48,t*.91)
   const wire=part(chute,new T.CylinderGeometry(.012,.012,a.distanceTo(b),5),ink,0,0,0)
   wire.position.lerpVectors(a,b,.5);wire.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize())
 }
 // A small island in the unbridged stretch of the river.
 part(group,new T.CylinderGeometry(3.65,5,1.55,24),0xc89f64,60,-.71,3)
 part(group,new T.CylinderGeometry(3,3.6,.18,24),0x6a9546,60,.085,3)
 const trunk=part(group,new T.CylinderGeometry(.11,.2,3.84,9),0x986244,61.7,1.81,3);trunk.rotation.z=-.15
 for(let n=0;n<8;n++){
   const a=n*PI/4,leaf=part(group,new T.SphereGeometry(1,8,5),n%2?0x217342:0x3b9956,62+sin(a)*1.2,3.7,3+cos(a)*1.2)
   leaf.scale.set(.49,.18,1.96);leaf.rotation.order='YXZ';leaf.rotation.set(.25,a,0)
 }
 // The roof deck is connected to the tower by a panoramic lift.
 box(group,ink,1,89.7,-48,11,.5,15)
 for(const x of [-4.4,6.4])box(group,mint,x,90,-48,.11,.13,15,true)
 const lift=new T.Group();group.add(lift);lift.position.set(1,.4,-38.15)
 box(lift,ink,0,-.14,0,3,.24,2.9)
 for(const x of [-1.39,1.39])box(lift,mint,x,.47,0,.056,.96,2.87,true)
 lift.visible=false
 // Two service forecourts. Stop beside a pump to refuel and repair.
 const service=[[-16,36.8],[101,18.8]]
 for(const [x,z] of service){
   box(group,ink,x,2.96,z,5,.29,2.6);box(group,mint,x,2.78,z,5,.09,2.6,true)
   for(const i of [-1,1]){
    const a=x+i*1.66;box(group,ink,a,1.55,z,.26,2.6,.33);box(group,0xff5828,a,.96,z,.68,1.4,.72)
    box(group,0xbffff3,a,1.3,z,.54,.28,.76,true)
   }
 }
 function clear(){
   lift.visible=halo.visible=beacon.visible=chute.visible=craft.visible=ramp.visible=false
   street.ramp(false);if(!street.active()){hero.rotation.x=hero.rotation.z=0;hero.visible=true}
   document.body.classList.remove('specialFlight','contract')
   $('objective').hidden=true;stopRoute();release()
 }
 clear()
 function track(){return run?.id===10?cityStops[0]:cityStops[run?.id]}
 function aim(){
   const t=track()?.[run?.step];if(!t)return;
   const [x,z]=t;
   halo.visible=run.id>2&&run.id!==10;beacon.visible=!halo.visible
   halo.position.set(x,run.id===3?11:run.id===5?.14:plan.ground(-1,x,z),z)
   beacon.position.set(x,plan.ground(-1,x,z),z)
   beacon.rotation.y=run.id===1&&run.step===1?0:PI/2
 }
 function launch(id){
   if(street.active()||run)return false;
   const stop=[[-61,82],[-61,82],[12,82],[56,17],[1,-38],[42,11],[1,17.5],[1,17.5]][id]||[-61,82]
   run={id,step:0,time:0,impacts:0,harsh:0,fast:0,speed:0,started:false,h:0,dx:0,dz:0,clock:atmosphere.read()[0],cycle:atmosphere.cycle()}
   if(id===0)atmosphere.clock(21.35)
   if(id===1)atmosphere.clock(8.6)
   place(-1,...stop,-PI/2);guard=0
   if(id<3||id===10){
     if(!street.stage(id===2?'bike':'car',...stop)){end();return false}
     street.ramp(id===2);ramp.visible=id===2
     if(id===10){run.startAt=network.info().race;network.join()}
   }
   if(id>=3&&id<=5){
     document.body.classList.add('specialFlight')
     if(id===3){pos.set(56,12,17);craft.visible=true;hero.visible=false}
     if(id===4){lift.visible=true;pos.set(1,.4,-38.15);run.h=.4}
     if(id===5)pos.set(47,-1.91,11)
   }
   if(id===6||id===7)place(-1,1,17.5,0)
   $('objective').hidden=false;document.body.classList.add('contract');aim();return true
 }
 function end(won,detail){
   if(!run)return;
   const r=run;run=null;clear()
   if(r.id===10)network.leave()
   if(r.id<2){atmosphere.clock(r.clock);if(r.cycle)atmosphere.toggle()}
   if(r.id>=3&&r.id<=5){
     const safe=r.id===3?[41,11]:r.id===4?[1,-11]:[42,11]
     place(-1,...safe,0)
   }
   if(won!=null){
     if(street.selected()){const v=street.selected();v.speed=v.pitch=v.roll=v.wheelie=v.slip=0}
     finish(r.id,won,detail,r.time)
   }
 }
 function mark(title,text){
   $('objectiveTitle').textContent=title;$('objectiveBody').textContent=text
 }
 function airborne(){return run&&run.id>=3&&run.id<=5}
 function airborneStep(dt,t,x,z,jump){
   const r=run,i=r.id;r.time+=dt;cast.visible=shadow.visible=false
   const lerp=1-Math.exp(-dt*4),travel=(speed,dir=-1)=>{
     r.dx+=(x*speed-r.dx)*lerp;r.dz+=(z*speed*dir-r.dz)*lerp;pos.x+=r.dx*dt;pos.z+=r.dz*dt
   }
   if(i===3){
     travel(9);pos.x=max(47,min(73,pos.x));pos.z=max(-17,min(18,pos.z));pos.y=12.55;
     craft.position.copy(pos);craftKit.animate({pitch:-r.dz*.028,vx:r.dx,roll:-r.dx*.042,distance:t*4},t);
     camera.position.set(pos.x,26,pos.z+10);camera.lookAt(pos.x,10,pos.z-2)
   }else if(i===4){
     if(r.time<5.5){
       const u=min(1,r.time/5.5);r.h=.4+89.57*u*u*(3-2*u)
       pos.y=lift.position.y=r.h;hero.rotation.set(0,PI,0);actor.animate(0,dt,t,0)
       camera.position.set(6,r.h+2.6,-31);camera.lookAt(pos.x,r.h+1.22,pos.z)
       mark('Skyfall · Express lift',Math.round(r.h)+' m above the city');return
     }
     if(!r.flying){
       const oldZ=pos.z;travel(4.2);pos.x=max(-3,min(5,pos.x));pos.z=max(-47,min(-37.2,pos.z))
       if(pos.z<-39.6&&pos.z>-40.7&&Math.abs(pos.x-1)>1.28)pos.z=oldZ
       hero.rotation.y=Math.atan2(-r.dx,-r.dz);actor.animate(hypot(r.dx,r.dz),dt,t,0)
       camera.position.set(pos.x,93,pos.z+6);camera.lookAt(pos.x,90.8,pos.z);
       mark('Skyfall · Roof deck','Explore with WASD · Space or Jump to launch')
       if(jump){r.flying=1;pos.set(1,89.95,-38);r.dx=0;r.dz=4}
       return
     }
     r.flying+=dt;chute.visible=r.flying>1.72
     r.dx+=(-x*6-r.dx)*lerp;r.dz+=(2.07+z*4.7-r.dz)*lerp;
     pos.x=max(-13,min(15,pos.x+r.dx*dt));pos.z=max(-35,min(-6.9,pos.z+r.dz*dt))
     r.h=max(.4,r.h-dt*(chute.visible?5.6:14));pos.y=r.h;hero.rotation.set(.15,PI,-r.dx*.055)
     chute.position.copy(pos);chute.rotation.z=-r.dx*.055
     actor.animate(0,dt,t,0,{glide:chute.visible?1:.5})
     camera.position.set(pos.x,r.h+6,Math.max(-39,pos.z-9));camera.lookAt(pos.x,r.h-2,pos.z+3)
     const d=hypot(pos.x-1,pos.z+11);mark('Skyfall · '+Math.ceil(r.h)+' m','Land on gold · '+Math.round(d)+' m away · '+(pos.x>2?'Right ':pos.x<0?'Left ':'')+(pos.z<-12?'Forward':pos.z>-10?'Back':''))
     if(r.h<=.41)end(d<5,d<5?'Landed in Central Park.':'Land within five metres of the gold marker.')
     return
   }else{
     travel(3.55);pos.x=max(46.5,min(73,pos.x));pos.z=max(-17,min(18,pos.z))
     const land=hypot(pos.x-60,pos.z-3)<3.5
     const face=Math.atan2(-r.dx,-r.dz);if(hypot(r.dx,r.dz)>.16)prevYaw=face
     r.h+=(Number(!land)-r.h)*lerp
     pos.y=.18-1.95*r.h+.044*sin(4*t)
     hero.rotation.set(-r.h*.59,prevYaw,0,'YXZ')
     actor.animate(land?hypot(r.dx,r.dz):0,dt,t,0,{swim:r.h})
     camera.position.set(pos.x,pos.y+4.5,pos.z+6.5);camera.lookAt(pos.x,pos.y+1.1,pos.z-1)
   }
   update(dt,t)
 }
 function update(dt,t){
   if(!run)return;
   const r=run,i=r.id,v=street.selected(),points=track(),[x,z,name]=points[r.step];
   if(i===10){
     if(!v){end(false,'Stay in the car to record your time.');return}
     if(!network.info().online){end(false,'Connection lost. Rejoin through Online.');return}
     const seconds=(network.now()-r.startAt)/1000
     if(seconds<0){mark('Bridge League · '+Math.ceil(-seconds),'Hold accelerate · Automatic start');return}
     if(seconds>45){end(false,'The race window has closed.');return}
     r.time=seconds
   }else if(i<3){
     if(!v){end(false,'Stay in your vehicle to complete the course.');return}
     if(v.speed>.4)r.started=true;
     if(r.started)r.time+=dt
     if(i===1){
       r.impacts=v.impacts;if(v.speed>19)r.fast+=dt
       if(r.speed-v.speed>dt*12&&t>guard){guard=t+1.25;r.harsh++}
       r.speed=v.speed
     }
     if(i===0&&r.time>17){end(false,'Finish before the 17 second cutoff.');return}
   }else if(i>5)r.time+=dt
   const d=hypot(pos.x-x,pos.z-z)
   crystal.rotation.y=t*2.4;crystal.position.y=1.56+sin(t*3)*.18
   const hint=i===1?'Safety '+safeScore(r)+' · Stay under 68 km/h':i===2?'Build speed · Hold Shift to wheelie':i===7?name:i===6?'Find '+name:i===5?r.step?'Return to the dock':'Swim to the relic':i===3?'Scan beacon '+(r.step+1):'W to accelerate · A/D to steer'
   const count=(r.step+1)+'/'+points.length;
   mark(cityJobs[i][0]+' · '+count+' · '+Math.round(d)+' m',hint+(i<3||i===10?' · '+r.time.toFixed(1)+' s':''))
   const crossed=i===1?d<7:i<3||i===10?pos.x>=x-1&&Math.abs(pos.z-z)<4.64:d<(i===7?2.9:1.95)
   if(!crossed)return
   if(++r.step>=points.length){
     if(i===10){r.step--;network.send();return}
     if(i===1){end(safeScore(r)>=60,'Safety '+safeScore(r)+'/100 · '+r.harsh+' hard brakes · '+r.impacts+' impacts');return}
     if(i===2){const height=Math.floor((v.maxAir||0)*100)/100;end(height>=2,'Peak jump '+height.toFixed(2)+' m · Target 2 m');return}
     end(true,'All '+points.length+' objectives completed in '+r.time.toFixed(1)+' s.');return
   }
   aim()
 }
 function guide(){
   if(!run)return;
   if(run.id===6||run.id===7)moveTo(...track()[run.step]);
   else notify(cityJobs[run.id][1],3200)
 }
 function draw(c){
   if(!run)return;
   const [x,z]=track()[run.step];c.fillStyle='#ffcb52';c.beginPath();c.arc(x,z,4.8,0,PI*2);c.fill()
 }
 return {launch,end,update,service,airborne,airborneStep,guide,draw,active:()=>run,
  hold:()=>run?.id===10&&network.now()<run.startAt,
  race:()=>[0,2,10].includes(run?.id),accept:ms=>{if(run?.id===10)end(true,'Official time '+(ms/1000).toFixed(2)+' s')}}
}
