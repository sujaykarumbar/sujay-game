'use strict';
// Building trim is batched per block so a balcony, railing or window doesn't add a draw call.
function waterfront(T,scene,plan,software,sky){
 const {cos,sin,PI,round,max,min,abs,hypot}=Math,tau=2*PI;
 const solid=new T.MeshStandardMaterial({vertexColors:true,roughness:.63,metalness:.15});
 const steel=new T.MeshStandardMaterial({vertexColors:true,roughness:.17,metalness:.58,envMapIntensity:1.16});
 const light=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
 const groups=[],trees=[],boards=new Map(),colors=new Map();
 const ivory=0xffefd7,blue=0x558397,coal=0x182735,brass=0xda9659,peach=0xe89373;
 const anchors=[
   [1,-53,'AURELIA',0x8feee1],[-42,-45,'GRAND HOTEL',0xff928d],
   [-53,1,'CIVIC MUSEUM',0xffd993],[11,45,'CINEMA CAFÉ',0xff94bb],
   [112,-42,'NOVATECH',0x70dbff],[-59,55,'BOTANICAL ATRIUM',0xabf296]
 ];
 let key=3471;
 const random=()=>((key=Math.imul(key,1664525)+1013904223)>>>0)/4294967296;
 function batch(x,z,base=.35){
   const sets=new Map(),group=new T.Group();
   group.position.set(x,base,z);scene.add(group);
   let c=1,s=0;
   function wall(side){c=cos(side*PI/2);s=sin(side*PI/2)}
   function face(mat,col,A,B,C,D,uv=[0,0,1,1]){
     if(!sets.has(mat))sets.set(mat,{p:[],uv:[],cl:[],i:[]});
     const {p,cl,i,uv:tex}=sets.get(mat),off=p.length/3;
     if(!colors.has(col))colors.set(col,new T.Color(col));
     const tint=colors.get(col);
     for(const [a,b,d] of [A,B,C,D]){
       p.push(c*a+s*d,b,c*d-s*a);
       if(mat.vertexColors)cl.push(tint.r,tint.g,tint.b)
     }
     tex.push(uv[0],uv[1],uv[2],uv[1],uv[2],uv[3],uv[0],uv[3]);
     i.push(off,off+1,off+2,off,off+2,off+3)
   }
   function panel(m,u,v,w,h,d,col=0xffffff,uv){
     face(m,col,[u-w/2,v,d],[u+w/2,v,d],[u+w/2,v+h,d],[u-w/2,v+h,d],uv)
   }
   function box(m,col,u,v,d,w,h,length){
     const l=u-w/2,r=u+w/2,b=v-h/2,t=v+h/2,n=d-length/2,f=d+length/2;
     panel(m,u,b,w,h,f,col);
     face(m,col,[r,b,n],[l,b,n],[l,t,n],[r,t,n]);
     face(m,col,[r,b,f],[r,b,n],[r,t,n],[r,t,f]);
     face(m,col,[l,b,n],[l,b,f],[l,t,f],[l,t,n]);
     face(m,col,[l,t,f],[r,t,f],[r,t,n],[l,t,n]);
     face(m,col,[l,b,n],[r,b,n],[r,b,f],[l,b,f])
   }
   // Circular and rounded ledges with a bevel at the lip.
   function ledge(m,col,u,y,z,w,r,h,steps=9){
     const point=(j,H)=>[(j<steps/2?1:-1)*w*.5+u+r*cos(PI*j/steps),H,z+r*sin(PI*j/steps)];
     for(let j=0;j<steps;j++){
       const a=point(j,y),b=point(j+1,y),A=point(j,y+h),B=point(j+1,y+h);
       face(m,col,b,a,A,B);
       const i=[u,y,z],k=[u,y+h,z];
       face(m,col,A,k,B,B);face(m,col,b,i,a,a)
     }
   }
   function finish(name,range=Infinity,shade=true){
     group.name=name;
     for(const [mat,a] of sets){
       const g=new T.BufferGeometry();
       for(const [attr,data,n] of [['position',a.p,3],['uv',a.uv,2],['color',a.cl,3]])
         if(data.length)g.setAttribute(attr,new T.Float32BufferAttribute(data,n));
       g.setIndex(a.i);g.computeVertexNormals();g.computeBoundingSphere();
       const o=new T.Mesh(g,mat);o.receiveShadow=true;o.castShadow=shade&&mat===solid;
       group.add(o)
     }
     if(isFinite(range))groups.push([group,range*range]);
     return group
   }
   return {box,panel,ledge,face,wall,finish}
 }
 function canvas(w,h){
   const cv=document.createElement('canvas');cv.width=w;cv.height=h;
   const ctx=cv.getContext('2d'),tex=new T.CanvasTexture(cv);tex.anisotropy=4;
   return [ctx,tex]
 }
 function sign(name,tint,vertical=false){
   const id=name+tint+vertical;
   if(boards.has(id))return boards.get(id);
   const [g,tex]=canvas(vertical?128:512,vertical?512:80),w=g.canvas.width,h=g.canvas.height;
   const ink='#'+tint.toString(16).padStart(6,'0');
   const bg=g.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#273444');bg.addColorStop(.8,'#071623');bg.addColorStop(1,'#121c24');
   g.fillStyle=bg;g.fillRect(0,0,w,h);
   g.strokeStyle=ink;g.lineWidth=1.55;g.strokeRect(5,5,w-10,h-10);
   g.textBaseline='middle';g.textAlign='center';g.shadowColor=ink;g.shadowBlur=9;
   g.fillStyle=ink;g.font=vertical?'bold 72px Georgia':'bold 45px Georgia';
   if(vertical)Array.from(name).forEach((v,j)=>g.fillText(v,64,23+472*(j+.5)/name.length));
   else g.fillText(name.split('').join(' '),256,43,469);
   const material=new T.MeshBasicMaterial({map:tex,toneMapped:false});
   boards.set(id,material);return material
 }
 // Four street-level display windows. Recessed ceiling, pendant lights, shelves and reflections.
 function shopWindows(){
   const [g,t]=canvas(1024,1024),[e,em]=canvas(1024,1024);
   const rect=(x,y,w,h,ink)=>{g.fillStyle=ink;g.fillRect(x,y,w,h)};
   e.fillStyle='#000';e.fillRect(0,0,1024,1024);
   for(let j=0;j<4;j++){
     g.save();e.save();
     g.translate((j%2)*512,(j>>1)*512);e.translate((j%2)*512,(j>>1)*512);
     g.beginPath();g.rect(0,0,512,512);g.clip();
     const wall=['#996241','#3c504c','#595670','#805941'][j],glass=g.createLinearGradient(0,0,0,512);
     glass.addColorStop(0,'#172230');glass.addColorStop(.65,wall);glass.addColorStop(.99,'#4a5663');rect(0,0,512,512,glass);
     g.fillStyle='#202732';g.beginPath();g.moveTo(0,0);g.lineTo(512,0);g.lineTo(419,117);g.lineTo(88,117);g.fill();
     rect(87,115,337,6,'#ffe2aa');rect(0,407,512,4,'#141d24');
     for(let k=0;k<5;k++){
       const x=52+k*101,y=88+random()*53;
       rect(x,0,3,y,'#101315');rect(x-19,y-1,40,17,'#312927');rect(x-16,y+16,34,6,'#fffcd7');
       const bulb=g.createRadialGradient(x,y+20,1,x,y+20,75);
       bulb.addColorStop(0,'#fff2cbdb');bulb.addColorStop(.34,'#ffb65752');bulb.addColorStop(1,'#ffaa3300');
       rect(x-75,y-55,150,150,bulb);
       e.fillStyle=bulb;e.fillRect(x-75,y-55,150,150);e.fillStyle='#ffffc8';e.fillRect(x-16,y+15,34,8)
     }
     if(j===0||j===3){
       for(let row=0;row<3;row++){
         const y=226+row*50;
         rect(102,y,305,8,'#201c1f');rect(106,y+8,295,3,'#ffcb8e');
         for(let i=0;i<16;i++)rect(110+i*18,y,9+random()*6,-12-random()*21,['#412c25','#c9864f','#364046','#ecc58a'][round(random()*3)])
       }
     }else{
       rect(161,166,180,133,'#242538');rect(168,173,166,119,'#a1a9ac');
       g.fillStyle=j===1?'#e6a14f':'#982e4d';g.beginPath();g.arc(239,222,37,0,tau);g.fill();
       rect(180,249,148,28,'#24313f')
     }
     for(let i=0;i<3;i++){
       const x=33+155*i;
       rect(x,344,130,11,'#e1b381');rect(x+56,355,10,74,'#151923');rect(x+25,427,76,6,'#14181e');
       rect(x+12,363,61,37,'#492e29');rect(x+18,399,6,38,'#181d21');rect(x+60,399,6,38,'#181d21')
     }
     rect(0,0,512,512,'#427fa32b');
     g.fillStyle='#cdeefd1b';g.beginPath();g.moveTo(0,160);g.lineTo(512,52);g.lineTo(512,172);g.lineTo(0,290);g.fill();
     for(let x of [0,251,501]){rect(x,0,11,512,'#0f1a23');rect(x,0,2,512,'#baa896')}
     rect(0,477,512,35,'#263037');rect(0,0,512,13,'#19292e');
     e.fillStyle='#7b47262b';e.fillRect(0,0,512,512);
     g.restore();e.restore()
   }
   return new T.MeshStandardMaterial({map:t,emissiveMap:em,emissive:0xffe1ba,roughness:.28,metalness:.19})
 }
 const windows=shopWindows();
 const shopNames=['PALMA','STUDIO 09','COVE','SOL & SAL','THE QUAY','MARINA','VERDE','TIDELINE'];
 let count=0;
 function retail(a,w,d,h,title,tint,side,entry=false,showSign=true){
   const {box,panel,ledge,wall}=a;wall(side);
   const half=d/2+.025,span=w/2-.12,margin=entry?2.31:0,n=max(1,round((span-margin)/3.9)),bay=(span-margin)/n;
   for(let i=0;i<n;i++)for(const dir of [-1,1]){
     const u=dir*(margin+(i+.5)*bay),v=round(random()*3);
     const l=(v%2)*.5,b=(v>>1)*.5;
     panel(windows,u,.08,bay-.075,h-.93,half,0xffffff,[l+.005,b+.005,l+.495,b+.495]);
     box(solid,coal,u+dir*(bay/2-.04),h*.49,half+.042,.148,h*.98,.115);
     box(solid,brass,u+dir*(bay/2-.04),1.55,half+.11,.024,2.86,.02)
   }
   box(solid,coal,0,h-.4,half+.09,w+.08,.85,.32);
   box(solid,ivory,0,h+.046,half+.56,w+.38,.23,1.36);
   box(light,tint,0,h-.065,half+1.25,w+.41,.063,.044);
   if(showSign){
     const span=min(6.8,w*.61);
     if(entry){
       ledge(solid,coal,0,h+.08,half,span-1.3,1.96,.45);
       ledge(light,tint,0,h+.186,half,span-1.3,1.98,.043);
       box(solid,coal,0,h+1.034,half+1.808,span+.12,1.04,.25)
     }
     panel(sign(title,tint),0,entry?h+.548:h-.793,span,entry?.98:.77,half+(entry?1.956:.272))
   }
 }


 function block(x,z,w,d,h,style,pod,high){
   const near=abs(z)<90&&x>-90,idx=count++,residence=style==='brickWarm'||style==='limestone'||style==='concreteMod';
   const entry=anchors.find(v=>v[0]===x&&v[1]===z);
   const tint=entry?.[3]||[0x83e6dc,0xffa984,0xffc88e,0xff94af][idx%4];
   const color=residence?[ivory,peach,0xffebc4,0x98d8c7][idx%4]:[0xdddbcd,0x8da2af,0x94b8c0][idx%3];
   const a=batch(x,z),{box,panel,ledge,wall}=a;
   const front=z>0?2:0;
   const height=h-pod,floors=max(1,round(height/3.32));
   for(let j=0;j<4;j++){
     const width=j%2?d:w,depth=j%2?w:d,edge=depth/2;
     const main=j===front,shore=j===(x>92?3:1);
     if(near)retail(a,width+.6,depth+.6,pod,entry?.[2]||shopNames[idx%8],tint,j,entry&&main,main||shore);
     wall(j);
     box(solid,color,0,h-.16,edge+.15,width+.66,.39,.43);
     box(solid,coal,0,h+.115,edge+.14,width+.68,.16,.4);
     if(!residence||main)box(light,tint,0,h-.59,edge+.068,width+.11,.084,.17);
     if(residence){
       for(let k=1;k<floors;k++){
         const y=pod+k*height/floors;
         const balcony=near&&(main||shore||idx%3===1);
         if(!balcony){
           box(solid,color,0,y,edge+.09,width+.48,.206,.31);continue
         }
         for(const dir of [-1,1]){
           const u=dir*width*.245,bw=width*.39;
           box(solid,color,u,y,edge+.52,bw,.25,1.19);
           box(steel,blue,u,y+.565,edge+1.06,bw-.06,.79,.041);
           box(solid,ivory,u,y+.985,edge+1.06,bw,.066,.077);
           if(!software)for(let i=0;i<=3;i++)box(solid,coal,u+bw*(i/3-.5),y+.56,edge+1.09,.046,.88,.043)
         }
       }
       for(let dir of [-1,1])box(solid,color,dir*(width*.5-.2),pod+height*.5,edge+.081,.41,height,.31);
     }else{
       const spans=max(2,round(width/3.6));
       for(let k=0;k<=spans;k++){
         const u=(k/spans-.5)*(width-.23);
         box(steel,color,u,pod+height*.5,edge+.138,k===0||k===spans?.309:.112,height,.39)
       }
       for(let k=2;k<floors;k+=3)box(solid,coal,0,pod+k*height/floors,edge+.07,width,.145,.17)
     }
     if(near&&main&&idx%2===1){
       const u=width*.5-1.28,word=entry?.[2]==='CINEMA CAFÉ'?'CINEMA':'PALMA';
       box(solid,coal,u,pod+5.71,edge+1.3,1.89,8.84,.45);
       for(const dir of [-1,1])box(light,tint,u+dir*.943,pod+5.71,edge+1.52,.057,8.85,.05);
       panel(sign(word,tint,true),u,pod+1.33,1.86,8.76,edge+1.548)
     }
     if(high>h){
       const e=edge*.72;
       box(solid,color,0,high,e,width*.72+.45,.39,.52);
       for(const k of [-1,1])box(steel,color,k*width*.353,(high+h)*.5,e,.36,high-h,.49)
     }
   }
   a.finish('Terraces · '+(entry?.[2]||shopNames[idx%8]),software?75:199)
 }
 function landmarks(){
   // Streamline hotel. Tiered balcony drums, vertical copper flutes and a lit blade sign.
   {
     const a=batch(-42,-45),{wall,box,ledge,panel}=a;
     for(let j=0;j<4;j++){
       retail(a,19,19,4.38,'GRAND HOTEL',0xff9e8e,j,j===0,j===0||j===1);
       for(const [w,b,t] of [[19,4.38,24],[14,24,42],[9.2,42,55]]){
         wall(j);
         const r=w/2;
         box(solid,ivory,0,t-.06,r,w+.84,.51,1.14);
         box(light,0xffbd81,0,t-.41,r+.32,w+.67,.108,.39);
         for(const dir of [-1,1])for(let i=0;i<3;i++){
           const length=t-b+(3-i)*.75;
           box(solid,i===1?brass:ivory,dir*(r-.24-i*.382),b+length/2,r+.1,.265,length,.69-.12*i)
         }
       }
       if(j===0||j===1){
         for(let floor=1;floor<6;floor++){
           const y=4.38+floor*3.27;
           for(const dir of [-1,1]){
             const u=dir*5.27;
             ledge(solid,ivory,u,y,9.46,3.73,1.13,.28);
             box(steel,blue,u,y+.65,10.52,3.89,.76,.07);
             box(solid,brass,u,y+1.09,10.52,3.99,.072,.11)
           }
         }
         box(solid,peach,0,15.73,9.84,4.68,19.2,.91);
         for(const dir of [-1,1])for(let f=0;f<3;f++){
           box(solid,ivory,dir*(1.34+f*.38),15.17,10.31,.29,20.6-1.09*f,.53);
           box(light,0xffcf9c,dir*(1.34+f*.38),15.17,10.591,.085,20.6-1.09*f,.05)
         }
         panel(sign('HOTEL',0xffac86,true),0,8.38,2.32,13.36,10.47)
       }
     }
     a.finish('Grand Hotel · copper arcade')
   }
   // Glazed observation decks with a crown and illuminated entrance.
   {
     const a=batch(1,-53),{box,wall,panel}=a;
     for(let j=0;j<4;j++){
       retail(a,26,26,4.5,'AURELIA',0x94faff,j,j===0,j!==2);
       box(solid,ivory,0,6.93,13,26.62,.37,.94);
       for(let i=-4;i<=4;i++){
         if(j===0&&abs(i)<1.5)continue;
         box(solid,ivory,i*3,3.474,13.06,.33,6.94,.36)
       }
       for(const [w,b,t] of [[20,7,41],[15.5,42,70]]){
         wall(j);
         for(let i=-4;i<=4;i++){
           const u=i*w/9;
           box(steel,0xcbdee2,u,(b+t)/2,w*.5+.135,.153,t-b,.37);
           if(abs(i)===4)box(light,0x99e8ff,u,(b+t)/2,w*.5+.34,.062,t-b,.039)
         }
         for(let k=3;k<=9;k+=3)box(steel,0x87aabd,0,b+(t-b)*k/10,w*.5+.15,w+.1,.29,.52)
       }
       if(j!==2){
         box(solid,coal,0,38.5,10.38,9.8,1.92,.29);
         panel(sign('AURELIA',0xffdfa0),0,37.6,9.72,1.825,10.54)
       }
     }
     a.finish('Aurelia · sky lobby')
   }
   // The museum's main entrance faces east. Build the colonnade at street grade.
   {
     const a=batch(-53,1),{wall,box,panel}=a;wall(1);
     box(solid,0xa49780,0,5.63,14.53,22.19,8.48,.57);
     for(let j=-4;j<=4;j++){
       const u=j*2.44;
       panel(windows,u,.35,2.33,6.77,14.84,0x909ca6,[.005,.005,.496,.496]);
       if(!j)continue;
       box(solid,ivory,u,4.65,15.02,.79,9.24,.39);
       box(solid,ivory,u,9.26,15.03,1.29,.58,.47);
       box(solid,brass,u,8.88,15.05,1.12,.18,.47);
       box(solid,ivory,u,.62,15.05,1.09,1.2,.47);
       for(const off of [-.24,0,.24])box(solid,0xbba88c,u+off,5,15.22,.049,7.68,.06)
     }
     box(solid,ivory,0,10.31,14.96,22.63,1.58,1.17);
     box(solid,brass,0,11.11,14.99,22.87,.203,1.52);
     panel(sign('CIVIC MUSEUM',0xffdf9c),0,9.61,9.48,1.31,15.57);
     for(let k=0;k<4;k++)box(solid,ivory,0,11.42+k*.34,14.77,22.03-k*1.65,.31,1.25);
     for(let j=0;j<16;j++){
       wall(j/4);
       box(solid,0xf2e4c8,0,15.04,6.99,.32,5.55,.39);
       box(solid,brass,0,17.84,6.78,2.87,.45,.41)
     }
     a.finish('Museum · eastern colonnade')
   }
   {
     const a=batch(-59,55),{wall,box,panel}=a;
     for(let j=0;j<24;j++){
       wall(j/6);
       box(solid,ivory,0,2.09,10.93,3.06,.26,.67);
       box(light,0xafffbc,0,1.83,11.26,2.96,.054,.064);
       box(solid,0x307468,0,1.13,11.49,.23,2.16,.62)
     }
     wall(2);box(solid,coal,0,4.78,11.74,7.23,1.27,.392);
     panel(sign('BOTANICAL ATRIUM',0xb8ffcb),0,4.21,7.14,1.15,11.96);
     for(const side of [-1,1])box(solid,brass,3.49*side,2.08,11.64,.14,4.22,.17);
     a.finish('Atrium · lantern')
   }
 }


 const foliage=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.91});
 const bark=new T.MeshStandardMaterial({vertexColors:true,roughness:.9,side:T.DoubleSide});
 function palm(x,z,height){
   const bush=batch(x,z),head=batch(x,z,height+.35),lean=.09*height*(random()-.5),dx=random()*.4-.2;
   const profile=(p,angle,r)=>[p*p*lean+r*cos(angle),p*height,p*p*dx+r*sin(angle)];
   const rings=software?6:22;
   for(let j=0;j<rings;j++){
     const u=j/rings,v=(j+1)/rings,r=.126+.10*(1-u)**3+.036*u**8;
     const tint=[0x937455,0x725644,0x805d46,0x8d6d57][j%4];
     for(let k=0;k<7;k++){
       const a=k*tau/7,b=a+tau/7;
       bush.face(bark,tint,profile(u,b,r+.012),profile(u,a,r+.012),profile(v,a,r),profile(v,b,r))
     }
   }
   const capacity=software?12:19,steps=software?7:15;
   const shades=[0x345829,0x376f40,0x528b37,0x70944a,0x255833,0x597936,0x829747];
   for(let j=0;j<capacity;j++){
     const a=2.39996*j+height,rise=.22+2.76*j/capacity,len=height*.22+1.17+random()*.65-rise*.29;
     const bend=2.1+random()*.65,sw=cos(a),cw=sin(a);
     function rib(u,d=0,l=0){
       const t=u*len+d*.215,y=rise*u*1.51-bend*u*u;
       return [lean+sw*t-cw*d,y+l,dx+cw*t+sw*d]
     }
     for(let k=0;k<steps;k++){
       const u=k/steps,v=(k+1)/steps,span=.07+sin((u+.05)*PI)**.7*(.31+random()*.22);
       const tint=shades[(j+3)%shades.length];
       for(const side of [-1,1]){
         const f=u+(.12+.082*u),tip=rib(f,side*span,-span*(.63+random()*.33));
         head.face(foliage,tint,rib(u),rib(v),rib(f+.65/steps,side*span*.83,-span*.93),tip);
         if(!software)head.face(foliage,shades[(j+2)%shades.length],rib(u),rib(v),rib(v,side*.105,-.015),rib(u,side*.105,-.01))
       }
     }
   }
   bush.finish('Coconut · stem',software?63:143,false);
   const crown=head.finish('Coconut · canopy',software?63:143,false);
   for(const mesh of crown.children)mesh.castShadow=true;
   trees.push([crown,random()*6.28])
 }
 function planting(){
   // Layered fan palms and shell-ginger beds beside the park paths.
   for(let u of [-1,1])for(let v of [-1,1]){
     const garden=batch(1+u*3.45,1+v*14.9);
     for(let j=0;j<13;j++){
       const x=u*random()*.96,z=random()*9.3-4.2;
       for(let k=0;k<(software?7:15);k++){
         const a=k*2.4+j,r=.47+random()*.31,h=.18+random()*.77;
         const start=[x,0,z],tip=[x+cos(a)*r,h*.63,z+sin(a)*r],tint=[0x2a5134,0x406739,0x477746,0x728e39,0x799e4b][k%5];
         for(const dir of [-1,1]){
           const mid=[x+cos(a)*r*.51-sin(a)*dir*.117,h*.81,z+sin(a)*r*.51+cos(a)*dir*.117];
           garden.face(foliage,j%3===1&&k===2?0xfc794e:tint,start,mid,tip,tip)
         }
       }
     }
     garden.finish('Ginger border',software?26:77,false)
   }
   for(const [x,z,h] of plan.palms)palm(x,z,h)
 }
 function fountain(){
   const a=batch(1,1),{ledge,wall,box}=a;
   for(const side of [0,2]){
     wall(side);
     for(const [y,r,h,color,mat] of [[.13,5.66,.12,coal,solid],[.29,5.53,.041,brass,steel],
       [.69,5.39,.31,0x37666d,steel],[.86,5.415,.052,0x83f0ec,light],[.947,5.49,.11,ivory,solid],
       [1.1,1.52,.24,0x3a6062,steel],[1.32,1.57,.105,brass,steel],[2.29,1.12,.09,brass,steel],
       [2.4,1.32,.13,0x3b726f,steel],[2.53,1.37,.058,0x8efafa,light],[2.84,.51,.13,brass,steel]])
       ledge(mat,color,0,y,0,0,r,h,35)
   }
   for(let i=0;i<48;i++){
     wall(i/12);
     box(steel,brass,0,.579,5.48,.048,.59,.055);
     box(steel,0xaf8343,0,1.83,.777,.057,.924,.045)
   }
   a.finish('Fountain · patinated bronze',software?39:116,false)
   // Cedar slats, bolted cast frames and open armrests. The seat centre
   // and height match the avatar's bench interaction in the park.
   const seats=batch(1,1,.4);
   for(let j=0;j<8;j++){
     seats.wall(.25+j*.5);
     const z=-8.9;
     for(let i=0;i<6;i++){
       const wood=[0x915633,0xb6754a,0x9f6039,0x865037][i%4];
       seats.box(solid,wood,0,.467,z-.285+i*.114,2.1,.092,.098);
       if(i<4)seats.box(solid,wood,0,.615+i*.129,z-.31-i*.022,2.1,.108,.072)
     }
     for(const side of [-1,1]){
       const u=side*.863;
       seats.box(steel,coal,u,.39,z,.076,.069,.666);
       seats.box(steel,coal,u,.677,z-.41,.065,.744,.054);
       for(const j of [-1,1]){
         seats.box(steel,coal,u,.195,z+.233*j,.073,.39,.071);
         seats.box(steel,coal,u,.016,z+.233*j,.135,.041,.137)
       }
       seats.box(steel,coal,u,.618,z+.206,.046,.26,.052);
       seats.box(steel,coal,u,.748,z-.065,.076,.038,.61);
       for(let k=0;k<4;k++)seats.box(steel,brass,u,.615+k*.129,z-.26-k*.022,.023,.023,.029)
     }
   }
   seats.finish('Central Park · cedar benches',software?45:106,false)
 }
 function distanceCity(makeMaterial){
   const styles=['glassBlue','glassTeal','glassDark','glassBronze','limestone'];
   const mats=styles.map((s,i)=>makeMaterial(s,1.65,1+i%2*.42,{roughness:.48,metalness:.38}));
   const trim=new T.MeshStandardMaterial({color:0xafa4a1});
   const cube=new T.BoxGeometry(1,1,1);
   // Break the straight perimeter of the street grid with two irregular belts of skyline.
   for(let j=0;j<(software?55:96);j++){
     const a=j*2.4,r=188+random()*105;
     const x=24+cos(a)*r,z=sin(a)*r;
     if(abs(x-60)<31)continue;
     const h=18+random()**2*78,w=15+random()*16,d=14+random()*19;
     const tower=(y,l,scale,m)=>{
       const obj=new T.Mesh(cube,m);obj.position.set(x,y+l/2,z);obj.scale.set(w*scale,l,d*scale);scene.add(obj)
     };
     const m=mats[j%5];tower(-1.45,h,1,m);
     if(j%2===1){tower(h-1.45,1.1,1.035,trim);tower(h-.35,h*.18,.679,m)}
     if(j%5===1)tower(h-1,3,.47,trim)
   }
 }
 function sidewalk(){
   for(const x of [-53,1,122])for(const z of [-53,1,55]){
     const a=batch(x,z),{box,wall,panel}=a;
     const wide=x===122?22:20;
     for(let j=0;j<4;j++){
       wall(j);
       const l=j%2?20:wide,w=j%2?wide:20;
       box(solid,0xc3b8a3,0,-.116,w-.1,2*l,.285,.225);
       for(const side of [-1,1]){
         for(let n=0;n<4;n++)box(solid,n%2?ivory:0xb4573e,side*(l-.82-n*1.5),-.148,w+.017,1.496,.29,.064);
         box(solid,0x3f494e,side*(l-7.44),.014,w-.21,1.079,.03,.31)
       }
       // Address signs sit above the curb, leaving entrances at ground level clear.
       if(j===0||j===2){
         const pos=l-1.43;
         box(solid,coal,pos,2.053,w-.82,.086,4.1,.086);
         box(solid,coal,pos,4.1,w-.82,2.48,.446,.122);
         panel(sign(z<0?'BAY AVE':z>5?'PALM ST':'PLAZA',0x93eacb),pos,3.9,2.43,.39,w-.747)
       }
     }
     a.finish('Street · curbs & wayfinding',software?58:129,false)
   }
 }
 function tick(camera,time,night){
   for(const [o,range] of groups)o.visible=o.position.distanceToSquared(camera.position)<range;
   for(const [o,angle] of trees)if(o.visible){
     o.rotation.x=.032*sin(time*.87+angle);o.rotation.z=.025*cos(time*1.36+angle)+.014*sin(time*2.28)
   }
   windows.emissiveIntensity=.38+night*.8;
   light.color.setScalar(.81+.19*night)
 }
 // All the painted body panels, windows and lamps use three batches per vehicle.
 const rubber=new T.MeshStandardMaterial({color:0x101621,roughness:.89});
 const rimMaterial=new T.MeshStandardMaterial({color:0xb4c1c8,metalness:.54,roughness:.23});
 const tyre=new T.CylinderGeometry(.319,.319,.177,14),rim=new T.CylinderGeometry(.211,.211,.186,10);
 tyre.rotateZ(PI/2);rim.rotateZ(PI/2);
 const spoke=new T.BoxGeometry(.192,.063,.362);
 function traffic(type,color,len,width){
   const a=batch(0,0,0),{wall,box,panel,face}=a;
   const bus=type==='bus',van=type==='truck',cab=type==='taxi',r=width*.5,l=len*.5;
   const glass=0x233847,dark=0x171f2a,trim=0x90a8b2;
   const contour=(m,paint,rows)=>{
     const rim=([z,w,y])=>[[-w,y,z],[w,y,z]];
     for(let k=0;k<rows.length-1;k++){
       const [L,R]=rim(rows[k]),[l,r]=rim(rows[k+1]);
       face(m,paint,L,l,r,R)
     }
   };
   if(!bus&&!van){
     const row=[[-l,r*.88,.73],[-l+.15,r,.851],[-1.16,r,.876],[-.703,r,.883],[.66,r,.857],[l-.22,r*.96,.705],[l,r*.87,.613]];
     const roof=[[-1.16,r*.91,.865],[-.661,r*.82,1.369],[-.43,r*.798,1.412],[.17,r*.776,1.398],[.811,r*.905,.81]];
     contour(steel,color,row.slice(0,3));contour(steel,color,row.slice(4));contour(steel,glass,roof);
     contour(steel,color,[[-.684,r*.84,1.369],[-.45,r*.816,1.439],[.202,r*.81,1.43]]);
     for(let j=0;j<=2;j+=2){
       wall(j);
       for(let n=0;n<row.length-1;n++){
         const [p,w,y]=row[n],[q,z,h]=row[n+1];
         const side=j?-1:1;
         const shell=[[w,.213,p*side],[z,.213,q*side],[z,h,q*side],[w,y,p*side]];
         face(steel,color,...(j?shell:shell.reverse()))
       }
       const v=j?-1:1;
       const pane=[[r*.923,.839,-1.16*v],[r*.923,.831,.81*v],[r*.78,1.398,.17*v],[r*.825,1.371,-.66*v]];
       face(steel,glass,...(j?pane:pane.reverse()));
       box(solid,dark,r*.877,1.118,.219*v,.054,.54,.107);
       box(solid,color,r*.98,.779,.15*v,.075,.041,.165);
       box(solid,dark,r*.99,.257,.03,.055,.123,1.87);
       box(steel,color,r+.066,.914,.574*v,.173,.083,.131)
     }
     if(cab)box(light,0xffdf9c,0,1.526,-.142,.54,.177,.198)
   }else{
     box(solid,color,0,1.32,0,width,2.2,len);
     const span=bus?len-.27:1.29,mid=bus?0:l-.74;
     box(steel,glass,0,1.673,mid,width+.044,.859,span);
     box(solid,ivory,0,2.45,0,width+.026,.103,len);
     for(const side of [-1,1]){
       for(let j=0;j<(bus?5:1);j++)box(solid,coal,side*(r+.019),1.679,mid+span*.42-j*1.074,.066,.88,.073);
       box(solid,trim,side*r,.474,0,.044,.126,len);
       box(solid,coal,side*(r+.128),1.807,l-.112,.148,.362,.119);
       if(van)box(solid,0x419eb2,side*r,1.216,-.751,.06,.197,len-1.624)
     }
     panel(steel,0,1.12,width-.097,1.008,l+.022,glass);
     if(bus){wall(2);panel(steel,0,1.171,width-.086,.93,l+.012,glass)}
   }
   wall(0);
   for(let j=0;j<=2;j+=2){
     wall(j);
     if(!bus&&!van)panel(steel,0,.21,width*.891,j?.531:.404,l,color);
     panel(solid,0,.226,width*.88,.115,l+.019,dark);
     panel(solid,0,.374,.68,.148,l+.022,coal);
     panel(solid,0,.382,.372,.119,l+.033,ivory);
     for(const d of [-1,1])panel(light,d*r*.627,.536,.337,j?.093:.079,l+.04,j?0xff412d:0xfff2ce)
   }
   const g=new T.Group(),body=a.finish('Traffic · '+type,Infinity,false);
   scene.add(g);g.add(body);g.userData.paint=color;
   const wheels=[];
   for(const side of [-1,1])for(const sign of [-1,1]){
     const wheel=new T.Mesh(tyre,rubber);
     wheel.position.set(side*(r-.018),.32,len*sign*.308);
     const disc=new T.Mesh(rim,rimMaterial);wheel.add(disc);
     const blade=new T.Mesh(spoke,rubber);wheel.add(blade);
     const second=blade.clone();second.rotation.x=PI/2;wheel.add(second);
     g.add(wheel);wheels.push(wheel)
   }
   const detail=body.children.find(m=>m.material===light);
   const lamps=detail.material=light.clone();
   let last=0;
   g.userData.drive=(speed,prev,dt)=>{
     const braking=prev>speed+.28||speed<.16;
     last+=(speed+prev)*dt*.5;
     body.rotation.x+=((braking?.022:-.002)-body.rotation.x)*(1-Math.exp(-dt*7));
     body.position.y=.006*sin(last*1.44);
     lamps.color.setScalar(braking?1.42:.91);
     for(const wheel of wheels)wheel.rotation.x=last/.319
   };
   return g
 }

 return {traffic,block,landmarks,distanceCity,planting,fountain,sidewalk,palm,tick}
}
