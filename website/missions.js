'use strict';
function installMissions({T,scene,plan,hero,camera,getRooms,release,closeMenus,stopRoute,place,walkTo,aim,openPortfolio,notify,blocked}){
 const $=id=>document.getElementById(id),pos=hero.position;
 const art=missionArt(T,scene,plan,hero,getRooms),rides=installRides(T,scene,camera,plan),key='aurelia.missions.v1';
 let raw;try{raw=localStorage.getItem(key)}catch{}
 const record=loadRecord(raw);
 function save(){try{localStorage.setItem(key,JSON.stringify(record))}catch{}}
 const symbols={
  flag:'<path d="M5 21V4c5-4 9 4 15 0v10c-6 4-10-4-15 0"/>',
  trophy:'<path d="M6 3h12v5c0 10-12 10-12 0zM6 5H2q0 7 6 7m10-7h4q0 7-6 7m-4 4v4m-4 1h8"/>',
  arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
  close:'<path d="M6 6l12 12M18 6 6 18"/>',
  star:'<path d="m12 2 2.9 6.4 7.1.9-5.2 4.8 1.4 7.1-6.2-3.6-6.2 3.6 1.4-7.1L2 9.3l7.1-.9Z"/>',
  check:'<path d="m5 12 5 5L20 6"/>',
  audio:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
  mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>'
 };
 const icon=k=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+symbols[k]+'</svg>';
 const images=[
 '<path d="M11 58V41a25 25 0 0 1 50 0v17M17 58V41a19 19 0 0 1 38 0v17"/><path fill="currentColor" stroke="none" d="m24 48 12-7 12 7v5l-12-6-12 6zm0 11 12-7 12 7v5l-12-7-12 7z"/><path d="m30 37 6-4 6 4"/>',
 '<rect x="11" y="13" width="50" height="38" rx="4"/><path d="M11 51 5 60h62l-6-9M31 56h10"/><path fill="currentColor" stroke="none" d="M41 18 23 34h10l-5 13 20-18H37z"/>',
 '<rect x="7" y="12" width="58" height="43" rx="5"/><path d="M8 23h56M15 18h1m5 0h1m5 0h1M33 55v6h-8m14-6v6h8"/><path d="m29 32-8 7 8 6m14-13 8 7-8 6m-5-15-5 17"/>',
 '<rect x="12" y="12" width="20" height="20" rx="4"/><rect x="40" y="12" width="20" height="20" rx="4" fill="currentColor"/><rect x="12" y="40" width="20" height="20" rx="4"/><rect x="40" y="40" width="20" height="20" rx="4"/><path d="M19 22h6m-3-3v6m25 28 6-6m-6 0 6 6"/>'
 ,'<path d="M12 30 19 16Q21 13 25 13H47Q51 13 53 16L60 30M17 28H55M13 29 6 26M59 29 66 26M11 31Q36 26 61 31L65 38V51H7V38ZM9 51V58H18V51M54 51V58H63V51M12 37L24 39M48 39 60 37M26 46H46M31 34H41"/><path stroke-width="4" d="M16 64H56"/>',
 '<path d="M27 29 14 19M45 29 58 19M27 43 14 52M45 43 58 52M26 24H46V48H26Z"/><circle cx="36" cy="36" r="6"/><circle cx="14" cy="17" r="10"/><circle cx="58" cy="17" r="10"/><circle cx="14" cy="54" r="10"/><circle cx="58" cy="54" r="10"/><path d="m9 20 10-6m34 6 10-6M9 57l10-6m34 6 10-6"/>',
 '<g transform="rotate(32 36 36)"><rect x="20" y="23" width="32" height="40" rx="5"/><path d="M25 22V8H47V22M32 14V16M40 14V16M28 49H44M30 55H42"/><path fill="currentColor" d="m36 30 6 6-6 6-6-6Z"/></g>'
 ];
 function illustration(i){return '<svg class="quest-art" viewBox="0 0 72 72" aria-hidden="true" stroke="currentColor" fill="none" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round">'+images[i]+'</svg>'}
 document.body.insertAdjacentHTML('beforeend',`
   <button id="questButton" title="Missions (J)" aria-haspopup="dialog">${icon('flag')}<b>Missions</b><span id="questCount"></span></button>
   <section id="questTrack" hidden>
    <button id="questPause" aria-label="Pause mission and open missions">${icon('flag')}<span><small id="questKicker"></small><strong id="questGoal"></strong></span><em id="questTimer"></em></button>
    <button id="questRun"><svg viewBox="0 0 24 24" aria-hidden="true" width="19" height="19"><path d="M12 2 21 22 12 17 3 22Z" fill="currentColor"/></svg><span></span></button>
   </section>
   <dialog id="questPanel" aria-labelledby="questHeading"><div id="questPage"></div></dialog>
   <div id="rideHUD"><div id="speedPanel"><small id="speedUnit"></small><b id="rideSpeed"></b><span id="rideTime"></span></div>
    <div id="rideHelp"></div><div id="ridePoints"></div></div>
   <div id="questPop" role="status"></div>`);
 const dlg=$('questPanel'),page=$('questPage'),track=$('questTrack'),go=$('questRun'),startButton=$('questButton'),timer=$('questTimer');
 const total=challenges.reduce((n,q)=>n+q.xp,0);
 let run=null,mode='',sounds,scheduled=[],ready=false,lock=false,previousFocus,latestYaw=0,closest=null,flashTimer;
 const riding=()=>run?.id===4||run?.id===5;
 const fmt=n=>n.toFixed(1)+' s';
 function sound(note=0,delay=0){
   if(!record.sound)return;
   try{
     sounds??=new AudioContext();
     if(sounds.state==='suspended')sounds.resume().catch(()=>{});
     const t=sounds.currentTime+delay,w=sounds.createOscillator(),a=sounds.createGain();
     w.type='sine';w.frequency.value=[392,493.88,587.33,783.99,196][note];
     a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(.071,t+.012);a.gain.exponentialRampToValueAtTime(.0001,t+.27);
     w.connect(a);a.connect(sounds.destination);w.start(t);w.stop(t+.29)
   }catch{}
 }
 function later(callback,ms){scheduled.push(setTimeout(callback,ms))}
 function resetTimers(){scheduled.forEach(clearTimeout);scheduled=[];ready=false;lock=false}
 function info(txt){
   clearTimeout(flashTimer);const el=$('questPop');el.textContent=txt;el.classList.add('shown');
   flashTimer=setTimeout(()=>el.classList.remove('shown'),1650)
 }
 function status(){
   $('questCount').textContent=record.done.length+' / '+challenges.length;
   startButton.hidden=!!run;track.hidden=!run;
   document.body.classList.toggle('on-quest',!!run);
   document.body.classList.toggle('outside-quest',!!run&&run.id<2);
   document.body.classList.toggle('riding',riding());
   if(run)track.style.setProperty('--q',challenges[run.id].hue);
   art.refresh(run);
 }
 function show(name,heading,eyebrow,html,color='#ffcf79'){
   resetTimers();mode=name;release();stopRoute();closeMenus();
   if(!dlg.open)previousFocus=document.activeElement;
   dlg.classList.toggle('board',mode==='board');
   page.style.setProperty('--q',color);
   page.innerHTML=`<header class="quest-top"><div><small>${eyebrow}</small><h2 id="questHeading">${heading}</h2></div>
    <div class="quest-tools"><button data-q="audio" aria-pressed="${record.sound}" title="Mission sound" aria-label="Mission sound">${icon(record.sound?'audio':'mute')}</button>
    <button data-q="close" aria-label="Close missions">${icon('close')}</button></div></header>${html}`;
   if(!dlg.open)dlg.showModal();
   dlg.scrollTop=0;
   const first=page.querySelector('[data-initial]')||page.querySelector('[data-q="close"]');
   first?.focus({preventScroll:true})
 }
 function close(){
   resetTimers();mode='';if(dlg.open)dlg.close();
   if(previousFocus?.isConnected&&!previousFocus.hidden)previousFocus.focus({preventScroll:true});
   release()
 }
 function leave(){
   if(!run)return;
   const returnToCity=riding(),finish=run.finished,id=run.id;
   if(returnToCity){rides.leave();go.removeAttribute('title')}
   run=null;closest=null;clearTimeout(flashTimer);$('questPop').classList.remove('shown');
   stopRoute();resetTimers();status();
   if(returnToCity)place(-1,id===4?(finish?111:-64):36,id===4?73.6:-17,-Math.PI/2,true)
 }
 function board(){
   if(blocked())return;
   if(run?.finished){win();return}
   const xp=missionScore(record);
   const cards=[4,5,6,0,1,2,3].map(i=>{
     const q=challenges[i],best=i===0?record.best:record.times[i];
     const complete=record.done.includes(i);
     return `<button data-q="start" data-n="${i}" class="q-card" style="--q:${q.hue}" ${i===4?'data-initial':''}>
       <div class="q-illustration">${illustration(i)}</div>
       <div class="q-reward">${complete?icon('check')+' Completed':'+'+q.xp+' XP'}</div>
       <small>${q.kind}</small><h3>${q.name}</h3><p>${q.body}</p>
       <div class="q-start"><span>${best?'Best '+fmt(best):q.place}</span><b>${run?.id===i?'Restart':complete?'Replay':'Play'} ${icon('arrow')}</b></div>
     </button>`
   }).join('');
   const resume=run?`<div class="q-resume"><strong>${challenges[run.id].name} paused</strong><button data-q="leave">End mission</button><button class="q-primary" data-q="resume">Resume</button></div>`:'';
   show('board','Classic missions','Aurelia &nbsp; / &nbsp; '+record.done.length+' of '+challenges.length+' complete',`
     <div class="q-meter">${icon('trophy')}<b>${xp} XP</b><div><i style="width:${xp/total*100}%"></i></div><span>${total} XP</span></div>
     ${resume}<button data-q="city" class="newJobs"><b>City missions</b><span>11 challenges · Online racing →</span></button><div class="q-cards">${cards}</div>
     <div class="q-foot">${icon('star')}${record.done.length>=4?`<button data-q="stars">${xp===total?'Prism':'Gold'} trail · ${record.stars?'On':'Off'}</button>`:'Finish four to unlock a gold trail.'}<button data-q="leave">Free roam ${icon('arrow')}</button></div>`);
   if(run)page.querySelector('[data-q="resume"]').focus({preventScroll:true})
 }
 function start(id){
   if(blocked())return;
   close();leave();
   const loc=[[-1,1,17.5,0],[-1,1,17.5,0],[3,0,10,0],[4,0,6.15,0],[-1,-64,73.6,-Math.PI/2],[-1,36,-17,-Math.PI/2],[0,...plan.spawns[0],0]][id];
   place(...loc,true);
   run=newRun(id);status();sound(0);
   if(riding()){
     startRide(run);rides.enter(run);
     const fly=run.flight;
     $('speedUnit').textContent=fly?'Altitude · m':'Speed · km/h';
     $('rideHelp').innerHTML=fly?'<b>A / D</b> Steer &nbsp; <b>W / S</b> Rise / descend':'<b>A / D</b> Steer &nbsp; <b>W / S</b> Accelerate / brake';
     if(matchMedia('(pointer:coarse), (max-width:820px), (max-height:510px)').matches)$('rideHelp').textContent=fly?'Drag to steer and change height':'Turn the wheel · Gas / brake';
     rideHUD();return
   }
   if(id===6){refreshTarget();info('Find the glowing green USB in each room.');return}
   if(id===2)client();else if(id===3)memory();else{
     refreshTarget();
     if(id===0)aim(closest);
     info(id===0?'The timer starts when you move':'Look for a mint screen with a lightning bolt')
   }
 }
 function resume(){
   if(run?.id===3)memory();else if(run?.id===2)client();else close()
 }
 function dismiss(){
   if(mode==='memory'||mode==='client')board();
   else if(mode==='board'&&run)resume();else close()
 }
 function refreshTarget(){
   if(!run)return;
   const r=run,id=r.id;
   const distance=([x,z])=>Math.hypot(x-pos.x,z-pos.z);
   if(id===6){
     closest=r.drives[r.step];
     $('questKicker').textContent='Vault Run  ·  '+r.step+' / 6';
     $('questGoal').textContent='Find the USB · '+plan.doors[r.step].name;
     timer.hidden=true;go.hidden=false;direction();return
   }
   closest=targets(r).sort((a,b)=>distance(a)-distance(b))[0];
   $('questKicker').textContent=id===0?'Fountain Rush  ·  '+r.step+' / 9':id===1?'CampusFind  ·  '+(r.step?'Return the laptop':'Search the park'):challenges[id].name+'  ·  '+(r.step+1)+' / 3';
   $('questGoal').textContent=id===0?'Run through gate '+(r.step+1):id===1?(r.step?'Drop off at Cinema Café':'Find the mint ⚡ laptop'):id===2?'Choose a website':'Repeat the pattern';
   timer.hidden=id!==0;go.hidden=!closest;
   if(closest)direction()
 }
 function direction(){
   if(!closest)return;
   const x=closest[0]-pos.x,z=closest[1]-pos.z;
   go.firstElementChild.style.transform='rotate('+(Math.atan2(x,-z)+latestYaw)+'rad)';
   const str=(run.id===6?'Find ':'Run ')+Math.ceil(Math.hypot(x,z))+' m';
   if(go.lastElementChild.textContent!==str)go.lastElementChild.textContent=str
 }
 function tick(dt,t,yaw,moving,pause){
   latestYaw=yaw;art.tick(t,camera,record.stars&&record.done.length>=4?(record.done.length===challenges.length?2:1):0);
   if(!run||pause||dlg.open)return;
   if(run.id===6){
     const ev=collectDrive(run,pos.x,pos.z);
     if(ev==='win'){win();return}
     if(ev==='collect'){
       sound(2);sound(3,.11);
       place(run.step,...plan.spawns[run.step],0,true);
       status();refreshTarget();info(run.step+' / 6 recovered · '+plan.doors[run.step].place)
     }
     direction();return
   }
   if(run.id>1)return;
   const r=run,ev=advanceOutdoor(r,pos.x,pos.z,dt,moving);
   if(r.id===0)timer.textContent=fmt(r.time);
   if(ev==='win'){win();return}
   if(ev){
     stopRoute();refreshTarget();
     if(ev==='gate'){sound(r.step%4);aim(closest)}
     if(ev==='wrong'){sound(4);info('Different screen. Try another laptop.')}
     if(ev==='found'){sound(1);sound(3,.12);info('Found it! Take it to the café drop box.');aim(closest)}
   }
   direction()
 }
 function rideHUD(){
   const r=run,[d,x,y]=r.course[r.step],fly=r.flight;
   const label=(id,txt)=>{if($(id).textContent!==txt)$(id).textContent=txt};
   const dx=x-r.side,dy=y-r.height,good=Math.hypot(dx,dy)<(fly?3.35:1.88);
   const dir=good?'On target':(Math.abs(dx)>1?(dx<0?'← Left ':'Right → '):'')+(Math.abs(dy)>1?(dy<0?'↓ Down':'↑ Up'):'');
   label('questKicker',challenges[r.id].name+' · '+(r.step+1)+' / 7');
   label('questGoal',r.started?dir+' · '+Math.ceil(d-r.distance)+' m':(fly?'Move to take off':'Move to start')+' · Clear 5 of 7');
   timer.hidden=true;go.hidden=false;
   go.firstElementChild.style.transform='rotate(0rad)';
   const alignText=r.guide?'Cancel':'Align +2s';
   if(go.lastElementChild.textContent!==alignText)go.lastElementChild.textContent=alignText;
   go.title='Guide through one gate · adds 2 seconds · Space';
   label('rideSpeed',Math.round(fly?r.height:r.speed*3.6).toString().padStart(2,'0'));
   label('rideTime',fmt(r.time));
   label('ridePoints',r.hits+' / 7 cleared'+(r.hits>=5?'  ✓':' · Goal 5'))
 }
 function pilot(dt,t,x,up){
   const r=run;
   const result=rideStep(r,dt,x,up);
   rides.render(r,dt,t);
   if(result==='win'){win();return}
   if(result==='fail'){
     sound(4);leave();
     show('retry','Try another run','Course complete',`
       <p class="q-brief">You cleared ${r.hits} of 7. Clear at least 5 to earn XP.</p>
       <p class="q-intro">Use Align to guide you through the next gate. Each assist adds two seconds.</p>
       <div class="q-row">${back}<button class="q-primary" data-initial data-q="start" data-n="${r.id}">Retry ${challenges[r.id].name}</button></div>`,challenges[r.id].hue);
     return
   }
   if(result){sound(result==='clear'?r.step%4:4);info(result==='clear'?'Checkpoint · '+r.hits+' cleared':'Missed · Aim for the next one')}
   rideHUD()
 }
 function drawMap(c){
   if(!run||run.id>1)return;
   const points=targets(run);
   c.save();c.lineWidth=1.8;c.strokeStyle='#102637';c.fillStyle=challenges[run.id].hue;
   for(const p of points){
    c.beginPath();c.arc(...p,3.35,0,2*Math.PI);c.fill();c.stroke()
   }
   c.restore()
 }

 const back='<button data-q="board" class="q-secondary">All missions</button>';
 function client(){
   const r=run;refreshTarget();
   show('client','Client Match','WebMorph Studio &nbsp; / &nbsp; Request '+(r.step+1)+' of 3',`
    <p class="q-brief">“${briefs[r.goals[r.step]]}”</p>
    <div class="q-choices">${r.options[r.step].map((n,j)=>{
     const w=catalog.work[n];
     return '<button data-q="pick" data-n="'+n+'"><img alt="" src="assets/'+w.art+'"><b><i>'+(j+1)+'</i>'+w.name+'</b></button>'
    }).join('')}</div>
    <p id="qHint" role="status">Which website fits? Choose a project or press 1–3.</p>
    <div class="q-row">${back}<button data-q="leave" class="q-secondary">Explore the atrium</button></div>`,challenges[2].hue)
 }
 function pick(i,el){
   if(lock||mode!=='client'||!run)return;
   const result=checkChoice(run,i);
   if(result==='miss'){
     el.disabled=true;sound(4);
     $('qHint').textContent='Try again. Look for '+catalog.work[run.goals[run.step]].title.toLowerCase()+'.';
     return
   }
   lock=true;sound(2);el.classList.add('correct');$('qHint').textContent='Matched! '+catalog.work[i].name;
   later(result==='win'?win:client,650)
 }
 function memory(){
   run.typed=0;refreshTarget();
   show('memory','Signal Sync','NovaTech HQ &nbsp; / &nbsp; Round '+(run.step+1)+' of 3',`
    <p class="q-intro">Watch the pads light up. Repeat the order by tapping or pressing 1–4.</p>
    <div class="q-pads">${['#68edd2','#ffbd59','#a8a0ff','#ff91b5'].map((color,i)=>'<button style="--pad:'+color+'" data-q="pad" data-n="'+i+'" aria-label="Pad '+(i+1)+'">'+(i+1)+'</button>').join('')}</div>
    <p id="qHint" aria-live="polite"></p><div class="q-row">${back}<button class="q-primary" data-q="repeat" data-initial>Show pattern</button></div>`,challenges[3].hue);
   playPattern()
 }
 function glow(i){
   const b=page.querySelector('[data-q="pad"][data-n="'+i+'"]');
   b.classList.add('lit');sound(i);later(()=>b.classList.remove('lit'),340)
 }
 function playPattern(){
   resetTimers();run.typed=0;
   const seq=run.patterns[run.step];
   const repeat=page.querySelector('[data-q="repeat"]');repeat.disabled=true;
   page.querySelectorAll('[data-q="pad"]').forEach(b=>{b.classList.remove('lit');b.disabled=true});
   $('qHint').textContent='Watch the pattern…';
   seq.forEach((i,j)=>later(()=>{glow(i);$('qHint').textContent='Watch · '+(i+1)},750+j*720));
   later(()=>{
     ready=true;repeat.disabled=false;
     page.querySelectorAll('[data-q="pad"]').forEach(b=>b.disabled=false);
     $('qHint').textContent='Your turn · 0 / '+seq.length
   },780+seq.length*720)
 }
 function pad(i){
   if(!ready||mode!=='memory'||!run)return;
   const result=checkChoice(run,i);
   if(result==='miss'){
     ready=false;sound(4);$('qHint').textContent='Try the same pattern again.';
     later(playPattern,850);return
   }
   glow(i);
   if(result==='tap'){$('qHint').textContent='Your turn · '+run.typed+' / '+run.patterns[run.step].length;return}
   ready=false;page.querySelector('[data-q="repeat"]').disabled=true;
   $('qHint').textContent=result==='win'?'All systems online!':'Signal restored!';
   later(result==='win'?win:memory,720)
 }
 function win(){
   if(!run?.finished)return;
   const r=run,id=r.id,q=challenges[id],{fresh,best}=missionRecord(record,r);save();
   leave();release();
   const time=(r.time<=25?'Gold':r.time<=40?'Silver':'Bronze')+' · '+fmt(r.time)+(best?' · New personal best':'');
   const rideResult=r.course&&r.hits+' / 7 cleared · '+fmt(r.time)+(best?' · Personal best':'')+(r.assists?' · Includes '+2*r.assists+' s assist penalty':'');
   const summary=[time,'The student picked up the laptop at Cinema Café.','Three clients matched with WebMorph websites.','The lights are back on at NovaTech HQ.',rideResult,rideResult,'All six drives are back in the vault.'][id];
   const bonus=fresh&&[4,challenges.length].includes(record.done.length)?'<p class="q-unlocked">'+(record.done.length===4?'Gold':'Prism')+' trail unlocked!</p>':'';
   show('victory',q.name,'Mission complete',`
    <div class="q-finish"><div class="q-badge">${icon('trophy')}</div>
     <h3>${fresh?'+'+q.xp+' XP':id===0?'Lap complete':'Challenge cleared'}</h3>
     <p>${summary}</p>${bonus}<small>${missionScore(record)} / ${total} XP &nbsp; · &nbsp; ${record.done.length} of ${challenges.length} missions</small>
    </div>
    <div class="q-row"><button data-q="start" data-n="${id}" class="q-secondary">Replay</button>
    <button class="q-secondary" data-q="learn" data-n="${id}">${['See CityPulse','See CampusFind','See client work','See skills','See SafeDrive AI','See CityPulse','View portfolio'][id]} ↗</button>
    <button class="q-primary" data-initial data-q="board">Missions ${icon('arrow')}</button></div>
    <div class="q-burst" aria-hidden="true">${Array.from({length:24},(_,i)=>'<i style="--a:'+(i*15)+'deg;--d:'+(i%3*95)+'ms;--c:'+challenges[i%4].hue+'"></i>').join('')}</div>`,q.hue);
   [0,1,2,3].forEach((n,i)=>sound(n,i*.097))
 }
 page.addEventListener('click',e=>{
   const b=e.target.closest('button[data-q]');if(!b||b.disabled)return;
   if(b.dataset.q==='city'){close();leave();document.dispatchEvent(new Event('city-jobs'));return}
   const n=Number(b.dataset.n);
   switch(b.dataset.q){
    case 'close':dismiss();break;
    case 'board':board();break;
    case 'resume':resume();break;
    case 'leave':leave();close();break;
    case 'start':start(n);break;
    case 'pick':pick(n,b);break;
    case 'pad':pad(n);break;
    case 'repeat':if(!run.finished)playPattern();break;
    case 'learn':close();openPortfolio(['projects:2','projects:3','work','skills','projects:1','projects:2','projects'][n]);break;
    case 'stars':record.stars=!record.stars;save();board();break;
    case 'audio':record.sound=!record.sound;save();b.innerHTML=icon(record.sound?'audio':'mute');b.setAttribute('aria-pressed',String(record.sound));sound(1);break
   }
 });
 dlg.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
 dlg.onclick=e=>{if(e.target===dlg)dismiss()};
 startButton.onclick=$('questPause').onclick=board;
 go.onclick=()=>{
   if(riding()){run.guide=!run.guide;rideHUD()}
   else if(closest)walkTo(closest)
 };
 function keypress(e,k){
   if(!dlg.open&&k!=='j'){
     if(!riding())return false;
     if(k==='escape'){e.preventDefault();board();return true}
     if(k===' '){e.preventDefault();if(!e.repeat)go.click();return true}
     return !['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)
   }
   if(k==='j'||k==='escape'){
     e.preventDefault();if(!e.repeat){if(!dlg.open)board();else dismiss()}
   }else if(!e.repeat&&/^[1-4]$/.test(k)){
     if(mode==='memory')pad(Number(k)-1);
     else if(mode==='client')page.querySelectorAll('[data-q="pick"]')[Number(k)-1]?.click()
   }
   return true
 }
 status();
 return {stats:()=>({xp:missionScore(record),done:record.done.length}),tick,drawMap,leave,keypress,riding,pilot,driving:()=>run?.id===4,opened:()=>dlg.open,active:()=>!!run}
}
