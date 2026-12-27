'use strict';
// Each cut defines a continuous camera rail and a foreground performance. Distances
// are in metres. Evaluate at an absolute time so camera paths don't drift with FPS.
const cityShots=[
 ['Harbour',5.4,16.54],['The Grand',4.4,16.9],['Promenade',5.9,17.1],
 ['Ignition',4.7,17.35],['West span',5.5,17.6],['The bend',5.8,17.8],
 ['Cinema',4.6,18.54],['Blue hour',5.6,19.18]
];
const cityDuration=cityShots.reduce((n,s)=>n+s[1],0);
function cityRail(seconds,aspect=1.6){
 const {PI,min,max,cos,sin}=Math;
 const norm=x=>min(1,max(0,x)),mix=(a,b,u)=>a+(b-a)*u,ease=t=>norm(t)**2*(3-2*norm(t));
 let i=0,t=min(cityDuration,max(0,seconds));
 while(i<cityShots.length-1&&t>=cityShots[i][1])t-=cityShots[i++][1];
 const [name,duration,hour]=cityShots[i],u=t/duration,k=u*.58+.42*ease(u);
 const v=(x,y,z)=>[x,y,z];
 const lerp=(a,b)=>a.map((x,j)=>mix(x,b[j],k));
 let eye,target,person,ride,fov=49,roll=0;
 if(i===0){
   eye=lerp([79,54,24],[44,32,-5]);target=lerp([-11,19,-38],[-24,22,-44]);fov=53;roll=.012*(1-u)
 }else if(i===1){
   eye=lerp([-25.7,22,-22.1],[-39.76,4.1,-24.77]);
   target=v(-42,16.98-10.91*k,-36.6);fov=53
 }else if(i===2){
   // Integrate the smoothstep ramp exactly. Character speed and on-screen travel agree.
   const p=norm((t-1.7)/1.42),speed=1.56+3.66*ease(p);
   const distance=1.56*t+3.66*(1.42*(p**3-.5*p**4)+max(0,t-3.12));
   const z=16.47-distance,x=38.48,a=-.28+2.7*k;
   person={x,z,speed,angle:0};
   eye=v(x-3.01*sin(a),1.51-.46*k,z-3.01*cos(a));
   target=v(x,1.45-.16*k,z-.13-.36*k);fov=42+7*u
 }else if(i===3){
   const time=max(0,t-2.25),distance=2.65*time*time;
   const x=-14+distance,z=23.97;
   ride={kind:'car',x,z,angle:-PI/2,mount:ease((t-.2)/1.93),speed:5.3*time,distance,roll:0,pitch:.023*ease(time/.45)};
   const a=.37-1.34*k;
   eye=v(x+5.48*sin(a),1.79-.43*k,z-5.48*cos(a));target=v(x-.4+.64*u,1.02-.23*k,z-.46);fov=46
 }else if(i===4){
   const distance=9.24*t,x=35.2+distance,z=-23.62;
   ride={kind:'car',x,z,angle:-PI/2,mount:1,speed:9.24,distance:distance+15.91,roll:0,pitch:.001};
   const a=1.04-2.14*k;
   eye=v(x+5.96*sin(a),.92+1.47*k,z-5.96*cos(a));target=v(x+.27,1.06,z);fov=49;roll=.016*sin(u*PI)
 }else if(i===5){
   // Tangent lines joined by a quarter circle, banking before the turn.
   const distance=9.86*t,r=9.1,b=17.58,len=r*PI/2;
   const arc=s=>norm((s-b)/len)*PI/2;
   const q=arc(distance),angle=q-PI/2;
   const x=-26-r+r*sin(q)+min(0,distance-b),z=82-r+r*cos(q)-max(0,distance-b-len);
   const bank=ease((distance-b+3)/5.7)*(1-ease((distance-b-len+2.7)/5.18));
   ride={kind:'bike',x,z,angle,mount:1,speed:9.86,distance,roll:.54*bank,steer:-.34*bank,pitch:.012};
   const a=(arc(distance-4)+arc(distance)+arc(distance+4))/3-PI/2-.41+.49*k;
   eye=v(x+4.03*sin(a),1.73+.87*k,z+4.03*cos(a));
   target=v(x-.52*sin(angle),1.09,z-.52*cos(angle));fov=47;roll=.043*bank
 }else if(i===6){
   eye=lerp([4.73,4.67,25.18],[12.54,2.27,24.87]);target=lerp([11,10.42,37.5],[11,5.23,37.5]);fov=55
 }else{
   eye=lerp([65,18,31],[54,69,69]);target=lerp([1,14,-32],[-15,15,-24]);fov=55+5*u
 }
 // Compensate for portrait phones and leave room for the matte.
 const vertical=2*Math.atan(Math.tan(fov*PI/360)*min(1.81,max(1,1.33/aspect)))*180/PI;
 const visible=ease(t/(i===0?.9:.24))*ease((duration-t)/(i===cityShots.length-1?.84:.23));
 return {i,t,u,name,hour,eye,target,person,ride,fov:vertical,roll,visible}
}
function cityCinema({T,scene,plan,camera,renderer,player,atmosphere,vehicles,pedestrians}){
 const ui=document.getElementById('filmControls'),filmCamera=new T.PerspectiveCamera(52,1,.065,1200);
 const bar=document.getElementById('filmProgress'),quit=document.getElementById('filmSkip');
 const pause=document.getElementById('filmPause');
 const run=()=>document.body.classList.contains('screening');
 let session=null,filmTime=0,shot=-1,parked=false,lastMove=0,assets;
 function models(){
   const factory=installRides(T,scene,camera,plan),result={};
   for(const kind of ['car','bike']){
     const v=streetVehicle(kind,0,0,0,kind==='car'?0xff5021:0x23ebbd);
     v.world=new T.Group();v.world.visible=false;scene.add(v.world);
     v.mesh=factory[kind==='car'?'coupe':'bike'](v.world,v.color);result[kind]=v
   }
   return result
 }
 const pointer=()=>{lastMove=performance.now();ui.classList.remove('quiet')};
 function mode(on){
   document.body.classList.toggle('screening',on);ui.hidden=!on;
   if(parent!==window)parent.postMessage({type:'screening',active:on},location.origin);
   if(on){pointer();quit.focus({preventScroll:true})}else window.focus()
 }
 function play(){
   if(run())return;
   const state=player.startFilm();
   if(!state)return;
   session=state;
   session.time=atmosphere.read()[0];
   session.cycle=atmosphere.cycle();
   if(session.cycle)atmosphere.toggle();
   filmTime=0;shot=-1;parked=false;pause.textContent='Pause';
   assets??=models();
   mode(true)
 }
 function stop(){
   if(!session)return;
   for(const v of Object.values(assets))v.world.visible=false;
   session.restore();atmosphere.clock(session.time);
   if(atmosphere.cycle()!==session.cycle)atmosphere.toggle();
   session=null;mode(false)
 }
 function togglePause(){
   parked=!parked;pause.textContent=parked?'Resume':'Pause';pointer()
 }
 function advance(dir){
   const id=Math.min(cityShots.length-1,Math.max(0,cityRail(filmTime).i+dir));
   filmTime=cityShots.slice(0,id).reduce((n,s)=>n+s[1],0)+.46;pointer()
 }
 function tick(dt,t){
   if(!session)return camera;
   if(parked)dt=0;
   filmTime+=dt;
   if(filmTime>=cityDuration){stop();return camera}
   const aspect=innerWidth/innerHeight;
   const s=cityRail(filmTime,aspect),{actor,cast,shadow,fill}=session,root=actor.root;
   if(shot!==s.i){
     shot=s.i;atmosphere.clock(s.hour);
     document.getElementById('filmStep').textContent=(shot+1)+' / '+cityShots.length+'   '+s.name
   }
   const v=s.ride&&assets[s.ride.kind];
   for(const item of Object.values(assets))item.world.visible=item===v;
   root.visible=!!(s.person||v);cast.visible=shadow.visible=false;
   if(s.person){
     const {x,z,angle,speed}=s.person;
     const y=plan.ground(-1,x,z);
     root.position.set(x,y,z);root.rotation.set(0,angle,0);
     actor.animate(speed,dt,filmTime,0,{footing:true});
     shadow.position.set(x,y+.018,z);shadow.visible=true;session.shade(y,t)
   }else if(v){
     const r=s.ride;
     Object.assign(v,r);v.y=plan.ground(-1,r.x,r.z);v.steering=r.steer||0;
     const back=.44,[x,z]=streetPoint(v,-1.72,back);
     mountPose(T,actor,plan,v,{x,z,back},v.angle-1.15,filmTime,dt,r.mount);
     v.world.position.set(v.x,v.y,v.z);v.world.rotation.y=v.angle;v.mesh.animate(v);
     if(v.bike||r.mount<.6)session.shade(v.y,t)
   }
   if(root.visible)fill.position.set(root.position.x-1.6,root.position.y+2.62,root.position.z-1.46);
   filmCamera.aspect=aspect;filmCamera.fov=s.fov;filmCamera.updateProjectionMatrix();
   filmCamera.position.set(...s.eye);filmCamera.lookAt(...s.target);filmCamera.rotateZ(s.roll);
   // Keep traffic outside the performance lane. Vehicles still move on adjacent streets.
   for(const o of vehicles){
     if(!o.mesh.visible)continue;
     const p=o.mesh.position;
     if((v&&(p.x-v.x)**2+(p.z-v.z)**2<81)||p.distanceToSquared(filmCamera.position)<11)o.mesh.visible=false
   }
   for(const p of pedestrians){
     if(p.mesh.position.distanceToSquared(filmCamera.position)<4.4||s.person&&Math.abs(p.mesh.position.x-38.5)<.5)p.mesh.visible=false
   }
   bar.style.transform='scaleX('+(filmTime/cityDuration)+')';
   ui.style.setProperty('--veil',String(1-s.visible));
   ui.classList.toggle('quiet',!parked&&performance.now()-lastMove>2050);
   if(renderer.software)renderer.adjustDetail(!parked,t);
   return filmCamera
 }
 quit.onclick=stop;pause.onclick=togglePause;
 document.getElementById('filmBack').onclick=()=>advance(-1);
 document.getElementById('filmNext').onclick=()=>advance(1);
 ui.addEventListener('pointermove',pointer);
 ui.addEventListener('pointerdown',pointer);
 window.addEventListener('message',e=>{
   if(e.source===parent&&e.origin===location.origin&&e.data?.type==='cinema')play()
 });
 function keys(e){
   if(!run()||e.ctrlKey||e.altKey||e.metaKey)return;
   e.stopImmediatePropagation();
   if(e.key==='Tab')pointer();
   if(e.key==='Tab'||(e.key==='Enter'&&e.target?.tagName==='BUTTON'))return;
   e.preventDefault();if(e.repeat)return;
   if(e.key==='Escape')stop();
   if(e.key===' ')togglePause();
   if(e.key==='ArrowLeft')advance(-1);
   if(e.key==='ArrowRight')advance(1)
 }
 window.addEventListener('keydown',keys,true);
 try{if(parent!==window)parent.addEventListener('keydown',keys,true)}catch{}
 if(new URLSearchParams(location.search).get('cinema')==='1')play();
 return {run,tick,paused:()=>run()&&parked}
}
