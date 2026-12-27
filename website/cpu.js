// Software 3D rasterizer for devices without a WebGL context. Shares Three's scene and camera.
function softwareRenderer(){
 const tmpPos=new THREE.Vector3(),domElement=document.createElement('canvas'),ctx=domElement.getContext('2d'),maps=new WeakMap(),vp=new THREE.Matrix4(),mv=new THREE.Matrix4(),fr=new THREE.Frustum();
 let W,H,frame,depth,pts=new Float32Array(100000),last=0;
 // Keep overlays at full resolution while reducing the raster workload during movement.
 let moving=false,lastMotion=-1,previous=0,mean=.035,low=false,change=0;
 const pixels=()=>moving?(low?142000:248000):790000;
 function adjustDetail(active,time){
   if(active)lastMotion=time;
   const next=time-lastMotion<.45;
   if(previous&&time>previous&&time-previous<.6)mean+=.14*(time-previous-mean);
   previous=time;
   let resize=next!==moving;
   moving=next;
   if(moving&&time>change&&((!low&&mean>.061)||(low&&mean<.031))){
     low=!low;change=time+3;resize=true
   }
   if(resize&&innerWidth*innerHeight>142000)setSize(innerWidth,innerHeight)
 }
 function setSize(w,h){let r=Math.min(1,Math.sqrt(pixels()/Math.max(1,w*h)));W=domElement.width=Math.max(1,Math.floor(w*r));H=domElement.height=Math.max(1,Math.floor(h*r));domElement.style.cssText='width:100%;height:100%;touch-action:none';frame=ctx.createImageData(W,H);depth=new Float32Array(W*H)}
 function texture(t){
  let im=t?.image;if(!im||!im.width)return null;
  if(t.userData?.animatedShadow)return im.getContext('2d').getImageData(0,0,im.width,im.height).data;
  if(!maps.has(im)){const dim=t.flipY===false?1024:t.userData?.asphalt?256:512;let c=document.createElement('canvas');c.width=c.height=dim;let g=c.getContext('2d');g.drawImage(im,0,0,dim,dim);maps.set(im,g.getImageData(0,0,dim,dim).data)}
  return maps.get(im)
 }
 // Meshes in Sujay.glb have an identity bind matrix. Joint matrices include
 // the world transform, so skin directly to world space for CPU projection.
 function skinnedPositions(o,g){
  const a=g.attributes,p=a.position.array,ids=a.skinIndex.array,weights=a.skinWeight.array;
  const out=o.userData.deformed??=new Float32Array(p.length);
  o.skeleton.update();
  const b=o.skeleton.boneMatrices;
  for(let i=0,k=0;i<p.length;i+=3,k+=4){
   let x=p[i],y=p[i+1],z=p[i+2],X=0,Y=0,Z=0;
   for(let j=k;j<k+4;j++){
    const w=weights[j];if(w===0)break;
    const h=16*ids[j];
    X+=w*(x*b[h]+y*b[h+4]+z*b[h+8]+b[h+12]);
    Y+=w*(x*b[h+1]+y*b[h+5]+z*b[h+9]+b[h+13]);
    Z+=w*(x*b[h+2]+y*b[h+6]+z*b[h+10]+b[h+14])
   }
   out[i]=X;out[i+1]=Y;out[i+2]=Z
  }
  return out
 }

 const cachedMatrix=new THREE.Matrix4(),instanceMatrix=new THREE.Matrix4(),instance=new THREE.Mesh();
 let storedFrame,storedDepth,cachedAt=-1e4,lastScene;
 function render(scene,camera){
  const near=.105;
  scene.updateMatrixWorld();camera.updateMatrixWorld();vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);fr.setFromProjectionMatrix(vp);
  let buf=frame.data,fog=scene.fog?.color||new THREE.Color(0x7799bb),R=fog.r*255,G=fog.g*255,B=fog.b*255,inside=document.body.classList.contains('in-interior'),night=inside?1:Math.max(.26,Math.min(1,fog.g*1.8));
  const now=performance.now(),rain=document.body.classList.contains('rain');
  const cached=!moving&&!rain&&scene===lastScene&&now-cachedAt<220&&cachedMatrix.equals(vp)&&storedDepth?.length===depth.length&&storedFrame?.length===buf.length;
  if(cached){buf.set(storedFrame);depth.set(storedDepth)}else{
  depth.fill(0);
  const atmosphere=scene.userData.sky,top=atmosphere?.topColor.value||fog,base=atmosphere?.horizonColor.value||fog;
  const horizon=camera.matrixWorld.elements,dy=horizon[5]/camera.projectionMatrix.elements[5];
  const sun=atmosphere?.lightDir?.value,center=sun&&sun.clone().multiplyScalar(550).add(camera.position).project(camera);
  const sunny=sun&&sun.y>-.05&&center.z<1&&center.z>0;
  const cx=sunny?(1+center.x)*W*.5:0,cy=sunny?(1-center.y)*H*.5:0;
  for(let y=0,k=0;y<H;y++){
    const l=Math.sqrt(Math.max(0,Math.min(1,(1-2*y/H)*dy-horizon[9])));
    const r=255*(base.r+(top.r-base.r)*l),g=255*(base.g+(top.g-base.g)*l),b=255*(base.b+(top.b-base.b)*l);
    for(let x=0;x<W;x++,k+=4){
      const light=sunny?62/(1+((x-cx)**2+(y-cy)**2)*84/(H*H)):0;
      buf[k]=r+light;buf[k+1]=g+.85*light;buf[k+2]=b+.61*light;buf[k+3]=255
    }
  }
  }
  const renderObject=o=>{
   if(!o.isMesh||(!o.userData.actor&&!fr.intersectsObject(o)))return;
   if(o.isSkinnedMesh && o.name==='Curls' && o.getWorldPosition(tmpPos).distanceToSquared(camera.position)>6.2)return;
   const isShadow=!!o.userData.shadow;const g=o.geometry,m=Array.isArray(o.material)?o.material[0]:o.material;
   if(!m?.color||(!isShadow&&m.opacity<.38)||!g.attributes.position)return;
   const mat=o.isSkinnedMesh?vp.elements:mv.multiplyMatrices(vp,o.matrixWorld).elements,p=o.isSkinnedMesh?skinnedPositions(o,g):g.attributes.position.array,uv=g.attributes.uv?.array,idx=g.index?.array,n=idx?idx.length:p.length/3;
   if(!inside&&!o.userData.actor&&g.boundingSphere.radius*H<mat[15]*(moving?(low?7.2:5.3):2.5))return;
   if(pts.length<p.length*2+60)pts=new Float32Array(p.length*2+60);
   const t=m.map,tex=uv&&texture(t),em=texture(m.emissiveMap),a=pts,dim=t?.userData?.animatedShadow||t?.userData?.asphalt?256:t?.flipY===false?1024:512,mask=dim-1;
   const color=g.attributes.color?.array;
   let tint;
   if(o.isSkinnedMesh && color)tint=o.userData.tint??=color.map(x=>Math.pow(x,.454545));
   for(let i=0,j=0,h=0;i<p.length;i+=3,j+=5,h+=2){
    let x=p[i],y=p[i+1],z=p[i+2],w=mat[3]*x+mat[7]*y+mat[11]*z+mat[15],q=w>=near?1/w:1;
    a[j]=(1+(mat[0]*x+mat[4]*y+mat[8]*z+mat[12])*q)*W*.5;
    a[j+1]=(1-(mat[1]*x+mat[5]*y+mat[9]*z+mat[13])*q)*H*.5;a[j+2]=w>=near?q:w-10;
    if(tex){a[j+3]=(uv[h]*t.repeat.x+t.offset.x)*dim*q;a[j+4]=(t.flipY===false?uv[h+1]:1-uv[h+1]*t.repeat.y-t.offset.y)*dim*q}
   }
   let norms=g.attributes.normal?.array,e=o.matrixWorld.elements;
   for(let i=0;i<n;i+=3){
    let u=(idx?idx[i]:i)*5,v=(idx?idx[i+1]:i+1)*5,w=(idx?idx[i+2]:i+2)*5;
    const normalIndex=u/5*3;
    if(a[u+2]<0&&a[v+2]<0&&a[w+2]<0)continue;
    // Clip against the camera near plane before the perspective divide.
    let more=-1;
    if(a[u+2]<0||a[v+2]<0||a[w+2]<0){
      const trim=(i,j,k)=>{
        let depth0=a[i+2]+10,depth1=1/a[j+2],t=(near-depth0)/(depth1-depth0);
        for(let h=0;h<5;h++){
          if(h===2){a[k+h]=1/near;continue}
          const off=h===0?W*.5:h===1?H*.5:0;
          a[k+h]=off+((a[i+h]-off)*(1-t)+(a[j+h]-off)*depth1*t)/near
        }
        return k
      };
      let tmp=p.length*2;
      if(a[u+2]>=0){if(a[v+2]<0)[u,v,w]=[v,w,u];else [u,v,w]=[w,u,v]}
      if(a[v+2]<0){u=trim(u,w,tmp);v=trim(v,w,tmp+5)}
      else if(a[w+2]<0){u=trim(u,v,tmp);w=trim(w,v,tmp+5)}
      else{more=trim(u,w,tmp+5);u=trim(u,v,tmp)}
    }
    for(let tri=0;tri<(more<0?1:2);tri++){
    if(tri){v=w;w=more}

    let x=a[u],y=a[u+1],dx=a[v]-x,dy=a[v+1]-y,bx=a[w]-x,by=a[w+1]-y,det=dx*by-dy*bx;
    if(Math.abs(det)<.15||(m.side===0&&det>0))continue;
    let x0=Math.max(0,Math.ceil(Math.min(x,a[v],a[w]))),x1=Math.min(W-1,Math.max(x,a[v],a[w])),y0=Math.max(0,Math.ceil(Math.min(y,a[v+1],a[w+1]))),y1=Math.min(H-1,Math.max(y,a[v+1],a[w+1]));
    if(x0>x1||y0>y1)continue;
    let j=normalIndex,nx=norms?.[j]||0,ny=norms?.[j+1]||0,nz=norms?.[j+2]||0;
    let light=night*(.71+.31*(nx*e[1]+ny*e[5]+nz*e[9])+.23*(nx*e[0]+ny*e[4]+nz*e[8])-.13*(nx*e[2]+ny*e[6]+nz*e[10]));
    if(o.userData.actor)light=Math.max(.72,light*1.24);
    if(m.isMeshBasicMaterial)light=1;
    if(o.isSkinnedMesh)light=.82+.13*night+.062*ny-.04*nx+.046*nz;
    light=Math.max(.18,Math.min(1.25,light));let fade=Math.min(.9,(inside?.006:.00345)*3/(a[u+2]+a[v+2]+a[w+2])),r=m.color.r*light*(1-fade),gg=m.color.g*light*(1-fade),b=m.color.b*light*(1-fade);
    if(color&&m.vertexColors&&!o.isSkinnedMesh){r*=color[j];gg*=color[j+1];b*=color[j+2]}
    if(o.isSkinnedMesh){
     if(tint){
      const j1=(idx?idx[i+1]:i+1)*3,j2=(idx?idx[i+2]:i+2)*3;
      r*=(tint[j]+tint[j1]+tint[j2])/3;
      gg*=(tint[j+1]+tint[j1+1]+tint[j2+1])/3;
      b*=(tint[j+2]+tint[j1+2]+tint[j2+2])/3
     }
     else if(m.color.r<1){r*=1.48;gg*=1.48;b*=1.48}
    }
    let intensity=em?0:Math.min(120,(m.emissiveIntensity||0)*90);let ar=R*fade+(m.emissive?.r||0)*intensity,ag=G*fade+(m.emissive?.g||0)*intensity,ab=B*fade+(m.emissive?.b||0)*intensity;
    // A moving sky highlight for the lacquer and tinted glass on software devices.
    if(m.userData?.enamel||m.userData?.automotiveGlass){
      const X=nx*e[0]+ny*e[4]+nz*e[8],Y=nx*e[1]+ny*e[5]+nz*e[9],Z=nx*e[2]+ny*e[6]+nz*e[10];
      const view=camera.matrixWorld.elements,len=Math.sqrt(X*X+Y*Y+Z*Z)||1;
      const facing=Math.min(1,Math.abs((view[8]*X+view[9]*Y+view[10]*Z)/len));
      const ref=2*facing*Y/len-view[9];
      const spec=(.17+.83*(1-facing)**3)*night*(m.userData.automotiveGlass?1.5:1);
      const bright=spec*(.19+.39*Math.max(0,ref)+.46/(1+60*(ref-.27)**2));
      ar+=bright*R;ag+=bright*G;ab+=bright*B
    }
    const dS=by/det,dH=-dy/det;
    for(let Y=y0;Y<=y1;Y++){
     let s=((x0-x)*by-(Y-y)*bx)/det,h=((Y-y)*dx-(x0-x)*dy)/det;
     let lo=0,hi=x1-x0;
     if(dS>0)lo=Math.max(lo,(-.000001-s)/dS);else if(dS<0)hi=Math.min(hi,(-.000001-s)/dS);
     if(dH>0)lo=Math.max(lo,(-.000001-h)/dH);else if(dH<0)hi=Math.min(hi,(-.000001-h)/dH);
     if(dS+dH<0)lo=Math.max(lo,(1.000001-s-h)/(dS+dH));else if(dS+dH>0)hi=Math.min(hi,(1.000001-s-h)/(dS+dH));
     lo=Math.ceil(lo);s+=dS*lo;h+=dH*lo;
     for(let X=lo,k=Y*W+x0+lo;X<=hi;X++,k++,s+=dS,h+=dH){
      let f=1-s-h;if(s<-.00001||h<-.00001||f<-.00001)continue;
      let z=f*a[u+2]+s*a[v+2]+h*a[w+2];if(z<=depth[k])continue;
      let off=k*4;
      if(tex){let l=(((f*a[u+3]+s*a[v+3]+h*a[w+3])/z&mask)+dim*((f*a[u+4]+s*a[v+4]+h*a[w+4])/z&mask))*4;if(isShadow){const amount=1-tex[l+3]/255*m.opacity;buf[off]*=amount;buf[off+1]*=amount;buf[off+2]*=amount;continue}
      if(tex[l+3] < m.alphaTest*255)continue;
      depth[k]=z;
      let glow=em?em[l]*m.emissiveIntensity*(1-fade)*.81:0;buf[off]=tex[l]*r+ar+glow;buf[off+1]=tex[l+1]*gg+ag+glow*.8;buf[off+2]=tex[l+2]*b+ab+glow*.5}
      else{depth[k]=z;buf[off]=255*r+ar;buf[off+1]=255*gg+ag;buf[off+2]=255*b+ab}
     }
    }
   }
   }
  };
  const actor=[];
  scene.traverseVisible(o=>{
   if(!o.isMesh)return;
   if(o.userData.actor)actor.push(o);
   else if(!cached&&o.isInstancedMesh){
     instance.geometry=o.geometry;instance.material=o.material;
     for(let i=0;i<o.count;i++){
       o.getMatrixAt(i,instanceMatrix);
       instance.matrixWorld.multiplyMatrices(o.matrixWorld,instanceMatrix);
       const m=instance.matrixWorld.elements;
       const d2=(camera.position.x-m[12])**2+(camera.position.z-m[14])**2;
       if(d2<(o.count>400?35*35:135*135))renderObject(instance)
     }
   }else if(!cached)renderObject(o)
  });
  if(!cached&&!moving&&!rain){
    if(storedDepth?.length!==depth.length){storedDepth=new Float32Array(depth.length);storedFrame=new Uint8ClampedArray(buf.length)}
    storedDepth.set(depth);storedFrame.set(buf);lastScene=scene;cachedMatrix.copy(vp);cachedAt=now
  }
  for(const o of actor)renderObject(o);
  ctx.putImageData(frame,0,0);
  if(!inside&&document.body.classList.contains('rain')){
    ctx.fillStyle='#13233a2a';ctx.fillRect(0,0,W,H);ctx.strokeStyle='#dfedff88';ctx.lineWidth=1;ctx.beginPath();
    const time=performance.now()*.001;
    for(let j=0;j<380;j++){
      const x=((j*363.21-time*120)%W+W)%W,y=(j*163.38+time*(770+j%5*136))%H;
      ctx.moveTo(x,y);ctx.lineTo(x-1.7,y+6+j%10)
    }
    ctx.stroke()
  }
 }
 return {domElement,shadowMap:{},setPixelRatio(){},render,setSize,adjustDetail,software:true}
}
