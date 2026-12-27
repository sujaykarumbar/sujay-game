'use strict';
// Pixel caps avoid expensive high-DPI startup on phones and 4K displays.
function displayBudget(w,h,dpr,compact,quality){
 const cap=(compact?[800000,420000,1370000]:[2020000,970000,3360000])[quality];
 return Math.min([compact?1.45:1.4,.86,1.8][quality],dpr||1,Math.sqrt(cap/Math.max(w*h,1)))
}
function installAtmosphere({T,scene,renderer,camera,skyUniforms,applyTimeOfDay,refreshSky,sunLight,roadSurfaces,btnWeather,read,timeSlider}){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let cycle=!reduced,storm=false,tickAt=0,litAt=0,last=-1,ratio=1,quality=0,avg=1/60,prev=0;
 const beacon=new T.HemisphereLight(0xbccfff,0x7385a3,0);
 scene.add(beacon);
 // Broad pools of light on the asphalt. Reflections respond to wetness and time.
 const geometry=new T.PlaneGeometry(1,1),pools=[];
 if(!renderer.software){
  const art=document.createElement('canvas');art.width=art.height=128;
  const ctx=art.getContext('2d'),g=ctx.createRadialGradient(64,64,1,64,64,63);
  g.addColorStop(0,'#ffefd5');g.addColorStop(.35,'#ffb66566');g.addColorStop(1,'#ff984400');
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  const mat=new T.MeshBasicMaterial({transparent:true,map:new T.CanvasTexture(art),blending:T.AdditiveBlending,depthWrite:false});
  for(const z of [-80,-26,28,82])for(let x=-76;x<141;x+=16){
    const o=new T.Mesh(geometry,mat);o.rotation.x=-Math.PI/2;o.position.set(x,x>40&&x<80?.15:.059,z+(x%32>0?4.6:-4.6));o.scale.set(7,11,1);scene.add(o);pools.push(o)
  }
 }
 const qualityNames=['Adaptive','Performance','High'];
 const compact=matchMedia('(pointer:coarse)').matches||navigator.deviceMemory<=4;
 let ceiling=1,fastFrames=0,slowFrames=0;
 function resolution(resize=false){
   if(renderer.software)return;
   const previous=ceiling;
   ceiling=displayBudget(innerWidth,innerHeight,devicePixelRatio,compact,quality);
   ratio=resize&&quality===0?ceiling*ratio/previous:ceiling;
   renderer.setPixelRatio(ratio);
   renderer.shadowMap.enabled=quality===2||(!quality&&!compact&&innerWidth>840);
   renderer.shadowMap.needsUpdate=true;
   fastFrames=slowFrames=prev=0;avg=1/60;
 }
 window.addEventListener('resize',()=>resolution(true));
 function wet(){
  const rain=read()[1];if(!rain)storm=false;
  skyUniforms.overcast.value=rain?storm?1:.65:0;
  for(const m of roadSurfaces){m.roughness=rain?.21:.84;m.metalness=rain?.43:.065;m.envMapIntensity=rain?1.35:.6;m.color.set(rain?0x8294aa:0xffffff)}
  document.body.classList.toggle('storm',storm)
 }
 btnWeather.addEventListener('click',wet)
 timeSlider.addEventListener('input',()=>cycle=false)
 document.querySelectorAll('[data-time]').forEach(b=>b.addEventListener('click',()=>cycle=false))
 function clock(h){cycle=false;applyTimeOfDay(h);refreshSky()}
 function weather(n){if(Boolean(n)!==read()[1])btnWeather.click();storm=n===2;wet()}
 function tick(dt,t){
   skyUniforms.cloudTime.value=t;
   if(prev && t-prev>0 && t-prev<.25)avg+=(Math.min(.09,t-prev)-avg)*.07;
   prev=t;
   // Only react to sustained load. Isolated frame stalls or returning from
   // the racing game shouldn't churn GPU buffers or shadow shader variants.
   if(!renderer.software&&!quality){
     slowFrames=avg>.026?slowFrames+1:0;
     fastFrames=avg<.0185?fastFrames+1:0;
     if(t>litAt&&(slowFrames>=15||fastFrames>=105)){
       const floor=ceiling*.56;
       const n=Math.min(ceiling,Math.max(floor,ratio*(slowFrames?.84:1.08)));
       if(Math.abs(n-ratio)>.013){ratio=n;renderer.setPixelRatio(n)}
       litAt=t+(slowFrames?1.35:3.2);
       slowFrames=fastFrames=0
     }
   }
   tickAt+=dt;
   if(cycle&&tickAt>=.55){applyTimeOfDay(read()[0]+tickAt/40);tickAt=0}
   const [h,rain]=read(),night=Math.min(1,Math.max(0,Math.abs(h-12)-5.4));
   if(Math.abs(last-h)>.23){refreshSky();last=h}
   if(pools.length){
     pools[0].material.opacity=night*(rain?.52:.27);
     for(const p of pools)p.visible=night>.005&&p.position.distanceToSquared(camera.position)<3000
   }
   beacon.intensity=storm&&!reduced?.83*Math.exp(-3*(t%13)):.025;
 }
 resolution();wet()
 return {clock,weather,tick,cycle:()=>cycle,toggle:()=>cycle=!cycle,read,storm:()=>storm,
  quality:()=>renderer.software?'Software':qualityNames[quality],switchQuality(){quality=(quality+1)%3;resolution()}}
}
function pedestrianStep(p,i,t,dt,vehicles,rain,player){
 const q=p.mesh.position,near=(x,z,d)=>(q.x-x)**2+(q.z-z)**2<d*d;
 const blocked=near(player.x,player.z,1.4)||vehicles.some(v=>v.mesh.visible&&near(v.mesh.position.x,v.mesh.position.z,v.half+1.25));
 const idle=(t+i*11)%(19+i%7)<1.95;
 const target=blocked?.15:idle?0:rain?1.36:i%4===0?1.17:1;
 p.pace=(p.pace??1)+(target-(p.pace??1))*(1-Math.exp(-dt*5.1))
}
function signalDistance(v,cycle,all){
 const hor=v.axis==='x',p=v.mesh.position,d=hor?p.x:p.z;
 const phase=(cycle+(hor?0:6))%12;
 let gap=Infinity;
 if(phase<6||phase>=11){
   for(const line of hor?[-80,-26,28,92]:[-80,-26,28,82]){
     const r=(line-d)*v.dir-8.4-v.half;
     if(r>-1.2&&r<32&&(phase<6||r>v.speed*.55))gap=Math.min(gap,Math.max(0,r))
   }
 }
 for(const b of all)if(b!==v&&!b.claimed&&v.axis===b.axis&&v.lanePos===b.lanePos){
   const x=((hor?b.mesh.position.x:b.mesh.position.z)-d)*v.dir;
   if(x>0)gap=Math.min(gap,Math.max(0,x-v.half-b.half-.94))
 }
 return gap
}
const finishes=[0xf65225,0x20d7c4,0x5e83fc,0xffb643,0xf1f7ff,0xb374ff]
const paintNames=['Ember','Lagoon','Cobalt','Amber','Pearl','Iris']
function colorSuit(root,index){
 const cloth=root.getObjectByName('Oxford');if(!cloth||cloth.userData.outfit===index)return;
 cloth.userData.outfit=index;
 cloth.material.color.setHex([0xffffff,0x75ffe9,0x83aaff,0xffb665,0xfab6c5,0xca8bff][index])
}
// Road navigation favours orthogonal avenues. Test each segment against the
// actual city and use the walking graph for the last stretch to a building.
function avenueRoute(plan,p,d){
 const xs=[-80,-26,28,92],zs=[-80,-26,28,82];
 const nodes=xs.flatMap(x=>zs.map(z=>[x,z]));
 const near=(a,v)=>a.reduce((x,y)=>Math.abs(x-v)<Math.abs(y-v)?x:y)
 function access(q){
   const x=near(xs,q.x),z=near(zs,q.z);
   return Math.abs(q.x-x)<Math.abs(q.z-z)?[x,q.z]:[q.x,z]
 }
 const a=access(p),b=access(d),all=[a,...nodes,b],cost=all.map(()=>Infinity),prev=[],done=new Set();cost[0]=0;
 for(;;){
   let i=-1;for(let j=0;j<all.length;j++)if(!done.has(j)&&cost[j]<(i<0?Infinity:cost[i]))i=j;
   if(i<0||i===all.length-1)break;
   done.add(i);
   const [x,z]=all[i];
   all.forEach(([u,v],j)=>{
     if(done.has(j)||!((x===u&&xs.includes(u))||(z===v&&zs.includes(v))))return;
     const k=cost[i]+Math.hypot(u-x,v-z);
     if(k<cost[j]){cost[j]=k;prev[j]=i}
   })
 }
 const out=[];for(let i=all.length-1;i!=null;i=prev[i])out.unshift(all[i]);
 if(out.length>1&&Math.hypot(p.x-out[1][0],p.z-out[1][1])<Math.hypot(a[0]-out[1][0],a[1]-out[1][1]))out.shift()
 return out
}

