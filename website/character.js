// The root follows a ballistic arc. Preload and impact compression are skeletal.
function jumpPose(seconds){
  const elapsed=seconds-.12,flight=.84;
  const t=Math.max(0,Math.min(1,elapsed/flight));
  const landing=seconds-.96;
  const crouch=elapsed<0?.68*Math.sin(Math.PI*seconds/.12):
    landing>0&&landing<.24?Math.sin(Math.PI*Math.pow(landing/.24,.66)):0;
  return {height:4.2*flight*t*(1-t),air:Math.sin(Math.PI*t),crouch,phase:t}
}
// The same in-place rig is used in the city and every gallery.
function makeSujay(T) {
  if(!T.GLTFLoader)return makeFallback(T);
  const root=new T.Group(), spare=makeFallback(T);
  root.name='Player';root.add(spare.root);
  let rig,mixer,clips,phase=0,breath=0,rate=0,bank=0,greet=0;
  const smooth=(x,a,b)=>{const f=Math.min(1,Math.max(0,(x-a)/(b-a)));return f*f*(3-2*f)};
  function signal(state){
    root.userData.model=state;
    const button=document.getElementById('portraitView');
    if(button)button.title=state==='loading'?'Loading 3D character…':state==='ready'?'View Sujay · V':'View lightweight character · V';
  }
  const joints=new Map(),offset=new T.Quaternion(),angle=new T.Euler();
  let accel=0,glance=0,follow=0,balance=0,life=0,blinkAt=2.82,blinkNumber=0;
  const eyelids=[];
  // A blink is a quick close followed by a slower recovery. Compress each
  // local lid to its own centre before skinning, on the same UVs as the face.
  function expression(dt){
    life+=dt;
    if(life>blinkAt+.24){blinkAt=life+[3.16,4.14,2.63,5.19][blinkNumber++%4]}
    const u=life-blinkAt,closed=smooth(u,0,.071)*(1-smooth(u,.073,.207));
    for(const eye of eyelids){
      if(eye.closed===closed)continue;
      eye.closed=closed;
      const p=eye.position;
      for(let i=0;i<p.count;i++){
        const y=eye.initial[i],height=y-eye.center;
        p.setY(i,y-closed*(height*.895+.001))
      }
      p.needsUpdate=true
    }
  }
  function bend(name,x=0,y=0,z=0){
    const joint=joints.get(name);if(!joint)return;
    const {bone,base}=joint;
    base.copy(bone.quaternion);
    bone.quaternion.multiply(offset.setFromEuler(angle.set(x,y,z)))
  }
  // Solve each limb in the player's local frame. The elbow/knee pole keeps the
  // joint bending in the same direction as it approaches the grip or footrest.
  const v3=(...xyz)=>new T.Vector3(...xyz);
  function anchor(a){return root.worldToLocal(a.getWorldPosition(v3()))}
  function pointBone(b,child,goal){
    const local=b.parent.worldToLocal(root.localToWorld(goal.clone())).sub(b.position).normalize();
    const current=child.position.clone().normalize().applyQuaternion(b.quaternion);
    b.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(current,local));
    b.updateWorldMatrix(false,true)
  }
  function reach(first,mid,last,target,pole,weight){
    if(weight<=0)return;
    const a=joints.get(first)?.bone,b=joints.get(mid)?.bone,c=rig.getObjectByName(last);
    if(!a||!b||!c)return;
    const start=anchor(a),end=anchor(c).lerp(target,weight);
    const axis=end.clone().sub(start),l1=b.position.length(),l2=c.position.length();
    const d=T.MathUtils.clamp(axis.length(),Math.abs(l1-l2)+.001,l1+l2-.001);
    axis.normalize();
    const span=(d*d+l1*l1-l2*l2)/(2*d),height=Math.sqrt(Math.max(0,l1*l1-span*span));
    pole.addScaledVector(axis,-pole.dot(axis)).normalize();
    const bendTo=start.clone().addScaledVector(axis,span).addScaledVector(pole,height);
    // Fade the pole correction so the first and last frames coincide with walking.
    const prev=anchor(b);bendTo.lerp(prev,1-weight);
    pointBone(a,b,bendTo);pointBone(b,c,end)
  }
  // The four clips share a left heel strike at phase zero. Anchor only the loaded foot.
  // Store the ankle in world space so the same correction also follows a turning pivot.
  const steps=['L','R'].map((side,i)=>({side,shift:i*.5,planted:false,world:v3(),last:1}));
  const savedFoot=new T.Quaternion(),limb=new T.Quaternion(),plant=v3();
  function footfalls(active,jog,moving,turn){
    if(active)rig.updateWorldMatrix(true,true);
    for(const foot of steps){
      const s=foot.side,u=(phase+foot.shift)%1,end=.505-.205*jog;
      const ankle=joints.get('foot'+s)?.bone;
      if(!active||!ankle||u>end||u<.018||Math.abs(turn)>.77){
        foot.planted=false;continue
      }
      ankle.getWorldPosition(plant);
      const error=foot.world.distanceTo(plant);
      if(!foot.planted||foot.last>u||error>.218){
        foot.world.copy(plant);foot.planted=true
      }
      foot.last=u;
      const w=smooth(u,.018,.072)*(1-smooth(u,end-.085,end))*moving*(1-smooth(Math.abs(turn),.22,.77));
      if(w<.001)continue;
      const y=plant.y;
      plant.sub(foot.world).clampLength(0,.115+.052*jog).multiplyScalar(-1).add(ankle.getWorldPosition(v3()));
      plant.y=y;
      root.worldToLocal(plant);
      ankle.getWorldQuaternion(savedFoot);
      const knee=anchor(joints.get('lowerleg01'+s).bone).sub(anchor(joints.get('upperleg01'+s).bone));
      reach('upperleg01'+s,'lowerleg01'+s,'foot'+s,plant,knee,w);
      // Keep the sole inclination from the capture as the heel rocks onto the toes.
      ankle.quaternion.copy(ankle.parent.getWorldQuaternion(limb).invert().multiply(savedFoot))
    }
  }
  function seatPose(p){
    const {seat,bike,side,arc,steer,rest,power}=p;
    const lean=bike?.37+.14*power:-.1+.03*power;
    const duck=bike?.14*arc:.51*arc;
    for(const [name,k] of [['spine03',.7],['spine01',.3],['head',-.79]]){
      const joint=joints.get(name);
      if(joint)joint.bone.quaternion.multiply(offset.setFromEuler(angle.set((lean*seat+duck)*k,-steer*seat*.09-side*arc*.084,-arc*side*(bike?.153:.11))))
    }
    rig.updateWorldMatrix(true,true);
    for(const suffix of ['L','R']){
      const s=suffix==='L'?-1:1,outer=s!==side;
      const swing=bike&&outer?arc:0,down=bike&&s===side?rest:0;
      // Keep the grips on the rotating fork and inclined steering column.
      const turn=-(bike?.26:.95)*steer;
      const grip=bike?v3(s*.318*Math.cos(turn)+.34*Math.sin(turn),1.085,-.55-s*.318*Math.sin(turn)):
        v3(s*.146*Math.cos(turn),1.293+s*.13*Math.sin(turn),-.502-s*.066*Math.sin(turn));
      const ankle=bike?v3(s*(.246+.102*down+.42*swing),.352-.258*down+.595*swing,-.007+.56*swing):
        v3(s*.126+(outer?0:side*.32*arc),.82-(outer?.12:.34)*arc,-.62+(outer?.095:.51)*arc);
      const legWeight=bike?(outer?Math.max(seat,arc):seat):Math.max(seat,arc*(outer?.81:.46));
      reach('upperleg01'+suffix,'lowerleg01'+suffix,'foot'+suffix,ankle,v3(s*(bike?.15:.02),.21,-1),legWeight);
      const foot=joints.get('foot'+suffix)?.bone;
      if(foot&&legWeight>0){
        const q=foot.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(root.getWorldQuaternion(new T.Quaternion()));
        q.multiply(offset.setFromEuler(angle.set(bike?-.105:.17,Math.PI,0)));
        foot.quaternion.slerp(q,legWeight)
      }
      if(!bike&&!outer&&p.doorReach>0)grip.lerp(p.handle||v3(-side*.49,.866,-.19),p.doorReach);
      if(bike)grip.x-=side*(1-seat)*.31;
      reach('upperarm01'+suffix,'lowerarm01'+suffix,'wrist'+suffix,grip,v3(s*.45,-1,.22),Math.max(seat,p.doorReach&&!outer?p.doorReach:0))
    }
  }
  function animate(speed,dt,time,turn,pose={}){
    if(!mixer){spare.animate(speed,dt,time,turn,pose);return}
    const {air=0,crouch=0,phase:flight=0}=pose;
    expression(dt);
    const impulse=Math.max(-1,Math.min(1,(speed-rate)*.85));
    accel+=(impulse-accel)*(1-Math.exp(-dt*7));
    glance+=((turn||0)*.35-glance)*(1-Math.exp(-dt*14));
    // Keep all three locomotion actions on the same contact phase. The original
    // footfalls follow distance, so changing from a walk to a run keeps cadence.
    rate+=(speed-rate)*(1-Math.exp(-dt*(speed>rate?17:22)));
    bank+=((turn||0)*Math.min(rate,5)*.028-bank)*(1-Math.exp(-dt*9));
    const moving=smooth(rate,.025,1.06),jog=smooth(rate,1.76,3.38),run=smooth(rate,3.37,5.18);
    const gait=1-smooth(air,0,.68)*.97;
    const weights=[1-moving*gait,(moving-jog)*gait,(jog-run)*gait,run*gait];
    const stride=1.32+.79*jog+.85*run;
    phase=(phase+dt*(.22*rate+.78*speed)/stride*(1-.63*air))%1;
    breath=(breath+dt/4.6)%1;
    clips.forEach((action,i)=>{
      action.time=(i?phase:breath)*action.getClip().duration;
      action.setEffectiveWeight(weights[i]);
    });
    // Restore the sampled local rotations before the mixer reuses unchanged tracks.
    for(const {bone,base} of joints.values())bone.quaternion.copy(base);
    mixer.update(0);
    const lean=accel*.13+crouch*.26+air*.144+run*.047;
    rig.position.y=-.081*crouch*crouch;
    // Lead turns with the eyes and neck. The shoulders trail the planted leg.
    // Decay these offsets through jump, mount and landing transitions.
    const walking=pose.seat||pose.sit||pose.swim||pose.glide?0:moving*(1-air);
    const cycle=phase*Math.PI*2;
    const swing=Math.sin(cycle)*walking,inhale=Math.sin(breath*Math.PI*2);
    follow+=(glance-follow)*(1-Math.exp(-dt*6.4));
    balance+=((.05*walking*Math.sin(cycle+.7)+.076*accel*walking)-balance)*(1-Math.exp(-dt*11));
    bend('spine03',lean*.64,follow*.32+.026*swing,-bank*.66+balance*.22);
    bend('spine01',lean*.36+inhale*.008,glance*.23-.012*swing,-bank*.38+balance*.37);
    const gaze=(1-moving)*.066*Math.sin(life*1.04)*Math.sin(life*.42);
    bend('neck02',-.13*lean+.008*inhale,glance*.34+gaze*.48,bank*.22-balance*.14);
    bend('head',-lean*.53+.011*Math.sin(breath*4*Math.PI),glance*.56+gaze*.52,bank*.4-balance*.29);
    for(const side of ['L','R']){
      const s=side==='L'?1:-1;
      const tuck=air*(.61+.26*s+.13*Math.cos(flight*Math.PI));
      const knee=air*(1.04-.24*s);
      bend('upperleg01'+side,-tuck-.44*crouch);
      bend('lowerleg01'+side,knee+.88*crouch);
      bend('foot'+side,tuck-knee-.44*crouch+.24*air);
      bend('clavicle'+side,walking*run*.025*Math.cos(cycle)*s,walking*s*.032*accel,-s*(.011*inhale+.014*walking));
      bend('upperarm01'+side,s*air*.51+.26*crouch,.025*s*accel,s*air*.25);
      bend('lowerarm01'+side,-.48*air-.19*crouch-.042*run*walking);
      bend('wrist'+side,.056*s*walking*Math.cos(cycle-.67),0,-.03*balance)
    }
    footfalls(pose.footing&&moving>.43&&!crouch&&!air&&!pose.sit,jog,moving,turn);
    if(pose.seat||pose.arc||pose.doorReach)seatPose(pose);
    greet+=((pose.wave?1:0)-greet)*(1-Math.exp(-dt*9));
    if(!pose.seat){
      const swim=pose.swim||0,canopy=pose.glide||0;
      if(pose.sit){
        for(const suffix of ['L','R']){
          const s=suffix==='L'?-1:1;
          reach('upperleg01'+suffix,'lowerleg01'+suffix,'foot'+suffix,v3(s*.144,.397,-.471),v3(s*.09,.1,-1),pose.sit);
          reach('upperarm01'+suffix,'lowerarm01'+suffix,'wrist'+suffix,v3(s*.198,1.02,-.337),v3(s,-1,.2),pose.sit)
        }
      }
      if(greet>.01)reach('upperarm01R','lowerarm01R','wristR',v3(.37+.128*Math.sin(time*8),1.795,-.14),v3(1,-1,0),greet);
      for(const suffix of ['L','R']){
        const side=suffix==='L'?-1:1;
        if(swim){
          const phase=time*4.6+side*Math.PI/2;
          reach('upperarm01'+suffix,'lowerarm01'+suffix,'wrist'+suffix,v3(side*.34,1.37+.42*Math.sin(phase),-.34*Math.cos(phase)),v3(side,.55,.22),swim);
          reach('upperleg01'+suffix,'lowerleg01'+suffix,'foot'+suffix,v3(side*.13,.09,.24*Math.cos(phase)),v3(0,.24,-1),swim)
        }else if(canopy)reach('upperarm01'+suffix,'lowerarm01'+suffix,'wrist'+suffix,v3(side*(canopy<1?.67:.39),canopy<1?1.41:1.86,-.085),v3(side,-1,0),1)
      }
      if(!swim&&!canopy&&!pose.wave){
        const nod=Math.sin(breath*2*Math.PI)
        joints.get('head')?.bone.quaternion.multiply(offset.setFromEuler(angle.set(.009*nod,.036*nod*(1-moving),0)))
      }
    }

  }
  function ready(gltf){
    const model=gltf.scene;
    model.rotation.y=Math.PI;
    model.traverse(obj=>{
      if(!obj.isMesh)return;
      obj.frustumCulled=false;obj.castShadow=false;obj.receiveShadow=true;
      obj.userData.actor=true;
      const eye=obj.name.startsWith('Eye');
      const hair=/^(Curls|Hair)$/.test(obj.name);
      const skin=/^(Portrait|Skin)$/.test(obj.name);
      const cloth=obj.name==='Oxford';
      if(eye){
        const position=obj.geometry.attributes.position;
        const initial=Float32Array.from({length:position.count},(_,i)=>position.getY(i));
        eyelids.push({position,initial,center:(Math.max(...initial)+Math.min(...initial))*.5,closed:0});
        obj.material=obj.material.clone()
      }
      const mat=obj.material;
      mat.roughness=eye?.27:hair?.54:skin?.69:cloth?.86:.53;
      mat.envMapIntensity=eye?.88:hair?.4:cloth?.25:.45;
      mat.toneMapped=false;
      // Local scene uses legacy linear output. Retain the portrait's sRGB
      // response, with a low fill so faces are visible in shaded interiors.
      const surface=skin?'skin':eye?'eyes':hair?'hair':cloth?'cloth':'leather';
      const finish={
        skin:'vec3(.041,.016,.01)*rim + diffuseColor.rgb*.025',
        eyes:'vec3(.024,.026,.028)*rim',
        hair:'vec3(.026,.025,.024)*rim*(.79+.21*sin(vUv.x*523.0))',
        cloth:'diffuseColor.rgb*(rim*.23+.017*sin(vUv.x*693.)*sin(vUv.y*1039.))',
        leather:'vec3(.012)*rim'
      }[surface];
      mat.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace(
          'gl_FragColor = vec4( outgoingLight, diffuseColor.a );',
          'float rim = pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0),2.75);'+
          'gl_FragColor = vec4( pow(max(vec3(0.0), outgoingLight * 0.55 + diffuseColor.rgb * 0.59 + '+finish+'), vec3(0.454545)), diffuseColor.a );'
        )
      };
      mat.customProgramCacheKey=()=> 'sujay-studio-'+surface;
    });
    const next=new T.AnimationMixer(model);
    const actions=['idle','walk','run','sprint'].map(name=>{
      const action=next.clipAction(T.AnimationClip.findByName(gltf.animations,name));
      action.play();action.paused=true;return action
    });
    rig=model;mixer=next;clips=actions;
    model.traverse(bone=>{
      if(bone.isBone&&/^(spine03|spine01|neck02|head|(?:clavicle|wrist|upperleg01|lowerleg01|foot|upperarm01|lowerarm01)[LR])$/.test(bone.name))
        joints.set(bone.name,{bone,base:bone.quaternion.clone()})
    });
    animate(0,0,0,0);
    root.add(rig);root.remove(spare.root);
    const resources=new Set();
    spare.root.traverse(o=>{if(o.isMesh){resources.add(o.geometry);resources.add(o.material);if(o.material.map)resources.add(o.material.map)}});
    resources.forEach(o=>o.dispose?.());
    signal('ready')
  }
  signal('loading');
  new T.GLTFLoader().load('assets/Sujay.glb',ready,undefined,error=>{
    console.warn('Could not load the full character. Keeping the lightweight model.',error);signal('fallback')
  });
  return {root,animate}
}


