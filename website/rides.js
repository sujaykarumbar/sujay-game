'use strict';
// Coordinates within a vehicle point down -Z. Models and gates are built
// once on demand and reused on subsequent laps.
function installRides(T,scene,camera,plan){
 const pi=Math.PI,root=new T.Group(),garage=[];
 scene.add(root);root.visible=false;
 const group=(p,x=0,y=0,z=0)=>{
   const g=new T.Group();p.add(g);g.position.set(x,y,z);return g
 };
 const paint=(color,metalness=.12,roughness=.45)=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide});
 const lit=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide,toneMapped:false});
 const carbon=paint(0x141924),glass=paint(0x193344,.32,.16),silver=paint(0xb6c1c8,.45,.23);
 const amber=lit(0xffb23c),cyan=lit(0x56eeff),ice=lit(0xe3ffff),red=lit(0xff3627);
 const mesh=(p,geometry,m,x,y,z)=>{
   const part=new T.Mesh(geometry,m);part.position.set(x,y,z);part.userData.actor=true;
   p.add(part);return part
 };
 const cube=new T.BoxGeometry();
 function box(p,m,x,y,z,a,b,c){
   const part=mesh(p,cube,m,x,y,z);part.scale.set(a,b,c);return part
 }
 const cylinder=(p,m,x,y,z,r,h,n=24)=>mesh(p,new T.CylinderGeometry(r,r,h,n),m,x,y,z);
 function loft(p,m,profile){
   const points=[],indices=[];
   profile.forEach(([z,w,base,top,crown],i)=>{
     const rim=[[w*.89,base],[w,base+.09],[w,top],[w*.75,crown-.025],[0,crown],
                [-w*.75,crown-.025],[-w,top],[-w,base+.09],[-w*.89,base]];
     rim.forEach(([x,y],j)=>{
       points.push(x,y,z);
       const a=9*i+j,b=9*i+(j+1)%9;
       if(i)indices.push(a-9,b-9,b,a-9,b,a);
       if(j>0&&j<8){
         if(i===0)indices.push(0,j+1,j);
         if(i===profile.length-1)indices.push(i*9,a,b)
       }
     })
   });
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(indices);
   g.computeVertexNormals();return mesh(p,g,m,0,0,0)
 }
 function coupe(world){
   const frame=group(world),body=group(frame),rims=[],paintwork=paint(0xee4d16,.27,.26),tyre=paint(0x101219);
   const brake=lit(0xf52315),trim=paint(0x414858,.33);
   const shadowMap=document.createElement('canvas');shadowMap.width=shadowMap.height=64;
   const brush=shadowMap.getContext('2d'),gradient=brush.createRadialGradient(32,32,0,32,32,32);
   gradient.addColorStop(0,'#050913e6');gradient.addColorStop(.66,'#050913af');gradient.addColorStop(1,'#05091300');
   brush.fillStyle=gradient;brush.fillRect(0,0,64,64);
   const shade=mesh(frame,new T.PlaneGeometry(3.5,6.15),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowMap),transparent:true,depthWrite:false}),0,.012,0);
   shade.userData.shadow=true;shade.rotation.x=-pi/2;
   loft(body,paintwork,[
    [-2.36,.82,.2,.43,.50],[-2.19,.98,.17,.57,.64],[-1.45,1,.16,.72,.74],
    [-.95,.982,.17,.69,.79],[.4,.955,.16,.7,.81],[1.41,1.05,.18,.82,.9],
    [2.12,1,.205,.773,.86],[2.25,.933,.24,.706,.818]]);
   loft(body,glass,[[-1.13,.82,.65,.73,.79],[-.39,.81,.665,1.067,1.25],
    [.22,.84,.67,1.13,1.31],[.72,.84,.69,1.09,1.28],[1.72,.81,.76,.836,.893]]);
   loft(body,paintwork,[[-.42,.64,1.15,1.19,1.24],[-.12,.72,1.2,1.263,1.309],
     [.34,.74,1.2,1.27,1.33],[.76,.706,1.16,1.228,1.28]]);
   box(body,carbon,0,.602,2.242,1.87,.2,.067);
   box(body,trim,0,.33,2.224,1.63,.228,.103);
   box(body,carbon,0,.242,2.23,1.83,.115,.175);
   box(body,carbon,0,.926,2.082,2.06,.057,.245).rotation.x=-.12;
   box(body,brake,0,.615,2.282,1.76,.034,.024);
   box(body,brake,0,1.209,.911,.66,.021,.036);
   const plate=document.createElement('canvas');plate.width=384;plate.height=110;
   const ctx=plate.getContext('2d');
   ctx.fillStyle='#fbf7e4';ctx.fillRect(0,0,384,110);
   ctx.fillStyle='#103e72';ctx.fillRect(0,0,36,110);
   ctx.fillStyle='#111926';ctx.font='900 81px Arial';ctx.fillText('SK  007',66,85);
   const plateMaterial=lit(0xffffff);plateMaterial.map=new T.CanvasTexture(plate);
   box(body,plateMaterial,0,.416,2.294,.51,.145,.025);
   for(let i=0;i<3;i++)box(body,trim,0,.888-i*.012,1.81+i*.086,.81,.018,.042);
   // Rear glass heating elements and spoiler supports catch the light in chase view.
   for(let i=0;i<7;i++){
     const z=.95+i*.109;
     box(body,trim,0,1.29-(z-.72)*.387,z,1.23,.006,.013)
   }
   for(const s of [-1,1]){
    box(body,carbon,s*.67,.84,2.072,.057,.168,.129);
    box(body,brake,s*.689,.671,2.285,.383,.046,.028);
    box(body,brake,s*.888,.623,2.285,.041,.134,.028);
    box(body,ice,s*.676,.505,-2.304,.423,.057,.045);
    box(body,paintwork,s*.794,1.031,1.205,.12,.082,1.21).rotation.x=.37;
    box(body,paintwork,s*.836,.926,.186,.043,.487,.084);
    box(body,trim,s*.984,.889,-.631,.329,.1,.179);
    box(body,carbon,s*.982,.174,0,.124,.117,2.04);
    for(let k=0;k<2;k++){
     const x=s*(.546+k*.179);
     cylinder(body,silver,x,.336,2.297,.081,.136).rotation.x=pi/2;
     cylinder(body,carbon,x,.336,2.364,.064,.015).rotation.x=pi/2
    }
    for(const z of [-1.47,1.45]){
     const pivot=group(frame,s*.959,.365,z),wheel=group(pivot);
     cylinder(wheel,tyre,0,0,0,.365,.3,32).rotation.z=pi/2;
     cylinder(wheel,trim,s*.15,0,0,.279,.022).rotation.z=pi/2;
     for(let j=0;j<5;j++)box(wheel,silver,s*.17,0,0,.021,.045,.525).rotation.x=j*pi/5;
     cylinder(wheel,carbon,s*.18,0,0,.079,.03).rotation.z=pi/2;
     rims.push({wheel,pivot,front:z<0})
    }
   }
   return {frame,animate(r){
     body.rotation.set(r.pitch,0,-r.roll);
     body.position.y=.005*Math.sin(r.distance*1.94)*r.speed/20;
     frame.rotation.y=-Math.atan2(r.vx,Math.max(3,r.speed))*.57;
     brake.color.setHex(r.brake?0xff9879:0xff2717);
     for(const {wheel,pivot,front} of rims){
       wheel.rotation.x=-r.distance/.365;
       if(front)pivot.rotation.y=frame.rotation.y*.78
     }
   }}
 }
 function drone(world){
   const frame=group(world),body=group(frame),props=[],shell=paint(0xe5ecee,.35,.28);
   loft(body,shell,[[-.68,.25,-.091,.024,.112],[-.3,.384,-.158,.133,.226],
    [.23,.375,-.12,.174,.237],[.63,.23,-.08,.065,.094]]);
   box(body,carbon,0,-.067,.32,.63,.203,.61);
   box(body,cyan,0,.019,.641,.46,.055,.039);
   box(body,carbon,0,-.177,-.513,.313,.28,.35);
   for(const s of [-1,1])for(const v of [-1,1]){
     box(body,carbon,s*.597,0,v*.468,1.12,.116,.133).rotation.y=-s*v*.64;
     const hub=group(body,s*.998,.046,v*.766);
     cylinder(hub,carbon,0,.016,0,.144,.238);
     cylinder(hub,v>0?red:cyan,0,-.078,0,.145,.043);
     const rotor=group(hub,0,.161,0);
     box(rotor,carbon,0,0,0,1.18,.031,.081);
     cylinder(rotor,silver,0,.019,0,.077,.081);
     const blur=mesh(rotor,new T.RingGeometry(.124,.59,32),new T.MeshBasicMaterial({color:0xe1efff,transparent:true,opacity:.145,side:T.DoubleSide,depthWrite:false}),0,.004,0);
     blur.rotation.x=-pi/2;
     props.push({rotor,dir:s*v});
     box(body,carbon,s*.49,-.214,v*.36,.051,.457,.058).rotation.z=s*.57;
     box(body,shell,s*.61,-.39,v*.336,.097,.08,.341)
   }
   return {frame,animate(r,t){
     body.position.y=.048*Math.sin(t*3.6);
     body.rotation.set(r.pitch,-r.vx*.029,r.roll+.01*Math.sin(t*2.8));
     for(const {rotor,dir} of props)rotor.rotation.y=dir*(t*53+r.distance*3)
   }}
 }
 function course(r){
   const fly=r.flight,world=group(root);
   world.position.set(fly?60:-64,0,fly?-76:82);world.rotation.y=fly?pi:-pi/2;
   const vehicle=fly?drone(world):coupe(world);
   const gates=r.course.map(([d,x,h],i)=>{
     const gate=group(world,x,fly?h:plan.ground(-1,d-64,82+x)+.048,-d);
     const beacon=group(gate);
     if(fly){
       mesh(gate,new T.TorusGeometry(3.9,.097,7,60),cyan,0,0,0);
       mesh(beacon,new T.TorusGeometry(3.77,.04,5,60),ice,0,0,0);
       for(let j=0;j<8;j++){
         const a=j*pi/4;
         box(beacon,ice,3.94*Math.sin(a),3.94*Math.cos(a),.035,.26,.51,.16).rotation.z=-a
       }
     }else{
       for(const s of [-1,1]){
         const x=s*2.74;
         box(gate,carbon,x,.19,0,.52,.38,.59);
         box(gate,amber,x,1.81,0,.155,3.27,.16);
         for(let j=0;j<3;j++)box(gate,ice,x,.52+j*.36,.088,.16,.14,.04);
         box(gate,ice,x*.94,3.57,0,.154,.58,.165).rotation.z=s*.75;
         for(let j=0;j<3;j++)box(beacon,amber,s*.65,.012,1.3+j*1.48,1.55,.025,.26).rotation.y=-s*.52
       }
       box(gate,amber,0,3.786,0,4.88,.128,.194);
       box(gate,amber,0,0,0,5.45,.03,.204);
       if(i===r.course.length-1)for(let j=0;j<12;j++)box(gate,j%2?carbon:ice,(j-5.5)*.367,3.82,.108,.367,.23,.03)
     }
     return {gate,beacon}
   });
   return {world,gates,...vehicle}
 }
 let model,camSide=0,camHeight=0,conv=0;
 const point=new T.Vector3(),reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 function enter(r){
   root.visible=true;
   model=garage[r.id]??=course(r);
   model.world.visible=true;camSide=0;camHeight=r.height;conv=0;
   render(r,0,0)
 }
 function render(r,dt,t){
   const fly=r.flight,y=fly?r.height:plan.ground(-1,r.distance-64,82+r.side);
   const {frame,world,gates}=model;
   const damp=(v,to,k)=>v+(to-v)*(1-Math.exp(-dt*k));
   frame.position.set(r.side,y,-r.distance);model.animate(r,t);
   gates.forEach(({gate,beacon},i)=>{
     gate.visible=i>=r.step&&i<=r.step+2;
     beacon.visible=i===r.step;
     if(fly)beacon.rotation.z=t*.63;
     else beacon.position.z=.57*Math.cos(5*t)
   });
   camSide=damp(camSide,r.side,6);camHeight=damp(camHeight,y,7);
   conv=damp(conv,reduced?0:r.speed/20,4);
   const mobile=camera.aspect<.94;
   const fov=(mobile?68:55)+conv*6;
   if(Math.abs(fov-camera.fov)>.01){camera.fov=fov;camera.updateProjectionMatrix()}
   const back=(fly?5.35:7.27)+(mobile?1.24:0)+conv*.54;
   camera.position.set(camSide,camHeight+(fly?1.61:2.93),back-r.distance).applyQuaternion(world.quaternion).add(world.position);
   point.set(r.side+r.vx*.071,y+(fly?.21:.38),-r.distance-(fly?5.7:5.4)).applyQuaternion(world.quaternion).add(world.position);
   camera.lookAt(point)
 }
 function leave(){if(model)model.world.visible=false;root.visible=false;model=null}
 return {enter,render,leave}
}
