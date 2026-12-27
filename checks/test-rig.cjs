const fs=require('node:fs'),assert=require('node:assert/strict');
const T=global.THREE=require(process.cwd()+'/three.min.js');
global.self=global;global.window=global;global.document={getElementById:()=>null};
T.TextureLoader.prototype.load=function(url,cb){const t=new T.Texture();if(cb)queueMicrotask(()=>cb(t));return t};
require(process.cwd()+'/GLTF128.js');
const makeSujay=new Function(fs.readFileSync('character.js','utf8')+';return makeSujay')();
let model;
T.GLTFLoader.prototype.load=function(url,cb,progress,onError){
  const bytes=fs.readFileSync(url);
  this.parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'',g=>{model=g;cb(g);test()},e=>{onError(e);process.exitCode=1})
};
const jumpPose=new Function(fs.readFileSync('character.js','utf8')+';return jumpPose')();
const actor=makeSujay(T);
function test(){
  assert.equal(actor.root.userData.model,'ready');
  assert.equal(model.animations.length,4);
  assert.deepEqual(model.animations.map(a=>a.name),['idle','walk','run','sprint']);
  const meshes=[];
  model.scene.traverse(o=>{if(o.isMesh){meshes.push(o);assert(o.isSkinnedMesh);assert(o.material.map);assert.equal(o.skeleton.bones.length,28);assert(o.bindMatrix.equals(new T.Matrix4()))}});
  const skin=new Function(fs.readFileSync('cpu.js','utf8').split(' function skinnedPositions')[1].split(' const cachedMatrix=')[0].replace(/^\(o,g\)\{/,'return function(o,g){'))();
  const boot=meshes.find(o=>o.name==='Leather'),body=meshes.find(o=>o.name==='Portrait'),hair=meshes.find(o=>o.name==='Hair');
  const world=m=>skin(m,m.geometry),v=new T.Vector3();
  const limits=(m,axis=1)=>{
    const p=world(m);
    let min=Infinity,max=-Infinity;
    for(let i=axis;i<p.length;i+=3){min=Math.min(min,p[i]);max=Math.max(max,p[i])}
    assert(Number.isFinite(min+max));return [min,max]
  };
  for(let count=0;count<6;count++){
    const speed=[0,1.56,3.38,5.25,5.85,0][count];
    const clearance=[],top=[],reach=[],h=[];
    for(let j=0;j<120;j++){
      actor.animate(speed,1/60,0,0);actor.root.updateMatrixWorld(true);
      if(j%12===0){
        for(const m of meshes){
          const pts=world(m);
          assert(pts.every(Number.isFinite));
          for(let k=0;k<pts.length/3;k+=151){
            m.boneTransform(k,v).applyMatrix4(m.matrixWorld);
            assert(v.distanceTo(new T.Vector3().fromArray(pts,k*3))<.00001);
          }
        }
      }
      clearance.push(limits(boot)[0]);top.push(limits(hair)[1]);
      const ankle=boot.skeleton.bones.find(b=>b.name==='footL');
      if(ankle)reach.push(ankle.matrixWorld.elements[14]);
      h.push(limits(body,2)[0]);
    }
    function range(a){return [Math.min(...a),Math.max(...a)].map(k=>+k.toFixed(3))}
    console.log(speed,'sole',range(clearance),'height',range(top),'ankle Z',range(reach),'nose Z',range(h));
    assert(Math.min(...clearance)>-.065 && Math.max(...clearance)<.24);
    assert(Math.max(...top)<2 && Math.min(...top)>1.42);
    if(speed)assert(Math.max(...reach)-Math.min(...reach)>.38);
  }
  for(const speed of [0,1.56,5.25]){
    for(let j=0;j<100;j++){
      const pose=jumpPose(j/60);
      actor.root.position.y=pose.height;
      actor.animate(speed,1/60,j/60,Math.sin(j/8),pose);
      actor.root.updateMatrixWorld(true);
      const bottom=limits(boot)[0],top=limits(hair)[1];
      assert(bottom>-.085&&top<3.06&&top>1.25,[speed,j,bottom,top].join('/'));
      if(j===32)assert(bottom>.8&&top>2.27);
      if(j===99)assert.equal(pose.height,0)
    }
  }
  for(const bike of [false,true])for(const side of [-1,1])for(let j=0;j<=60;j++){
    const seat=Math.sin(Math.PI*j/60);
    actor.root.position.set(0,(bike?-.029:-.53)*seat,0);
    actor.animate(0,1/60,j/60,0,{seat,bike,arc:Math.sin(Math.PI*seat),side,power:0,steer:0,rest:0,doorReach:0});
    actor.root.updateMatrixWorld(true);
    const top=limits(hair)[1];
    assert(Number.isFinite(top));
    if(j!==30)continue;
    const wrist=model.scene.getObjectByName('wristL').getWorldPosition(new T.Vector3());
    console.log(bike?'Motorcycle':'Coupe',side,'head',top.toFixed(3),'wrist',wrist.toArray().map(a=>a.toFixed(3)));
    if(!bike)assert(top<1.27,'car roof clearance');
    const grip=bike?new T.Vector3(-.318,1.056,-.55):new T.Vector3(-.146,.763,-.502);
    assert(wrist.distanceTo(grip)<.065,'hand within reach of vehicle controls')
  }
  for(const mode of ['sit','swim','glide','wave'])for(let k=0;k<=30;k++){
    actor.root.position.set(0,0,0)
    actor.animate(0,1/60,k/30,0,{[mode]:Math.sin(k*Math.PI/30)})
    actor.root.updateMatrixWorld(true)
    for(const m of meshes)assert(m.skeleton.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)),mode)
    if(k===15)assert(limits(hair)[1]<2)
  }
  // Sample the real ankle under load. A free foot is expected to travel during swing.
  const ankle=model.scene.getObjectByName('footL');
  const sampleAnkle=()=>ankle.getWorldPosition(new T.Vector3());
  for(const speed of [1.56,3.38,5.25]){
    const meanSlip=[];
    for(const footing of [false,true]){
      let previous=sampleAnkle(),slip=0,contacts=0;
      for(let frame=0;frame<600;frame++){
        actor.root.position.z-=speed/120;
        actor.animate(speed,1/120,frame/120,0,{footing});
        const next=sampleAnkle();
        if(frame>80&&Math.max(next.y,previous.y)<.095){
          slip+=Math.abs(next.z-previous.z);contacts++
        }
        previous=next
      }
      assert(contacts>30);
      meanSlip.push(120*slip/contacts)
    }
    console.log('Ankle slip',speed,meanSlip.map(m=>m.toFixed(3)));
    assert(meanSlip[1]<meanSlip[0],'foot planting should reduce sliding at '+speed)
  }
  console.log('Seated, swimming, canopy and wave poses passed')
  console.log('720 locomotion, 300 jump and 244 riding poses, all 4 clips, CPU skinning matches Three.js on sampled vertices')
}
