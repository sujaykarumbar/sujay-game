'use strict';
// Street vehicles use metres, signed m/s and yaw measured from -Z.
const streetBays=[
 ['car',5.3,22.53,-Math.PI/2,0xeb4419],['bike',-3.3,22.13,Math.PI/2,0x19debb],
 ['bike',-51,-20.45,Math.PI/2,0xff641e],['car',-48,-31.48,Math.PI/2,0x3f7dda],
 ['car',108,22.44,-Math.PI/2,0xdfe5eb],['bike',97.54,-12,0,0xff453f],
 ['car',-57,76.43,-Math.PI/2,0xffbd28],['bike',15,76.38,-Math.PI/2,0x7aa4ff]
];
function streetVehicle(kind,x,z,angle,color){
 const bike=kind==='bike';
 return {bike,kind,x,z,angle,color,half:bike?1.09:2.35,width:bike?.37:1.08,
   speed:0,steering:0,slip:0,roll:0,pitch:0,brake:false,distance:0,door:0,side:-1,engine:0}
}
function streetPoint(v,right,back){
 const c=Math.cos(v.angle),s=Math.sin(v.angle);
 return [v.x+right*c+back*s,v.z-right*s+back*c]
}
function touchesVehicle(v,x,z,radius){
 const dx=x-v.x,dz=z-v.z;
 if(Math.abs(dx)>v.half+radius+.4||Math.abs(dz)>v.half+radius+.4)return false;
 const c=Math.cos(v.angle),s=Math.sin(v.angle);
 return Math.abs(dx*c-dz*s)<v.width+radius&&Math.abs(dx*s+dz*c)<v.half+radius
}
function streetBlocked(plan,v,x,z,a,fleet,traffic,people){
 const radius=v.width,reach=v.half-radius;
 // Three overlapping circles form a capsule. Test the ends as well as the centre.
 for(const k of [-1,0,1]){
   const X=x+k*Math.sin(a)*reach,Z=z+k*Math.cos(a)*reach;
   if(X<-86+radius||X>143-radius||Z<-86+radius||Z>88-radius||
      plan.hit(-1,X,Z,radius,false,true))return 'obstacle';
   if(X>43.45-radius&&X<76.55+radius&&![-80,-26,28,82].some(b=>Math.abs(Z-b)<6.95-radius))return 'river';
   if(fleet.some(other=>other!==v&&touchesVehicle(other,X,Z,radius)))return 'parked vehicle';
   if(traffic.some(o=>{
     if(o.claimed||!o.mesh.visible)return false;
     const p=o.mesh.position,dx=Math.abs(X-p.x),dz=Math.abs(Z-p.z);
     return (o.axis==='x'?dx:dz)<o.half+radius&&(o.axis==='x'?dz:dx)<.89+radius
   }))return 'traffic';
   if(people.some(o=>o.mesh.visible&&Math.hypot(X-o.mesh.position.x,Z-o.mesh.position.z)<radius+.21))return 'pedestrian'
 }
 return ''
}
// Integrate in small steps so a slow frame cannot jump a kerb or a wall.
function advanceStreet(v,dt,steer,gas,handbrake,blocked,offroad=false){
 const {min,max,abs,sign,sin,cos,exp,tan,ceil}=Math;
 const count=max(1,ceil(dt*100)),h=dt/count,b=v.bike;
 let impact='';
 for(let n=0;n<count;n++){
   const old=v.speed,s=abs(old),opposing=gas*old<0;
   const top=gas<0?6:offroad?(b?10:8):b?30:26;
   const thrust=gas*(opposing?17:gas<0?5.5:b?10.5:8.6);
   const drag=handbrake?20:(offroad?3.1:1.65)+.005*s*s;
   const accel=handbrake?0:thrust;
   let speed=old+h*accel;
   speed=sign(speed)*max(0,abs(speed)-h*(gas&&!handbrake?.34:drag));
   if(abs(speed)>top)speed=sign(speed)*max(top,s-10*h);
   if(opposing&&sign(speed)!==sign(old))speed=0;
   v.brake=!!(handbrake||opposing||gas<0);
   v.steering+=(steer-v.steering)*(1-exp(-h*(steer?6.8:10)));
   const steering=v.steering*(b?.56:.67)/(1+s*s*(b?.008:.0036));
   const rate=-speed*tan(steering)/(b?1.56:2.82)*(handbrake&&!b?1.64:1);
   v.slip+=((!b&&handbrake?-.28*rate:0)-v.slip)*(1-exp(-h*5));
   const a=v.angle+rate*h,f=(v.angle+a)/2+v.slip,ds=h*(speed+old)*.5;
   const x=v.x-sin(f)*ds,z=v.z-cos(f)*ds;
   if(Math.abs(ds)>.000001&&(impact=blocked(x,z,a))){
     v.speed=v.slip=0;v.pitch=-min(.07,s*.004);v.brake=true;break
   }
   v.roll+=((b?max(-.56,min(.56,Math.atan(speed*rate/14))):-.0034*speed*rate)-v.roll)*(1-exp(-h*7));
   v.pitch+=(max(-.045,min(.038,(speed-old)/h*.0028))-v.pitch)*(1-exp(-h*8));
   v.x=x;v.z=z;v.angle=a;v.speed=speed;v.distance+=ds
 }
 return impact
}

