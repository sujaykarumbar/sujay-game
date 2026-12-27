// Shared building footprints for moving, camera collision, route finding and map drawing.
function cityPlan(){
 const doors=[
  ['about','About me','Sky Penthouse',1,-39.86,0,'#77f3d3'],
  ['projects','Projects','Civic Museum',-37.86,1,Math.PI/2,'#ffcd72'],
  ['agency','Agency','Grand Hotel',-42,-35.36,0,'#f99cb9'],
  ['work','Work','Botanical Atrium',-59,43.08,Math.PI,'#a0ed80'],
  ['skills','Skills','NovaTech HQ',112,-36.30,0,'#86ceff'],
  ['contact','Contact','Cinema Café',11,37.31,Math.PI,'#ccadff']
 ].map(([id,name,place,x,z,angle,color],i)=>({id,name,place,x,z,angle,color,i,tx:x+Math.sin(angle)*1.55,tz:z+Math.cos(angle)*1.55}));
 const areas=Array.from({length:7},()=>[]);
 const area=i=>areas[i+1];
 const box=(i,x,z,w,d,tall=true)=>area(i).push({x,z,a:w/2,b:d/2,tall});
 const disk=(i,x,z,r,tall=true)=>area(i).push({x,z,r,tall});
 for(const args of [[1,-53,26,26],[-59,-59,16,12],[-42,-45,19,19],[-53,1,30,24],[-40,46,13.6,13.6],[-40,64,13.6,13.6],[-8,45,16.6,14.6],[11,45,14.6,15.6],[-8,65,15.6,14.6],[11,65,15.6,14.6],[112,-58,16.6,14.6],[131,-46,15.6,16.6],[112,-42,13.6,11.6],[116,-2,21,22],[134,11,13.6,13.6],[111,46,15.6,13.6],[132,46,15.6,13.6],[111,64,14.6,13.6],[132,64,15.6,13.6],[86,54,6,24]])box(-1,...args);
 disk(-1,-59,55,11.8);disk(-1,1,1,5.62,false);
 for(const d of doors)box(-1,d.x,d.z,Math.abs(d.angle-Math.PI/2)<.1?.65:4.5,Math.abs(d.angle-Math.PI/2)<.1?4.5:.65);
 for(let i=0;i<8;i++){
  const t=(i+.5)*Math.PI/4;
  box(-1,1+8.9*Math.cos(t),1+8.9*Math.sin(t),.8+1.4*Math.abs(Math.sin(t)),.8+1.4*Math.abs(Math.cos(t)),false)
 }
 for(const [x,z] of [[-13,-13],[-8,-14],[-14,-7],[15,-13],[10,-14],[16,-7],[-13,15],[-8,16],[-14,9],[15,15],[10,16],[16,9],[-11,-10],[12,-10],[-11,11],[12,11],[-18,-18],[20,-18],[-18,20],[20,20]])disk(-1,x,z,.46);
 for(let z=-98;z<=98;z+=22){if(Math.abs(z-82)<7)continue;disk(-1,43.2,z,.24);disk(-1,76.8,z,.24)}
 for(let z=-95;z<=95;z+=18)if(Math.abs(z+80)>9&&Math.abs(z+26)>11&&Math.abs(z-28)>9&&Math.abs(z-82)>9){disk(-1,40.5,z,.48);disk(-1,79.5,z+6,.48)}
 for(const a of [[-2,.2,7,2],[.5,-2.1,1.8,4.4],[-2.5,-2.4,3.8,2],[-7.5,-5.5,4,1.5],[7.5,-2.2,3.6,3.4],[5.5,5.5,6.5,1.9]])box(0,...a,false);
 disk(1,0,0,2.14);
 for(let i=0;i<12;i++)disk(1,12.6*Math.cos(i*Math.PI/6),12.6*Math.sin(i*Math.PI/6),.69);
 for(const x of [-5.5,-2.5,2.5,5.5])box(2,x,2.2,1.4,1.35,false);
 disk(2,0,-5.2,4,false);box(2,0,-9.2,25,2.4);
 disk(4,0,0,3.22,false);box(4,0,-8.85,24,1.2);
 for(const x of [-8.5,8.5])box(4,x,1.5,2.3,6.4,false);
 box(5,-6.5,7.2,6.4,1.8,false);
 for(const z of [-2.5,-.2,2.1])box(5,0,z,10,z>-2?1.85:1,false);
 const spawns=[[-1,5.75],[0,7.5],[0,6],[0,10],[0,6.15],[.6,5.65]];
 function exitPoint(d){
   const a=d.angle;
   const offset=d.i===4?-3.2:3.2;
   return [d.x+Math.sin(a)*2.12+Math.cos(a)*offset,d.z+Math.cos(a)*2.12-Math.sin(a)*offset,a+Math.PI+Math.sign(offset)*1.22]
 }
 const palms=[[-2.9,13.14,5.36],[4.9,13.14,6.85],[-2.9,-11.14,7.34],[4.9,-11.14,5.2],
   [-16.85,-3.5,6.3],[-16.85,5.5,5.7],[18.85,-3.5,7.1],[18.85,5.5,6.5],
   [-12,-35.8,7],[14,-35.8,6.45],[-34.56,12.32,7.18],[-34.56,-10.32,6.56],
   [-66.42,37.22,6.75],[-52.23,37.5,5.29],[18.66,36.9,6.81],[-15.67,36.9,6.05],
   [101.65,18.41,7.44],[101.65,-17.35,6.19],[102.1,37.36,7.2],[102.1,-35.72,7.41]];
 for(const [x,z] of palms)disk(-1,x,z,.445);
 const bridges=[-80,-26,28,82];
 let parked=null;
 function parking(test){parked=test;grid=null}
 function hit(i,x,z,pad=.31,cam=false,ignoreParking=false){
  if(i===-1){
   if(!cam&&!ignoreParking&&parked?.(x,z,pad))return true;
   if(x<-86||x>143||z<-86||z>88)return true;
   if(!cam&&x>43.45&&x<76.55&&!bridges.some(b=>Math.abs(z-b)<6.99))return true
  }else{
   if(i===1||i===3){
    if(x*x+z*z>(i===1?13.8:15.2)**2)return true;
    if(i===3&&!cam&&x*x+z*z<5.8**2&&Math.abs(z)>.84)return true
   }else if(Math.abs(x)>[13.45,0,12.45,0,12.25,11.35][i]||Math.abs(z)>[10.3,0,9.85,0,9.4,9.88][i])return true
  }
  const list=area(i);
  for(let j=0;j<list.length;j++){
   const b=list[j];if(cam&&!b.tall)continue;
   const dx=x-b.x,dz=z-b.z;
   if(b.r?dx*dx+dz*dz<(b.r+pad)**2:Math.abs(dx)<b.a+pad&&Math.abs(dz)<b.b+pad)return true
  }
  return false
 }
 function ground(i,x,z){
  if(i===3&&Math.abs(z)<1.12)return Math.max(0,Math.min(1.025,(7.2-Math.abs(x))*.56));
  if(i===0&&Math.abs(x+2)<4.75&&Math.abs(z+2)<3.25)return .06;
  if(i>=0)return 0;
  if(x>=40&&x<=80&&bridges.some(b=>Math.abs(z-b)<7))return Math.abs(z+26)<7?.13:.08;
  if([-80,-26,28,92].some(b=>Math.abs(x-b)<7)||bridges.some(b=>Math.abs(z-b)<7))return .052;
  if(x>-19&&x<21&&z>-19&&z<21){
   if((x-1)**2+(z-1)**2<110.25)return .45;
   if(Math.abs(x-1)<2.3||Math.abs(z-1)<2.3)return .43
  }
  return .35
 }
 function line(i,x,z,X,Z,pad=.36){
   const count=Math.ceil(Math.hypot(X-x,Z-z)*5);
   for(let j=1;j<=count;j++)if(hit(i,x+(X-x)*j/count,z+(Z-z)*j/count,pad))return false;
   return true
 }
 // A* metre grid with line-of-sight smoothing. Rebuilt lazily after scene setup.
 let grid;
 function path(x,z,X,Z){
   if(hit(-1,X,Z))return [];
   if(line(-1,x,z,X,Z,.33))return [[X,Z]];
   const w=240,h=190,size=w*h,code=(a,b)=>a+90+(b+90)*w,decode=n=>[n%w-90,Math.floor(n/w)-90];
   if(!grid){grid=new Uint8Array(size);for(let n=0;n<size;n++)grid[n]=hit(-1,...decode(n),.51)?1:0}
   function nearest(a,b){
     let best=Infinity,id=-1;
     for(let i=Math.round(a)-3;i<=a+3;i++)for(let j=Math.round(b)-3;j<=b+3;j++){
       const k=code(i,j),d=(a-i)**2+(b-j)**2;
       if(!grid[k]&&d<best&&line(-1,a,b,i,j,.31)){best=d;id=k}
     }
     return id
   }
   const start=nearest(x,z),end=nearest(X,Z);
   if(start===-1||end===-1)return [];
   const costs=new Float32Array(size).fill(Infinity),seen=new Uint8Array(size),prev=new Int32Array(size),heap=[];
   function add(n,p){let i=heap.length;while(i>0&&heap[(i-1)>>1][1]>p){heap[i]=heap[(i-1)>>1];i=(i-1)>>1}heap[i]=[n,p]}
   function pop(){const first=heap[0][0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let j=i*2+1;if(j+1<heap.length&&heap[j+1][1]<heap[j][1])j++;if(last[1]<=heap[j][1])break;heap[i]=heap[j];i=j}heap[i]=last}return first}
   add(start,0);costs[start]=0;
   while(heap.length){
    const u=pop();if(seen[u])continue;seen[u]=1;
    if(u===end)break;
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const n=u+i+j*w;
      if(grid[n]||seen[n]||(i&&j&&(grid[u+i]||grid[u+j*w])))continue;
      const d=costs[u]+(i&&j?Math.SQRT2:1);
      if(d<costs[n]){prev[n]=u;costs[n]=d;const [a,b]=decode(n);add(n,d+Math.hypot(X-a,Z-b))}
    }
   }
   if(!seen[end])return [];
   const raw=[[X,Z]];for(let u=end;u!==start;u=prev[u])raw.push(decode(u));raw.push(decode(start));
   const out=[];while(raw.length){let j=0;while(j<raw.length-1&&!line(-1,x,z,...raw[j],.43))j++;[x,z]=raw[j];out.push([x,z]);raw.length=j}
   return out
 }
 return {palms,doors,exitPoint,areas,box,disk,spawns,hit,ground,path,line,parking}
}