// Pooled tyre mist and headlamps. No textures or meshes are allocated per frame.
function driveEffects(T,scene,software){
 if(software)return ()=>{}
 const a=document.createElement('canvas');a.width=a.height=96
 const b=a.getContext('2d'),s=b.createRadialGradient(48,48,0,48,48,48)
 s.addColorStop(0,'#ffffffea');s.addColorStop(.4,'#f8fbff83');s.addColorStop(1,'#d2ebff00');b.fillStyle=s;b.fillRect(0,0,96,96)
 const tex=new T.CanvasTexture(a)
 const haze=Array.from({length:24},()=>{
   const o=new T.Sprite(new T.SpriteMaterial({map:tex,opacity:0,transparent:true,depthWrite:false}))
   o.visible=false;scene.add(o);return o
 })
 const cone=new T.Mesh(new T.PlaneGeometry(6.9,13),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:0xfff4d7}))
 scene.add(cone);cone.visible=false
 let n=0,interval=0
 return (v,dt,weather)=>{
   const [h,wet]=weather
   cone.visible=!!v&&(h>17.6||h<6.9||wet)
   if(cone.visible){
     const [x,z]=streetPoint(v,0,-6.3);cone.position.set(x,v.y-v.air+.066,z);
     cone.rotation.set(-Math.PI/2,v.angle,0,'YXZ');cone.material.opacity=wet?.51:.35
   }
   interval-=dt
   if(v&&interval<0&&!v.air&&(v.drift||wet&&v.speed>6)){
     for(const side of v.bike?[0]:[-.94,.94]){
       const [x,z]=streetPoint(v,side,v.bike?.8:1.52),o=haze[n++%haze.length]
       o.position.set(x,v.y+.16,z);o.visible=true;o.userData.life=1;o.scale.setScalar(.43)
     }
     interval=.045
   }
   for(const o of haze)if(o.visible){
     const k=o.userData.life-=dt*1.92;
     o.position.y+=dt*.94;o.scale.setScalar(.35+(1-k)*1.4);o.material.opacity=Math.max(0,k)*(wet?.28:.48)
     if(k<=0)o.visible=false
   }
 }
}
