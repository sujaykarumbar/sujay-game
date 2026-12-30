'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),{createHash}=require('node:crypto')
const read=path=>fs.readFileSync(path,'utf8')
const raw=fs.readFileSync('storm-coast.html')
// Source is assets/index.html in the supplied StormCoastRacer-source.zip.
assert.equal(createHash('sha256').update(raw).digest('hex'),'bdf7ecee525a7ee26b1a10f8f1060c530bebf5c4b736a2238d99635cd5ca5c0b')
assert(raw.includes(Buffer.from('Storm Coast Racer')))
const manifest=JSON.parse(read('game.webmanifest'))
assert.equal(manifest.orientation,'landscape');assert.equal(manifest.display,'fullscreen')
for(const {src} of manifest.icons)assert(fs.existsSync(src))
for(const file of ['index.html','city.html'])for(const [,name] of read(file).matchAll(/<script src="([^"]+)"/g))new Function(read(name))
new Function(read('racer-display.js'))
// Simulate a top-level page. Only a real pointerup on touch activates fullscreen.
// The race renderer is not initialised until requested, even on direct links.
async function check(allowWebgl,direct){
 const noop=()=>{},events={},elements={},marks=new Set(),messages=[]
 const on=(name,fn)=>events[name]=fn
 const mock=()=>({addEventListener:on,focus:noop,setAttribute:noop,append:noop,after:noop,
    querySelector:()=>({setAttribute:noop}),remove(){this.removed=true},
    contentWindow:{addEventListener:on,postMessage:m=>messages.push(m),location:{href:'https://game.test/city.html'}},
    contentDocument:{querySelectorAll:()=>[],querySelector:()=>null,body:{matches:()=>false}},
    hasAttribute(name){return !!this[name]},dataset:{home:'city.html'}})
 const get=id=>elements[id]??=mock()
 let count=0,locked=0,iframe,syncHeader
 const doc={documentElement:{requestFullscreen(){count++;doc.fullscreenElement=this;events.fullscreenchange()}},
   exitFullscreen(){doc.fullscreenElement=null;events.fullscreenchange()},
   addEventListener:on,getElementById:get,
   createElement:tag=>tag==='canvas'?{getContext:()=>allowWebgl?{getExtension:()=>null}:null}:iframe=mock(),
   body:{classList:{toggle:(s,t)=>t?marks.add(s):marks.delete(s)}}}
 const win={addEventListener:on,screen:{orientation:{lock:dir=>{assert.equal(dir,'landscape');locked++},unlock:()=>locked--}}}
 const loc=new URL('https://game.test/'+(direct?'?game=racer':''))
 const history={pushState(s,_,url){history.state=s;loc.href=url},replaceState(s,_,url){history.state=s;loc.href=url},
   back(){loc.search='';events.popstate()}}
 new Function('document','window','location','addEventListener','history','fetch','MutationObserver',read('launcher.js'))(
   doc,win,loc,on,history,async()=>({ok:true,text:async()=>raw.toString()}),class{constructor(fn){syncHeader=fn} observe(){} disconnect(){}})
 const city=get('city')
 if(!direct){
   assert.equal(city.src,'city.html');assert(!iframe);events.load()
   for(const state of ['idle','moving-on-foot','idle','moving-on-foot','in-vehicle','idle']){
     city.contentDocument.body.matches=selectors=>selectors.split(',').includes('.'+state)
     syncHeader()
     assert.equal(marks.has('moving-on-foot'),state==='moving-on-foot','match city movement in '+state)
     assert.equal(marks.has('driveView'),state==='in-vehicle','keep parked vehicles separate')
     assert(!marks.has('gamePanel'),'movement must allow the top bar to animate')
   }
   events.pointerdown({type:'pointerdown',pointerType:'touch',isTrusted:true});assert.equal(count,0)
   events.pointerup({type:'pointerup',pointerType:'touch',isTrusted:true});assert.equal(count,1)
   assert.equal(locked,1);await get('expand').onclick();assert.equal(locked,0)
   get('raceButton').onclick()
   assert.equal(count,1,'respect a manual fullscreen exit')
   assert.deepEqual(messages.at(-1),{type:'arcade',open:true})
 }else assert(!city.src)
 await new Promise(setImmediate)
 assert(marks.has('racing')&&city.inert)
 assert.equal(loc.search,'?game=racer')
 if(allowWebgl)assert.equal(iframe.src,'storm-coast.html')
 else {
   const wrapper='<script src="cpu.js"></script><script src="racer-display.js"></script>'
   assert(iframe.srcdoc.includes(wrapper));assert.equal(iframe.srcdoc.replace(wrapper,''),raw.toString())
 }
 get('cityReturn').onclick()
 assert(!marks.has('racing')&&!city.inert&&iframe.removed)
 assert.equal(city.src,'city.html');assert.equal(loc.search,'')
 if(!direct)assert.deepEqual(messages.at(-1),{type:'arcade',open:false})
}
;(async()=>{
 for(const webgl of [true,false])for(const direct of [true,false])await check(webgl,direct)
 console.log('Storm Coast Racer · byte integrity, direct and in-city launch, both renderers, rotation requests and resume passed')
})().catch(e=>{console.error(e);process.exitCode=1})
