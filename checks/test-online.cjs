const assert=require('node:assert/strict')
const {WebSocket}=require('ws')
;(async()=>{
 const server=(await import('../api/city.mjs')).default
 await new Promise(done=>server.listen(0,'127.0.0.1',done))
 const address='127.0.0.1:'+server.address().port
 const clients=[]
 const delay=ms=>new Promise(done=>setTimeout(done,ms))
 try{
   for(let i=0;i<2;i++){
     const ws=new WebSocket('ws://'+address+'/api/city',{origin:'http://'+address});clients.push(ws)
     ws.on('message',message=>{const m=JSON.parse(message);if(m.id)ws.player=m.id;if(m.players)ws.data=m})
     await new Promise((resolve,reject)=>{ws.once('open',resolve);ws.once('error',reject)})
     ws.send(JSON.stringify([-61,82,.05,0,0,1,i,0,0]))
   }
   clients[0].send(JSON.stringify({start:true}))
   await delay(360)
   for(const ws of clients){
     assert(ws.data.players.some(p=>p.id!==ws.player))
     assert(ws.data.race>Date.now())
     ws.send(JSON.stringify([-61,82,.05,0,0,1,2,1,ws.data.race]))
   }
   await delay(220)
   assert(clients[1].data.players.every(p=>p.r===clients[0].data.race&&p.e===1))
   const real=Date.now;let gameTime=clients[0].data.race
   Date.now=()=>gameTime
   try{
     for(let n=0;n<=11;n++){
       gameTime=clients[0].data.race+n*900
       for(const [i,ws] of clients.entries())ws.send(JSON.stringify([-61+(18-i*2)*n,82,.05,-1.57,20,1,2,0,ws.data.race]))
       await delay(140)
     }
     await delay(170)
     assert.equal(clients[0].data.scores.length,2)
     assert(clients[0].data.scores[0].ms<clients[0].data.scores[1].ms)
     console.log('Both finish times received on the synchronized league board')
   }finally{Date.now=real}
   clients[1].close();await delay(300);assert.equal(clients[0].data.players.length,1)
   console.log('Two WebSocket players, position updates, emotes, synchronized grid and disconnect passed')
 }finally{clients.forEach(w=>w.terminate());server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
