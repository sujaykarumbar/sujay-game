'use strict';
const appList=[
 ['Map','Map & GPS','#18ab91','M3 5l6-3 6 3 6-3v17l-6 3-6-3-6 3zm6-3v17m6-14v17'],
 ['Garage','Garage','#e26530','M3 16V9l3-5h12l3 5v7H3zm0-7h18M5 16v3h2v-3m10 0v3h2v-3M6 12h2m8 0h2'],
 ['Jobs','Missions','#e89b28','M4 22V4c6-5 10 5 16 0v10c-6 5-10-5-16 0'],
 ['Online','Online','#587ad9','M6 16a4 4 0 1 0 0-8 4 4 0 1 0 0 8M12 8q6 4 0 8M16 4q10 8 0 16'],
 ['Camera','Camera','#627590','M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0'],
 ['Style','Outfits','#9556c4','M8 3L2 7l3 5 2-1v10h10V11l2 1 3-5-6-4q-4 6-8 0'],
 ['Wins','Rewards','#be7e16','M6 4h12v5q0 7-6 7T6 9zM6 6H2q0 6 5 6m11-6h4q0 6-5 6m-5 4v4m-4 0h8'],
 ['Weather','City','#258aad','M5 18a4 4 0 0 1 0-8 6 6 0 0 1 12 1 4 4 0 1 1 1 7zM16 3V1m5 5h2m-4-3 2-2'],
 ['Tour','Quick tour','#00857c','M3 4h18v14H3zM10 8l5 3-5 3zM7 21h10'],
 ['Lab','Data lab','#4969c2','M3 3v18h18M7 16l4-6 4 3 6-9'],
 ['Resume','Résumé','#347399','M5 2h10l4 4v16H5zM8 8h4m-4 4h8m-8 4h7'],
 ['Contact','Contact','#23956e','M2 5h20v14H2zm0 0 10 9L22 5']
]
const quizSets=[
 [['Lovely Silks needs a showroom experience.','A fabric collection with enquiry links','A CV download','A route planner',0],['A lawyer wants prospective clients to understand his practice.','Product inventory','Practice areas and consultation details','Room availability',1],['WashBro wants more service bookings. What do you test first?','The site icon','The background tint','The mobile booking journey',2]],
 [['Why keep a separate test set?','Measure how well a model handles unseen data','Make training run longer','Create more labels',0],['Which phone sensor measures changes in velocity for SafeDrive?','Camera','Accelerometer','Microphone',1],['A CampusFind search filters frequently by category. What can speed it up?','More images','A longer description','An index on category',2]]
]
function installPlus(ctx){
 const {T,plan,scene,actor,hero,street,missions,atmosphere,camera,renderer,notify,release,stopRoute,closeMenus,sample,place,moveTo,panel}=ctx
 const $=id=>document.getElementById(id),pos=hero.position,range=d=>Math.hypot(pos.x-d.x,pos.z-d.z)
 const dist=d=>Math.round(range(d))+' m'
 const blank={done:[],best:{},suit:0,car:[0,0],bike:[0,1]}
 let data=blank;
 try{data={...blank,...JSON.parse(localStorage.getItem('aurelia.plus.2')||'{}')}}catch{}
 function save(){try{localStorage.setItem('aurelia.plus.2',JSON.stringify(data))}catch{}}
 const xp=()=>data.done.reduce((n,i)=>n+(cityJobs[i]?.[2]||0),0)
 const total=()=>xp()+missions.stats().xp
 const effects=driveEffects(T,scene,renderer.software)
 let tab='',pin=null,next=0,networkJob=0,quiz,latest,gesture=0,gestureEnd=0,service=false,lastState='',photo=false,cityPhoto='',jump=false
 const network=cityNetwork({...ctx,sample(){const v=street.selected(),s=sample();
   return {x:pos.x,z:pos.z,y:v?v.y:pos.y,angle:v?v.angle:s.angle,speed:v?v.speed:s.speed,
     kind:s.room>=0||missions.active()||dispatch.airborne()?3:v?v.bike?2:1:0,color:v?data[v.kind][1]:data.suit}
 },result:ms=>dispatch.accept(ms)})
 const dispatch=createDispatch({...ctx,network,finish})
 document.body.insertAdjacentHTML('beforeend',`
 <dialog id="device" aria-label="City phone"><div id="phoneTop"><button id="previous" aria-label="Phone home">‹</button><strong id="phoneName"></strong><button id="shut" aria-label="Close phone">×</button></div><div id="apps"></div><button id="homeBar" aria-label="Home"></button></dialog>`)
 const dlg=$('device'),apps=$('apps')
 const row=(id,title,desc='',suffix='›')=>`<button class="pRow" data-app="${id}"><span><strong>${title}</strong><small>${desc}</small></span><b>${suffix}</b></button>`
 const btn=(id,label)=>`<button class="pBtn" data-app="${id}">${label}</button>`
 const link=(url,title)=>`<a class="pRow" href="${url}" target="_blank" rel="noopener">${title}<b>↗</b></a>`
 const swatches=(id,selected)=>`<div class="swatches">${finishes.map((c,i)=>`<button aria-label="${paintNames[i]}" class="${selected===i?'sel':''}" data-app="${id}:${i}" style="background:#${c.toString(16).padStart(6,'0')}"></button>`).join('')}</div>`
 const note=s=>`<p class="pNote">${s}</p>`
 const hr=()=>document.getElementById('time-readout').textContent
 function refreshTuning(){for(const k of ['car','bike'])street.tune(k,data[k][0],finishes[data[k][1]])}
 refreshTuning()
 function home(){
   return `<section class="pHero"><small>AURELIA &nbsp; / &nbsp; ${network.info().online?'ONLINE':'SOLO'}</small><div>${hr()}</div><strong>${$('district').textContent}</strong></section>
   <div class="appGrid">${appList.map(([k,l,c,d])=>`<button data-app="${k}"><i style="--app:${c}"><svg viewBox="0 0 24 24"><path d="${d}"/></svg></i>${l}</button>`).join('')}</div>
   ${dispatch.active()?row('Active',cityJobs[dispatch.active().id][0],'Current mission'):row('Jobs','City missions',data.done.length+' complete · '+total()+' XP')}
   <div class="pDock">${link(catalog.github,'GitHub')+link(catalog.studio,'WebMorph')}</div>`
 }
 function show(name='Home'){
   if(ctx.busy()||missions.opened())return;
   if(!dlg.open){release();closeMenus();dlg.showModal()}
   tab=name;$('phoneName').textContent=({Home:'Sujay OS',Jobs:'City missions',Style:'Wardrobe',Weather:'City settings',Wins:'Achievements',Lab:'Data lab',Map:'Navigation',Active:'In progress',Result:'Mission result',Quiz:'Challenge'})[name]||name
   $('previous').style.visibility=name==='Home'?'hidden':'visible';
   dlg.classList.toggle('home',name==='Home')
   let content=''
   const r=dispatch.active(),ride=street.selected(),out=sample().room===-1,locked=r||missions.active()
   if(name==='Home')content=home()
   if(name==='Map'){
     content='<canvas id="navigator" width="660" height="480" aria-label="Aurelia street map"></canvas>'
     if(!out||locked)content+=note('Return to free roam outside to set a destination.')
     else content+=note('Tap a street or choose a destination. Your route appears on the radar.')+(pin?row('clear','Clear route',pin.name):'')+plan.doors.map((d,i)=>row('go:'+i,d.name,d.place,dist(d))).join('')+row('service','Service station','Refuel and repair')
   }
   if(name==='Garage'){
     content=note('Your paint and model preferences are saved on this device.')
     for(const k of ['car','bike']){
       const [model,c]=data[k],types=k==='car'?['Coupe','Crossover','Electric GT']:['Roadster','Superbike']
       content+=`<h3>${types[model]} · ${paintNames[c]}</h3><div class="chooser">${types.map((n,i)=>`<button data-app="model:${k}:${i}" class="${i===model?'sel':''}">${n}</button>`).join('')}</div>`+swatches('paint:'+k,c)
       if(!ride&&out&&!locked)content+=btn('get:'+k,k==='bike'?'Find a bike':'Find a car')
     }
     if(ride)content+=row('cockpit','Switch driving view')+(!r?row('service','Nearest service station','Stop at a pump to repair and refuel'):'')
   }
   if(name==='Style')content=`<div class="wardrobe"><img src="assets/sujay.webp" alt="Sujay"><h3>${paintNames[data.suit]} · Shirt tint</h3></div>`+swatches('suit',data.suit)+note('Choose a shirt tint or send a gesture to nearby players.')+row('emote:1','Wave')+row('emote:2','Follow me')+row('emote:3','Nice ride')
   if(name==='Jobs'){
     content=(r?row('Active',cityJobs[r.id][0],'Resume or end mission'):'')+(!ride&&!r?row('Classic','Classic missions','7 games · '+missions.stats().xp+' XP'):'')+
       (ride||missions.active()?note('Get out of the vehicle or end the classic mission before starting a new challenge.'):'')+
       cityJobs.map(([title,d,value],i)=>row('job:'+i,title,d,data.done.includes(i)?'✓':'+'+value)).join('')
   }
   if(name==='Active')content=r?note(cityJobs[r.id][1])+btn('back','Resume')+row('end','End mission'):note('Free roam')
   if(name==='Wins')content=`<div class="statCard">${total()} XP</div>`+note('Gold and prism trails come from classic missions. Finish three city missions for a gold vehicle badge.')+row('Jobs','City missions',data.done.length+' of '+cityJobs.length)+row('Classic','Classic missions',missions.stats().done+' of 7')+
     data.done.map(i=>row('job:'+i,cityJobs[i][0],data.best[i]?'Best '+data.best[i].toFixed(1)+' s':'Complete','✓')).join('')
   if(name==='Camera')content=`<img class="snap" src="${cityPhoto}" alt="Your view in Aurelia">`+(cityPhoto?`<a class="pBtn" download="Aurelia.jpg" href="${cityPhoto}">Save photo</a>`:'')+
     (!ride&&!locked?row('selfie','Switch selfie view','Drag to frame your shot, then reopen Camera'):'')+btn('back','Back to city')
   if(name==='Weather'){
     const [h,rain]=atmosphere.read()
     content=`<div class="statCard">${hr()}</div>`+row('cycle','Day and night','A full cycle takes 16 minutes',atmosphere.cycle()?'On':'Off')+
      '<div class="chooser">'+['Dawn','Day','Sunset','Night'].map((l,i)=>btn('time:'+i,l)).join('')+'</div><h3>Weather</h3><div class="chooser">'+['Clear','Rain','Storm'].map((l,i)=>`<button class="${i===(atmosphere.storm()?2:rain?1:0)?'sel':''}" data-app="sky:${i}">${l}</button>`).join('')+'</div>'+
       row('quality','Graphics',renderer.software?'Hardware acceleration unavailable':'Change rendering resolution',atmosphere.quality())
   }
   if(name==='Online')content='<div id="lobby"></div>'+note('Opt in to share a random driver ID, game position, vehicle, gestures and race times. Scoreboards last for this session. Other players appear as ghosts.')
   if(name==='Contact')content=row('contact','Contact Sujay',catalog.email)+link('mailto:'+catalog.email,'Email')+link('https://www.linkedin.com/in/sujay-karkera-376274379/','LinkedIn')+link(catalog.personal,'Personal portfolio')+link('https://wa.me/?text='+encodeURIComponent('Explore Sujay’s 3D portfolio at https://sujay-game.vercel.app/'),'Share on WhatsApp')
   if(name==='Lab')content=note('A SafeDrive simulation. Adjust the inputs and explore how the scoring rule responds.')+
    [['Hard brakes',2,8],['Impacts',1,4],['Seconds over 68 km/h',3,15]].map(([l,v,n],i)=>`<label class="pSlider">${l} <b>${v}</b><input type="range" id="lab${i}" value="${v}" min="0" max="${n}"></label>`).join('')+
    '<div class="statCard" id="prediction"></div><div class="labBar"><i></i></div>'+note('100 points minus 10 per hard brake, 18 per impact and 4 per second over the limit. This game uses a demonstration formula.')+btn('job:1','Try the delivery run')+row('details','View SafeDrive AI')
   if(name==='Result')content=`<div class="statCard">${latest.badge}</div><h3>${cityJobs[latest.id][0]}</h3>`+note(latest.desc)+btn('back','Return to city')+row('Jobs','All missions')+(latest.id===1?row('Lab','Explore your driving score'):'')
   if(name==='Quiz'){
     const tests=quizSets[quiz.id-8],q=tests[quiz.index]
     content=note(cityJobs[quiz.id][0]+' · '+(quiz.index+1)+' / 3')+`<h3>${q[0]}</h3>`+q.slice(1,4).map((v,i)=>row('pick:'+i,v)).join('')+'<p class="pNote" id="quizHint"></p>'
   }
   apps.innerHTML=content;apps.scrollTop=0;
   if(name==='Map')map()
   if(name==='Lab'){apps.oninput=lab;lab()}else apps.oninput=null
   if(name==='Online')lobby()
 }
 function lab(){
   const vals=[0,1,2].map(i=>{const a=$('lab'+i);a.previousElementSibling.textContent=a.value;return Number(a.value)})
   const score=safeScore({harsh:vals[0],impacts:vals[1],fast:vals[2]})
   $('prediction').textContent=score+' / 100';apps.querySelector('.labBar i').style.width=score+'%'
 }
 function lobby(){
   const box=$('lobby');if(!box)return;
   const n=network.info(),delta=Math.ceil((n.race-n.now)/1000),r=dispatch.active()
   const html=`<h3>${n.message}</h3>`+(!n.online?(n.live?btn('disconnect','Cancel'):btn('connect','Join public city')):`<div class="statCard">${n.count} online</div>`+
   note('You are SK-'+n.id.slice(0,4).toUpperCase())+(r?row('Active','Current challenge'):street.active()||missions.active()?note('Exit your vehicle and end active missions before joining the grid.'):delta>2?btn('join','Join race · '+delta+' s'):delta>-55?note('Next grid in '+(55+delta)+' seconds'):btn('race','Call a bridge race'))+
    row('emote:1','Wave to players')+row('disconnect','Leave online city'))+
    '<h3>Bridge leaderboard</h3>'+(n.scores.map((s,i)=>row('Online',(i+1)+' · SK-'+s.id.slice(0,4).toUpperCase(),'',(s.ms/1000).toFixed(2)+' s')).join('')||note('Complete a race to record a time.'))
   if(box.dataset.last!==html){box.innerHTML=html;box.dataset.last=html}
 }
 function map(){
   const canvas=$('navigator'),g=canvas.getContext('2d');g.fillStyle='#102335';g.fillRect(0,0,660,480)
   g.translate(250,238);g.scale(2.55,2.55);g.fillStyle='#145576';g.fillRect(44,-100,32,200)
   g.fillStyle='#285444';g.fillRect(-19,-19,40,40);g.fillStyle='#45596a'
   for(const x of [-80,-26,28,92])g.fillRect(x-6,-90,12,180)
   for(const z of [-80,-26,28,82])g.fillRect(-90,z-6,240,12)
   g.fillStyle='#07121d';for(const b of plan.areas[0])if(b.a)g.fillRect(b.x-b.a,b.z-b.b,b.a*2,b.b*2)
   function dot(x,z,r,c){g.fillStyle=c;g.beginPath();g.arc(x,z,r,0,Math.PI*2);g.fill()}
   for(const v of street.fleet)dot(v.x,v.z,1.8,v.bike?'#7bf1cd':'#f48c52')
   for(const d of plan.doors){dot(d.tx,d.tz,2.7,d.color);g.fillStyle='#fff';g.font='600 5px Arial';g.fillText(d.name,d.tx+3,d.tz-3)}
   for(const [x,z] of dispatch.service){dot(x,z,2.4,'#ffecaf');g.fillStyle='#ffecaf';g.fillText('S',x-1.6,z+8)}
   draw(g);dot(pos.x,pos.z,3.3,'white')
   canvas.onclick=e=>{
     if(sample().room!==-1||dispatch.active()||missions.active())return;
     const b=canvas.getBoundingClientRect(),x=((e.clientX-b.left)*660/b.width-250)/2.55,z=((e.clientY-b.top)*480/b.height-238)/2.55;
     if(plan.hit(-1,x,z)){apps.querySelector('.pNote').textContent='Select an open street or one of the destinations below.';return}
     route({name:'Dropped pin',x,z})
   }
 }
 function close(){if(dlg.open)dlg.close();release();tab='';window.focus()}
 function draw(g){
   network.draw(g);dispatch.draw(g)
   if(!pin)return;
   g.strokeStyle='#58f4da';g.lineWidth=1.75;g.beginPath();g.moveTo(pos.x,pos.z);
   for(const a of pin.route)g.lineTo(...a);g.lineTo(pin.x,pin.z);g.stroke();
   g.fillStyle='#ffc452';g.beginPath();g.arc(pin.x,pin.z,3,0,Math.PI*2);g.fill()
 }
 function route(d){
   pin={name:d.name,x:d.tx??d.x,z:d.tz??d.z,route:[]};next=0;close()
   if(!street.active())moveTo(pin.x,pin.z)
 }
 function finish(id,ok,desc,time){
   const fresh=ok&&!data.done.includes(id)
   if(fresh)data.done.push(id)
   if(ok&&time>0&&(!data.best[id]||time<data.best[id]))data.best[id]=time;
   if(ok)save()
   latest={id,desc,badge:fresh?'+'+cityJobs[id][2]+' XP':ok?'Completed':'Try again'}
   show('Result')
 }
 function use(key){
   const [op,val,v]=key.split(':'),n=Number(val),ride=street.selected(),r=dispatch.active()
   if(['Tour','Resume','details','contact'].includes(op)){close();panel(({Tour:'tour',Resume:'resume',details:'projects:1',contact:'contact'})[op]);return}
   if(op==='Camera'){photo=true;close();return}
   if(op==='job'||op==='join'){
     const id=op==='join'?10:n
     if(r){show('Active');return}
     if(ride||missions.active()){apps.prepend(Object.assign(document.createElement('p'),{className:'pNote',textContent:'Return to free roam on foot first.'}));apps.scrollTop=0;return}
     if(id===10&&op!=='join'){show('Online');return}
     if(id===8||id===9){quiz={id,index:0};show('Quiz');return}
     if(id===10&&network.info().race-network.now()<1400){lobby();return}
     close();pin=null;dispatch.launch(id);return
   }
   if(op==='pick'){
     if(quizSets[quiz.id-8][quiz.index][4]!==n){$('quizHint').textContent='Try another option.';return}
     if(++quiz.index===3){finish(quiz.id,true,'Three correct answers.',0);return}show('Quiz');return
   }
   if(op==='Classic'){if(r||ride){show('Jobs');return}close();$('questButton').click();return}
   if(op==='back'){close();return}
   if(op==='clear'){pin=null;stopRoute();show('Map');return}
   if(op==='end'){dispatch.end();close();return}
   if(op==='selfie'){close();ctx.selfie();return}
   if(op==='service'){
     const [x,z]=dispatch.service.slice().sort(([x,z],[a,b])=>range({x,z})-range({x:a,z:b}))[0]
     route({name:'Service station',x,z});return
   }
   if(op==='go'){route(plan.doors[n]);return}
   if(op==='get'){close();street.request(val);return}
   if(op==='cockpit'){close();street.cockpit();return}
   if(op==='paint'||op==='model'){data[val][Number(op==='paint')]=Number(v);save();refreshTuning();show('Garage');return}
   if(op==='suit'){data.suit=n;save();colorSuit(hero,n);show('Style');return}
   if(op==='emote'){gesture=n;gestureEnd=performance.now()+3500;network.emote(n);close();return}
   if(op==='connect'||op==='disconnect'){networkJob=0;network[op]();lobby();return}
   if(op==='race'){network.create();networkJob=Date.now()+4500;return}
   if(op==='cycle'||op==='quality'||op==='sky'||op==='time'){
     if(op==='cycle')atmosphere.toggle()
     if(op==='quality')atmosphere.switchQuality()
     if(op==='sky')atmosphere.weather(n)
     if(op==='time')atmosphere.clock([6.7,13,17.85,22][n])
     show('Weather');return
   }
   show(op)
 }
 apps.onclick=e=>{const b=e.target.closest('[data-app]');if(b)use(b.dataset.app)}
 $('shut').onclick=close;$('previous').onclick=$('homeBar').onclick=()=>show()
 dlg.oncancel=e=>{e.preventDefault();close()}
 dlg.onclick=e=>{if(e.target===dlg)close()}
 $('guideJob').onclick=dispatch.guide;$('jobPause').onclick=()=>show('Active')
 $('gpsStop').onclick=()=>{pin=null;stopRoute();$('gpsLine').hidden=true}
 $('serviceRide').onclick=()=>{const v=street.selected();if(v&&service){v.damage=0;v.fuel=100;notify('Service complete · Ready to go')}}
 document.addEventListener('city-jobs',()=>show('Jobs'))
 window.addEventListener('message',e=>{if(e.source===parent&&e.origin===location.origin&&e.data?.type==='phone')toggle()})
 setInterval(()=>{
   if(dlg.open&&tab==='Online'){
     lobby()
     if(networkJob>Date.now()&&network.info().race-network.now()>2500){networkJob=0;use('join')}
   }
 },380)
 function toggle(){if(dlg.open)close();else show()}
 function key(k,e){
   if(k==='p'){e.preventDefault();if(!e.repeat)toggle();return true}
   if(dlg.open){if(k==='escape'){e.preventDefault();close()}return true}
   if(dispatch.active()&&(k==='j'||k==='escape')){e.preventDefault();show('Active');return true}
   if(dispatch.airborne()){
     if(k===' '){jump=true;e.preventDefault();return true}
     return !['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)
   }
   if(street.active()&&k==='v'){e.preventDefault();if(!e.repeat)street.cockpit();return true}
   return false
 }
 function postRender(){
   if(!photo)return;photo=false
   try{cityPhoto=renderer.domElement.toDataURL('image/jpeg',.94);show('Camera')}catch{notify('Photo unavailable in this browser.')}
 }
 function tick(dt,t){
   const s=sample(),v=street.selected(),r=dispatch.active();
   colorSuit(hero,data.suit)
   const completed=(data.done.length+missions.stats().done)+' / '+(cityJobs.length+7)
   if($('questCount').textContent!==completed)$('questCount').textContent=completed
   network.tick(dt,t,s.room<0&&!missions.active())
   $('connection').hidden=!network.info().live
   effects(v,dt,atmosphere.read());street.rain(atmosphere.read()[1])
   if(r&&!dispatch.airborne())dispatch.update(dt,t)
   if(s.room>=0||missions.active())pin=null
   if(pin&&t>next){
     pin.route=v?avenueRoute(plan,pos,pin):plan.path(pos.x,pos.z,pin.x,pin.z);next=t+.44
     if(range(pin)<(v?4:1.65)){notify('Arrived · '+pin.name);pin=null}
     else $('gpsText').textContent=pin.name+' · '+dist(pin)
   }
   $('gpsLine').hidden=!pin
   service=v&&Math.abs(v.speed)<.4&&!r&&dispatch.service.some(([x,z])=>range({x,z})<4.8)
   $('serviceRide').hidden=!service
   const state=v?v.bike?'bike':'car':'foot'
   if(state!==lastState){
     lastState=state;$('stunt').textContent=v?.bike?'Wheelie':'Drift'
     document.body.classList.toggle('on-bike',!!v?.bike)
   }
   $('hoodBadge').hidden=!v||data.done.length<3
 }
 return {postRender,key,draw,tick,opened:()=>dlg.open,active:()=>!!dispatch.active(),flying:dispatch.airborne,
   fly(dt,t,x,z){dispatch.airborneStep(dt,t,x,z,jump);jump=false},jump(){jump=true},race:dispatch.race,hold:dispatch.hold,
   wave:()=>gestureEnd>performance.now()?gesture:0}
}
