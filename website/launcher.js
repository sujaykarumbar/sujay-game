/* Switch between Sujay's world and the unmodified Storm Coast Racer web build.
   Both run from this origin. Only the visible simulation gets to advance. */
(()=>{
 'use strict';
 const el=id=>document.getElementById(id);
 const city=el('city'),arcade=el('arcade'),expand=el('expand'),start=el('raceButton');
 const root=document.documentElement,controls=el('raceControls'),status=el('raceLoading');
 const inRace=()=>new URL(location.href).searchParams.get('game')==='racer';
 const isFull=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
 let requested=false,locking=false,loaded=false,racing=false,racer=null,observer;
 const enter=root.requestFullscreen||root.webkitRequestFullscreen;
 expand.hidden=!enter||document.fullscreenEnabled===false;
 async function updateScreen(){
   const active=isFull();
   expand.title=active?'Exit fullscreen':'Enter fullscreen';
   expand.setAttribute('aria-label',expand.title);
   expand.querySelector('path').setAttribute('d',active?'M7 2V7H2 M13 2V7H18 M13 18V13H18 M7 18V13H2':'M2 7V2H7 M13 2H18V7 M18 13V18H13 M7 18H2V13');
   if(!active){
     if(locking)try{window.screen.orientation?.unlock()}catch{}
     locking=false;
   }else if(!locking&&window.screen.orientation?.lock){
     locking=true;
     try{await window.screen.orientation.lock('landscape')}catch{locking=false}
   }
 }
 document.addEventListener('fullscreenchange',updateScreen);
 document.addEventListener('webkitfullscreenchange',updateScreen);
 async function fullscreen(manual=false){
   if(!manual&&requested)return;
   requested=true;
   try{
     if(!isFull()&&enter)await enter.call(root,{navigationUI:'hide'});
     else if(manual&&isFull())await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
   }catch{
     if(manual){
       const message=el('screenNote');
       message.hidden=false;setTimeout(()=>message.hidden=true,3500)
     }
   }
 }
 expand.onclick=()=>fullscreen(true);
 function input(e){
   if(requested||!e.isTrusted||el('details').open||e.altKey||e.metaKey||e.ctrlKey)return;
   if(e.type==='keydown'&&!/^(w|a|s|d| |arrow(up|left|right|down))$/i.test(e.key))return;
   if(e.type==='pointerdown'&&e.pointerType!=='mouse')return;
   if(e.type==='pointerup'&&e.pointerType==='mouse')return;
   fullscreen()
 }
 function bind(win){
   for(const type of ['keydown','pointerdown','pointerup'])win.addEventListener(type,input,{capture:true,passive:true})
 }
 window.addEventListener('keydown',input,true);
 el('watch').addEventListener('click',()=>fullscreen());
 function suspend(){if(loaded)city.contentWindow.postMessage({type:'arcade',open:racing},location.origin)}
 city.addEventListener('load',()=>{
   if(city.contentWindow.location.href==='about:blank')return;
   loaded=true;bind(city.contentWindow);suspend();
   const doc=city.contentDocument;
   const sync=()=>{
     document.body.classList.toggle('gamePanel',!!doc.querySelector('dialog[open]')||doc.body.matches('.portrait,.resting,.riding'));
     document.body.classList.toggle('moving-on-foot',doc.body.matches('.moving-on-foot'));
     document.body.classList.toggle('driveView',doc.body.matches('.in-vehicle'));
     document.body.classList.toggle('galleryView',doc.body.matches('.in-interior'))
   };
   observer?.disconnect();observer=new MutationObserver(sync);
   observer.observe(doc.body,{attributes:true,attributeFilter:['class']});
   doc.querySelectorAll('dialog').forEach(d=>observer.observe(d,{attributes:true,attributeFilter:['open']}));
   sync();
 });
 function supportsGPU(){
   const c=document.createElement('canvas');
   try{
     const gl=c.getContext('webgl2')||c.getContext('webgl');
     if(gl){gl.getExtension('WEBGL_lose_context')?.loseContext();return true}
   }catch{}
   return false
 }
 async function openRace(){
   const frame=document.createElement('iframe');
   racer=frame;frame.title='Storm Coast Racer';frame.id='raceFrame';
   // Keep the back button available when the game requests its own fullscreen.
   frame.allow="fullscreen 'none'";
   status.hidden=false;status.textContent='Loading Storm Coast Racer…';
   frame.addEventListener('load',()=>{
     if(racer!==frame)return;
     status.hidden=true;bind(frame.contentWindow);frame.focus()
   });
   if(supportsGPU())frame.src='storm-coast.html';
   else{
     try{
       const response=await fetch('storm-coast.html');
       if(!response.ok)throw Error('Race unavailable');
       const page=await response.text();
       if(racer!==frame)return;
       // Supply a renderer between the vendor library and the game's script.
       // The uploaded game file, controls, physics and courses stay intact.
       frame.srcdoc=page.replace('</script>','</script><script src="cpu.js"></script><script src="racer-display.js"></script>');
     }catch{status.textContent='Could not load the race. Return to the city and try again.';return}
   }
   if(frame===racer)arcade.append(frame)
 }
 function change(){
   racing=inRace();
   document.body.classList.toggle('racing',racing);
   city.inert=racing;arcade.hidden=!racing;suspend();
   if(racing){
     if(el('details').open)el('details').close();
     controls.append(expand);
     if(!racer)openRace()
   }else{
     racer?.remove();racer=null;
     start.after(expand);
     if(!city.hasAttribute('src'))city.src=city.dataset.home;
     if(loaded)city.focus()
   }
 }
 start.onclick=()=>{
   fullscreen();
   const url=new URL(location.href);
   url.searchParams.delete('cinema');url.searchParams.set('game','racer');
   history.pushState({fromCity:true},'',url);change()
 };
 el('cityReturn').onclick=()=>{
   if(history.state?.fromCity){history.back();return}
   const url=new URL(location.href);url.searchParams.delete('game');
   history.replaceState(null,'',url);change()
 };
 addEventListener('popstate',change);
 change()
})();
