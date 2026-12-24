import http from 'node:http'
import {randomUUID} from 'node:crypto'
import {WebSocketServer} from 'ws'
import {getCache} from '@vercel/functions'

// Only game coordinates, preset cosmetics and server-timed race results travel over the wire.
const sockets=new Map(), peers=new Map(), scores=new Map()
const cache=process.env.VERCEL?getCache():null
let race=0, previous=0, timer, syncing=false
const alive=p=>Date.now()-p.t<5600
const clamp=(x,a,b)=>Math.min(b,Math.max(a,Number.isFinite(x)?x:0))
const rank=()=>[...scores.values()].sort((a,b)=>a.ms-b.ms).slice(0,8)
const post=(ws,obj)=>{if(ws.readyState===1&&ws.bufferedAmount<16384)ws.send(JSON.stringify(obj))}
const active=()=>[...peers.values()].filter(alive).slice(0,16)
function merge(board){
 if(!board)return
 const now=Date.now()
 for(const p of board.players||[])if(alive(p)&&!sockets.has(p.id)&&p.t>(peers.get(p.id)?.t||0))peers.set(p.id,p)
 for(const s of board.scores||[])if(s.t>now-1800000&&(!scores.has(s.id)||scores.get(s.id).ms>s.ms))scores.set(s.id,s)
 if(board.race>race&&board.race<now+16000)race=board.race
}
// Connections in the same instance get direct updates. Neighbouring instances
// reconcile short-lived snapshots without writing visitor information to disk.
async function sync(){
 if(!cache||syncing||!sockets.size)return
 syncing=true
 try{
   const key='aurelia-public-v2'
   merge(await cache.get(key))
   await cache.set(key,{players:active(),scores:rank(),race},{ttl:90})
 }catch{/* local sockets continue if the regional snapshot is unavailable */}
 finally{syncing=false}
}
function tick(){
 const now=Date.now()
 for(const [id,p] of peers)if(!alive(p))peers.delete(id)
 for(const [id,r] of scores)if(r.t<now-1800000)scores.delete(id)
 const board={t:now,race,players:active(),scores:rank()}
 for(const [id,w] of sockets){
   if(now-w.last>30000){w.terminate();continue}
   post(w,board)
 }
 if(now-previous>1300){previous=now;void sync()}
}
const server=http.createServer((req,res)=>{
 res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'})
 res.end(JSON.stringify({name:'Aurelia',protocol:2,online:active().length}))
})
const wss=new WebSocketServer({noServer:true,maxPayload:512,perMessageDeflate:false})
server.on('upgrade',(req,socket,head)=>{
 let ok=false
 try{ok=new URL(req.headers.origin).host===req.headers.host}catch{}
 if(!ok||req.url.split('?')[0]!=='/api/city'||sockets.size>=16){socket.destroy();return}
 wss.handleUpgrade(req,socket,head,w=>wss.emit('connection',w))
})
wss.on('connection',w=>{
 const id=randomUUID().slice(0,8)
 w.last=Date.now();sockets.set(id,w);post(w,{id,t:w.last})
 if(!timer){timer=setInterval(tick,125);timer.unref();void sync()}
 let next=0,token=0,pass=0,lastX=0,lastT=0
 w.on('error',()=>w.terminate())
 w.on('close',()=>{sockets.delete(id);peers.delete(id);if(!sockets.size){clearInterval(timer);timer=null}})
 w.on('message',bytes=>{
   let m
   try{m=JSON.parse(bytes.toString())}catch{return}
   const now=Date.now()
   if(m?.start&&now>race+55000){race=now+14000;return}
   if(!Array.isArray(m)||m.length!==9||now<next||!m.every(Number.isFinite))return
   w.last=now;next=now+60
   const [x,z,y,a,s,k,c,e,r]=m
   const p={id,t:now,x:clamp(x,-86,143),z:clamp(z,-86,88),y:clamp(y,-2,180),a:a%(2*Math.PI),s:clamp(s,-10,42),k:clamp(k|0,0,3),c:clamp(c|0,0,5),e:clamp(e|0,0,3),r:0}
   // Only accept finishes after staging and traversing each sector in order.
   if(r===race&&race>0&&now<race+45000&&p.k===1&&Math.abs(z-82)<6){
     if(now<race&&Math.abs(x+61)<2){token=race;pass=0;lastX=x;lastT=race}
     if(token===race&&now>=race){
       if(x-lastX>2+36*(now-lastT)/1000||lastT<now-4500)token=0
       if(token&&x>=[-35,0,36,78,110][pass])pass++
       lastX=x;lastT=now
       if(pass===5&&now-race>=5100){
         const ms=now-race
         if(!scores.has(id)||scores.get(id).ms>ms)scores.set(id,{id,ms,t:now})
         token=0;post(w,{finish:ms})
       }
     }
     p.r=token
   }else token=0
   peers.set(id,p)
 })
})
export default server
