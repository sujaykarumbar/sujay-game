'use strict'
// Exercise the shipped input handlers and player update with a flat test street.
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm')
const T={...require(process.cwd()+'/three.min.js'),TextureLoader:class{load(){return new T.Texture()}}}
const noop=()=>{},read=f=>fs.readFileSync(f,'utf8')
const html=read('city.html')
assert(html.indexOf('src="controls.js"')>=0&&html.indexOf('src="controls.js"')<html.indexOf('src="play.js"'))
for(const id of ['bikeLeft','bikeRight','steeringWheel','wheelRim','accelerate','stunt','reverse','jump','sprint','stick']){
 assert.equal(html.split('id="'+id+'"').length,2)
}
function simulate(hz){
 const events={},nodes={},on=(name,f)=>events[name]=f
 const ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(obj,k)=>obj[k]??noop})
 function node(){
   const classes=new Set()
   return {style:{},dataset:{},classList:{add:x=>classes.add(x),remove:x=>classes.delete(x),toggle:(x,on)=>on?classes.add(x):classes.delete(x),contains:x=>classes.has(x)},
     getContext:()=>ctx,addEventListener:on,setAttribute(k,v){this[k]=v},setPointerCapture:noop,
     getBoundingClientRect:()=>({left:0,top:0,width:120,height:120})}
 }
 const $=id=>nodes[id]??=node()
 const document={getElementById:$,createElement:node,querySelector:()=>node(),querySelectorAll:()=>[],body:node(),addEventListener:on}
 const window={addEventListener:on,postMessage:noop}
 let mode='',frame
 const street={active:()=>mode==='bike'||mode==='car',selected:()=>({bike:mode==='bike',speed:0,y:0,angle:0}),
   driving:()=>street.active(),enable:noop,refresh:noop,draw:noop,candidate:noop,yaw:()=>0,
   update:(dt,time,...values)=>{frame=values}}
 const missions={active:()=>missions.riding(),riding:()=>mode==='course'||mode==='drone',driving:()=>mode==='course',
   pilot:(dt,time,...values)=>{frame=values},opened:noop,drawMap:noop,leave:noop,tick:noop,keypress:noop}
 const plus={opened:noop,active:noop,draw:noop,key:noop,tick:noop,flying:noop,hold:()=>false,wave:noop}
 const env={window,parent:window,document,location:{origin:'https://test.local'},innerWidth:844,innerHeight:390,
   matchMedia:()=>({matches:false}),installDisplays:()=>[],installStreets:()=>street,installMissions:()=>missions,
   installPlus:()=>plus}
 vm.runInNewContext(['character.js','controls.js','play.js'].map(read).join('\n'),env)
 const scene=new T.Scene(),rooms=Array.from({length:6},()=>({scene:new T.Scene()}))
 const player=env.installPlayer({T,scene,renderer:{},domEl:node(),setRoom:noop,setView:noop,getRooms:()=>rooms,
   plan:{doors:[],areas:[[]],ground:()=>0,hit:()=>false},camera:new T.PerspectiveCamera(),pedestrians:[],vehicles:[]})
 player.init()
 let t=0
 function advance(count=1){
   for(let i=0;i<count;i++)player.update(1/hz,t+=1/hz)
   return frame
 }
 function pointer(id,phase,num,x=60,y=60){
   $(id)['onpointer'+phase]({pointerId:num,isPrimary:num===1,pointerType:'touch',button:0,
     clientX:x,clientY:y,preventDefault:noop})
 }
 const down=(id,num,x,y)=>pointer(id,'down',num,x,y)
 const key=(key,code)=>events.keydown({key,code,target:{tagName:'BUTTON',matches:()=>true},preventDefault:noop})
 const pos=player.point()
 const moving=()=>document.body.classList.contains('moving-on-foot')
 advance()
 assert(!moving(),'stationary on spawn')
 key('ArrowUp');advance(Math.ceil(.3*hz))
 assert(moving(),'walking hides the bar')
 events.keyup({key:'ArrowUp'});advance(Math.ceil(.5*hz))
 assert(!moving(),'the bar returns after slowing to a stop')
 function runningJump(){
   advance(hz)
   assert(moving(),'running with a thumb on the stick')
   const start=pos.z
   down('jump',3)
   advance(Math.round(.44*hz))
   assert(pos.y>.8&&start-pos.z>1.8,'second finger should jump without interrupting sprint')
   down('jump',4)
   advance(Math.round(.6*hz))
   assert(pos.y<.01,'mid-air press cannot double jump')
   down('jump',5)
   advance(Math.round(.56*hz))
   assert(pos.y>.7,'buffered landing press should take effect')
   advance(hz)
 }
 down('stick',1,60,10)
 down('sprint',2)
 $('sprint').onclick({detail:1})
 assert.equal($('sprint')['aria-pressed'],'true')
 down('stick',7,60,110) // second touch cannot replace the moving thumb
 runningJump()
 pointer('stick','up',1)
 advance(Math.ceil(.5*hz))
 assert(!moving(),'leaving Run toggled on while idle should still show the bar')
 $('sprint').onclick({detail:0})
 assert.equal($('sprint')['aria-pressed'],'false')
 key('Shift');key('W');advance(hz)
 assert(moving(),'keyboard sprint')
 const z=pos.z
 key(' ','Space');advance(Math.round(.45*hz))
 assert(pos.y>.8&&z-pos.z>2,'Shift + movement + Space')
 events.blur();assert(!moving(),'reset even when the game stops rendering');advance(hz)
 mode='bike';advance()
 down('bikeLeft',1);down('accelerate',2)
 assert.deepEqual(advance(),[-1,1,false,false])
 down('bikeRight',3);assert.equal(advance()[0],0)
 pointer('bikeLeft','cancel',1);assert.deepEqual(advance(),[1,1,false,false])
 $('bikeRight').onlostpointercapture({pointerId:3})
 assert.deepEqual(advance(),[0,1,false,false])
 down('stunt',4);down('reverse',5)
 assert.deepEqual(advance(),[0,-1,false,true])
 mode='car';assert.deepEqual(advance(),[0,0,false,false])
 assert(!$('accelerate').classList.contains('held'))
 down('steeringWheel',1,60,9);down('accelerate',2)
 pointer('steeringWheel','move',1,111,60)
 let [turn,gas]=advance()
 assert(turn>.65&&turn<.8&&gas===1)
 pointer('steeringWheel','cancel',1);assert.deepEqual(advance(),[0,1,false,false])
 assert.equal($('wheelRim').style.transform,'rotate(0rad)')
 down('steeringWheel',3,8,62)
 pointer('steeringWheel','move',3,8,58) // unwrap past pi
 turn=advance()[0];assert(turn>0&&turn<.08)
 events.blur();assert.deepEqual(advance(),[0,0,false,false])
 mode='course';advance()
 down('steeringWheel',1);pointer('steeringWheel','move',1,30,60);down('accelerate',2)
 assert.deepEqual(advance(),[-.5,1])
 mode='drone';assert.equal(Math.abs(advance()[0]),0)
 assert.equal(document.body.dataset.driveControls,undefined)
 mode='car';key('ArrowRight');key('ArrowUp');key(' ','Space')
 assert.deepEqual(advance(),[1,1,true,false])
}
for(const hz of [10,30,60,120])simulate(hz)
console.log('Bike arrows, steering wheel, pedals, mode changes, multi-touch sprint jumps and keyboard jumps passed at 10/30/60/120 Hz.')
