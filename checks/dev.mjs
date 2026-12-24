import server from '../api/city.mjs'
import {createReadStream,statSync} from 'node:fs'
import {extname,resolve} from 'node:path'
const base=resolve('website')
const api=server.listeners('request')[0]
server.removeListener('request',api)
server.on('request',(req,res)=>{
 const url=new URL(req.url,'http://localhost')
 if(url.pathname==='/api/city')return api(req,res)
 const file=resolve(base,'.'+(url.pathname==='/'?'/index.html':url.pathname))
 if(!file.startsWith(base+'/')||!statSync(file,{throwIfNoEntry:false})?.isFile()){res.writeHead(404);return res.end()}
 const type={'.js':'text/javascript','.html':'text/html','.css':'text/css','.glb':'model/gltf-binary','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png'}
 res.setHeader('Content-Type',type[extname(file)]||'application/octet-stream')
 createReadStream(file).pipe(res)
})
const flag=process.argv.indexOf('--port')
server.listen(Number(process.env.PORT||(flag>0&&process.argv[flag+1])||4173),'0.0.0.0')