// Articulated avatar. Coordinates are metres, with forward along local -Z.
function makeFallback(T) {
  const {sin,cos,PI,max,min}=Math, tau=2*PI;
  const loader=new T.TextureLoader();
  function fabric(name){
    const t=loader.load('assets/avatar-'+name+'.webp');
    t.anisotropy=4;
    return new T.MeshStandardMaterial({map:t,roughness:.84,side:T.DoubleSide});
  }
  const color=(v,roughness=.76)=>new T.MeshStandardMaterial({color:v,roughness,side:T.DoubleSide});
  const back=fabric('back'), front=fabric('front'), sleeve=fabric('sleeve'),pants=fabric('pants'),hair=fabric('hair'),face=fabric('face');
  const skin=color(0xae6849), dark=color(0x101724),rib=color(0x1b2333),sole=color(0xb9c2ca),shoe=color(0x202536),black=color(0x0c0d14);
  const trim=new T.MeshBasicMaterial({color:0x49e4d3,side:T.DoubleSide});
  const group=(parent,x=0,y=0,z=0)=>{const g=new T.Group();parent?.add(g);g.position.set(x,y,z);return g};
  const root=group(), body=group(root), chest=group(body), head=group(chest,0,.61,-.012);
  function mesh(parent,geo,material,x=0,y=0,z=0){
    const m=new T.Mesh(geo,material);m.position.set(x,y,z);m.frustumCulled=true;m.userData.actor=true;parent.add(m);return m
  }
  const sphere=new T.SphereGeometry(1,12,9);
  function oval(parent,mat,x,y,z,a,b,c){const m=mesh(parent,sphere,mat,x,y,z);m.scale.set(a,b,c);return m}
  // Elliptical cross-sections let the jacket, trousers and shoes follow the joint silhouettes.
  function rings(parent,mat,rows,n=20,start=0,end=tau,flat=false){
    const xyz=[],uv=[],idx=[],geom=new T.BufferGeometry();
    rows.forEach(([y,w,d,z=0],j)=>{
      for(let i=0;i<=n;i++){
        const a=start+(end-start)*i/n;
        const x=w*cos(a);
        let depth=z+d*sin(a);
        if(mat===face){
          const relief=(cy,sy,cx,sx)=>Math.exp(-((y-cy)**2)/(sy*sy)-((Math.abs(x)-cx)**2)/(sx*sx));
          depth-=.023*relief(.092,.029,0,.017)+.011*relief(.062,.012,0,.036)+.007*relief(.10,.044,.043,.027)-.004*relief(.14,.015,.034,.014)
        }
        const cloth=(mat===pants||mat===sleeve||mat===back||mat===front)?1:0;
        const fold=cloth*(.0028*sin(45*y+sin(a*3))+.0021*cos(89*y+2.2*sin(a*2+y*4)))*sin(j*PI/(rows.length-1));
        xyz.push(x+fold*cos(a),y,depth+fold*sin(a));
        const v=(y-rows[0][0])/(rows[rows.length-1][0]-rows[0][0]);
        if(mat===face)uv.push(.5+(.28+.125*Math.min(1,v*2.3))*cos(a),.058+.94*v);
        else uv.push(flat?.5+.499*cos(a):i/n,v);
        if(i&&j){let k=j*(n+1)+i;idx.push(k-n-2,k-1,k,k-n-2,k,k-n-1)}
      }
    });
    geom.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(idx);geom.computeVertexNormals();
    return mesh(parent,geom,mat)
  }
  function pipe(parent,mat,coords,r=.0045){
    const path=new T.CatmullRomCurve3(coords.map(p=>new T.Vector3(...p)));
    mesh(parent,new T.TubeGeometry(path,coords.length*2,r,5,false),mat)
  }
  const jacket=[[.005,.162,.111],[.04,.18,.134],[.095,.195,.139],[.145,.178,.125],[.23,.173,.126],[.32,.19,.131],[.423,.213,.141,-.007],[.49,.228,.126],[.535,.207,.105],[.563,.12,.081],[.57,.072,.067]];
  rings(chest,back,jacket,22,0,PI,true);
  rings(chest,front,jacket,22,PI,tau,true);
  rings(chest,rib,[[0,.16,.115],[.012,.175,.122],[.055,.185,.137],[.062,.182,.137]]);
  rings(chest,skin,[[.53,.077,.072],[.605,.067,.067],[.675,.071,.069,-.009]]);
  rings(chest,rib,[[.535,.125,.09],[.55,.116,.094],[.592,.1,.086],[.6,.096,.083],[.604,.078,.07]]);
  rings(chest,trim,[[.582,.105,.089],[.59,.103,.088]]);
  // Curved hood seam and reflective piping.
  oval(chest,back,0,.509,.079,.164,.067,.072).rotation.x=-.36;
  for(const side of [-1,1]){
    pipe(chest,rib,[[0,.432,.143],[side*.108,.46,.122],[side*.16,.517,.078],[side*.118,.566,.043]],.011);
    pipe(chest,trim,[[side*.085,.443,.134],[side*.123,.459,.116],[side*.151,.483,.089]],.005);
    pipe(chest,trim,[[side*.149,.074,.084],[side*.14,.14,.085],[side*.153,.207,.067]],.004);
    pipe(chest,dark,[[side*.16,.126,-.072],[side*.149,.195,-.073],[side*.145,.258,-.088]],.007);
  }
  // The supplied face crop occupies the front half of the skull.
  const skull=[[-.009,.038,.049,-.06],[.008,.063,.069,-.046],[.052,.085,.095,-.025],[.115,.093,.105,-.012],[.17,.094,.104,-.01],[.221,.083,.086,-.006],[.239,.064,.075]];
  const faceRings=[];
  for(let i=0;i<skull.length-1;i++)for(let j=0;j<4;j++)faceRings.push(skull[i].map((v,k)=>v+((skull[i+1][k]||0)-v)*j/4));
  faceRings.push(skull[skull.length-1]);
  rings(head,face,faceRings,36,PI,tau,true);
  rings(head,skin,skull,18,0,PI);
  oval(head,hair,0,.16,.033,.103,.119,.089);
  oval(head,hair,0,.226,-.008,.115,.086,.131);
  oval(head,hair,0,.253,-.05,.114,.072,.105);
  // Small offset curls break up the outline of the hair.
  for(let i=0;i<26;i++){
    const a=tau*i/26;
    const tuft=oval(head,hair,.094*cos(a),.228+.023*cos(3*a)-.021*sin(a),.102*sin(a)-.016,.029,.036+.01*sin(5*a),.033);
    tuft.rotation.z=.55*cos(a)
  }
  rings(body,pants,[[-.112,.11,.087],[-.073,.161,.104],[-.025,.178,.127],[.046,.166,.115],[.094,.146,.099]]);
  // Zipper tape, drawcords and hood lining.
  pipe(chest,rib,[[0,.06,-.14],[0,.19,-.126],[0,.34,-.135],[0,.434,-.148],[0,.527,-.118]],.006);
  oval(chest,sole,0,.483,-.14,.008,.022,.005);
  for(const side of [-1,1]){
    pipe(chest,dark,[[side*.065,.55,-.081],[side*.074,.48,-.14],[side*.069,.38,-.149],[side*.078,.345,-.14]],.004);
    pipe(chest,rib,[[side*.133,.049,.089],[side*.147,.132,.088],[side*.15,.244,.07],[side*.179,.374,.064]],.004);
  }
  const limbs=[];
  for(const s of [-1,1]){
    oval(head,skin,.094*s,.099,.003,.016,.035,.022);
    oval(head,hair,s*.094,.178,.006,.008,.043,.04);
    const shoulder=group(chest,s*.217,.485,0), elbow=group(shoulder,0,-.298,0);
    rings(shoulder,sleeve,[[-.33,.051,.051],[-.29,.061,.063],[-.233,.06,.068],[-.181,.073,.08],[-.096,.076,.083],[-.039,.082,.088],[.009,.076,.081],[.045,.061,.061],[.066,.021,.02],[.067,.001,.001]],16);
    rings(shoulder,trim,[[-.162,.077,.083],[-.154,.078,.084]],16);
    rings(shoulder,rib,[[-.145,.078,.085],[-.134,.078,.086]],16);
    rings(elbow,sleeve,[[-.267,.042,.042],[-.231,.05,.053],[-.207,.059,.055],[-.179,.054,.056],[-.099,.065,.067],[-.06,.071,.07],[0,.059,.066],[.021,.05,.047]],16);
    rings(elbow,rib,[[-.277,.041,.039],[-.242,.047,.051]]);
    rings(elbow,trim,[[-.248,.048,.052],[-.241,.049,.052]]);
    const palm=group(elbow,0,-.267,0);
    oval(palm,skin,0,-.056,0,.031,.079,.046);
    oval(palm,skin,-s*.017,-.068,-.035,.02,.043,.019).rotation.x=.35;
    for(let i=0;i<4;i++)oval(palm,skin,-s*.006,-.112,.029-i*.02,.015,.034+.01*sin(i),.012).rotation.z=-s*.22;
    const thigh=group(body,s*.092,-.004,0),shin=group(thigh,0,-.438,0),foot=group(shin,0,-.43,0);
    rings(thigh,pants,[[-.474,.055,.056],[-.44,.068,.075],[-.402,.07,.077],[-.367,.07,.084],[-.28,.083,.091],[-.171,.092,.11],[-.075,.097,.111],[.008,.088,.099],[.055,.076,.081]],18);
    rings(shin,pants,[[-.437,.054,.055],[-.39,.064,.062],[-.356,.057,.065],[-.263,.064,.073,.012],[-.165,.076,.085,.015],[-.087,.075,.079,.006],[-.04,.069,.075],[0,.066,.069],[.022,.059,.052]],16);
    rings(shin,dark,[[-.435,.055,.056],[-.39,.059,.059]]);
    rings(foot,sole,[[-.087,.052,.124,-.058],[-.08,.065,.139,-.058],[-.055,.067,.144,-.06],[-.05,.064,.14,-.058]]);
    rings(foot,shoe,[[-.053,.066,.142,-.061],[-.026,.067,.14,-.06],[.003,.063,.112,-.031],[.026,.057,.078,-.008],[.044,.054,.062,.004]]);
    rings(foot,black,[[-.09,.05,.12,-.06],[-.084,.06,.131,-.058]]);
    oval(foot,trim,0,-.011,.079,.019,.009,.004);
    rings(foot,rib,[[-.061,.068,.145,-.059],[-.054,.068,.145,-.059]]);
    for(let j=0;j<3;j++){
      const z=-.071-j*.022,y=.029-j*.011;
      pipe(foot,sole,[[-.036,y-.012,z],[0,y,z-.006],[.036,y-.012,z]],.003)
    }
    pipe(thigh,rib,[[s*.085,.005,0],[s*.097,-.09,.002],[s*.081,-.29,.005],[s*.068,-.402,0]],.004);
    pipe(shin,rib,[[s*.069,-.045,0],[s*.075,-.15,.011],[s*.06,-.323,.004],[s*.061,-.394,0]],.003);
    if(s===-1){
      rings(elbow,black,[[-.292,.043,.047],[-.264,.044,.049]]);
      oval(elbow,rib,-.042,-.277,.004,.009,.023,.025);
    }
    limbs.push({s,shoulder,elbow,palm,thigh,shin,foot})
  }
  let blend=0,run=0,phase=0;
  const smooth=x=>x*x*(3-2*x),damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
  function animate(speed,dt,t,turn,pose={}){
    const {air=0,crouch=0}=pose;
    blend=damp(blend,min(1,speed/1.48),14,dt);
    run=damp(run,min(1,max(0,(speed-2.1)/2.15)),9,dt);
    // Derive the cycle from distance travelled to keep the planted foot still.
    const stride=1.57+1.69*run, contact=.523-.244*run;
    phase=(phase+speed*dt/stride)%1;
    const cycle=(phase-contact*.5)*tau;
    const swing=cos(cycle),bob=cos(cycle*2),breath=sin(t*2.3);
    const sway=sin(t*1.26)*.009*(1-blend);
    body.position.set(.022*blend*swing+sway,.941+.002*breath-blend*(.043+.028*run-(.038-.087*run)*bob),.005*breath*(1-blend));
    body.rotation.y=-.092*blend*sin(cycle)+sway*1.4;
    chest.rotation.set(-.018-.052*blend-.22*run+.006*breath,.184*blend*sin(cycle)-2*sway,.008*breath-.024*swing*blend+turn*.096);
    chest.scale.y=1+.004*breath;
    chest.rotation.x-=crouch*.22+air*.11;
    body.position.y-=.066*crouch*crouch;
    head.rotation.set(-chest.rotation.x*.82+.014*sin(t*1.7),-chest.rotation.y*.52+turn*.23+.046*sin(t*.93)*(1-blend),-chest.rotation.z*.55);
    limbs.forEach(({s,shoulder,elbow,thigh,shin,foot,palm})=>{
      const u=(phase+(s<0?.5:0))%1, stance=u<contact, a=stance?u/contact:(u-contact)/(1-contact);
      const arc=stance?0:sin(PI*a)**2;
      const extent=stride*contact*.5;
      const z=blend*extent*(stance?(2*a-1):(1-2*smooth(a)))+.015;
      const toe=stance?smooth(max(0,(a-.67)/.33)):(1-smooth(min(1,a*3.8)));
      const lift=blend*((.115+.253*run)*arc+.047*toe)+air*(.24+s*.085);
      const y=body.position.y-.004-.09-lift;
      const l1=.438,l2=.43,d=min(.867,max(.1,Math.hypot(y,z)));
      const knee=Math.acos((d*d-l1*l1-l2*l2)/(2*l1*l2));
      const thighAngle=Math.atan2(-z,y)+Math.atan2(l2*sin(knee),l1+l2*cos(knee));
      thigh.rotation.set(thighAngle,0,s*.019);
      shin.rotation.x=-knee;
      foot.rotation.x=-thighAngle+knee+blend*(stance?.11*Math.exp(-a*8)-.29*toe:-.29*toe-(.19+.49*run)*sin(tau*a)*Math.sin(PI*a)+.105*smooth(a));
      foot.rotation.y=-s*.065;
      const arm=sin(tau*(u-contact*.5-.016));
      shoulder.rotation.set(-.122+s*.57*air+blend*(arm*(.378+.32*run)-.19*run)+.015*breath,0,s*(.102+.037*blend));
      elbow.rotation.set(.24+blend*(.2+.85*run+.115*arm),s*.15,0);
      palm.rotation.x=.08-.16*run+.06*blend*arm;
      palm.rotation.z=s*(.084+.026*breath+.09*blend);
      if(pose.wave&&s>0){shoulder.rotation.z=2.15+.22*sin(t*7);elbow.rotation.x=.84}
      if(pose.seat){
        const {seat,bike,side,arc}=pose;
        thigh.rotation.x+=(bike?.96:1.51)*seat+(s!==side?arc*.85:0);
        shin.rotation.x-=(bike?1.4:.86)*seat;
        thigh.rotation.z+=s*(bike?.31:.043)*seat;
        foot.rotation.x-=thigh.rotation.x+shin.rotation.x;
        shoulder.rotation.x+=seat*.85;elbow.rotation.x+=seat*.68;
        chest.rotation.x-=seat*(bike?.153:-.055)
      }
    })
  }
  return {root,animate}
}
