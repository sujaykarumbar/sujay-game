'use strict';
// Isolate the detail seed from architecture, pedestrian and traffic placement.
function citySurfaces(T,hardware){
 const seeds=initial=>()=>((initial=(Math.imul(1664525,initial)+1013904223)>>>0)/4294967296);
 function draw(w,h=w){
   const cv=document.createElement('canvas');cv.width=w;cv.height=h;
   return cv.getContext('2d',{willReadFrequently:true})
 }
 function tile(g,repeat=1){
   const t=new T.CanvasTexture(g.canvas);
   t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeat,repeat);t.encoding=T.sRGBEncoding;
   t.anisotropy=hardware?4:1;return t
 }
 function grain(g,amount,noise){
   const {width:w,height:h}=g.canvas,img=g.getImageData(0,0,w,h),p=img.data;
   for(let i=0;i<p.length;i+=4){
     const q=(noise()+noise()-1)*amount;
     p[i]+=q;p[i+1]+=q;p[i+2]+=q
   }
   g.putImageData(img,0,0)
 }
 function paving(){
   const g=draw(512),noise=seeds(788);
   g.fillStyle='#686965';g.fillRect(0,0,512,512);
   for(let row=0;row<12;row++)for(let col=-1;col<6;col++){
      const x=512/6*(col+.5*(row%2)),y=512/12*row;
      const v=Math.floor(144+noise()*20);
      g.fillStyle='rgb('+v+','+(v+2)+','+(v+3)+')';g.fillRect(x+.9,y+.9,84.1,41.5);
      g.fillStyle='#f5efe99a';g.fillRect(x+1,y+1,84,1);g.fillRect(x+1,y+1,1,41);
      g.fillStyle='#25252b48';g.fillRect(x+1,y+41,83,1.15)
   }
   grain(g,21,noise);return tile(g,4)
 }
 function asphalt(junction=false){
   const g=draw(512),rnd=seeds(junction?121:228);
   g.fillStyle='#363b43';g.fillRect(0,0,512,512);
   for(const size of [9,28,96]){
     const noise=draw(size);
     for(let i=0;i<size*size;i++){
       noise.fillStyle=rnd()<.5?'#0e1926':'#aeae9b';noise.fillRect(i%size,i/size|0,1,1)
     }
     g.globalAlpha=.035;g.drawImage(noise.canvas,0,0,512,512)
   }
   g.globalAlpha=1;
   if(!junction){
     for(const y of [57,112,157,218,294,355,400,455]){
       const band=g.createLinearGradient(0,y-26,0,y+26);
       band.addColorStop(0,'#10101200');band.addColorStop(.45,'#070b1249');band.addColorStop(1,'#13121400');
       g.fillStyle=band;g.fillRect(0,y-26,512,52)
     }
     for(let i=0;i<1300;i++){
       g.fillStyle=rnd()>.5?'#15121416':'#b1b9c00f';g.fillRect(rnd()*512,rnd()*512,4+rnd()*38,.35+rnd()*.85)
     }
     for(const side of [-1,1]){
       g.save();g.translate(0,256);g.scale(1,side);
       g.fillStyle='#242935';g.fillRect(0,239,512,17);
       g.fillStyle='#454952';g.fillRect(0,241,512,7);
       g.fillStyle='#282933';g.fillRect(64,240,36,13);
       for(let i=0;i<10;i++){g.fillStyle='#5f6162';g.fillRect(65+i*3.5,241,1.7,10)}
       g.fillStyle='#d9d9ca';g.fillRect(0,227,512,4.5);
       for(let x=0;x<512;x+=256)g.fillRect(x+29,119,88,4);
       g.fillStyle='#eab952';g.fillRect(0,3,512,4.7);
       for(let x=70;x<512;x+=128){
         g.fillStyle='#2a2924';g.fillRect(x-1,8,6,5);g.fillStyle='#ffdf87';g.fillRect(x,8,4,3)
       }
       g.restore()
     }
   }
   const x=junction?134:289,y=junction?235:313;
   for(const [r,ink] of [[16,'#222630'],[14,'#73777a'],[13,'#33383b'],[10,'#55595b']]){
     g.fillStyle=ink;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
   }
   g.fillStyle='#22282d';
   for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)if(i*i+j*j<6)g.fillRect(x+3*i-1,y+3*j-1,1.8,2.6);
   for(let i=0;i<6;i++){
     let x=55+rnd()*358,y=rnd()*438;
     g.beginPath();g.moveTo(x,y);
     for(let j=0;j<17;j++)g.lineTo(x+=rnd()*8-1.3,y+=rnd()*12-4);
     g.strokeStyle='#181a2177';g.lineWidth=.6+rnd();g.stroke()
   }
   for(let i=0;i<6900;i++){
     g.fillStyle='#2c303582';g.fillRect(rnd()*512,rnd()*512,rnd()*2.6,.85)
   }
   grain(g,33,rnd);return tile(g)
 }
 function streets(){
   const horizontal=asphalt(),g=draw(512);
   g.translate(512,0);g.rotate(Math.PI/2);g.drawImage(horizontal.image,0,0);
   const vertical=tile(g),junction=asphalt(true);
   for(const t of [horizontal,vertical,junction])t.userData={asphalt:true};
   const road=(map,roughness)=>new T.MeshStandardMaterial({map,roughness,metalness:.055,bumpMap:hardware?map:null,bumpScale:.012});
   // UV scale is baked into each segment to share just three GPU textures.
   const ew=road(horizontal,.85),ns=road(vertical,.85),cross=road(junction,.89);
   function plane(w,h,repeat,vertical=false){
     const geom=new T.PlaneGeometry(w,h,Math.ceil(w/16),Math.ceil(h/16)),uv=geom.attributes.uv;
     for(let i=0;i<uv.count;i++)if(vertical)uv.setY(i,uv.getY(i)*repeat);else uv.setX(i,uv.getX(i)*repeat);
     return new T.Mesh(geom,vertical?ns:ew)
   }
   return {ew,ns,cross,plane}
 }
 function crossing(){
   const g=draw(512,256),rnd=seeds(805);
   g.fillStyle='#e0e0d5';
   for(let i=0;i<10;i++)g.fillRect(14+i*49,4,26,85);
   g.fillRect(20,108,223,7);
   for(const x of [76,190]){
     g.beginPath();g.moveTo(x,145);g.lineTo(x+17,183);g.lineTo(x+5,178);g.lineTo(x+5,237);
     g.lineTo(x-5,237);g.lineTo(x-5,178);g.lineTo(x-17,183);g.closePath();g.fill()
   }
   g.globalCompositeOperation='destination-out';
   for(let i=0;i<2900;i++)g.fillRect(rnd()*512,rnd()*256,rnd()*2,1.2);
   grain(g,41,rnd);
   return new T.MeshStandardMaterial({map:tile(g),alphaTest:.48,roughness:.7,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 }
 function masonry(d,b,opts){
   const rnd=seeds(opts.cols+606),brick=opts.wallColor==='#8d5342';
   if(!brick&&!opts.sill&&opts.wallColor!=='#9aa3ad')return;
   const w=brick?23.27:85.34,h=brick?8:42.67;
   for(let y=0,k=0;y<1024;y+=h,k++)for(let x=(k%2)*w*.5-w;x<512;x+=w){
     d.fillStyle=rnd()>.5?'#27201f13':'#fff7ee16';d.fillRect(x,y,w,h);
     d.fillStyle=brick?'#d7cbbd63':'#43444162';d.fillRect(x,y,w,.97);d.fillRect(x,y,1,h);
     b.fillStyle='#9ca1ac';b.fillRect(x,y,w,.75);b.fillRect(x,y,.84,h)
   }
 }
 function glazing(d,e,x,y,w,h,r,c,tone){
   const rnd=seeds(6134+r*387+c*83);
   const top=h*(.25+.55*Math.abs(Math.sin((c+1)*.93+r*.13)));
   d.save();d.beginPath();d.rect(x,y,w,h);d.clip();
   d.fillStyle='#051c2c42';d.fillRect(x,y+top,w*.53,h);d.fillRect(x+w*.53,y+top*.72,w*.47,h);
   d.fillStyle='#deeff824';
   for(let i=0;i<6;i++)d.fillRect(x+2+i*w*.16,y+top,1,h);
   const depth=d.createLinearGradient(x,y,x+8,y);
   depth.addColorStop(0,'#0a0d16c9');depth.addColorStop(1,'#0a102300');
   d.fillStyle=depth;d.fillRect(x,y,9,h);
   if(tone<.35){
     for(const a of [d,e]){
       a.fillStyle=a===e?'#080b2c9c':'#c8d5e22e';
       for(let i=0;i<6;i++)a.fillRect(x+w-3.5*i,y,2.3,h)
     }
   }
   if(tone<.74){
     for(const a of [d,e]){
       a.fillStyle=a===d?'#090d1d65':'#060c16ba';
       const center=x+w*(.28+.3*tone);
       a.fillRect(center-5,y+h*.65,11,6);a.fillRect(center,y+h*.65,1.7,h*.14);
       a.fillRect(center-9,y+h*.77,19,2)
     }
   }
   d.strokeStyle='#b4e1ff28';d.lineWidth=4+rnd()*6;d.beginPath();d.moveTo(x+w*.6,y);d.lineTo(x+w*.15,y+h);d.stroke();d.restore();
   d.fillStyle='#05061732';d.fillRect(x-1,y+h+2,w+3,2)
 }
 function reflectGlass(mat,sky){
   if(!hardware)return;
   mat.roughnessMap=mat.bumpMap;mat.envMapIntensity=.85;
   mat.onBeforeCompile=program=>{
     Object.assign(program.uniforms,{skyHigh:sky.topColor,skyLow:sky.horizonColor,sunAxis:sky.lightDir});
     program.fragmentShader='uniform vec3 skyHigh,skyLow,sunAxis;\n'+program.fragmentShader.replace('#include <tonemapping_fragment>',`
       #ifdef USE_BUMPMAP
         vec3 mirrorDir=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
         float pane=1.0-smoothstep(.27,.69,texture2D(bumpMap,vUv).r);
         float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
         vec3 skyReflection=mix(skyLow,skyHigh,clamp(mirrorDir.y*1.7,0.,1.));
         float gleam=pow(max(0.,dot(mirrorDir,sunAxis)),120.);
         gl_FragColor.rgb+=pane*(skyReflection*(.04+.22*edge)*smoothstep(-.06,.26,mirrorDir.y)+vec3(1.,.85,.61)*gleam*.52);
       #endif
       #include <tonemapping_fragment>`)
   };
   mat.customProgramCacheKey=()=> 'aurelia-windows-1'
 }
 function skyline(g,hour){
   const rnd=seeds(3975),night=Math.min(1,Math.max(0,Math.abs(hour-12)-5.28));
   for(let x=0;x<512;){
     const h=4+rnd()*45,w=5+rnd()*22;
     g.fillStyle=rnd()>.55?'#1f293cd6':'#344256d6';g.fillRect(x,130-h,w,h+4);
     g.fillStyle='#9cbfce62';g.fillRect(x,130-h,2,h);
     g.fillStyle='rgba(255,210,140,'+(.09+.77*night)+')';
     for(let y=132-h;y<128;y+=4)for(let col=x+3;col<x+w-1;col+=4)if(rnd()>.57)g.fillRect(col,y,2,1.5);
     x+=w+rnd()*3
   }
 }
 // Bake distant towers into regional meshes rather than submitting six draws per tower.
 function horizon(scene,roof){
   const unit=new T.BoxGeometry(),groups=new Map();
   function add(x,z,w,h,d,material){
     for(const f of [0,1,2,4,5]){
       const mat=f===2?roof:material;
       const key=mat.id+'-'+(x>0)+'-'+(z>0);
       if(!groups.has(key))groups.set(key,{mat,position:[],normal:[],uv:[],indices:[]});
       const {position,normal,uv,indices}=groups.get(key),off=position.length/3;
       const {position:p,normal:n,uv:t}=unit.attributes;
       for(let k=f*4;k<4*f+4;k++){
         position.push(x+w*p.getX(k),h*(p.getY(k)+.5)-1,z+d*p.getZ(k));
         normal.push(n.getX(k),n.getY(k),n.getZ(k));
         uv.push(t.getX(k),t.getY(k)*Math.max(1,Math.round(h/3.4))/14)
       }
       indices.push(off,off+2,off+1,off+2,off+3,off+1)
     }
   }
   function finish(){
     for(const {mat,position,normal,uv,indices} of groups.values()){
       const geo=new T.BufferGeometry();
       for(const [key,data,n] of [['position',position,3],['normal',normal,3],['uv',uv,2]])
         geo.setAttribute(key,new T.Float32BufferAttribute(data,n));
       geo.setIndex(indices);geo.computeBoundingSphere();
       const mesh=new T.Mesh(geo,mat);mesh.name='Distant skyline';mesh.matrixAutoUpdate=false;
       scene.add(mesh)
     }
     groups.clear();unit.dispose()
   }
   return {add,finish}
 }
 return {paving,streets,crossing,masonry,glazing,reflectGlass,skyline,horizon}
}
