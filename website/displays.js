'use strict';
function displayLayout(){
 const {projects,work,skills,email}=catalog;
 const rooms=Array.from({length:6},()=>[]);
 function board(i,route,p,x,y,z,w,angle=0,stand=false){
   rooms[i].push({i,route,...p,x,y,z,w,angle,stand})
 }
 board(0,'about',{name:'Sujay S G',art:'sujay.webp',title:'AI & Machine Learning',line:'WebMorph founder   /   India',portrait:true},-1.42,3.02,1.29,5.25);
 board(0,'journey',{name:'My journey',art:5,title:'Education',line:'Engineering   /   Research   /   Studio'},-8.2,2.18,.4,4.1,.54,true);
 board(0,'skills',{name:'My toolkit',art:0,title:'Skills',line:'Data science   /   Web   /   Mobile'},5.2,2.44,.21,3.75,-.65,true);
 [[-3.83,0,.33],[3.83,0,-.33],[-8.2,3.1,.83],[8.2,3.1,-.83],[-9.55,8,1.56],[9.55,8,-1.56]].forEach(([x,z,a],j)=>{
   board(1,'projects:'+j,projects[j],x,2.08,z,4.32,a,true)
 });
 board(2,'agency',{name:'WebMorph',title:'Digital studio',art:2,line:'Websites   /   Apps   /   AI'},0,3.42,-3.3,7.16);
 board(2,'work',{name:'Studio work',title:'Seven websites',art:work[0].art,focus:.36,line:'Lovely Silks and more'},-6.23,2.34,-2,4.25,.53,true);
 board(2,'contact',{name:'Work with us',title:'Start a project',art:work[1].art,line:email},6.23,2.34,-2,4.25,-.53,true);
 [[-2.43,6.54],[2.43,6.54],[-6.43,3.15],[6.43,3.15],[5.57,-4.5],[0,-7.1],[-5.57,-4.5]].forEach(([x,z],j)=>{
   board(3,'work:'+j,work[j],x,1.98,z,4.08,Math.atan2(x,z),true)
 });
 [[-4.82,.22,.52],[4.82,.22,-.52],[-5.86,-5.8,.48],[5.86,-5.8,-.48]].forEach(([x,z,a],j)=>{
   board(4,'skills:'+j,skills[j],x,2.06,z,4.1,a,true)
 });
 board(5,'contact',{name:'Let’s connect',art:'sujay.webp',title:'Sujay Karkera',line:email,portrait:true},0,4.23,-9.88,13.54);
 return rooms
}
function installDisplays(T,rooms,plan){
 const lists=displayLayout(),pictures=new Map();
 const metal=new T.MeshStandardMaterial({color:0x253747,metalness:.58,roughness:.35});
 const side=new T.MeshStandardMaterial({color:0x141d2a,roughness:.4});
 const artwork=p=>'assets/'+(typeof p.art==='number'?'exhibits.webp':p.art);
 function renderTexture(p,im){
   const c=document.createElement('canvas');c.width=1024;c.height=512;
   const g=c.getContext('2d'),tone=plan.doors[p.i].color;
   g.fillStyle='#091722';g.fillRect(0,0,1024,512);
   if(im){
     const atlas=typeof p.art==='number';
     const w=atlas?im.width/3:im.width,h=atlas?im.height/2:im.height;
     const x=atlas?(p.art%3)*w:0,y=atlas&&p.art>2?h:0;
     if(p.portrait)g.drawImage(im,540,0,512,512);
     else if(p.contain)g.drawImage(im,491,0,512,512);
     else{
       const scale=Math.max(1024/w,512/h),sw=1024/scale,sh=512/scale;
       g.drawImage(im,x+(w-sw)*.5,y+(h-sh)*(p.focus||.5),sw,sh,0,0,1024,512)
     }
   }
   const grad=g.createLinearGradient(...(p.portrait?[475,0,710,0]:[0,90,0,512]));
   grad.addColorStop(0,p.portrait?'#091722':'rgba(2,10,19,.01)');
   grad.addColorStop(.65,p.portrait?'rgba(9,23,34,.2)':'rgba(3,11,21,.84)');
   grad.addColorStop(1,p.portrait?'transparent':'#030b14');g.fillStyle=grad;g.fillRect(0,0,1024,512);
   const y=p.portrait?230:357;
   g.fillStyle=tone;g.fillRect(46,y-84,61,7);
   g.font='bold 28px Arial';g.fillText(p.title.toUpperCase(),46,y-31,880);
   g.fillStyle='#fff';g.font='bold '+(p.route==='agency'?96:74)+'px Arial';g.fillText(p.name,42,y+48,p.portrait?552:944);
   g.font='500 32px Arial';g.fillStyle='#e2ebf3';
   g.fillText(p.line||p.tech.slice(0,3).join('   /   '),46,y+109,p.portrait?510:922);
   const t=new T.CanvasTexture(c);t.anisotropy=4;return t
 }
 function mount(p){
   const group=new T.Group(),w=p.w,h=w*.5,scene=rooms[p.i].scene;
   group.position.set(p.x,p.y,p.z);group.rotation.y=p.angle;scene.add(group);
   const accent=new T.MeshBasicMaterial({color:plan.doors[p.i].color,toneMapped:false});
   function part(x,y,z,a,b,c,m){
     const o=new T.Mesh(new T.BoxGeometry(a,b,c),m);o.position.set(x,y,z);group.add(o);return o
   }
   part(0,0,-.096,w+.14,h+.14,.17,metal);
   part(0,-h/2-.058,0,w+.13,.03,.016,accent);
   if(p.stand){
     for(const k of [-1,1])part(k*w*.35,-p.y/2,-.09,.087,p.y,.1,metal);
     part(0,.068-p.y,-.09,w*.86,.136,.62,side);
     part(0,.124-p.y,.225,w*.8,.014,.014,accent);
     for(let j=-6;j<=6;j++){
       const d=(w-.22)*j/12;
       plan.disk(p.i,p.x+d*Math.cos(p.angle),p.z-d*Math.sin(p.angle),.23)
     }
   }
   const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:renderTexture(p),toneMapped:false}));
   panel.position.z=.008;group.add(panel);p.surface=panel;panel.userData.route=p.route;
   const src=artwork(p);
   if(!pictures.has(src))pictures.set(src,new Promise(resolve=>{
      const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>resolve(null);im.src=src
   }));
   pictures.get(src).then(im=>{
     if(!im)return;
     const old=panel.material.map;panel.material.map=renderTexture(p,im);old.dispose()
   });
   group.updateMatrixWorld(true);
 }
 for(const list of lists)for(const p of list)mount(p);
 return lists
}