function installStreets({T,plan,scene,camera,actor,vehicles,people,approach,begin,returnFoot,notify,allowed,software}){
 const {PI,min,max,abs,hypot,sin,cos,atan2}=Math;
 const $=id=>document.getElementById(id),pos=actor.root.position;
 const clamp=(x,lo,hi)=>min(hi,max(lo,x)),mix=(a,b,p)=>a+(b-a)*p;
 const ease=(x,lo=0,hi=1)=>{const t=clamp((x-lo)/(hi-lo),0,1);return t*t*(3-2*t)};
 const angleDiff=(a,b)=>atan2(sin(b-a),cos(b-a));
 const factory=installRides(T,scene,camera,plan),fleet=[];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const vehicleRoot=new T.Group();scene.add(vehicleRoot);
 let current=null,mode='foot',progress=0,access=null,enabled=true,orbit=0,lookDelay=0,viewYaw=0,viewTilt=.23;
 let onGas=false,onBrake=false,lastBump=-10,lastHUD=-1,walkFacing=0,travelled=0;
 const cameraStart=new T.Vector3(),cameraRotation=new T.Quaternion(),focus=new T.Vector3();
 let rearView=false,cinematic=0;
 function setRear(on){
   rearView=on;orbit=0;
   $('rearView').setAttribute('aria-pressed',String(on));
   $('rearView').textContent=on?'Front view':'Rear view'
 }
 const dist=v=>hypot(pos.x-v.x,pos.z-v.z);
 function add(v){
   const world=new T.Group();vehicleRoot.add(world);v.world=world;
   v.mesh=v.bike?factory.bike(world,v.color):factory.coupe(world,v.color);
   v.y=plan.ground(-1,v.x,v.z);v.mount=0;
   world.traverse(m=>{if(m.isMesh){m.userData.ride=v.kind;m.userData.actor=false;
     if(software&&m.material.map?.isCanvasTexture)m.userData.actor=true;
   }});
   v.mesh.frame.traverse(m=>{if(m.isMesh)m.frustumCulled=true});
   fleet.push(v);display(v);return v
 }
 function display(v){
   v.world.position.set(v.x,v.y,v.z);v.world.rotation.y=v.angle;
   v.mesh.animate(v)
 }
 function parking(x,z,r){
   return fleet.some(v=>v!==current&&touchesVehicle(v,x,z,r))
 }
 function rebuild(){plan.parking(enabled?parking:null)}
 for(const bay of streetBays)add(streetVehicle(...bay));
 rebuild();
 function enable(on){
   if(enabled===on)return;
   enabled=on;vehicleRoot.visible=on;rebuild()
 }
 function parked(kind){
   return fleet.filter(v=>!kind||v.kind===kind).sort((a,b)=>dist(a)-dist(b))
 }
 function candidate(){
   if(!enabled||current||!allowed())return;
   const nearest=parked()[0];
   let limit=nearest&&dist(nearest)<(nearest.bike?2.35:3.5)?dist(nearest):4;
   let found=limit<4?nearest:null;
   // A nearby street car can be flagged down even between parking bays.
   for(const car of vehicles){
     if(car.claimed||!car.passenger||!car.mesh.visible)continue;
     const p=car.mesh.position,d=dist(p);if(d>=limit)continue;
     const a=car.axis==='x'?-car.dir*PI/2:car.dir===1?PI:0;
     const v=streetVehicle('car',p.x,p.z,a,car.paint);
     if(streetBlocked(plan,v,v.x,v.z,a,fleet,vehicles.filter(o=>o!==car),people))continue;
     found=v;found.traffic=car;limit=d
   }
   return found
 }
 function doors(v,exiting=false){
   const result=[];
   for(const side of [-1,1]){
     for(const back of v.bike?[.22,.48,-.18]:[.44,.77,-.22]){
       const [x,z]=streetPoint(v,side*(v.bike?.875:1.72),back);
       if(plan.hit(-1,x,z,.34))continue;
       // Check the whole path swept by the driver and the open door.
       let clear=true;
       for(const t of [.2,.5,.8]){
         const [a,b]=streetPoint(v,side*(v.bike?.43+.46*t:1.08+.64*t),back);
         if(plan.hit(-1,a,b,.24,false,true))clear=false
       }
       if(!clear)continue;
       if(exiting&&vehicles.some(o=>!o.claimed&&o.mesh.visible&&hypot(o.mesh.position.x-x,o.mesh.position.z-z)<2.38))continue;
       result.push({x,z,side,back,score:exiting?(v.side===side?0:3):hypot(pos.x-x,pos.z-z)+(v.bike||side<0?0:4)})
     }
   }
   return result.sort((a,b)=>a.score-b.score)
 }
 function request(kind){
   if(!enabled||!allowed()||current)return;
   const first=kind?parked(kind):[candidate()].filter(Boolean);
   for(let v of first){
     if(v.traffic){
       v.traffic.claimed=true;v.traffic.mesh.visible=false;
       add(v);rebuild()
     }
     for(const stop of doors(v)){
       const route=plan.path(pos.x,pos.z,stop.x,stop.z);
       if(!route.length)continue;
       approach(route,{...stop,vehicle:v,place:v.bike?'Motorcycle':'Sports coupe'});return
     }
   }
   notify(kind?'No clear path. Move into the open and try again.':'Walk closer to a car or motorcycle.')
 }
 function enter(stop){
   if(!enabled||current||!allowed())return;
   current=stop.vehicle;access=stop;current.side=stop.side;
   current.world.visible=true;
   current.world.traverse(o=>{if(o.isMesh)o.userData.actor=true});
   setRear(false);cinematic=1;
   mode='enter';progress=0;orbit=0;viewTilt=.23;lookDelay=0;travelled=0;
   walkFacing=actor.root.rotation.y;
   cameraStart.copy(camera.position);cameraRotation.copy(camera.quaternion);
   viewYaw=atan2(camera.position.x-current.x,camera.position.z-current.z);
   begin();rebuild();document.body.classList.add('in-vehicle');
   $('driveType').textContent=current.bike?'Motorcycle':'Sports coupe';
   $('getOut').textContent=current.bike?'Dismount':'Exit car';
   updatePanel()
 }
 function exit(){
   if(mode==='stopping'){mode='drive';updatePanel();return}
   if(mode!=='drive')return;
   mode='stopping';onGas=onBrake=false;updatePanel()
 }
 function updatePanel(){
   const ready=mode==='drive';
   document.body.classList.toggle('in-motion',ready);
   $('getOut').disabled=!ready&&mode!=='stopping';
   $('getOut').textContent=mode==='stopping'?'Cancel stop':current.bike?'Dismount':'Exit car';
   $('streetState').textContent=ready?'Free roam':mode==='stopping'?'Braking':mode==='enter'?(current.bike?'Mounting':'Getting in'):(current.bike?'Stepping off':'Getting out')
 }
 function finish(){
   const v=current;
   v.mount=v.roll=v.pitch=v.steering=v.speed=v.door=0;v.brake=false;
   display(v);clearInput();
   v.world.traverse(o=>{if(o.isMesh)o.userData.actor=false});
   current=null;mode='foot';rebuild();
   document.body.classList.remove('in-vehicle','in-motion');
   actor.root.rotation.set(0,walkFacing,0);
   returnFoot(access.x,access.z,walkFacing,viewYaw);
   access=null
 }
 function clearInput(){onGas=onBrake=false}
 function orbitBy(x,y){
   orbit+=x;viewTilt=clamp(viewTilt+y,.04,.92);lookDelay=1.8
 }
 function cameraStep(v,dt,blend,transition){
   const damp=k=>1-Math.exp(-dt*k),speed=abs(v.speed);
   const fast=reduced?0:ease(speed,2,28);
   lookDelay=max(0,lookDelay-dt);
   if(!lookDelay&&speed>1)orbit=mix(orbit,0,damp(3));
   const entryAngle=v.angle+v.side*(v.bike?1.27:1.36);
   const target=transition?entryAngle:v.angle+orbit+(rearView?PI:0);
   viewYaw+=angleDiff(viewYaw,target)*damp(transition?5.4:5.1);
   cinematic=mix(cinematic,transition?1:0,damp(5.6));
   const radius=mix((v.bike?4.87:6.75)+.62*fast,v.bike?3.82:5.27,cinematic);
   let distance=radius;
   const sx=sin(viewYaw),sz=cos(viewYaw);
   // Shorten and lift the boom at buildings. Keep the lens clear of the body.
   for(let d=1;d<radius;d+=.19){
     if(plan.hit(-1,v.x+d*sx,v.z+d*sz,.18,true)){distance=max(.48,d-.3);break}
   }
   const y=v.y+(v.bike?1.18:.93);
   const rise=(radius-distance)*.65;
   camera.position.set(v.x+distance*sx,y+radius*Math.tan(mix(viewTilt,.195,cinematic))+rise,v.z+distance*sz);
   const lead=transition?0:min(2.2,speed*.119)*Math.sign(v.speed);
   focus.set(v.x-.45*sin(v.angle)*lead,y-.17,v.z-.45*cos(v.angle)*lead);
   camera.lookAt(focus);
   if(mode==='enter'&&blend<1){
     camera.position.lerp(cameraStart,1-blend);camera.quaternion.slerp(cameraRotation,1-blend)
   }
   const lens=(camera.aspect<1?69:55)+fast*7;
   camera.fov=mix(camera.fov,lens,damp(4));camera.updateProjectionMatrix()
 }
 function pose(v,t,dt,u){
   const bike=v.bike,seat=ease(u,.18,.86),arc=sin(PI*ease(u,.18,.82)),side=v.side;
   const moving=mode==='drive'||mode==='stopping';
   const power=ease(abs(v.speed),2,25),lean=v.roll;
   // Prefer the driver door. If it is blocked, move across the cabin after ducking in.
   const across=bike?0:ease(u,.69,.94);
   const offset=mix(side*(bike?.875:1.72),bike?0:mix(side*.41,-.41,across),seat);
   const back=mix(access.back,bike?.176:.211,seat)+.088*arc;
   // Rotate the seat anchor with the suspension and lean around the tyre contact patch.
   const lift=bike?-.029:-.53,bodyX=offset*cos(lean)-lift*sin(lean);
   const bodyY=offset*sin(lean)+lift*cos(lean);
   const [x,z]=streetPoint(v,bodyX,back*cos(v.pitch)+bodyY*sin(v.pitch));
   const floor=plan.ground(-1,access.x,access.z);
   const seatY=v.y+bodyY*cos(v.pitch)-back*sin(v.pitch);
   const y=bike?mix(floor,seatY,seat)+.061*arc:
     mix(floor,seatY,ease(u,.16,.63))-.067*arc;
   pos.set(x,y,z);
   const angle=mix(bike?.28:.99,0,seat)*side+v.angle;
   const facing=walkFacing+angleDiff(walkFacing,angle)*ease(u,0,.235);
   actor.root.rotation.set(v.pitch*seat,facing,lean,'YXZ');
   actor.animate(0,dt,t,0,{seat,bike,arc,side,power,steer:v.steering,rest:moving?1-ease(abs(v.speed),.1,2.8):1,
     doorReach:bike?0:sin(PI*ease(u,.03,.63))});
   v.door=ease(u,.04,.34)*(1-ease(u,.72,1));
   v.mount=ease(u,.1,.64);
   display(v)
 }
 function update(dt,t,steer,gas,handbrake){
   const v=current;
   if(mode==='drive'||mode==='stopping'){
     const braking=mode==='stopping';
     const throttle=braking?0:onBrake?-1:onGas?1:gas;
     const old=abs(v.speed);
     const hit=advanceStreet(v,dt,braking?0:steer,throttle,handbrake||braking,
       (x,z,a)=>streetBlocked(plan,v,x,z,a,fleet,vehicles,people),plan.ground(-1,v.x,v.z)>.2);
     if(hit&&old>2&&t-lastBump>1.2){notify('Path blocked · Reverse or turn',1450);lastBump=t}
     travelled+=abs(v.speed)*dt;
     if(braking&&abs(v.speed)<.08){
       const stop=doors(v,true)[0];
       if(stop){
         mode='exit';progress=1;access=stop;v.side=stop.side;
         v.speed=v.roll=v.pitch=v.steering=v.slip=0;walkFacing=v.angle+v.side*1.29;
         updatePanel()
       }else{
         mode='drive';updatePanel();notify('No room to get out here. Move to an open space.')
       }
     }
   }
   if(mode==='enter'||mode==='exit'){
     progress=clamp(progress+(mode==='enter'?1:-1)*dt/(v.bike?1.2:1.48),0,1);
     if(mode==='enter'&&progress===1){mode='drive';updatePanel()}
   }
   const transition=mode==='enter'||mode==='exit';
   v.y=mix(v.y,plan.ground(-1,v.x,v.z),1-Math.exp(-dt*20));
   pose(v,t,dt,progress);
   cameraStep(v,dt,ease(progress,0,.55),transition);
   if(t-lastHUD>.05){
     $('roadSpeed').textContent=Math.round(abs(v.speed)*3.6).toString().padStart(2,'0');
     $('roadGear').textContent=v.speed<-.05?'R':v.speed>.05?'D'+min(6,1+Math.floor(v.speed/5)):'N';
     $('roadTrip').textContent=Math.round(travelled)+' m';
     $('rpm').style.transform='scaleX('+(.038+.962*abs(v.speed)/(v.bike?30:26))+')';
     lastHUD=t
   }
   if(mode==='exit'&&progress===0)finish()
 }

 function refresh(t){
   for(const v of fleet)v.world.visible=v===current||dist(v)<(software?38:76);
   if(current||!enabled)return;
   if(t-lastHUD<.19)return;
   lastHUD=t;
   for(const kind of ['bike','car']){
     const near=parked(kind)[0];
     $(kind+'Dist').textContent=near?Math.ceil(dist(near))+' m':''
   }
 }
 function draw(c){
   if(!enabled)return;
   c.save();
   for(const v of fleet){
     if(v===current||dist(v)>74)continue;
     c.beginPath();c.arc(v.x,v.z,3.35,0,Math.PI*2);
     c.fillStyle=v.bike?'#79f5e1':'#ff926a';c.fill();
     c.lineWidth=1.05;c.strokeStyle='#101d2b';c.stroke()
   }
   c.restore()
 }
 function pedal(id,assign){
   const b=$(id);
   b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);assign(true)};
   b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>assign(false)
 }
 pedal('accelerate',v=>onGas=v);pedal('reverse',v=>onBrake=v);
 $('takeCar').onclick=()=>request('car');$('takeBike').onclick=()=>request('bike');
 $('getOut').onclick=exit;
 $('rearView').onclick=()=>setRear(!rearView);
 function slowTraffic(o){
   if(!enabled)return Infinity;
   const p=o.mesh.position,along=o.axis==='x';
   let ahead=Infinity;
   for(const v of fleet){
     const dx=v.x-p.x,dz=v.z-p.z,d=(along?dx:dz)*o.dir;
     if(d<0||d>22||d>ahead)continue;
     const factor=Math.abs(along?Math.cos(v.angle):Math.sin(v.angle));
     const half=v.width+(v.half-v.width)*factor;
     if(Math.abs(along?dz:dx)<half+.99)ahead=min(ahead,max(0,d-v.half-o.half-.54))
   }
   return ahead
 }
 return {refresh,draw,enable,enter,request,candidate,update,exit,clearInput,slowTraffic,orbitBy,
  active:()=>!!current,selected:()=>current,yaw:()=>viewYaw,resetView(){setRear(false);viewTilt=.23;lookDelay=0}}
}
