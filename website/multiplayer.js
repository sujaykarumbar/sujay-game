'use strict';
function cityNetwork({T,scene,camera,plan,hero,street,notify,sample,result}){
 const others=new Map(),kits=[],factory=installRides(T,scene,camera,plan),dir=document.createElement('div');
 dir.id='crewLabels';document.body.append(dir)
 const now=()=>Date.now()+offset;
 let socket,id='',offset=0,live=false,last=0,reconnect,attempt=0,joined=0,race=0,timer,group=[],scores=[],gesture=0,until=0;
 let message='Offline',statusTick=0;
 function info(){return {message,live,id,race,scores,count:group.length,joined,now:now(),online:!!id}}
 function reset(){
   for(const [k,b] of others){b.obj.visible=false;b.label.hidden=true;b.use=false;others.delete(k)}
   id='';group=[];scores=[]
 }
 function send(){
   if(!socket||socket.readyState!==1||!id||socket.bufferedAmount>4096)return;
   const {kind,x,z,y,angle,speed,color}=sample();
   socket.send(JSON.stringify([x,z,y,angle,speed,kind,color,until>Date.now()?gesture:0,joined]))
 }
 function connect(){
   clearTimeout(reconnect);live=true;message='Connecting…';last=0;
   const ws=socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/api/city');
   ws.onmessage=event=>{
     if(socket!==ws)return;
     const m=JSON.parse(event.data);
     if(m.id){id=m.id;attempt=0;message='Connected';offset=m.t-Date.now();send();return}
     if(m.finish){joined=0;result(m.finish);return}
     if(!m.players)return;
     last=Date.now();group=m.players;scores=m.scores;
     if(m.race>race&&m.race>now())notify('Bridge race forming · Phone → Online',2400)
     race=m.race;
     for(const p of group){
       if(p.id===id)continue;
       const b=others.get(p.id);
       if(b){b.p=p;b.last=performance.now()}
     }
     for(const [k,b] of others)if(!group.some(p=>p.id===k&&p.k<3)){
       b.use=b.obj.visible=false;b.label.hidden=true;others.delete(k)
     }
   }
   ws.onclose=()=>{
     if(socket!==ws)return;
     reset();
     if(!live)return;
     if(++attempt>=5){disconnect();message='Session unavailable · Retry';return}
     message='Reconnecting…';reconnect=setTimeout(connect,Math.min(10000,900*2**attempt))
   }
   clearInterval(timer);timer=setInterval(()=>{if(last&&Date.now()-last>18000&&id){last=0;ws.close()}else send()},152)
 }
 function disconnect(){
   clearInterval(timer);clearTimeout(reconnect);live=false;attempt=0;message='Offline';last=0;
   socket?.close();socket=null;joined=0;reset()
 }
 function kit(kind){
   let b=kits.find(v=>!v.use&&v.kind===kind)
   if(!b){
     if(kits.filter(v=>v.kind===kind).length>=5)return;
     const obj=new T.Group(),label=document.createElement('span');
     scene.add(obj);dir.append(label);
     const actor=kind===1?null:makeFallback(T);
     if(actor)obj.add(actor.root);
     const mesh=kind===1?factory.coupe(obj):kind===2?factory.bike(obj,0x19debb):null;
     b={kind,obj,label,actor,mesh,s:0};kits.push(b)
   }
   b.use=true;return b
 }
 function tick(dt,t,outside){
   if(!live)return;
   if(document.getElementById('connection')&&t>statusTick){
     document.getElementById('connection').textContent=id?group.length+' online':message;statusTick=t+.25
   }
   const a=hero.position,dx=new T.Vector3();
   for(const p of group){
     if(p.id===id||p.k===3)continue;
     let b=others.get(p.id);
     if(b&&b.kind!==p.k){b.obj.visible=false;b.label.hidden=true;b.use=false;others.delete(p.id);b=null}
     if(!b){
       b=kit(p.k);if(!b)continue;
       b.obj.position.set(p.x,p.y,p.z);b.obj.rotation.y=p.a;b.p=p;others.set(p.id,b);
     }
     const o=b.obj,d=Math.hypot(a.x-p.x,a.z-p.z);
     o.visible=outside&&d<91&&d>(p.k===1?1.6:.55);b.label.hidden=true;if(!o.visible)continue;
     const mix=1-Math.exp(-dt*10);
     o.position.lerp(dx.set(p.x,p.y,p.z),mix);
     o.rotation.y+=Math.atan2(Math.sin(p.a-o.rotation.y),Math.cos(p.a-o.rotation.y))*mix;
     if(b.mesh){
       b.mesh.paint.color.setHex(finishes[p.c]);b.s+=dt*p.s;
       b.mesh.animate({speed:p.s,distance:b.s,kind:p.k===1?'car':'bike',roll:0,pitch:0,steering:0,mount:1})
     }
     if(b.actor){
       b.actor.root.position.y=p.k===2?-.03:0;
       b.actor.animate(p.k?0:Math.abs(p.s),dt,t,0,p.k?{seat:1,bike:true,side:-1,arc:0}:{wave:p.e?1:0})
     }
     dx.copy(o.position);dx.y+=2.12;dx.project(camera);
     if(dx.z<1&&dx.z>0&&Math.abs(dx.x)<.97&&Math.abs(dx.y)<.96){
       b.label.hidden=false;b.label.style.transform='translate(-50%,-100%) translate('+((dx.x+1)*innerWidth/2)+'px,'+((1-dx.y)*innerHeight/2)+'px)';
       b.label.textContent='SK-'+p.id.slice(0,4).toUpperCase()+['',' · Hey!',' · Follow me',' · Nice ride'][p.e]
     }
   }
 }
 function draw(c){
   for(const p of group)if(p.id!==id&&p.k<3){c.beginPath();c.arc(p.x,p.z,3.2,0,Math.PI*2);c.fillStyle='#ff72cb';c.fill()}
 }
 window.addEventListener('pagehide',disconnect)
 return {connect,disconnect,tick,draw,info,send,now,emote(n){gesture=n;until=Date.now()+3600;send()},
  create(){if(id&&socket.readyState===1)socket.send('{"start":true}')},join(){joined=race;send()},leave(){joined=0;send()}}
}
