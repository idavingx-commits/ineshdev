import {createServer} from 'node:http'
import {readFile,stat} from 'node:fs/promises'
import {resolve,extname,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('./site',import.meta.url))
const types={'.css':'text/css','.js':'text/javascript','.html':'text/html','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.xml':'application/xml','.txt':'text/plain'}
const port=Number(process.env.PORT||4174)
createServer(async(req,res)=>{
  try {
    const url=new URL(req.url,'http://localhost')
    let path=resolve(root,'.'+decodeURIComponent(url.pathname))
    if(path!==root&&!path.startsWith(root+sep))throw Error()
    if((await stat(path)).isDirectory()){
      if(!url.pathname.endsWith('/')){
        res.writeHead(308,{Location:url.pathname+'/'+url.search}).end()
        return
      }
      path=resolve(path,'index.html')
    }
    const bytes=await readFile(path)
    res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream','X-Robots-Tag':'noindex','Cache-Control':'no-store'})
    res.end(bytes)
  } catch {
    res.writeHead(404,{'Content-Type':'text/html;charset=utf-8'})
    res.end(await readFile(resolve(root,'404.html')))
  }
}).listen(port,'127.0.0.1',()=>console.log('Inesh Dev preview at http://127.0.0.1:'+port+'/'))

