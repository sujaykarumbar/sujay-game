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
 const enamelCoat=color=>{
   const material=new T.MeshPhysicalMaterial({color,side:T.DoubleSide,metalness:.51,roughness:.255,
      clearcoat:.94,clearcoatRoughness:.125,envMapIntensity:1.24});
   material.userData.enamel=true;return material
 };
 // Batch in local space, retaining separate steering, spinning, door and brake parts.
 // Only static siblings with the exact same material can share a draw.
 function consolidate(parent){
   const buckets=new Map();
   for(const part of parent.children){
     if(!part.isMesh||part.children.length||part.name||part.material.map||part.material.transparent)continue;
     if(!buckets.has(part.material))buckets.set(part.material,[]);
     buckets.get(part.material).push(part)
   }
   for(const [m,pieces] of buckets){
     if(pieces.length<2)continue;
     const vertices=[],normals=[],idx=[];
     for(const o of pieces){
       o.updateMatrix();const g=o.geometry.clone().applyMatrix4(o.matrix),base=vertices.length/3;
       vertices.push(...g.attributes.position.array);normals.push(...g.attributes.normal.array);
       if(g.index)for(const j of g.index.array)idx.push(base+j);
       else for(let i=0;i<g.attributes.position.count;i++)idx.push(base+i);
       parent.remove(o);g.dispose()
     }
     const geo=new T.BufferGeometry();
     geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
     geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geo.setIndex(idx);geo.computeBoundingSphere();
     mesh(parent,geo,m,0,0,0)
   }
 }
 function box(p,m,x,y,z,a,b,c){
   const part=mesh(p,cube,m,x,y,z);part.scale.set(a,b,c);return part
 }
 const cylinder=(p,m,x,y,z,r,h,n=24)=>mesh(p,new T.CylinderGeometry(r,r,h,n),m,x,y,z);
 function loft(p,m,profile){
   const points=[],indices=[];
   // A narrow chamfer at every profile change produces continuous
   // shoulder highlights, including at the curved roof and sill edges.
   const rings=[];
   for(let i=0;i<profile.length;i++){
     if(!i||i===profile.length-1){rings.push(profile[i]);continue}
     for(const t of [-.24,0,.24]){
       const weight=t===0?.09:Math.abs(t);
       rings.push(profile[i].map((x,j)=>
         t===0?x+(profile[i-1][j]+profile[i+1][j]-2*x)*weight:
         x+(profile[i+Math.sign(t)][j]-x)*weight))
     }
   }
   rings.forEach(([z,w,base,top,crown],i)=>{
     const h=top-base,lip=crown-top;
     const half=[[w*.84,base],[w*.95,base+h*.055],[w*.988,base+h*.15],[w*.997,base+h*.61],
       [w,top-h*.10],[w*.979,top],[w*.91,top+.57*lip],[w*.7,crown-lip*.11]];
     const rim=[...half,[0,crown],...half.reverse().map(([x,y])=>[-x,y])],n=rim.length;
     rim.forEach(([x,y],j)=>{
       points.push(x,y,z);
       const a=n*i+j,b=n*i+(j+1)%n;
       if(i)indices.push(a-n,b-n,b,a-n,b,a);
       if(j>0&&j<n-1){
         if(!i)indices.push(0,j+1,j);
         if(i===rings.length-1)indices.push(i*n,a,b)
       }
     })
   });
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(indices);
   g.computeVertexNormals();return mesh(p,g,m,0,0,0)
 }
 function coupe(world,color=0xee4d16){
   const frame=group(world),body=group(frame),rims=[],doors=[],paintwork=enamelCoat(color),tyre=paint(0x101219);
   const brake=lit(0xf52315),trim=paint(0x414858,.33);
   const shadowMap=document.createElement('canvas');shadowMap.width=shadowMap.height=64;
   const brush=shadowMap.getContext('2d'),gradient=brush.createRadialGradient(32,32,0,32,32,32);
   gradient.addColorStop(0,'#050913e6');gradient.addColorStop(.66,'#050913af');gradient.addColorStop(1,'#05091300');
   brush.fillStyle=gradient;brush.fillRect(0,0,64,64);
   const shade=mesh(frame,new T.PlaneGeometry(3.5,6.15),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowMap),transparent:true,depthWrite:false}),0,.012,0);
   shade.userData.shadow=true;shade.rotation.x=-pi/2;
   loft(body,paintwork,[
    [-2.36,.82,.2,.43,.50],[-2.19,.98,.17,.57,.64],[-1.45,1,.16,.72,.74],
    [-.88,.982,.17,.69,.79]]);
   loft(body,paintwork,[[.805,.989,.17,.74,.81],[1.41,1.05,.18,.82,.9],
    [2.12,1,.205,.773,.86],[2.25,.933,.24,.706,.818]]);
   box(body,carbon,0,.17,0,1.91,.09,1.92);
   box(body,carbon,0,.663,-.71,1.78,.192,.362);
   // A recessed cabin with separate glass, side sills and hinged doors.
   const windowMat=glass.clone();
   windowMat.transparent=true;windowMat.opacity=.42;windowMat.depthWrite=false;
   windowMat.userData.automotiveGlass=true;windowMat.envMapIntensity=1.72;windowMat.roughness=.085;windowMat.metalness=.49;
   const reflector=lit(0xffb264),caliper=paint(0xbe291a,.46,.33);
   tyre.roughness=.91;
   for(const s of [-1,1]){
     // Side mirrors, fender highlights, inboard lamps and the chin spoiler.
     for(let k=0;k<4;k++)box(body,trim,s*.686,.279+k*.024,-2.387,.208,.009,.011);
     for(let k=0;k<3;k++){
       const lens=cylinder(body,ice,s*(.525+.119*k),.476,-2.355,.038,.031,10);
       lens.rotation.x=pi/2;
     }
     box(body,reflector,s*.87,.46,-2.302,.042,.063,.029);
     box(body,trim,s*.639,.854,1.993,.19,.037,.307).rotation.x=.11;
     for(const z of [-1.47,1.45]){
       const lip=new T.TorusGeometry(.396,.027,5,24,pi*1.16);
       lip.rotateZ(-pi*.08);lip.rotateY(pi/2);
       mesh(body,lip,carbon,s*1.026,.362,z)
     }
   }
   for(const x of [-.48,-.24,0,.24,.48]){
     box(body,trim,x,.197,2.247,.029,.123,.249).rotation.x=-.21
   }
   const windshield=box(body,windowMat,0,1.007,-.727,1.54,.041,.921);
   // The glass rises toward the roof at -0.35 m, joining both A-pillars.
   windshield.rotation.x=-.603;
   windshield.name='Front windscreen';
   box(body,carbon,0,.318,-2.354,1.14,.156,.038);
   for(const side of [-1,1]){
     box(body,carbon,side*.674,.342,-2.352,.211,.115,.057);
     box(body,carbon,side*.679,.482,-2.317,.431,.083,.044);
     box(body,paintwork,side*.627,.718,-1.354,.042,.029,.831).rotation.x=-.061
   }
   box(body,carbon,0,.184,-2.326,1.711,.049,.143);
   box(body,silver,0,.432,-2.368,.114,.031,.017);
   for(const y of [.28,.318,.356])box(body,trim,0,y,-2.379,1.132,.012,.014);
   box(body,windowMat,0,1.096,1.22,1.54,.043,1.15).rotation.x=.383;
   const steering=mesh(body,new T.TorusGeometry(.176,.019,6,24),carbon,-.405,.777,-.337);
   steering.rotation.x=-.47;
   for(let j=0;j<3;j++)box(steering,trim,0,0,0,.023,.286,.021).rotation.z=j*pi/3;
   for(const s of [-1,1]){
     box(body,carbon,s*.407,.272,.17,.58,.145,.6);
     box(body,carbon,s*.407,.615,.518,.573,.705,.129).rotation.x=.18;
     box(body,trim,s*.407,.978,.569,.296,.202,.134);
     box(body,paintwork,s*.744,1.013,-.72,.089,.076,.98).rotation.x=-.607;
     box(body,paintwork,s*.775,1.222,.171,.076,.067,1.078);
     box(body,carbon,s*.79,1.023,.718,.086,.483,.094).rotation.z=s*.24;
     const door=group(body,s*.93,.185,-.88);
     doors.push({door,s});
     // Contoured rocker and a rising shoulder line follow the body crease.
     loft(door,paintwork,[[0,.052,0,.487,.518],[.28,.065,0,.499,.532],
       [.97,.077,0,.515,.553],[1.44,.075,.004,.531,.568],[1.685,.061,0,.539,.57]]);
     box(door,trim,s*.069,.119,.895,.018,.022,1.495).rotation.x=-.041;
     box(door,carbon,-s*.057,.287,.85,.047,.43,1.54);
     box(door,trim,s*.058,.46,1.422,.03,.044,.254);
     box(door,carbon,-s*.03,.572,.839,.078,.052,1.67);
     box(door,windowMat,-s*.103,.795,1.051,.026,.434,1.14).rotation.z=s*.28;
     box(door,paintwork,-s*.111,.79,1.63,.068,.514,.075).rotation.z=s*.28;
     const mirror=mesh(door,new T.SphereGeometry(1,14,8),paintwork,s*.078,.702,.289);
     mirror.scale.set(.159,.062,.09);
     box(door,silver,s*.09,.71,.368,.217,.065,.015)
   }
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
    box(body,carbon,s*.984,.237,.05,.081,.033,1.73);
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
     const hoop=new T.TorusGeometry(.257,.014,6,32);hoop.rotateY(pi/2);
     mesh(wheel,hoop,silver,s*.167,0,0);
     const sidewall=new T.TorusGeometry(.322,.043,6,32);sidewall.rotateY(pi/2);
     mesh(wheel,sidewall,tyre,s*.12,0,0);
     for(const offset of [-.085,0,.085]){
       const groove=new T.TorusGeometry(.363,.006,4,32);groove.rotateY(pi/2);
       mesh(wheel,groove,carbon,offset,0,0)
     }
     cylinder(wheel,carbon,s*.165,0,0,.245,.012,24).rotation.z=pi/2;
     cylinder(wheel,trim,s*.173,0,0,.174,.011,24).rotation.z=pi/2;
     // Brake calipers turn with the hub and do not spin with the disc.
     box(pivot,caliper,s*.183,.062,.143,.014,.127,.059);
     for(let j=0;j<5;j++){
       const angle=j*2*pi/5;
       for(const k of [-1,1]){
         const a=angle+k*.165;
         box(wheel,silver,s*.199,.15*Math.cos(a),.15*Math.sin(a),.012,.218,.022).rotation.x=a+k*.119
       }
       cylinder(wheel,silver,s*.214,.042*Math.cos(angle),.042*Math.sin(angle),.009,.012,6).rotation.z=pi/2
     }
     cylinder(wheel,carbon,s*.2,0,0,.067,.02).rotation.z=pi/2;
     consolidate(wheel);
     rims.push({wheel,pivot,front:z<0})
    }
   }
   const utility=group(body),electric=group(body);
   box(utility,paintwork,0,1.328,.6,1.68,.089,1.98);
   box(utility,windowMat,0,1.08,1.54,1.56,.48,.09);
   for(const s of [-1,1]){
    box(utility,paintwork,.79*s,1.065,1.42,.13,.52,.38);
    box(utility,windowMat,.786*s,1.06,1.03,.049,.447,.52);
    box(utility,trim,.632*s,1.426,.613,.046,.066,1.81);
    box(utility,carbon,s*1.023,.207,0,.17,.103,2.12);
    box(electric,cyan,.588*s,.195,0,.044,.028,1.77)
   }
   box(electric,cyan,0,.489,-2.364,1.59,.044,.031);
   box(electric,carbon,0,1.326,.178,1.385,.018,1.015);

   for(const p of [steering,utility,electric,body,...doors.map(d=>d.door)])consolidate(p);
   return {frame,paint:paintwork,animate(r){
     utility.visible=r.model===1;electric.visible=r.model===2;
     windshield.visible=!r.cockpit;
     for(const {door,s} of doors)door.rotation.y=s===r.side?s*(r.door||0)*1.05:0;
     steering.rotation.z=-(r.steering||0)*.95;
     body.rotation.set(r.pitch,0,r.kind?r.roll:-r.roll);
     body.position.y=.005*Math.sin(r.distance*1.94)*r.speed/20+(r.model===1?.065:0)+(r.spring||0);
     frame.rotation.y=r.kind?0:-Math.atan2(r.vx,Math.max(3,r.speed))*.57;
     brake.color.setHex(r.brake?0xff9879:0xff2717);
     for(const {wheel,pivot,front} of rims){
       wheel.rotation.x=-r.distance/.365;
       if(front)pivot.rotation.y=r.kind?-r.steering*.48:frame.rotation.y*.78
     }
   }}
 }
 function bike(world,color){
   const frame=group(world),body=group(frame),fork=group(body,0,.34,-.783);
   const enamel=enamelCoat(color),rubber=paint(0x101118),steel=paint(0x596779,.55,.24);
   const gold=paint(0xd7953d,.41,.32),tail=lit(0xe81d1a);
   const wheels=[],yAxis=new T.Vector3(0,1,0);
   function tube(parent,m,p,q,r){
     const a=new T.Vector3(...p),b=new T.Vector3(...q),d=b.clone().sub(a);
     const pipe=cylinder(parent,m,0,0,0,r,d.length(),9);
     pipe.position.lerpVectors(a,b,.5);pipe.quaternion.setFromUnitVectors(yAxis,d.normalize())
   }
   for(const front of [false,true]){
     const wheel=front?group(fork):group(body,0,.34,.783);
     wheels.push(wheel);
     const tread=mesh(wheel,new T.TorusGeometry(.267,.074,12,38),rubber,0,0,0);
     tread.rotation.y=pi/2;tread.scale.z=front?1:1.52;
     mesh(wheel,new T.TorusGeometry(.207,.018,6,32),steel,0,0,0).rotation.y=pi/2;
     for(let j=0;j<5;j++)box(wheel,steel,0,0,0,.061,.022,.412).rotation.x=j*pi/5;
     for(const s of [-1,1]){
       mesh(wheel,new T.TorusGeometry(.217,.007,5,30),enamel,s*.037,0,0).rotation.y=pi/2;
       mesh(wheel,new T.RingGeometry(.092,.138,24),silver,s*.073,0,0).rotation.y=pi/2
     }
     cylinder(wheel,carbon,0,0,0,.063,.25,14).rotation.z=pi/2
   }
   for(const s of [-1,1]){
     const x=s*.133;
     tube(body,steel,[x,.34,.78],[x,.44,.02],.039);
     tube(body,carbon,[x,.34,.78],[x,.72,.12],.036);
     tube(body,enamel,[x,.34,.05],[x,.86,-.374],.044);
     tube(body,carbon,[x,.58,-.09],[x,.817,.673],.041);
     tube(body,steel,[x,.46,.03],[x,.776,.605],.021);
     tube(fork,gold,[s*.101,0,0],[s*.101,.588,.224],.033);
     tube(fork,silver,[s*.101,.078,.03],[s*.101,.295,.111],.036);
     tube(fork,steel,[0,.648,.269],[s*.337,.729,.354],.019);
     tube(fork,carbon,[s*.222,.713,.33],[s*.384,.739,.365],.025);
     tube(fork,steel,[s*.247,.71,.34],[s*.402,.901,.277],.009);
     box(fork,carbon,s*.412,.91,.26,.152,.093,.067).rotation.z=s*.185;
     box(fork,silver,s*.412,.91,.296,.127,.069,.011).rotation.z=s*.185;
     tube(body,carbon,[s*.14,.292,.119],[s*.32,.292,.119],.02);
     cylinder(body,steel,s*.177,.496,-.052,.143,.057,18).rotation.z=pi/2;
     cylinder(body,carbon,s*.207,.496,-.052,.096,.01,16).rotation.z=pi/2;
     tube(body,silver,[s*.068,.59,-.32],[x,.23,-.31],.025);
     tube(body,silver,[x,.23,-.31],[s*.223,.237,.376],.028);
     box(body,amber,s*.19,.83,.82,.064,.046,.058)
   }
   tube(body,steel,[.211,.24,.255],[.241,.43,.842],.078);
   tube(body,carbon,[.24,.41,.775],[.246,.44,.866],.058);
   box(body,carbon,0,.472,-.14,.322,.407,.45);
   for(let i=0;i<6;i++)box(body,steel,0,.534+i*.034,-.174,.378,.013,.337);
   loft(body,enamel,[[-.543,.138,.653,.809,.88],[-.333,.238,.611,.896,1.011],[-.049,.162,.641,.818,.869],[.05,.127,.657,.711,.774]]);
   cylinder(body,steel,0,.992,-.286,.065,.015);
   loft(body,carbon,[[.005,.134,.687,.729,.765],[.286,.166,.685,.739,.77],[.57,.173,.725,.821,.853],[.785,.104,.81,.857,.893]]);
   box(body,enamel,0,.789,.646,.338,.135,.419).rotation.x=-.147;
   box(body,tail,0,.823,.882,.27,.058,.044);
   box(body,carbon,0,.709,.913,.217,.145,.04).rotation.x=-.36;
   box(body,ice,0,.706,.941,.176,.092,.015).rotation.x=-.36;
   cylinder(fork,carbon,0,.551,.067,.158,.189,24).rotation.x=pi/2;
   cylinder(fork,ice,0,.55,-.039,.115,.018).rotation.x=pi/2;
   mesh(fork,new T.TorusGeometry(.132,.009,6,24),cyan,0,.55,-.051);
   box(fork,glass,0,.754,.14,.319,.282,.049).rotation.x=.46;
   box(fork,enamel,0,.378,-.03,.187,.054,.406);
   const stand=group(body,-.132,.41,.1);
   tube(stand,steel,[0,0,0],[-.237,-.392,.072],.017);
   const cowl=group(body);
   for(const s of [-1,1]){
     const fairing=box(cowl,enamel,.212*s,.63,-.277,.125,.36,.52);fairing.rotation.x=.51;
     box(cowl,carbon,.27*s,.653,-.255,.036,.044,.33).rotation.x=.51
   }
   box(cowl,enamel,0,.655,.622,.34,.158,.266).rotation.x=-.21;
   for(const p of [cowl,fork,body,...wheels])consolidate(p);
   return {frame,paint:enamel,animate(r){
     cowl.visible=r.model===1;
     stand.rotation.x=r.mount*1.48;
     for(const w of wheels)w.rotation.x=-r.distance/.34;
     fork.rotation.y=-r.steering*.26;
     body.rotation.set(r.pitch,0,r.roll+.096*(1-r.mount));
     body.position.y=(r.spring||0)+Math.max(0,.782*Math.sin(r.wheelie||0));
     tail.color.setHex(r.brake?0xff8872:0xe81d1a)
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
 return {enter,render,leave,coupe,bike,drone}
}
