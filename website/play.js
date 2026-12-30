'use strict';
function installPlayer({T,plan,scene,sunLight,pedestrians,vehicles,camera,renderer,domEl,camState,setRoom,setView,getRooms}){
  const $=id=>document.getElementById(id),{sin,cos,PI,min,max,abs,hypot,atan2}=Math;
  const {doors,areas,spawns,ground,hit}=plan,actor=makeSujay(T),hero=actor.root;
  const clamp=(x,a,b)=>max(a,min(b,x)),mix=(x,y,k,dt)=>x+(y-x)*(1-Math.exp(-k*dt)),delta=(a,b)=>atan2(sin(b-a),cos(b-a));
  const keys=new Set(),places=$('finder'),settings=$('settings'),radar=$('radar').getContext('2d'),seen=new Set();
  const pos=hero.position,probe=new T.Vector3(),ray=new T.Raycaster(),cursor=new T.Vector2();
  let curveLean=0,turnMemory=1,rest=null,vaultPoint=null,plus,displays,missions,street,jumpTime=Infinity,jumpCam=0,speedCam=0,stepPhase=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const drive=installDrivingInput($);
  let queuedJump=false;
  function jump(){
    if(rest){rest.out=true;return}
    if(busy||paused||portrait||overviewMode||street?.active()||missions?.riding()||missions?.opened())return;
    // Remember one press during landing recovery, never a second jump in flight.
    if(jumpTime<1.18){if(jumpTime>=1.02)queuedJump=true;return}
    closeMenus();
    jumpTime=hypot(vx,vz)>2.5?.065:0
  }
  let room=-1,overviewMode=false,busy=false,paused=false,parkedForRace=false,sprint=false,near=null,vx=0,vz=0,heading=0,yaw=0,pitch=.18,zoom=4.3;
  let look=0,tilt=.212,camY=.43,lagX=0,lagZ=0,camDist=4.03,route=[],destination=null,stuck=0;
  let joyX=0,joyY=0,stickID=null,noticeTimer,clockText='',lastHUD=-1,touchTime=0;
  const dist=d=>hypot(pos.x-d.x,pos.z-d.z);
  const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;
  const sc=shadowCanvas.getContext('2d'),shade=sc.createRadialGradient(64,64,0,64,64,64);
  shade.addColorStop(0,'rgba(6,10,17,.64)');shade.addColorStop(.45,'rgba(7,14,23,.39)');shade.addColorStop(1,'rgba(7,14,23,0)');
  sc.fillStyle=shade;sc.fillRect(0,0,128,128);
  const shadow=new T.Mesh(new T.PlaneGeometry(1.07,1.48),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}));
  shadow.rotation.x=-PI/2;shadow.userData.shadow=true;shadow.renderOrder=2;
  // Project the moving skeleton onto the ground in the current sun direction.
  // A single alpha mask prevents overlapping joints from darkening each other.
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const pen=canvas.getContext('2d',{willReadFrequently:!!renderer.software});
  const mask=new T.CanvasTexture(canvas);mask.generateMipmaps=false;mask.minFilter=T.LinearFilter;
  mask.userData={animatedShadow:true};
  const cast=new T.Mesh(new T.PlaneGeometry(9,9),new T.MeshBasicMaterial({map:mask,transparent:true,depthWrite:false}));
  cast.rotation.x=-PI/2;cast.renderOrder=1;cast.userData={actor:true,shadow:true};cast.visible=false;
  const bones={},segments=[['root','spine01',.347],['neck01','head',.152],['head','head',.245],['upperarm01L','upperarm01R',.174]];
  for(const side of ['L','R']){
    for(const [a,b,w] of [['upperleg01','lowerleg01',.161],['lowerleg01','foot',.113],['foot','toe1-1',.116],
      ['upperarm01','lowerarm01',.115],['lowerarm01','wrist',.093]])segments.push([a+side,b+side,w])
  }
  let lastCast=-1;
  function projectShadow(floor,t){
    cast.visible=room<0&&!portrait&&!missions?.riding()&&hero.userData.model==='ready'&&sunLight.intensity>.16;
    if(!cast.visible)return;
    cast.position.set(pos.x,floor+.015,pos.z);
    if(t-lastCast<.026)return;
    lastCast=t;
    if(!bones.root)hero.traverse(o=>{if(o.isBone)bones[o.name]=o});
    hero.updateMatrixWorld(true);
    const L=sunLight.position,d=max(L.y,hypot(L.x,L.z)/1.4),dx=-L.x/d,dz=-L.z/d;
    const coord=(b,j)=>{const p=b.matrixWorld.elements;return p[j]-(j===12?pos.x:pos.z)+(p[13]-floor)*(j===12?dx:dz)};
    pen.setTransform(256/9,0,0,256/9,128,128);
    pen.clearRect(-4.5,-4.5,9,9);
    pen.strokeStyle='#070e1b';pen.lineCap='round';
    for(const [start,end,width] of segments){
      const a=bones[start],b=bones[end];if(!a||!b)continue;
      pen.lineWidth=width;pen.beginPath();pen.moveTo(coord(a,12),coord(a,14));
      pen.lineTo(coord(b,12)+.001,coord(b,14));pen.stroke()
    }
    cast.material.opacity=clamp(sunLight.intensity*.29,.15,.42);
    mask.needsUpdate=true
  }
  function groundShade(parent,x,y,z,w,h,strength,angle=0){
    const m=new T.Mesh(new T.PlaneGeometry(w,h),shadow.material.clone());
    m.material.opacity=strength;m.userData.shadow=true;m.rotation.x=-PI/2;m.rotation.z=angle;m.position.set(x,y,z);parent.add(m);return m
  }
  function ambientShadows(){
    for(const obj of areas[0]){
      const {x,z,r,a,b}=obj;
      if(r){
        if(r===5.62){groundShade(scene,x,.462,z,16,15,1);continue}
        if(r<.7&&r>.4){
          groundShade(scene,x,.366,z,3.6,3.4,.88);groundShade(scene,x+1.25,.361,z-.72,7.6,5.8,.7,.52)
        }
      }else if(!obj.tall)groundShade(scene,x+.28,.46,z-.09,a*3.7,b*3.5,.95);
    }
    for(const p of pedestrians)groundShade(p.mesh,0,.025,0,.92,1.38,.98);
    for(const v of vehicles)groundShade(v.mesh,0,.02,0,3.5,6.4,.95);
    groundShade(getRooms()[1].scene,0,.016,0,7,7,.96);
    groundShade(getRooms()[4].scene,0,.012,0,9,9,1)
  }
  const fill=new T.PointLight(0xfff0df,.71,4.6);
  function notify(s,ms=2300){
    clearTimeout(noticeTimer);$('message').textContent=s;$('message').hidden=false;
    noticeTimer=setTimeout(()=>$('message').hidden=true,ms)
  }
  function closeMenus(){
    places.hidden=settings.hidden=true;$('places').setAttribute('aria-expanded','false');$('clock').setAttribute('aria-expanded','false')
  }
  function menu(el){
    if(room>=0)return;
    portraitMode(false);const show=el.hidden;closeMenus();if(show){
      el.hidden=false;$(el===places?'places':'clock').setAttribute('aria-expanded','true');
      refreshRoutes()
    }
  }
  function writeLabel(el,text){if(el.textContent!==text)el.textContent=text}
  function refreshRoutes(){
    for(const d of doors)writeLabel(d.row.querySelector('em'),Math.round(dist(d))+' m  ›');
    writeLabel($('count'),seen.size+' of 6 rooms visited')
  }
  function addDoors(){
    const box=(g,x,y,z,w,h,d,material)=>{
      const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material);
      mesh.position.set(x,y,z);g.add(mesh);return mesh
    };
    const dark=new T.MeshStandardMaterial({color:0x13202d,metalness:.43,roughness:.55});
    const glass=new T.MeshStandardMaterial({color:0x295569,metalness:.6,roughness:.19});
    const brass=new T.MeshStandardMaterial({color:0xf6d392,roughness:.36,metalness:.5});
    doors.forEach(d=>{
      const g=new T.Group();scene.add(g);g.position.set(d.x,.35,d.z);g.rotation.y=d.angle;
      const glow=new T.MeshBasicMaterial({color:d.color});
      box(g,0,1.98,0,4.5,3.96,.49,dark);
      box(g,0,3.99,.48,4.92,.17,1.65,dark);
      box(g,0,3.88,1.29,4.88,.055,.05,glow);
      box(g,0,.025,.69,4.53,.05,1.46,dark);
      box(g,0,.056,1.4,4.52,.016,.045,glow);
      d.leaves=[];
      for(const sign of [-1,1]){
        box(g,sign*1.94,1.55,.25,.073,3.1,.05,glow);
        const leaf=new T.Group();g.add(leaf);d.leaves.push(leaf);leaf.position.x=sign*.799;
        box(leaf,0,1.52,.27,1.56,2.95,.072,glass);
        box(leaf,0,1.64,.31,1.53,.077,.019,glow);
        box(leaf,-sign*.65,1.24,.37,.045,.60,.1,brass);
      }
      const cv=document.createElement('canvas');cv.width=768;cv.height=128;
      const c=cv.getContext('2d');c.fillStyle='#0a1924';c.fillRect(0,0,768,128);c.fillStyle=d.color;c.textAlign='center';c.font='bold 62px Arial';c.fillText(d.name.toUpperCase(),384,86);
      const label=new T.Mesh(new T.PlaneGeometry(4.14,.69),new T.MeshBasicMaterial({map:new T.CanvasTexture(cv)}));label.position.set(0,3.42,.26);g.add(label);
      d.marker=document.createElement('button');d.marker.style.setProperty('--tone',d.color);
      d.marker.innerHTML=d.name+' <small></small>';d.marker.hidden=true;d.marker.title='Run to '+d.place;
      d.marker.onclick=()=>goto(d);$('markers').appendChild(d.marker);
      d.row=document.createElement('button');d.row.style.setProperty('--tone',d.color);
      d.row.innerHTML='<span class="gem"></span><span><b>'+d.name+'</b><small>'+d.place+'</small></span><em></em>';
      d.row.onclick=()=>goto(d);$('routes').appendChild(d.row)
    })
  }
  function stopRoute(){
    route=[];destination=null;stuck=0;$('trip').hidden=true
  }
  let portrait=false,portraitMix=0,oldYaw=0,oldTilt=0;
  function portraitMode(on){
    if(on===portrait)return;
    if(on){
      if(busy)return;
      follow();stopRoute();release();oldYaw=look;oldTilt=tilt;
      look=heading+PI;tilt=.058;
      notify('Drag to rotate · Move to return',2300)
    }else{
      look=oldYaw;tilt=oldTilt;
      $('message').hidden=true
    }
    portrait=on;
    document.body.classList.toggle('portrait',portrait);
    $('portraitView').setAttribute('aria-pressed',String(on));
    $('portraitView').setAttribute('aria-label',on?'Return to game':'View character');
    $('portraitView').querySelector('span').textContent=on?'Back to game':'Character'
  }
  function follow(){
    portraitMode(false);
    overviewMode=false;setView(false);document.querySelectorAll('[data-cam]').forEach(el=>el.classList.remove('active'));closeMenus();resize();
  }
  function overview(){
    if(room>=0||street?.active()||plus?.active())return;
    portraitMode(false);overviewMode=true;hero.visible=shadow.visible=true;stopRoute();resize();closeMenus();notify('Move to return to your character')
  }
  function resize(){
    camera.fov=overviewMode?46:innerWidth<innerHeight?66:55;
    camera.near=overviewMode?.7:.055;camera.updateProjectionMatrix()
  }
  function place(i,x,z,a,challenge=false){
    rest=vaultPoint=null;document.body.classList.remove("resting");
    if(!challenge)missions?.leave();
    street?.enable(i<0&&!challenge);
    if(i<0&&!challenge&&plan.hit(-1,x,z)){
      // A vehicle left outside a gallery can occupy the normal return point.
      const [X,Z]=clearWalkPoint(x,z,4.3);x=X;z=Z
    }
    portraitMode(false);portraitMix=0;room=i;setRoom(i);parent.postMessage({type:'room',index:i},location.origin);document.body.classList.toggle('in-interior',i>=0);
    const current=i<0?scene:getRooms()[i].scene;
    current.add(cast,hero,shadow,fill);
    heading=look=yaw=a;pitch=tilt=i<0?.181:.145;zoom=i<0?4.32:4.05;
    jumpTime=Infinity;curveLean=jumpCam=speedCam=stepPhase=hero.userData.lift=0;
    hero.visible=shadow.visible=true;
    vx=vz=lagX=lagZ=0;pos.set(x,ground(i,x,z),z);camY=pos.y;camDist=zoom;
    if(!challenge && i===-1 && x===1 && z===17.5){
      heading=PI;pitch=tilt=.115;zoom=camDist=3.36
    }
    hero.rotation.y=heading;near=null;stopRoute();release();follow();
    $('places').hidden=$('clock').hidden=i>=0;
    $('exit').hidden=$('inspect').hidden=i<0;
    $('mapButton').hidden=i>=0;$('prompt').hidden=true;
    $('region').textContent=i<0?'Aurelia Metropolis':doors[i].name;
    $('hints').innerHTML='<span><kbd>W A S D</kbd> Move</span><span><kbd>Shift</kbd> Run</span><span><kbd>Space</kbd> Jump</span><span><kbd>Drag</kbd> Look</span><span><kbd>E</kbd> Interact</span>'+(i<0?'<span><kbd>M</kbd> Map</span>':'<span><kbd>Esc</kbd> Exit</span>');
    if(i>=0){
      $('district').textContent=doors[i].place;$('inspect').textContent=['About me','View projects','View agency','View work','View skills','Contact'][i]+' ↗';
      seen.add(i);try{localStorage.setItem('aurelia.rooms',JSON.stringify([...seen]))}catch{}
      if(!challenge&&(i===1||i===3))notify('Select a display or walk up and press E',2750)
    }
    for(const d of doors)d.marker.hidden=true;
    lastHUD=-1
  }
  function change(i){
    if(busy||i===room||plus?.active())return;
    missions?.leave();busy=true;release();stopRoute();closeMenus();
    const old=doors[room];$('scene-fade').classList.add('active');
    setTimeout(()=>{
      if(i>=0)place(i,...spawns[i],0);
      else place(-1,...plan.exitPoint(old));
      requestAnimationFrame(()=>requestAnimationFrame(()=>{$('scene-fade').classList.remove('active');busy=false}))
    },340)
  }
  function clearWalkPoint(x,z,radius){
    if(!hit(-1,x,z))return [x,z];
    for(let r=.45;r<=radius;r+=.4)for(let j=0;j<24;j++){
      const a=x+r*sin(PI*j/12),b=z+r*cos(PI*j/12);
      if(!hit(-1,a,b,.39))return [a,b]
    }
    return [x,z]
  }
  function goto(d){
    if(room>=0||busy||plus?.active())return;
    missions?.leave();follow();release();stopRoute();
    if(dist(d)<3.3){change(d.i);return}
    const approach=clearWalkPoint(d.tx,d.tz,1.7);
    route=plan.path(pos.x,pos.z,...approach);
    if(!route.length){notify('Step into the open and choose the room again.');return}
    destination=d;$('trip').hidden=false;lastHUD=-1
  }
  function panel(id){
    release();stopRoute();closeMenus();
    parent.postMessage(id,location.origin)
  }
  function closestBench(){
    if(room>=0||missions?.active()||plus?.active()||destination||portrait||overviewMode||jumpTime<1.18)return
    return areas[0].find(o=>!o.tall&&o.a&&dist(o)<2.15)
  }
  function interact(){
    if(rest){rest.out=true;return}
    const bench=closestBench()
    if(bench){
      release();stopRoute();rest={bench,x:pos.x,z:pos.z,a:heading,p:0,out:false};
      document.body.classList.add('resting');return
    }
    if(busy||paused)return;
    if(portrait){portraitMode(false);return}
    if(room>=0){
      panel(near?.route||doors[room].id)
    }else if(near)change(near.i);else if(street.candidate())street.request();else menu(places)
  }
  // A brief pause between steps or a change of direction shouldn't flash the bar.
  let stillTime=Infinity;
  function updateFootMotion(travel,dt){
    stillTime=travel>.1?0:stillTime+dt;
    document.body.classList.toggle('moving-on-foot',stillTime<.09)
  }
  function release(){
    stillTime=Infinity;
    document.body.classList.remove('moving-on-foot');
    drive.clear();queuedJump=false;keys.clear();joyX=joyY=0;stickID=null;$('nub').style.transform='';vx=vz=0;
  }
  function updateInput(raw=false){
    let x=joyX+(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);
    let z=joyY+(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0);
    const mag=max(1,hypot(x,z));x/=mag;z/=mag;
    if(raw)return [x,-z];
    if(portrait&&(x||z))portraitMode(false);
    const aim=portraitMix>.05?look:yaw;
    return [x*cos(aim)+z*sin(aim),z*cos(aim)-x*sin(aim)]
  }
  function step(dt,t){
    jumpTime+=dt;
    if(queuedJump&&jumpTime>=1.18){queuedJump=false;jump()}
    const pose=jumpPose(jumpTime);
    let [dx,dz]=updateInput(),speed=keys.has('shift')||sprint?5.25:1.56;
    if(keys.has('q')||keys.has('r'))look+=dt*(keys.has('q')?1.98:-1.98);
    if(rest){
      if(dx||dz||missions.active()||route.length)rest.out=true;
      rest.p=clamp(rest.p+dt*(rest.out?-1:1)/.86,0,1);
      if(!rest.p){pos.x=rest.x;pos.z=rest.z;rest=null;document.body.classList.remove('resting')}
      dx=dz=0
    }
    if(dx||dz){if(overviewMode)follow();stopRoute()}
    let automatic=route.length>0;
    if(automatic){
      while(route.length&&hypot(route[0][0]-pos.x,route[0][1]-pos.z)<.043)route.shift();
      if(!route.length){
        const d=destination;stopRoute();vx=vz=0;
        if(d?.vehicle)street.enter(d);else if(d&&dist(d)<3.4)change(d.i);return
      }
      const [x,z]=route[0],distTo=hypot(x-pos.x,z-pos.z);
      dx=(x-pos.x)/distTo;dz=(z-pos.z)/distTo;speed=min(5.85,distTo/dt);
      if(route.length>1){
        // Brake ahead of a sharp corner instead of sliding past a building edge.
        const next=route[1],ex=next[0]-x,ez=next[1]-z;
        const bend=(dx*ex+dz*ez)/max(.001,hypot(ex,ez));
        speed=min(speed,Math.sqrt(17*distTo+(1.35+4.5*max(0,bend))**2))
      }
      if(t-touchTime>1)look+=delta(look,atan2(-dx,-dz))*(1-Math.exp(-5*dt))
    }
    if(busy){dx=dz=0}
    if(!automatic&&(dx||dz)){
      const facing=Math.cos(delta(heading,atan2(-dx,-dz)));
      speed*=.16+.84*clamp(1+facing,0,1)
    }
    if(automatic){
      // Ease in without overshooting the last short section of a waypoint.
      const remaining=dist(destination||{x:route.at(-1)[0],z:route.at(-1)[1]});
      speed=min(speed,hypot(vx,vz)+dt*12,max(.65,Math.sqrt(19*max(.025,remaining-1.54))))
    }
    // Keep forward momentum in flight and let a fast reversal carry weight.
    const opposing=(vx*dx+vz*dz)<-.6;
    const response=pose.height>.03?2.4:opposing?9:dx||dz?8.3:12;
    const ease=automatic?1:1-Math.exp(-response*dt);
    vx+=(dx*speed-vx)*ease;vz+=(dz*speed-vz)*ease;
    const oldX=pos.x,oldZ=pos.z;
    const n=max(1,Math.ceil(hypot(vx,vz)*dt/.1));
    for(let j=0;j<n;j++){
      const x=pos.x+vx*dt/n,z=pos.z+vz*dt/n;
      const bench=room<0&&areas[0].find(b=>!b.tall&&b.a&&abs(x-b.x)<b.a+.32&&abs(z-b.z)<b.b+.32);
      if(bench&&pose.height>.58&&!vaultPoint){
        const X=pos.x+vx*.46,Z=pos.z+vz*.46;
        if(!hit(room,X,Z,.37))vaultPoint={x:X,z:Z}
      }
      if(!hit(room,x,z)||bench&&vaultPoint){pos.x=x;pos.z=z}
      else if(!hit(room,x,pos.z))pos.x=x;
      else if(!hit(room,pos.x,z))pos.z=z
    }
    if(vaultPoint&&pose.height<.56){
      if(hit(room,pos.x,pos.z)){pos.x=vaultPoint.x;pos.z=vaultPoint.z}
      vaultPoint=null
    }
    const travel=hypot(pos.x-oldX,pos.z-oldZ)/max(.001,dt);
    updateFootMotion(travel,dt);
    if(automatic){
      stuck=travel<.09?stuck+dt:0;
      if(stuck>.46){const d=destination;stopRoute();if(d?.vehicle)street.request(d.vehicle.kind);else if(d)goto(d)}
    }
    let turn=0;
    if(travel>.035){
      turn=delta(heading,atan2(oldX-pos.x,oldZ-pos.z));
      if(abs(turn)>3.06)turn=turnMemory*abs(turn);
      else if(abs(turn)>.04)turnMemory=Math.sign(turn);
      const angularRate=pose.height>.03?5:travel>2.6?8.8:11.5;
      heading+=clamp(turn*(1-Math.exp(-angularRate*dt)),-dt*10,dt*10)
    }
    if(rest){
      const {bench,x,z,a,p}=rest,w=p*p*(3-2*p);
      const turn=atan2(bench.x-1,bench.z-1);
      heading=a+delta(a,turn)*min(1,w*1.5);
      pos.x=x+(bench.x-.11*sin(turn)-x)*w;pos.z=z+(bench.z-.11*cos(turn)-z)*w;
      pose.sit=w
    }
    const floor=ground(room,pos.x,pos.z);
    pos.y=mix(pos.y-(hero.userData.lift||0),floor,25,dt)+pose.height;
    if(rest)pos.y=floor-.295*pose.sit;
    hero.userData.lift=pose.height;
    hero.rotation.y=heading;pose.wave=plus?.wave()||0;pose.footing=!rest;
    actor.animate(travel,dt,t,clamp(turn,-1,1),pose);
    shadow.scale.setScalar(1+pose.height*.29);
    shadow.material.opacity=1-pose.height*.54;
    projectShadow(floor,t);
    shadow.position.set(pos.x,floor+.018,pos.z+.07);
    fill.position.set(pos.x+sin(yaw)*1.5,pos.y+2.52,pos.z+cos(yaw)*1.5);
    if(!overviewMode){
      yaw+=delta(yaw,look)*(1-Math.exp(-18*dt));pitch=mix(pitch,tilt,16,dt);
      camY=mix(camY,floor,9,dt);lagX=mix(lagX,vx*.054,7,dt);lagZ=mix(lagZ,vz*.054,7,dt);
      const sx=sin(yaw),sz=cos(yaw),targetX=pos.x-lagX,targetZ=pos.z-lagZ;
      speedCam=mix(speedCam,reduced||portrait?0:clamp((travel-1.65)/3.6,0,1),4.7,dt);
      jumpCam=mix(jumpCam,reduced?0:pose.height*.39-pose.crouch*.073,10,dt);
      stepPhase+=travel*dt/(1.32+1.64*speedCam)*4*PI;
      curveLean=mix(curveLean,reduced?0:clamp(turn,-.85,.85)*speedCam,6.3,dt);
      const targetZoom=zoom+.32*speedCam;
      let length=targetZoom;
      for(let d=.12;d<targetZoom;d+=.12)if(hit(room,targetX+d*sx,targetZ+d*sz,.13,true)){length=max(.18,d-.16);break}
      camDist=min(length,mix(camDist,length,7,dt));
      hero.visible=true;
      shadow.visible=hero.visible;
      const close=max(0,1-camDist/3.6);
      const bob=reduced?0:sin(stepPhase)*.012*min(1,travel/2)*(1-pose.air);
      const cy=camY+1.51+close*.49+jumpCam+bob;
      portraitMix=mix(portraitMix,portrait?1:0,portrait?6.8:9,dt);
      const blend=portraitMix,inv=1-blend;
      // The head centre is slightly in front of the root in the rest stance.
      const fx=targetX-.058*sin(heading)*blend,fz=targetZ-.058*cos(heading)*blend;
      const radius=Math.min(1.16,Math.max(.34,length-.028));
      const fovWide=(innerWidth<innerHeight?66:55)+3.75*speedCam;
      const tight=2*Math.atan((innerWidth<innerHeight?.395:.275)/radius)*180/PI;
      const lens=inv*fovWide+blend*tight;
      if(Math.abs(lens-camera.fov)>.01){camera.fov=lens;camera.updateProjectionMatrix()}
      const viewHeight=Math.tan(fovWide*PI/360)*camDist*inv+Math.tan(tight*PI/360)*radius*blend;
      const arm=Math.min(Math.max(camDist,radius),viewHeight/Math.tan(lens*PI/360));
      camera.position.set(fx+arm*sx,inv*(cy+camDist*Math.tan(pitch)+close*1.53)+blend*(camY+1.582+radius*Math.tan(pitch)),fz+arm*sz);
      const side=inv*curveLean*.17;
      camera.lookAt(fx-sx*.1*inv-sz*side,inv*(cy-.11-close*1.04)+blend*(camY+1.582),fz-sz*.1*inv+sx*side);
      camera.rotateZ(-curveLean*.013*inv)
    }
  }
  function map(){
    const c=radar,scale=2.04;
    c.save();c.clearRect(0,0,330,330);c.translate(165,165);
    c.rotate(yaw);c.scale(scale,scale);c.translate(-pos.x,-pos.z);
    c.fillStyle='#17303b';c.fillRect(-210,-210,480,480);
    c.fillStyle='#13647c';c.fillRect(44,-180,32,360);
    c.fillStyle='#516670';
    for(const x of [-80,-26,28,92])c.fillRect(x-7,-126,14,260);
    for(const z of [-80,-26,28,82])c.fillRect(-130,z-7,294,14);
    c.fillStyle='#2d6859';c.fillRect(-19,-19,40,40);
    c.fillStyle='#0c1c28';for(const o of areas[0]){
      if(o.r){c.beginPath();c.arc(o.x,o.z,o.r,0,PI*2);c.fill()}else c.fillRect(o.x-o.a,o.z-o.b,o.a*2,o.b*2)
    }
    if(route.length){c.strokeStyle='#8ffadd';c.lineWidth=1.6;c.beginPath();c.moveTo(pos.x,pos.z);for(const [x,z] of route)c.lineTo(x,z);c.stroke()}
    for(const d of doors){
      const k=min(1,68/max(1,dist(d)));
      c.save();c.translate(pos.x+k*(d.x-pos.x),pos.z+k*(d.z-pos.z));c.rotate(PI/4-yaw);c.fillStyle=d.color;c.strokeStyle='#0c1621';c.lineWidth=1.6;c.fillRect(-3.6,-3.6,7.2,7.2);c.strokeRect(-3.6,-3.6,7.2,7.2);c.restore()
    }
    street?.draw(c);missions?.drawMap(c);plus?.draw(c);
    c.restore();c.save();c.translate(165,165);
    let grad=c.createRadialGradient(0,0,2,0,0,99);grad.addColorStop(0,'#abffedac');grad.addColorStop(1,'#abffed00');
    c.fillStyle=grad;c.beginPath();c.moveTo(0,0);c.lineTo(-65,-93);c.lineTo(65,-93);c.fill();
    c.fillStyle='#fff';c.font='bold 22px Arial';c.textAlign='center';c.fillText('N',139*sin(yaw),-139*cos(yaw)+7);
    c.rotate(yaw-heading);c.beginPath();c.moveTo(0,-15);c.lineTo(11,12);c.lineTo(0,8);c.lineTo(-11,12);c.closePath();c.strokeStyle='#0e1823';c.lineWidth=4;c.stroke();c.fillStyle='#98ffe4';c.fill();c.restore()
  }

  let promptText='';
  function hud(t){
    if(t-lastHUD<.045)return;lastHUD=t;
    camera.updateMatrixWorld();
    near=null;let label='';
    if(room<0){
      map();
      const time=$('time-readout').textContent;
      if(time!==clockText){clockText=time;$('clock').textContent=time}
      if(!places.hidden)refreshRoutes();
      let district=pos.x>76?'East Bank':pos.x>35?'Riverfront':pos.x<-30?'Civic District':pos.z<-19?'Downtown':pos.z>22?'Midtown':'Central Park';
      if(overviewMode)district='City overview';
      if($('district').textContent!==district)$('district').textContent=district;
      if(street?.active())return;
      const used=[];
      for(const d of doors.slice().sort((a,b)=>dist(a)-dist(b))){
        const n=dist(d),open=clamp((4.4-n)*.43,0,1);
        d.leaves.forEach((m,i)=>m.position.x=(i?1:-1)*(.799+open*.65));
        if(n<3.35&&!overviewMode){near=d;label='Enter '+d.place}
        probe.set(d.x,overviewMode?12:5.24,d.z).project(camera);
        const x=(probe.x+1)*innerWidth/2,y=clamp((1-probe.y)*innerHeight/2,109,innerHeight-116);
        const blockedByControls=innerHeight<=510?y<143&&x<445:x<310&&y<(innerWidth<=820?220:249);
        const show=!blockedByControls&&places.hidden&&settings.hidden&&n>=3.35&&probe.z>0&&probe.z<1&&x>60&&x<innerWidth-60&&(!destination||d===destination)&&!used.some(p=>abs(x-p[0])<130&&abs(y-p[1])<53);
        d.marker.hidden=!show;
        if(show){used.push([x,y]);d.marker.style.left=x+'px';d.marker.style.top=y+'px';writeLabel(d.marker.firstElementChild,Math.round(n)+' m')}
      }
      if(destination)writeLabel($('routeText'),destination.place+' · '+Math.round(dist(destination))+' m');
      if(!near&&!destination&&!overviewMode){
        const vehicle=street.candidate();
        if(vehicle)label=vehicle.bike?'Ride motorcycle':'Enter car'
      }
      if(closestBench())label='Sit on bench';
      if(rest)label='Stand up';
      if(overviewMode)label='Follow character';
    }else{
      let best=Infinity;
      for(const p of displays[room]){
        const x=pos.x-p.x,z=pos.z-p.z,n=hypot(x,z),ahead=(x*sin(yaw)+z*cos(yaw))/max(.01,n);
        if(n>5.6||ahead<.27||x*sin(p.angle)+z*cos(p.angle)<0)continue;
        const score=n-2.3*ahead;
        if(score<best){best=score;near=p}
      }
      label=near?'Inspect '+near.name:['About me','Browse projects','About WebMorph','Browse work','Browse skills','Contact Sujay'][room];
    }
    if(promptText!==label){
      promptText=label;$('prompt').innerHTML='<kbd>'+(['Ride motorcycle','Enter car'].includes(label)?'F':'E')+'</kbd> '+label
    }
    $('prompt').hidden=!label||!!destination||busy||!places.hidden||!settings.hidden;
  }
  function init(atmosphere){
    try{for(const i of JSON.parse(localStorage.getItem('aurelia.rooms')||'[]'))if(doors[i])seen.add(i)}catch{}
    ambientShadows();addDoors();refreshRoutes();resize();
    displays=installDisplays(T,getRooms(),plan);
    for(const list of displays)for(const p of list)if(p.stand)groundShade(getRooms()[p.i].scene,p.x,.012,p.z,p.w*1.34,1.48,.9,p.angle);
    const dock=document.querySelector('.hud-dock');
    while(dock.firstElementChild)$('controls').appendChild(dock.firstElementChild);
    $('portraitView').onclick=()=>portraitMode(!portrait);
    $('clock').onclick=()=>menu(settings);$('places').onclick=$('mapButton').onclick=()=>menu(places);
    $('follow').onclick=follow;$('resetSpawn').onclick=()=>place(-1,1,17.5,0);
    $('cancelRoute').onclick=stopRoute;$('exit').onclick=()=>change(-1);
    $('inspect').onclick=()=>panel(doors[room].id);$('prompt').onclick=()=>overviewMode?follow():interact();
    document.querySelectorAll('[data-close]').forEach(b=>b.onclick=closeMenus);
    street=installStreets({T,scene,plan,camera,actor,vehicles,people:pedestrians,notify,software:renderer.software,
      allowed:()=>!busy&&!paused&&room<0&&!missions?.active()&&!missions?.opened()&&!portrait&&!plus?.flying()&&!rest,
      approach:(path,d)=>{
        follow();stopRoute();release();touchTime=0;route=path;destination=d;
        $('trip').hidden=false;lastHUD=-1
      },
      begin:()=>{
        follow();release();stopRoute();near=null;jumpTime=Infinity;
        hero.userData.lift=jumpCam=speedCam=0;
        $('mapButton').disabled=true;
        $('message').hidden=true;shadow.visible=false;lastHUD=-1
      },
      returnFoot:(x,z,a,view)=>{
        release();heading=a;look=yaw=view;pitch=tilt=.18;zoom=camDist=4.32;
        camY=ground(-1,x,z);pos.set(x,camY,z);hero.visible=shadow.visible=true;
        hero.rotation.order='XYZ';hero.rotation.set(0,a,0);lagX=lagZ=0;
        $('mapButton').disabled=false;lastHUD=-1;resize()
      }
    });
    place(-1,1,17.5,0);
    missions=installMissions({
      T,scene,plan,hero,camera,getRooms,release,closeMenus,stopRoute,place,openPortfolio:panel,notify,
      blocked:()=>busy||paused||street.active()||!!plus?.active()||!!plus?.opened(),
      aim:([x,z])=>{look=atan2(pos.x-x,pos.z-z);tilt=.20},
      walkTo:([x,z])=>{
        if(busy||paused)return;
        follow();stopRoute();release();touchTime=0;
        if(room>=0){
          // Both pickup spots have clear sight lines from the gallery door.
          if(!plan.line(room,pos.x,pos.z,x,z,.31))place(room,...spawns[room],0,true);
          route=[[x,z]]
        }else route=plan.path(pos.x,pos.z,x,z);
        if(!route.length)notify('Move away from the obstacle and try again.')
      }
    });
    plus=installPlus({T,plan,scene,hero,camera,actor,renderer,street,missions,atmosphere,notify,release,stopRoute,closeMenus,place,panel,shadow,cast,
      busy:()=>busy||paused||!!rest,sample:()=>({angle:heading,room,speed:hypot(vx,vz)}),selfie:()=>portraitMode(!portrait),
      moveTo:(x,z)=>{if(room>=0||street.active())return;follow();stopRoute();release();const p=clearWalkPoint(x,z,2);route=plan.path(pos.x,pos.z,...p);if(!route.length)notify("Walk toward the marker on the radar.")}
    });
    bindControls()
  }
  function bindControls(){
    function winDialogOpen(){try{return parent.document.querySelector("dialog[open]")}catch{return false}}
    const keyName=e=>e.code==='Space'?' ':e.key.toLowerCase();
    function key(e){
      if(parkedForRace||paused||busy||winDialogOpen()||e.altKey||e.ctrlKey||e.metaKey)return;
      const k=keyName(e);
      if(rest&&['m','j','f','p','v','escape'].includes(k)){rest.out=true;return}
      if(!missions.opened()&&plus.key(k,e))return;
      if(street.active()){
        if(!['f','e','escape','w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' ','shift','c','q','r'].includes(k))return;
        e.preventDefault();if(e.repeat)return;
        if(k==='f'||k==='e'||k==='escape')street.exit();
        else if(k==='c')street.resetView();
        else keys.add(k);
        return
      }
      if(missions.keypress(e,k))return;
      if(plus.active()&&['m','e','f','v'].includes(k))return;
      if(k==='f'&&room<0&&!e.repeat){e.preventDefault();street.request();return}
      if(k===' '){
        if(e.target?.tagName==='BUTTON'&&e.target.matches(':focus-visible')&&!keys.size&&stickID===null&&!route.length)return;
        e.preventDefault();if(!e.repeat)jump();return
      }
      if(e.target?.type==='range'&&k.startsWith('arrow'))return;
      if(!['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','q','r','shift','e','m','escape','c','v'].includes(k))return;
      e.preventDefault();if(e.repeat)return;keys.add(k);
      if(k==='escape'){
        if(!places.hidden||!settings.hidden)closeMenus();
        else if(portrait)portraitMode(false);else if(overviewMode)follow();else if(route.length)stopRoute();else if(missions.active())missions.leave();else if(room>=0)change(-1)
      }else if(k==='m')menu(places);
      else if(k==='e')overviewMode?follow():interact();
      else if(k==='v')portraitMode(!portrait);
      else if(k==='c'){follow();look=heading;tilt=.212}
      else if(k!=='shift')closeMenus()
    }
    const wins=[window];try{if(parent!==window&&parent.document)wins.push(parent)}catch{}
    for(const win of wins){
      win.addEventListener('keydown',key);win.addEventListener('keyup',e=>keys.delete(keyName(e)));
      win.addEventListener('blur',release)
    }
    window.addEventListener('message',e=>{if(e.source!==parent)return;
      if(e.data?.type==='arcade'){parkedForRace=!!e.data.open;release()}
      if(e.data?.type==='dialog'){paused=!!e.data.open;release()}});
    document.addEventListener('visibilitychange',release);
    const points=new Map();
    domEl.oncontextmenu=e=>e.preventDefault();
    domEl.onpointerdown=e=>{
      if(missions.riding()||plus.flying())return;
      closeMenus();domEl.setPointerCapture(e.pointerId);points.set(e.pointerId,{x:e.clientX,y:e.clientY,len:0})
    };
    domEl.onpointermove=e=>{
      const p=points.get(e.pointerId);if(!p)return;
      const dx=e.clientX-p.x,dy=e.clientY-p.y;p.len+=hypot(dx,dy);touchTime=performance.now()/1000;
      if(street.active()){street.orbitBy(-dx*.006,dy*.003)}
      else if(points.size===2){
        const other=[...points.values()].find(o=>o!==p),f=max(8,hypot(other.x-p.x,other.y-p.y))/max(8,hypot(other.x-e.clientX,other.y-e.clientY));
        if(overviewMode)camState.desiredRadius=clamp(camState.desiredRadius*f,18,340);else zoom=clamp(zoom*f,2.6,6.3)
      }else if(overviewMode){camState.desiredTheta-=dx*.006;camState.desiredPhi=clamp(camState.desiredPhi-dy*.006,.18,1.48)}
      else{look-=dx*.006;tilt=clamp(tilt+dy*.004,-.08,.69)}
      p.x=e.clientX;p.y=e.clientY
    };
    domEl.onpointercancel=e=>points.delete(e.pointerId);
    domEl.onpointerup=e=>{
      const p=points.get(e.pointerId);points.delete(e.pointerId);
      if(rest||plus.flying()||street.active()||!p||p.len>6||room<0&&overviewMode||points.size||destination||busy)return;
      cursor.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);
      ray.setFromCamera(cursor,camera);
      if(room>=0){
        const picked=ray.intersectObjects(displays[room].map(p=>p.surface),false)[0];
        if(picked)panel(picked.object.userData.route)
      }else if(room<0&&ray.ray.direction.y<-.06){
        const pt=ray.ray.at((.35-ray.ray.origin.y)/ray.ray.direction.y,new T.Vector3());
        if(hypot(pos.x-pt.x,pos.z-pt.z)<75){stopRoute();route=plan.path(pos.x,pos.z,pt.x,pt.z)}
      }
    };
    domEl.addEventListener('wheel',e=>{
      e.preventDefault();if(overviewMode)camState.desiredRadius=clamp(camState.desiredRadius+e.deltaY*.13,18,340);else zoom=clamp(zoom+e.deltaY*.004,2.6,6.3)
    },{passive:false});
    const stick=$('stick');
    function joystick(e){
      if(e.pointerId!==stickID)return;
      const b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2,s=max(33,hypot(x,y));joyX=x/s;joyY=y/s;
      $('nub').style.transform='translate('+joyX*32+'px,'+joyY*32+'px)'
    }
    stick.onpointerdown=e=>{
      if(stickID!==null||e.button!==0)return;
      e.preventDefault();closeMenus();
      stickID=e.pointerId;stick.setPointerCapture(stickID);joystick(e)
    };
    stick.onpointermove=joystick;
    stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{if(e.pointerId===stickID){joyX=joyY=0;stickID=null;$('nub').style.transform=''}};
    onGamePress($('jump'),()=>plus.flying()?plus.jump():jump());
    onGamePress($('sprint'),()=>$('sprint').setAttribute('aria-pressed',String(sprint=!sprint)))
  }
  function vehicleStep(v,mult,dt,cycle){
    if(v.claimed){v.mesh.visible=false;return 0}
    const oldSpeed=v.speed,alongX=v.axis==='x',p=v.mesh.position;
    const ahead=(alongX?pos.x-p.x:pos.z-p.z)*v.dir,side=abs(alongX?pos.z-p.z:pos.x-p.x);
    let speed=v.baseSpeed*mult;
    if(side<2.6&&ahead>.05)speed=min(speed,max(0,(ahead-4.8)*1.85));
    const headroom=min(street.slowTraffic(v),signalDistance(v,cycle,vehicles));
    speed=min(speed,headroom*2.7);
    v.speed=min(headroom/max(dt,.00001),mix(v.speed,speed,speed<v.speed?16:3,dt));
    v.mesh.visible=(side>1.44||abs(ahead)>3.3)&&!((missions.driving()||plus?.race())&&abs(p.z-82)<9);
    v.mesh.userData.drive?.(v.speed,oldSpeed,dt);
    return v.speed*dt*v.dir
  }
  function startFilm(){
    if(plus.opened()||missions.opened()||paused)return null;
    if(room>=0||busy||street.active()||missions.active()||plus.active()||rest||jumpTime<1.18){
      notify('Return to free roam on foot to watch the cinematic.',3400);return null
    }
    closeMenus();release();
    const point=hero.position.clone(),rotation=hero.rotation.clone(),savedFill=fill.position.clone();
    const bonus=hero.getObjectByName('mission-stars');
    const lights=bonus?.visible;
    if(bonus)bonus.visible=false;
    const restore=()=>{
      hero.position.copy(point);hero.rotation.copy(rotation);hero.visible=shadow.visible=true;cast.visible=false;
      shadow.position.set(point.x,point.y+.018,point.z+.07);fill.position.copy(savedFill);
      actor.animate(0,.35,0,0);
      if(bonus)bonus.visible=lights;
      release();resize()
    };
    return {actor,cast,shadow,fill,shade:projectShadow,restore}
  }
  return {startFilm,init,resize,vehicleStep,overview,isOverview:()=>overviewMode,point:()=>pos,afterRender:()=>plus?.postRender(),suspended:()=>parkedForRace||paused||missions?.opened()||plus?.opened(),showPerson(p){
    if(hypot(pos.x-p.x,pos.z-p.z)<1.25)return false;
    if(overviewMode)return true;
    // Keep the line from the chase camera to Sujay clear of passers-by.
    const dx=camera.position.x-pos.x,dz=camera.position.z-pos.z,px=p.x-pos.x,pz=p.z-pos.z;
    const u=clamp((px*dx+pz*dz)/max(.01,dx*dx+dz*dz),0,1);
    return hypot(px-u*dx,pz-u*dz)>.68+u*.27 && hypot(px-dx,pz-dz)>1.9
  },update(dt,time){
    street.enable(!missions.active()&&room<0);
    street.refresh(time);
    plus.tick(dt,time);
    drive.mode(street.driving()?(street.selected().bike?'bike':'car'):missions.driving()?'course':'');
    if(plus.flying()){
      plus.fly(dt,time,...updateInput(true));yaw=atan2(camera.position.x-pos.x,camera.position.z-pos.z);heading=hero.rotation.y;hud(time);
      if(renderer.software)renderer.adjustDetail(true,time);
      return
    }
    if(street.active()){
      const [steer,gas,stunt]=drive.read(keys);
      if(keys.has('q')||keys.has('r'))street.orbitBy(dt*(keys.has('q')?1.94:-1.94),0);
      const hold=plus.hold();street.update(dt,time,hold?0:steer,hold?0:gas,keys.has(' ')||hold,!hold&&stunt);
      const ride=street.selected();
      if(ride){
        heading=ride.angle;yaw=street.yaw();
        fill.position.set(pos.x+sin(yaw)*1.2,ride.y+2.47,pos.z+cos(yaw)*1.2);
        cast.visible=false;
        if(ride.bike)projectShadow(ride.y,time);
        hud(time)
      }
      if(renderer.software)renderer.adjustDetail(!!ride&&(abs(ride.speed)>.02||ride.mount<1||ride.door>.001),time);
      return
    }
    if(missions.riding()){
      cast.visible=hero.visible=shadow.visible=false;
      const [steer,power]=missions.driving()?drive.read(keys):updateInput(true);
      missions.pilot(dt,time,steer,power);
      if(renderer.software)renderer.adjustDetail(true,time);
      return
    }
    step(Math.max(.0001,dt),time);
    missions.tick(dt,time,yaw,hypot(vx,vz)>.02,busy||portrait||overviewMode||!places.hidden||!settings.hidden);
    hud(time);
    if(renderer.software)renderer.adjustDetail(hypot(vx,vz)>.08||abs(delta(yaw,look))>.018,time)
  }}
}
