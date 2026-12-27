// Branches are true 3D forks. Crossed, irregular sprays make a permeable
// silhouette rather than an opaque sphere. All trees share one cutout texture.
function landscape(T,scene,software){
 let state=7193;
 const rng=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 const c=document.createElement('canvas');c.width=c.height=256;
 const g=c.getContext('2d');
 for(let j=0;j<980;j++){
   const a=rng()*6.283,r=Math.sqrt(rng())*114;
   const x=128+Math.sin(a)*r,y=128+Math.cos(a)*r;
   const light=Math.floor(118+85*rng()+(119-y)*.33);
   g.fillStyle='rgb('+light+','+Math.min(255,light+25)+','+(light-25)+')';
   g.beginPath();g.ellipse(x,y,3+rng()*5,2+rng()*2,a+rng(),0,Math.PI*2);g.fill()
 }
 const leaves=new T.MeshStandardMaterial({map:new T.CanvasTexture(c),alphaTest:.42,vertexColors:true,roughness:.88,side:T.DoubleSide});
 const bark=new T.MeshStandardMaterial({vertexColors:true,roughness:.9});
 const sprays=[];
 function tree(x,y,z,s,color){
   const stem=new T.Group(),crown=new T.Group();
   stem.position.set(x,y,z);stem.scale.setScalar(s);scene.add(stem);
   crown.position.set(0,1.85,0);stem.add(crown);
   const branches=[],foliage=[],tint=new T.Color(color);
   const up=new T.Vector3(0,1,0);
   function limb(p,q,r0,r1){
     const to=q.clone().sub(p),b=new T.CylinderGeometry(r1,r0,to.length(),7);
     b.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(up,to.normalize())));
     const center=p.clone().lerp(q,.5);b.translate(center.x,center.y,center.z);
     branches.push([b,new T.Color(0x604331).multiplyScalar(.85+rng()*.32)])
   }
   const v=(...xyz)=>new T.Vector3(...xyz);
   limb(v(),v(.07,2.52,-.1),.267,.118);
   for(let i=0;i<12;i++){
     const a=i*2.4+x,h=2.41+i*.217,R=(1.08-.31*i/12)*(.9+rng()*.56);
     const p=v(.044,1.28+i*.095,-.055),q=v(R*Math.cos(a),h,R*Math.sin(a));
     const fork=p.clone().lerp(q,.65);fork.y-=.17;
     limb(p,fork,.104,.061);limb(fork,q,.065,.022);
     const tip=q.clone().add(v(.49*Math.sin(a),.035,-.53*Math.cos(a)));
     limb(fork,tip,.04,.012);
     for(let k=0;k<(software?3:5);k++){
       const panel=new T.PlaneGeometry(2.28+rng()*.64,1.95+rng()*.7);
       panel.rotateX(.87-k*.54);panel.rotateY(a+k*2.29);panel.translate(q.x+.27*Math.sin(k),q.y-1.74,q.z+.33*Math.cos(k));
       const cl=tint.clone().lerp(new T.Color(0x879f46),rng()*.62).multiplyScalar(.82+i*.054);
       foliage.push([panel,cl])
     }
   }
   function merge(p,list,material){
     const pos=[],uvs=[],normal=[],tints=[],index=[];
     for(const [geo,col] of list){
       const base=pos.length/3,a=geo.attributes;
       pos.push(...a.position.array);uvs.push(...a.uv.array);normal.push(...a.normal.array);
       for(let j=0;j<a.position.count;j++)tints.push(col.r,col.g,col.b);
       for(const i of geo.index.array)index.push(base+i);
       geo.dispose()
     }
     const geo=new T.BufferGeometry();
     for(const [n,a,k] of [['position',pos,3],['normal',normal,3],['uv',uvs,2],['color',tints,3]])geo.setAttribute(n,new T.Float32BufferAttribute(a,k));
     geo.setIndex(index);
     const m=new T.Mesh(geo,material);m.castShadow=true;m.receiveShadow=true;p.add(m)
   }
   merge(stem,branches,bark);merge(crown,foliage,leaves);sprays.push([crown,rng()*6.283])
 }
 function tick(t){
   for(const [c,phase] of sprays){
     c.rotation.x=.012*Math.sin(1.44*t+phase);c.rotation.z=.023*Math.sin(1.07*t+phase)
   }
 }
 return {tree,tick}
}
